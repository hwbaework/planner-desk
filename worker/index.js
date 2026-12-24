// Planner Desk — 데이터 서버 (Cloudflare Worker + Durable Object(SQLite) + WebSocket)
//
//  브라우저 ──WebSocket──▶ Worker ──▶ Durable Object (회사마다 하나: 첫 회사 "main", 나머지 "co:회사코드" — deskOf)
//                                       ├ SQLite: items(종류, id, 내용, 순서), meta(설정·번호)
//                                       └ 바뀐 항목만 받아서 저장 → 열어 둔 다른 창에도 바로 반영
//
//  접속 제한은 아래 로그인(사람별 이름 + 비밀번호, 관리자는 비밀번호만). OWNER_EMAIL을 넣어 두면 Cloudflare Access 그 메일로 로그인한 요청만 받는다.

import { DurableObject } from "cloudflare:workers";
import { OLD_FORMS } from "./forms0.js";
import { handle as aiHandle } from "./ai.js";

// 화면의 상태(S)에서 배열로 들고 있는 항목 종류. 이 밖의 값(설정·번호)은 meta에 통째로 저장
// 프로젝트·팀 만들기는 누구나 한다(만든 사람에게 그 권한이 붙음). 예전 "기능 권한"(members.feats · groups.feats)은 쓰지 않는다 — 칸은 남겨 둠
const roOf = (v) => { try { const a = v ? JSON.parse(v) : []; return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch { return []; } };
export const COLS = ["projects", "tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs"];
const META = ["v", "updatedAt", "settings", "seq"];

// ── 로그인 (사람별 이름 + 비밀번호) ──────────────────────────────
//  - 모두 아이디 + 비밀번호 (members 표, 비밀번호는 해시로만 저장). 계정은 관리자가 인원 관리에서 만든다.
//  - 역할 = 최고 관리자(owner, 여러 명) · 관리자(admin) · 회원(edit). 권한은 역할로만 정한다(특정 계정을 따로 다루지 않음).
//  - 비상 로그인 = 최고 관리자 아이디 + 비상 비밀번호(시크릿 ADMIN_PASSWORD, `npx wrangler secret put ADMIN_PASSWORD`).
//  맞으면 30일짜리 쿠키(세션 번호 + 서명)를 준다. 세션은 서버(sessions 표)에 남아서
//  관리자가 막거나 지우거나 비밀번호를 바꾸면 그 사람 세션을 지우고 열린 창도 끊는다.
//  틀려도 잠그지 않는다(틀릴 때마다 1초 늦추기만).
//  쿠키 서명 키 = SESSION_SECRET (없으면 ADMIN_PASSWORD: 그때는 비상 비밀번호를 바꾸면 모든 쿠키가 무효).
const COOKIE = "pd_auth";
const SESSION_DAYS = 30;
const TRASH_DAYS = 30;        // 휴지통에 두는 날 수 (지나면 자동으로 비움)
const OPS_NAME = "admin";     // 처음 운영자 아이디 (운영자 = 회사와 그 사람들만 관리하는 계정, 여러 명, 첫 회사 저장소의 members 표에 role 'ops')
const ADMIN_NAME = "관리자";   // 최고 관리자가 아무도 없는 새 저장소에 처음 만드는 최고 관리자 아이디
const enc = new TextEncoder();

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]);

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}

// 인원 비밀번호 해시 (PBKDF2-SHA256)
async function pwHash(pw, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return b64(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
export const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const samePw = async (given, pw) => !!pw && sameText(await hmac("pw", given), await hmac("pw", pw));
export const cleanName = (t) => String(t || "").replace(/[<>&"'\s]+/g, " ").trim().slice(0, 20);
// 아이디: 영문·한글·숫자, 또는 이메일 모양(hong@naver.com). 새로 만들거나 바꿀 때만 본다 — 예전 아이디는 그대로 로그인됨
const ID_OK = /^([A-Za-z0-9가-힣]+|[A-Za-z0-9][A-Za-z0-9._+-]*@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+)$/;
const cleanId = (t) => String(t || "").replace(/[<>&"'\s]+/g, " ").trim().slice(0, 50);
// 보이는 이름: 20자까지. 이름을 안 적어 아이디가 그대로 이름이면 자르지 않는다 (이메일 아이디는 20자를 넘음)
const cleanDisp = (v, ...ids) => (ids.includes(String(v || "").trim()) ? String(v).trim() : cleanName(v));
const checkId = (n) => { if (!n) throw new Error("아이디를 넣어 주세요"); if (!ID_OK.test(n)) throw new Error("아이디는 영문·한글·숫자나 이메일 모양(hong@naver.com)만 쓸 수 있습니다"); };
const signKey = (env) => env.SESSION_SECRET || env.ADMIN_PASSWORD;

function readCookie(request, name) {
  const all = request.headers.get("Cookie") || "";
  for (const part of all.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
}

// 쿠키 → 서버에 남아 있는 세션 ({ sid, uid, admin }) 또는 null
// 회사: 회사마다 저장소(Durable Object)가 따로다 — 계정·프로젝트·팀·권한·휴지통이 통째로 따로. 회사 코드가 빈 것 = 처음부터 쓰던 첫 회사("main").
//  회사 목록은 첫 회사 저장소에 있고(companies 표) 운영자만 만든다. 쿠키에 회사 코드가 들어가고 서명에도 같이 넣는다.
//  회사 코드는 안에서만 쓴다(저장소 이름·쿠키): 로그인에서 묻지 않고 아이디로 회사를 찾는다(findLogin). 그래서 아이디는 모든 회사를 통틀어 하나다(idTaken).
const CO_COOKIE = "pd_co";   // 이 브라우저가 들어와 있는 회사 (화면의 store.js 가 회사마다 데이터를 따로 두려고 봄, 비밀 아님)
const cleanCo = (t) => { const c = String(t || "").trim().toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20); return c === "main" ? "" : c; };
const deskOf = (env, co) => env.DESK.get(env.DESK.idFromName(co ? "co:" + co : "main"));
const signText = (exp, sid, co) => (co ? `session:${exp}:${sid}:${co}` : `session:${exp}:${sid}`);   // 첫 회사는 예전 서명 그대로(로그인이 안 풀림)
async function readSession(request, env) {
  const [exp, sid, sig, co = ""] = readCookie(request, COOKIE).split(".");
  if (!exp || !sid || !sig || Number(exp) < Date.now() || co !== cleanCo(co)) return null;
  if (!sameText(sig, await hmac(signKey(env), signText(exp, sid, co)))) return null;
  const s = await deskOf(env, co).session(sid);
  return s ? { ...s, co } : null;
}

// 아이디 + 비밀번호 → { co, ok: "ok" | "off" } 또는 null. 모든 회사에 물어보고 비밀번호가 맞는 회사로 들어간다.
//  예전에 만든 같은 아이디가 여러 회사에 있으면 비밀번호로 갈리고, 그것까지 같으면 이 브라우저가 마지막에 쓴 회사(hint)가 먼저
async function findLogin(env, id, given, hint) {
  const codes = await deskOf(env, "").companyCodes();
  const order = codes.includes(hint) ? [hint, ...codes.filter((c) => c !== hint)] : codes;
  const got = await Promise.all(order.map((co) => deskOf(env, co).memberCheck(id, given, !co).catch(() => "")));
  const at = (v) => (got.includes(v) ? { co: order[got.indexOf(v)], ok: v } : null);
  if (at("ok") || at("off")) return at("ok") || at("off");
  // 비상 로그인: 최고 관리자(또는 운영자) 아이디 + 비상 비밀번호 (비밀번호를 잊었을 때)
  if (!(await samePw(given, env.ADMIN_PASSWORD))) return null;
  const own = await Promise.all(order.map((co) => deskOf(env, co).isOwner(id).catch(() => false)));
  return own.includes(true) ? { co: order[own.indexOf(true)], ok: "ok" } : null;
}

const esc = (t) => String(t || "").replace(/[<>&"]/g, "");

function loginPage(wrong, id = "") {
  const msg = { off: "관리자가 막은 아이디입니다", coff: "사용이 중지된 회사입니다", kicked: "접속이 끊겼습니다. 다시 들어와 주세요" }[wrong] || (wrong ? "아이디나 비밀번호가 맞지 않습니다" : "");
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Planner Desk</title>${ICON_LINKS}${OG_TAGS}<style>
/* 앱과 같은 shadcn/ui neutral: Card + Input(h-9) + Button(primary, h-9) */
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fafafa;font-family:'Pretendard','Malgun Gothic',sans-serif;color:#0a0a0a}
form{background:#fff;border:1px solid #e5e5e5;border-radius:14px;padding:24px;width:min(340px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 1px 2px rgba(0,0,0,.05)}
.brand{display:flex;align-items:center;gap:12px;margin:0 0 20px}
.brand i{width:32px;height:32px;border-radius:8px;background:#171717;display:flex;align-items:center;justify-content:center}
.brand span{display:flex;flex-direction:column;line-height:1.25}.brand b{font-size:15px;font-weight:600}.brand small{font-size:12px;color:#737373}
input{display:block;width:100%;box-sizing:border-box;height:36px;padding:4px 12px;border:1px solid #e5e5e5;border-radius:8px;font-size:14px;font-family:inherit;box-shadow:0 1px 2px rgba(0,0,0,.05)}
input+input{margin-top:8px}
input:focus{outline:none;border-color:#a1a1a1;box-shadow:0 0 0 3px rgba(161,161,161,.5)}
button{margin-top:12px;width:100%;height:36px;border:0;border-radius:8px;background:#171717;color:#fafafa;font-size:14px;font-weight:500;font-family:inherit;cursor:pointer}
button:hover{background:rgba(23,23,23,.9)}
p{color:#e7000b;font-size:13px;margin:12px 0 0}
@media(max-width:767px){input{font-size:16px}}
</style></head><body><form method="post" action="/__login">
<div class="brand"><i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fafafa" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><path d="M8 10v4"/><path d="M12 10v2"/><path d="M16 10v6"/></svg></i><span><b>Planner Desk</b><small>일정 관리</small></span></div>
<input name="id" placeholder="아이디" maxlength="50" value="${esc(id)}" ${id ? "" : "autofocus"} autocomplete="username" aria-label="아이디" required>
<input type="password" name="pw" placeholder="비밀번호" ${id ? "autofocus" : ""} autocomplete="current-password" aria-label="비밀번호">
<button>들어가기</button>${msg ? `<p>${msg}</p>` : ""}
</form></body></html>`;
  return new Response(html, { status: wrong && wrong !== "kicked" ? 401 : 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

// 통과하면 { session }, 막히면 { res }
async function gate(request, env) {
  const url = new URL(request.url);
  const main = deskOf(env, "");
  const coHint = cleanCo(readCookie(request, CO_COOKIE));
  if (!env.ADMIN_PASSWORD) {
    // 내 PC에서 npm run dev 할 때만 비밀번호 없이 열림 (관리자로). 배포본은 관리자 비밀번호가 없으면 닫아 둔다.
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      if (url.pathname === "/__logout") return { res: new Response(null, { status: 303, headers: { Location: "/" } }) };
      // 내 PC에서 다른 회사 보기: pd_co 쿠키에 회사 코드를 넣으면 그 회사 저장소로 (있는 회사일 때만)
      return { session: { sid: "local", uid: ADMIN_NAME, admin: true, owner: true, co: coHint && (await main.companyOk(coHint)) ? coHint : "" } };
    }
    return { res: new Response("관리자 비밀번호가 설정되지 않았습니다 (wrangler secret put ADMIN_PASSWORD)", { status: 503 }) };
  }
  if (url.pathname === "/__login" && request.method === "POST") {
    const form = await request.formData();
    const id = cleanId(form.get("id"));
    const given = String(form.get("pw") || "");
    const hit = id ? await findLogin(env, id, given, coHint) : null;
    if (!hit) {
      await new Promise((r) => setTimeout(r, 1000));   // 마구 넣어 보기 늦추기
      return { res: loginPage(true, id) };
    }
    if (hit.ok === "off") return { res: loginPage("off", id) };
    const co = hit.co, desk = deskOf(env, co);
    if ((await main.offCodes()).includes(co) && (co || !(await main.isOps(id)))) return { res: loginPage("coff", id) };
    const exp = Date.now() + SESSION_DAYS * 86400000;
    const sid = crypto.randomUUID().replace(/-/g, "");
    await desk.sessionStart(sid, id, false, exp, request.headers.get("User-Agent") || "");
    const value = `${exp}.${sid}.${await hmac(signKey(env), signText(exp, sid, co))}${co ? "." + co : ""}`;
    const headers = new Headers({ Location: "/" });
    headers.append("Set-Cookie", `${COOKIE}=${value}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`);
    headers.append("Set-Cookie", `${CO_COOKIE}=${co}; Path=/; Max-Age=${365 * 86400}; Secure; SameSite=Lax`);
    return { res: new Response(null, { status: 303, headers }) };
  }
  const session = await readSession(request, env);
  if (url.pathname === "/__logout") {
    // 로그아웃: 이 브라우저의 세션을 지우고 쿠키도 비움 → 첫 화면으로
    if (session) await deskOf(env, session.co).sessionEnd(session.sid);
    return { res: new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } }) };
  }
  if (session) return { session };
  if (url.pathname.startsWith("/api/")) return { res: new Response("Unauthorized", { status: 401 }) };
  return { res: loginPage(readCookie(request, COOKIE).split(".").length >= 3 ? "kicked" : false) };
}

const ICON_PATHS = new Set(["/favicon.svg", "/favicon.ico", "/apple-touch-icon.png", "/og.png"]);
const ICON_LINKS = '<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">';
// 카카오톡·슬랙 등에 주소를 보내면 뜨는 미리보기 카드. 로그인 전에 받는 화면이 로그인 화면이라 여기에만 넣는다 (이미지는 전체 주소여야 함)
const SITE = "https://planner-desk.pairworks.net";
const OG_TAGS = [["type", "website"], ["site_name", "Planner Desk"], ["title", "Planner Desk"], ["description", "캘린더와 타임라인으로 보는 일정 관리"], ["url", SITE + "/"],
  ["image", SITE + "/og.png"], ["image:width", "1200"], ["image:height", "630"], ["locale", "ko_KR"]]
  .map(([k, v]) => `<meta property="og:${k}" content="${v}">`).join("") + '<meta name="twitter:card" content="summary_large_image">';
// AI 연결(/mcp): 연결 키로만 들어온다(쿠키 안 씀). 키에 든 회사의 저장소가 해시로 맞춰 본다 — worker/ai.js
const sha = async (t) => b64(await crypto.subtle.digest("SHA-256", enc.encode(t)));
async function mcp(request, env) {
  const out = (status, body) => new Response(body ? JSON.stringify(body) : null, { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  if (request.headers.get("Origin")) return out(403, { error: "브라우저에서는 쓸 수 없습니다" });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const key = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim(), m = key.match(/^pdk_([a-z0-9-]{1,20})_[A-Za-z0-9_-]{40,60}$/), no = () => out(401, { error: "연결 키가 맞지 않습니다" });
  if (!m) return no();
  const co = cleanCo(m[1]), main = deskOf(env, "");
  if ((co && !(await main.companyOk(co))) || (await main.offCodes()).includes(co)) return no();
  const text = await request.text();
  if (text.length > 200000) return out(413, { error: "너무 큽니다" });
  let msg; try { msg = JSON.parse(text); } catch { return out(400, { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); }
  const r = await deskOf(env, co).ai(await sha(key), msg);
  return r ? out(r.status, r.body) : no();
}
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/mcp") return mcp(request, env);
    // 로고(탭 아이콘)는 로그인 전에도 보이게. 주소창 추천·즐겨찾기는 favicon.ico·PNG 를 찾으므로 같이 (없으면 기본 아이콘이 뜸)
    if (ICON_PATHS.has(new URL(request.url).pathname)) return env.ASSETS.fetch(request);
    const { res, session } = await gate(request, env);
    if (res) return res;
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const owner = (env.OWNER_EMAIL || "").toLowerCase();
      const email = (request.headers.get("Cf-Access-Authenticated-User-Email") || "").toLowerCase();
      if (owner && email !== owner) return new Response("Forbidden", { status: 403 });
      // 창이 열릴 때의 회사와 지금 로그인한 회사가 다르면(다른 창에서 다른 회사로 로그인) 거절 → 그 창은 새로 고쳐진다.
      //  안 그러면 예전 창이 못 보낸 변경을 다른 회사에 보내거나 다른 회사 데이터를 예전 회사 것으로 남긴다
      const pageCo = request.headers.get("X-PD-Co") ?? url.searchParams.get("co");
      if (pageCo !== null && cleanCo(pageCo) !== (session.co || "")) return new Response(JSON.stringify({ error: "다른 회사로 로그인되어 있습니다" }), { status: 409, headers: {
        "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "X-PD-Co-Mismatch": "1",
        "Set-Cookie": `${CO_COOKIE}=${session.co || ""}; Path=/; Max-Age=${365 * 86400}; Secure; SameSite=Lax` } });
      // 누가 보낸 요청인지 Durable Object에 넘김 (브라우저가 보낸 같은 이름 헤더는 덮어씀)
      const req = new Request(request);
      req.headers.set("X-PD-Session", encodeURIComponent(JSON.stringify(session)));
      return deskOf(env, session.co).fetch(req);
    }
    return env.ASSETS.fetch(request);
  },
};

const now = () => new Date().toISOString();

// 접속 목록에서 뺄 창 (닫히는 중인 창 하나 또는 여러 개)
const skipOf = (x) => new Set(!x ? [] : Array.isArray(x) ? x : [x]);
// 살아 있는 창: 창은 30초마다 ping 을 보냄(서버가 자동으로 pong). 2분 반 넘게 소식이 없으면 닫힌 창으로 봄
// (탭을 그냥 닫거나 PC가 잠들면 닫힘 알림이 안 와서 창 수가 계속 늘어나 보였음)
const STALE_MS = 150000;
// ── 사람 = 아이디로 저장 ──
//  저장할 때는 사람을 이름이 아니라 아이디로("<@아이디>"), 화면에 보낼 때 지금 이름으로 바꾼다. 그래서 이름을 바꿔도 업무·팀·채팅 어디서나 새 이름으로 보인다.
//  화면은 늘 이름만 주고받는다. 계정이 없는 사람(외부 담당)은 글자 그대로 둔다.
//  eachName = 항목 하나에서 사람이 적히는 자리를 모두 지나간다: one(이름 칸의 글) · text(스크럼 비고 글 — @이름)
function eachName(x, one, text) {
  for (const k of ["owner", "createdBy", "lead", "pm"]) if (typeof x[k] === "string" && x[k]) x[k] = one(x[k]);
  if (Array.isArray(x.people)) x.people = [...new Set(x.people.map((v) => (typeof v === "string" ? one(v) : v)))];
  if (Array.isArray(x.log)) for (const e of x.log) if (e && typeof e.by === "string") e.by = one(e.by);
  if (Array.isArray(x.posts)) for (const e of x.posts) if (e && typeof e.who === "string") e.who = one(e.who);
  if (x.remarks && typeof x.remarks === "object") for (const [day, d] of Object.entries(x.remarks)) {   // { 날짜: { 이름: 글 } }
    const o = {};
    for (const [k, v] of Object.entries(d || {})) { const n = one(k), t = typeof v === "string" ? text(v) : v; o[n] = n in o ? o[n] + "\n" + t : t; }
    x.remarks[day] = o;
  }
  return x;
}
const REF = /<@([^<>]+)>/g;
// 아이디 → 이름 (names = Map 아이디 → 이름, 없는 아이디는 그대로)
const toNames = (x, names) => eachName(x, (v) => v.replace(REF, (r, id) => names.get(id) ?? r), (v) => v.replace(REF, (r, id) => (names.has(id) ? "@" + names.get(id) : r)));
// 이름 → 아이디. 같은 이름이 여럿이면: 이 항목에 이미 적혀 있던 사람 → 지금 저장하는 사람 → 그래도 모르면 글자 그대로. only = 이 이름만
function toIds(x, names, { was = "", by = "", only = null, to = "" } = {}) {
  const find = (n) => {
    if (only !== null && n !== only) return n;
    if (to) return "<@" + to + ">";   // 관리자가 "이 이름은 이 사람"이라고 고름
    let ids = [...names].filter((e) => e[1] === n).map((e) => e[0]);
    if (!ids.length && names.has(n)) ids = [n];   // 이름 대신 아이디로 적힌 것 (이름을 정하기 전에는 아이디가 이름이었음)
    if (ids.length > 1) { const old = ids.filter((id) => was.includes(JSON.stringify("<@" + id + ">").slice(1, -1))); ids = old.length === 1 ? old : ids.includes(by) ? [by] : []; }
    return ids.length ? "<@" + ids[0] + ">" : n;
  };
  const one = (v) => { const r = find(v); return r !== v ? r : v.split(/(\s*[,/]\s*)/).map(find).join(""); };   // "홍길동, 김철수"처럼 여럿일 수 있음
  const prev = was && only === null ? JSON.parse(was) : {}, shown = (v) => (typeof v === "string" ? v.replace(REF, (r, id) => names.get(id) ?? r) : v);
  const same = ["owner", "createdBy", "lead", "pm"].filter((k) => prev[k] && shown(prev[k]) === x[k]);   // 안 바뀐 칸은 적혀 있던 사람 그대로 (같은 이름이 있어도 안 섞이게)
  const at = (v, re) => v.split(re).map((t) => { const n = t.slice(1), r = t[0] === "@" ? find(n) : n; return r !== n ? r : t; });
  // 비고의 @이름. 이름이 이메일 모양(@hong@naver.com)이면 통째로 먼저 찾고, 그런 사람이 없으면 예전처럼 @ 마다 나눠 찾는다
  eachName(x, one, (v) => at(v, /(@[^\s@]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/).map((t) => (t.startsWith("<@") ? t : at(t, /(@[^\s@]+)/).join(""))).join(""));
  for (const k of same) if (prev[k].includes("<@")) x[k] = prev[k];
  return x;
}
export class Desk extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS items (
        col TEXT NOT NULL, id TEXT NOT NULL, ord REAL DEFAULT 0, data TEXT NOT NULL, updated_at TEXT,
        PRIMARY KEY (col, id)
      );
      CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS trash (col TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, by TEXT, at INTEGER, PRIMARY KEY (col, id));
      CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, uid TEXT NOT NULL, admin INTEGER DEFAULT 0, exp INTEGER, created INTEGER, seen INTEGER, ua TEXT);
      CREATE TABLE IF NOT EXISTS members (name TEXT PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, active INTEGER DEFAULT 1, created INTEGER,
        role TEXT DEFAULT 'edit', projects TEXT);
      DROP TABLE IF EXISTS fails;
      DROP TABLE IF EXISTS blocked;
      DROP TABLE IF EXISTS admin;
    `);
    for (const c of ["role TEXT DEFAULT 'edit'", "projects TEXT", "disp TEXT", "feats TEXT", "ro TEXT", "grp TEXT", "own TEXT", "dept TEXT", "title TEXT", "seen INTEGER", "ai_hash TEXT", "ai_head TEXT", "ai_ro INTEGER", "ai_at INTEGER", "ai_used INTEGER"]) try { this.sql.exec("ALTER TABLE members ADD COLUMN " + c); } catch {}   // 예전 표에 칸 추가
    // 최고 관리자가 아무도 없으면(새 저장소) 기본 아이디로 하나 만든다. 비밀번호가 없으므로 비상 비밀번호로 들어와서 새 비밀번호를 정한다
    if (![...this.sql.exec("SELECT 1 FROM members WHERE role = 'owner'")].length) this.sql.exec("INSERT INTO members (name, salt, hash, active, created, role) VALUES (?, '', '', 1, 0, 'owner') ON CONFLICT(name) DO UPDATE SET role = 'owner', active = 1", ADMIN_NAME);
    // 권한 묶음(groups): 관리자가 권한(기능 권한 · 프로젝트/팀 · 보기만인 것)을 정해 두고 거기에 사람을 넣는다(members.grp, 한 사람 = 묶음 하나).
    //  회원의 권한 = 묶음 권한 + 자기가 만든 프로젝트·팀(members.own). 계산한 값은 예전처럼 members.projects·ro·feats 에 적어 둔다(syncMember) — access() 는 그대로.
    //  처음 한 번: 사람마다 따로 주던 권한을 같은 권한끼리 묶음("권한 1" …)으로 옮긴다(권한 값은 안 바뀜).
    // 회사 목록(첫 회사 저장소에만 쓰임) + 이 회사 이름(code '@self')
    this.sql.exec("CREATE TABLE IF NOT EXISTS companies (code TEXT PRIMARY KEY, name TEXT, created INTEGER)");
    try { this.sql.exec("ALTER TABLE companies ADD COLUMN off INTEGER"); } catch {}   // 1 = 사용 중지
    this.sql.exec("CREATE TABLE IF NOT EXISTS groups (id TEXT PRIMARY KEY, name TEXT, projects TEXT, ro TEXT, feats TEXT, created INTEGER)");
    try { this.sql.exec("ALTER TABLE groups ADD COLUMN ai TEXT"); } catch {}   // AI 연결: 없음 = 못 씀 | ro = 보기만 | rw = 보기·쓰기·수정
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'groups1'")].length) {
      const allIds = this.sql.exec("SELECT id FROM items WHERE col = 'projects'").toArray().map((r) => r.id), by = {};
      for (const m of this.sql.exec("SELECT name, role, projects, ro FROM members WHERE grp IS NULL ORDER BY created").toArray()) {
        if (m.role === "ops" || m.role === "owner" || m.role === "admin") continue;
        const pj = m.projects ? roOf(m.projects) : allIds, ro = roOf(m.ro).filter((x) => pj.includes(x));
        if (!pj.length) continue;   // 아무 권한도 없던 사람은 묶음 없이 둠
        const sig = JSON.stringify([[...pj].sort(), [...ro].sort()]);
        if (!by[sig]) {
          by[sig] = "g" + Date.now().toString(36) + Object.keys(by).length;
          this.sql.exec("INSERT INTO groups (id, name, projects, ro, created) VALUES (?, ?, ?, ?, ?)", by[sig], "권한 " + Object.keys(by).length, JSON.stringify(pj), JSON.stringify(ro), Date.now() + Object.keys(by).length);
        }
        this.sql.exec("UPDATE members SET grp = ? WHERE name = ?", by[sig], m.name);
      }
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('groups1', '1')");
    }
    // 메모·회의록은 없앤 기능: 저장된 것은 처음 한 번 휴지통으로 옮기고(30일 뒤 비워짐), 업무에 남은 회의록 연결 값(noteId)도 지운다
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'notes0'")].length) ctx.storage.transactionSync(() => {
      this.sql.exec("INSERT OR REPLACE INTO trash (col, id, data, by, at) SELECT col, id, data, '', ? FROM items WHERE col = 'notes'", Date.now());
      this.sql.exec("DELETE FROM items WHERE col = 'notes'");
      this.sql.exec("UPDATE items SET data = json_remove(data, '$.noteId') WHERE col = 'tasks' AND json_type(data, '$.noteId') IS NOT NULL");
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('notes0', '1')");
    });
    // 처음 들어 있는 권한 둘: 프로젝트 기본(프로젝트 모두) · 팀 기본(팀 모두). 한 번만 넣는 보통 권한이라 이름 바꾸기·고치기·지우기 모두 다른 권한과 같다(지우면 다시 생기지 않음).
    //  예전 "기본"은 사람도 내용도 없으면 지우고, 있으면 내용 그대로 둔다(있던 사람의 권한이 넓어지지 않게)
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'groups3'")].length) ctx.storage.transactionSync(() => {
      this.sql.exec("DELETE FROM groups WHERE id = 'team0' AND projects = '[]' AND id NOT IN (SELECT grp FROM members WHERE grp IS NOT NULL)");
      this.sql.exec("INSERT OR IGNORE INTO groups (id, name, projects, ro, created) VALUES ('default', '기본', '[]', '[]', 0)");
      this.sql.exec("UPDATE members SET grp = 'default' WHERE grp IS NULL AND (role IS NULL OR role NOT IN ('ops', 'owner', 'admin'))");
      this.sql.exec("UPDATE groups SET name = '기본' WHERE id = 'default' AND name = '프로젝트 기본'");
      this.sql.exec("DELETE FROM groups WHERE id = 'default' AND projects = '[]' AND id NOT IN (SELECT grp FROM members WHERE grp IS NOT NULL)");
      this.sql.exec("INSERT OR IGNORE INTO groups (id, name, projects, ro, created) VALUES ('projAll', '프로젝트 기본', '[\"*\"]', '[]', -2), ('teamAll', '팀 기본', '[\"*team\"]', '[]', -1)");
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('groups3', '1')");
    });
    // 보고 양식은 이제 처음에 샘플 하나만 보인다: 이미 쓰던 회사가 안 고친 채 보던 예전 기본 목록은 처음 한 번 "전체 보기" 목록으로 남긴다 (새 회사는 샘플부터)
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'forms1'")].length) ctx.storage.transactionSync(() => {
      const st = JSON.parse([...this.sql.exec("SELECT data FROM meta WHERE key = 'settings'")][0]?.data || "null") || {};
      if (!Array.isArray(st.reportForms) && [...this.sql.exec("SELECT 1 FROM items WHERE col = 'projects' LIMIT 1")].length) this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('settings', ?)", JSON.stringify({ ...st, reportForms: OLD_FORMS }));
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('forms1', '1')");
    });
    // 쓰던 회사의 양식은 이미 있던 프로젝트에도 그대로: 예전에는 프로젝트가 전체 보기 목록을 물려받아 보였으므로, 처음 한 번 그 목록을 프로젝트마다 복사한다(그 뒤로는 따로).
    //  샘플부터 시작한 새 회사는 해당 없음. 그새 샘플에 덧붙여 쓴 프로젝트는 쓰던 양식 뒤에 그대로 붙임
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'forms2'")].length) ctx.storage.transactionSync(() => {
      const l = (JSON.parse([...this.sql.exec("SELECT data FROM meta WHERE key = 'settings'")][0]?.data || "null") || {}).reportForms;
      if (Array.isArray(l) && l.length && !l.some((f) => f.id === "sample")) for (const r of this.sql.exec("SELECT id, data FROM items WHERE col = 'projects'").toArray()) {
        const p = JSON.parse(r.data), own = Array.isArray(p.reportForms) ? p.reportForms : null;
        if (p.kind === "team" || (own && !own.some((f) => f.id === "sample"))) continue;   // 이미 자기 양식이 있으면 그대로
        p.reportForms = [...l, ...(own || []).filter((f) => !(f.id === "sample" && f.l === "샘플"))];
        this.sql.exec("UPDATE items SET data = ? WHERE col = 'projects' AND id = ?", JSON.stringify(p), r.id);
      }
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('forms2', '1')");
    });
    // 스크럼 "프로젝트 연결"은 없앤 기능: 연결해 둔 할 일(teamId)은 처음 한 번 팀 할 일로 되돌린다(번호는 화면이 새로 붙임). 팀이 없어졌으면 그 프로젝트 업무로 남음
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'link0'")].length) ctx.storage.transactionSync(() => {
      const teams = new Set(this.sql.exec("SELECT id FROM items WHERE col = 'projects'").toArray().map((r) => r.id));
      this.eachItem((x) => { if (x.teamId) { if (teams.has(x.teamId)) { x.projectId = x.teamId; delete x.code; } delete x.teamId; } return x; });
      this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('link0', '1')");
    });
    // 예전에 이름 글자로 저장한 사람은 처음 한 번 아이디로 옮긴다 (같은 이름이 여럿이거나 계정이 없는 이름은 글자 그대로)
    if (![...this.sql.exec("SELECT 1 FROM meta WHERE key = 'names1'")].length) ctx.storage.transactionSync(() => { this.linkNames(); this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('names1', '1')"); });
    // 아이디(name) = 로그인할 때 쓰는 값, 이름(disp) = 화면에 보이는 값. 이름이 비면 아이디를 그대로 보임
    // 연결 유지용 ping은 객체를 깨우지 않고 자동 응답
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }


  // ── 권한 ──
  //  관리자: 전부. 인원: 기능은 다 쓰되, 보이는 프로젝트만 관리자가 고른 것(projects = [id…])으로 제한.
  //  그 프로젝트와 거기 속한 항목, 프로젝트 없는 항목(공통 메모·일정)을 보내고 그 안에서 고친다.
  //  인원이 새 프로젝트를 만들면 그 사람 목록에 자동으로 들어간다. 다른 사람은 관리자가 체크해 줘야 보인다.
  //  가져오기(전체 바꾸기)만 관리자 또는 전체를 보는 사람만 — 못 보는 프로젝트까지 지워지기 때문.
  //  (role "view" = 보기만, projects null = 전부: 지금 화면에선 안 쓰지만 서버는 지원)
  access(me) {
    if (!me || me.admin) return { key: "*", admin: true, owner: !me || !!me.owner, all: true, edit: true, uid: me?.uid };
    const m = [...this.sql.exec("SELECT role, projects, active, ro FROM members WHERE name = ?", me.uid)][0];
    if (!m || !m.active || m.role === "ops") return { key: "x", all: false, edit: false, set: new Set() };
    const list = m.projects ? JSON.parse(m.projects) : null;
    // ro = 보기 권한 가운데 "보기"만인 프로젝트·팀 (보이기는 하고 고치기는 서버가 막음). 나머지는 "고침"(추가·수정·삭제)
    return { key: m.role + ":" + (m.projects || "*") + ":" + (m.ro || ""), uid: me.uid, all: !list, edit: m.role !== "view", set: new Set(list || []), ro: new Set(roOf(m.ro)) };
  }
  accessOfWs(ws) {
    const sid = this.ctx.getTags(ws)[0];
    if (sid === "local") return this.access(null);
    const me = sid ? this.session(sid) : null;
    if (!me) {   // 로그인이 끝난 연결: 아무것도 못 보게 하고 끊는다 (access(null) 은 관리자라서 넘기면 안 됨)
      try { ws.close(4001, "expired"); } catch (e) {}
      return { key: "x", all: false, edit: false, set: new Set() };
    }
    return this.access(me);
  }
  sees(acc, col, item) {
    if (acc.all) return true;
    if (!item) return false;
    if (col !== "projects" && !item.projectId) return true;   // 프로젝트 없는 항목은 모두에게
    return acc.set.has(col === "projects" ? item.id : item.projectId);
  }
  itemOf(col, id) {
    const r = [...this.sql.exec("SELECT data FROM items WHERE col = ? AND id = ?", col, id)][0];
    return r ? JSON.parse(r.data) : null;
  }
  // 보낸 변경이 이 사람 권한 안인지 (아니면 오류를 던져서 통째로 취소)
  //  돌려주는 값: 이번에 이 사람이 새로 만든 프로젝트 id들 (그 사람 목록에 넣음)
  checkWrite(acc, m) {
    if (m.type === "replace" && !acc.owner) throw new Error("백업 불러오기는 최고 관리자만 할 수 있습니다");
    if (acc.admin) return [];
    if (!acc.edit) throw new Error("보기 전용이라 고칠 수 없습니다");
    if (m.type === "replace") { if (!acc.all) throw new Error("가져오기는 모든 프로젝트를 보는 사람만 할 수 있습니다"); return []; }
    const ops = (m.ops || []).filter((op) => op.t !== "meta");
    // "보기"만인 프로젝트·팀과 거기 속한 항목은 고칠 수 없다 (추가·수정·삭제·다른 곳에서 옮겨 넣기 모두)
    if (acc.ro?.size) {
      const locked = (col, x) => !!x && acc.ro.has(col === "projects" ? x.id : x.projectId);
      for (const op of ops) if (locked(op.col, this.itemOf(op.col, op.id)) || (op.t === "put" && locked(op.col, op.data))) throw new Error("보기 권한만 있어 고칠 수 없습니다");
    }
    if (acc.all) return [];
    // 새 프로젝트 (서버에 아직 없는 것) 는 만든 사람 몫
    const made = ops.filter((op) => op.col === "projects" && op.t === "put" && !this.itemOf("projects", op.id)).map((op) => op.id);
    const mine = { ...acc, set: new Set([...acc.set, ...made]) };
    for (const op of ops) {
      const old = this.itemOf(op.col, op.id);
      if (old && !this.sees(mine, op.col, old)) throw new Error("권한이 없는 프로젝트입니다");
      if (op.t === "put" && !this.sees(mine, op.col, op.data)) throw new Error("권한이 없는 프로젝트입니다");
    }
    return made;
  }
  // 권한 묶음 목록 · 그 사람의 권한을 묶음에서 다시 계산(묶음 권한 + 자기가 만든 것) · 묶음 저장/삭제
  groups() { return this.sql.exec("SELECT id, name, projects, ro, ai FROM groups ORDER BY created").toArray().map((g) => ({ id: g.id, name: g.name || "", ai: g.ai || "", projects: roOf(g.projects), ro: roOf(g.ro) })); }
  // AI 연결을 쓸 수 있나: "" 못 씀 | ro 보기만 | rw 보기·쓰기·수정. 관리자 이상은 rw, 회원은 권한 묶음이 정한 대로
  aiLv(uid) {
    const m = [...this.sql.exec("SELECT role, active, grp FROM members WHERE name = ?", uid || "")][0];
    if (!m || !m.active || m.role === "ops") return "";
    return m.role === "owner" || m.role === "admin" ? "rw" : this.groups().find((g) => g.id === m.grp)?.ai || "";
  }
  syncMember(name, send = true) {
    const m = [...this.sql.exec("SELECT grp, own FROM members WHERE name = ?", name)][0];
    if (!m) return;
    const g = m.grp && this.groups().find((x) => x.id === m.grp), own = roOf(m.own);
    this.sql.exec("UPDATE members SET projects = ?, ro = ? WHERE name = ?", JSON.stringify([...new Set([...(g ? this.spread(g.projects) : []), ...own])]), JSON.stringify(g ? this.spread(g.ro).filter((x) => !own.includes(x)) : []), name);
    if (send) this.resendTo(name);
  }
  // 묶음의 "모두" 펼치기: "*" = 프로젝트 모두, "*team" = 팀 모두 (나중에 만든 것도 — 프로젝트가 바뀔 때마다 syncAll)
  spread(list) {
    if (!list.includes("*") && !list.includes("*team")) return list;
    const all = this.sql.exec("SELECT id, json_extract(data, '$.kind') AS kind FROM items WHERE col = 'projects'").toArray();
    return [...new Set(list.flatMap((x) => (x === "*" || x === "*team" ? all.filter((p) => (p.kind === "team") === (x === "*team")).map((p) => p.id) : [x])))];
  }
  // 프로젝트·팀이 새로 생기거나 지워지거나 구분이 바뀐 뒤: "모두"인 권한의 사람을 다시 맞춘다. 보이는 것이 달라진 사람을 돌려줌(그 창에 다시 보냄)
  syncAll() {
    const star = this.groups().filter((g) => g.projects.some((x) => x[0] === "*")).map((g) => g.id), out = [];
    if (!star.length) return out;
    const sig = (n) => { const m = [...this.sql.exec("SELECT projects, ro FROM members WHERE name = ?", n)][0]; return JSON.stringify([roOf(m.projects).sort(), roOf(m.ro).sort()]); };
    for (const { name } of this.sql.exec("SELECT name, grp FROM members WHERE grp IS NOT NULL").toArray().filter((m) => star.includes(m.grp))) {
      const was = sig(name); this.syncMember(name, false); if (sig(name) !== was) out.push(name);
    }
    return out;
  }
  groupEdit({ act, id, name, projects, ro, ai, people }) {
    const list = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string") : []);
    id = String(id || "");
    const inIt = () => this.sql.exec("SELECT name FROM members WHERE grp = ?", id).toArray().map((r) => r.name);
    if (act === "gdel") {
      if (inIt().length) throw new Error("들어 있는 사람을 먼저 다른 권한으로 옮겨 주세요");   // 사람은 늘 권한 하나를 갖는다(권한 없는 사람은 없음)
      if (this.groups().length <= 1) throw new Error("권한은 하나 이상 있어야 합니다");
      this.sql.exec("DELETE FROM groups WHERE id = ?", id);
      return;
    }
    name = String(name || "").trim().slice(0, 40);
    if (!name) throw new Error("권한 이름을 넣어 주세요");
    const pj = list(projects), rv = list(ro).filter((x) => pj.includes(x));
    if (id && [...this.sql.exec("SELECT 1 FROM groups WHERE id = ?", id)].length) this.sql.exec("UPDATE groups SET name = ?, projects = ?, ro = ? WHERE id = ?", name, JSON.stringify(pj), JSON.stringify(rv), id);
    else { id = "g" + Date.now().toString(36); this.sql.exec("INSERT INTO groups (id, name, projects, ro, created) VALUES (?, ?, ?, ?, ?)", id, name, JSON.stringify(pj), JSON.stringify(rv), Date.now()); }
    if (ai !== undefined) this.sql.exec("UPDATE groups SET ai = ? WHERE id = ?", ["ro", "rw"].includes(ai) ? ai : null, id);
    const was = inIt(), now = [...new Set([...was, ...list(people)])];   // 여기서는 넣기만 한다. 빼는 것 = 다른 권한에 넣는 것
    for (const n of now) this.sql.exec("UPDATE members SET grp = ? WHERE name = ?", id, n);
    new Set([...was, ...now]).forEach((n) => this.syncMember(n));
  }
  // 그 사람 창들에 권한에 맞는 전체 상태를 다시 보냄 (권한을 바꿨을 때)
  resendTo(uid) {
    const sids = new Set(this.sql.exec("SELECT sid FROM sessions WHERE uid = ? AND admin = 0", uid).toArray().map((r) => r.sid));
    for (const ws of this.ctx.getWebSockets()) {
      if (!this.ctx.getTags(ws).some((t) => sids.has(t))) continue;
      try { ws.send(JSON.stringify({ type: "snapshot", state: this.state(this.accessOfWs(ws)) })); } catch {}
    }
  }

  // ── 관리자 계정 (이름·비밀번호를 화면에서 바꾼 경우) ──
  // 내 PC(npm run dev, 로그인 없이 열림)의 창은 첫 최고 관리자로 본다
  localUid() { return [...this.sql.exec("SELECT name FROM members WHERE role = 'owner' AND active = 1 ORDER BY created")][0]?.name || ADMIN_NAME; }
  // 화면에 보이는 이름 (아이디 → 이름, 비면 아이디)
  dispOf(uid) { return [...this.sql.exec("SELECT disp FROM members WHERE name = ?", uid)][0]?.disp || uid; }
  setDisp(uid, v, newId = uid) {
    const d = cleanDisp(v, uid, newId);
    if (!d) throw new Error("이름을 넣어 주세요");
    this.sql.exec("UPDATE members SET disp = ? WHERE name = ?", d, uid);
  }
  // 아이디 → 이름 (운영자 빼고)
  names() { return new Map(this.sql.exec("SELECT name, disp FROM members WHERE role IS NOT 'ops'").toArray().map((m) => [m.name, m.disp || m.name])); }
  // 저장된 항목(휴지통까지)을 하나씩 고쳐 쓴다: fn(항목, 저장된 글) 이 항목을 고침
  eachItem(fn, tables = ["items", "trash"]) {
    for (const t of tables) for (const r of this.sql.exec("SELECT col, id, data FROM " + t).toArray()) {
      const d = JSON.stringify(fn(JSON.parse(r.data), r.data));
      if (d !== r.data) this.sql.exec("UPDATE " + t + " SET data = ? WHERE col = ? AND id = ?", d, r.col, r.id);
    }
  }
  // 글자로 적혀 있던 이름을 아이디로 (only = 새로 생기거나 바뀐 이름 하나, 없으면 전부 — 처음 한 번)
  linkNames(only = null) { const names = this.names(); this.eachItem((x, was) => toIds(x, names, { was, only })); }
  // 어느 계정과도 안 이어진 이름들 (예전 이름·외부 사람·같은 이름이 여럿인 것): 인원 관리에서 사람에게 이어 준다
  loose() {
    const s = new Set(), one = (v) => { v.split(/\s*[,/]\s*/).forEach((n) => n && !n.includes("<@") && s.add(n)); return v; };
    this.eachItem((x) => { eachName({ ...x, pm: "" }, one, (v) => v); return x; }, ["items"]);
    return [...s].sort((a, b) => a.localeCompare(b, "ko"));
  }
  linkTo(uid, old) { const names = this.names(); this.eachItem((x) => toIds(x, names, { only: old, to: uid })); this.broadcast({ type: "snapshot" }); }
  // 이름이 바뀐 뒤: 새 이름으로 적혀 있던 글자도 잇고, 열린 창 모두에 새 이름으로 다시 보낸다
  renamed(uid, was) { const n = this.dispOf(uid); if (n === was) return; this.linkNames(n); this.broadcast({ type: "snapshot" }); }
  // 아이디가 바뀜: 적힌 곳(항목·휴지통·내 전체 주간보고 글)도 새 아이디로
  moveId(a, b) {
    const q = (v) => JSON.stringify(v).slice(1, -1);
    for (const t of ["items", "trash"]) this.sql.exec("UPDATE " + t + " SET data = replace(data, ?, ?) WHERE instr(data, ?) > 0", q("<@" + a + ">"), q("<@" + b + ">"), q("<@" + a + ">"));
    this.sql.exec("UPDATE trash SET by = ? WHERE by = ?", b, a);
    this.sql.exec("UPDATE meta SET data = replace(data, ?, ?) WHERE key = 'settings'", '"' + q("all:" + a + "|"), '"' + q("all:" + b + "|"));
  }
  // 사람을 지움: 적힌 곳은 지금 이름 글자로 남긴다 (나중에 같은 아이디를 만들어도 그 사람 것이 되지 않게)
  freezeId(id) { const names = new Map([[id, this.dispOf(id)]]); this.eachItem((x) => toNames(x, names)); this.sql.exec("UPDATE trash SET by = ? WHERE by = ?", names.get(id), id); }
  // ── 회사 ──
  companyOk(code) { return String(code || "")[0] !== "@" && !![...this.sql.exec("SELECT 1 FROM companies WHERE code = ?", String(code || ""))].length; }
  companyCodes() { return ["", ...this.sql.exec("SELECT code FROM companies WHERE code NOT LIKE '@%' ORDER BY created").toArray().map((r) => r.code)]; }
  // 사용 중지한 회사들. 첫 회사("")의 표시는 '@self' 줄에 있다
  offCodes() { return this.sql.exec("SELECT code FROM companies WHERE off = 1").toArray().map((r) => (r.code === "@self" ? "" : r.code)); }
  isOps(uid) { return !![...this.sql.exec("SELECT 1 FROM members WHERE name = ? AND role = 'ops'", uid)].length; }
  // 이 회사 사람 모두 내보내기. 운영자의 로그인은 그대로 둔다(첫 회사 저장소에 같이 있음, 웹소켓은 안 씀)
  kickAll() {
    this.sql.exec("DELETE FROM sessions WHERE uid NOT IN (SELECT name FROM members WHERE role = 'ops')");
    for (const ws of this.ctx.getWebSockets()) try { ws.send(JSON.stringify({ type: "kicked" })); ws.close(4001, "kicked"); } catch {}
  }
  hasId(id) { return !![...this.sql.exec("SELECT 1 FROM members WHERE name = ?", id)].length; }
  // 다른 회사에서 이미 쓰는 아이디인가 (첫 회사 저장소에서 부름, except = 물어본 회사는 스스로 봄). 운영자 아이디는 어느 회사에서도 못 쓴다
  async idTaken(id, except) {
    if (id === OPS_NAME) return true;
    const got = await Promise.all(this.companyCodes().filter((c) => c !== except).map((c) => (c ? deskOf(this.env, c).hasId(id) : this.hasId(id))));
    return got.includes(true);
  }
  coName() { return [...this.sql.exec("SELECT name FROM companies WHERE code = '@self'")][0]?.name || ""; }
  setCoName(name) { this.sql.exec("INSERT INTO companies (code, name, created) VALUES ('@self', ?, ?) ON CONFLICT(code) DO UPDATE SET name = excluded.name", cleanName(name), Date.now()); }
  // 새 회사 저장소: 이름을 적고 첫 최고 관리자를 만든다(저장소가 처음 열릴 때 생긴 기본 최고 관리자는 지움)
  async seedCompany(name, id, pw, disp) {
    // 아직 등록 안 된 회사에서만 불린다(아무도 로그인한 적 없음): 그 아이디를 최고 관리자로 만들고(있으면 비밀번호·이름을 덮어씀) 나머지 계정은 지운다
    //  — 저장소가 처음 열릴 때 생긴 비밀번호 없는 기본 최고 관리자, 만들다 실패한 예전 시도의 계정이 남지 않게
    this.setCoName(name);
    const salt = newSalt(), hash = await pwHash(pw, salt);
    this.sql.exec("DELETE FROM members WHERE name = ?", id);
    this.sql.exec("INSERT INTO members (name, salt, hash, active, created, role, projects, disp) VALUES (?, ?, ?, 1, ?, 'owner', NULL, ?)", id, salt, hash, Date.now(), cleanDisp(disp, id) || null);
    this.sql.exec("DELETE FROM members WHERE name != ?", id);
    this.sql.exec("DELETE FROM sessions");
  }
  // 운영자 화면에 보일 이 회사: 사람들(접속 상태까지, 권한은 최고 관리자인지 아닌지만 — 관리자·권한 묶음은 그 회사 안의 일) · 저장소 용량(바이트)만. 프로젝트·팀·업무는 안 보냄
  brief() {
    const people = this.users({ owner: true }).users.map(({ id, name, role, active, dept, title, windows, seen }) => ({ id, name, role: role === "owner" ? "owner" : "edit", active, dept, title, windows, seen }));
    return { people, size: this.sql.databaseSize };
  }
  async companies() {
    const none = { people: [] };
    const rows = this.sql.exec("SELECT code, name, created, off FROM companies WHERE code NOT LIKE '@%' ORDER BY created").toArray();
    return [{ code: "", name: this.coName(), off: this.offCodes().includes(""), ...this.brief() },
      ...(await Promise.all(rows.map(async (c) => ({ code: c.code, name: c.name || "", created: c.created, off: !!c.off, ...(await deskOf(this.env, c.code).brief().catch(() => none)) }))))];
  }
  async companyEdit({ act, code, name, id, pw, disp, body }) {
    // 그 회사 사람 넣기·고치기·추방·삭제 (운영자의 인원 관리): 그 회사 최고 관리자가 하는 것과 같은 규칙(memberEdit)
    if (act === "member") {
      code = cleanCo(code);
      if (code && !this.companyOk(code)) throw new Error("없는 회사입니다");
      await (code ? deskOf(this.env, code) : this).memberEdit(body || {}, { owner: true, co: code, outer: true });
      return;
    }
    // 회사 사용 중지·다시 사용: 중지하면 그 회사 사람은 로그인할 수 없고 열린 창도 끊긴다(데이터는 그대로). 첫 회사도 똑같다(운영자는 계속 들어온다)
    if (act === "off" || act === "on") {
      code = cleanCo(code);
      if (code && !this.companyOk(code)) throw new Error("없는 회사입니다");
      if (!code) this.setCoName(this.coName());   // '@self' 줄이 없으면 만든다
      this.sql.exec("UPDATE companies SET off = ? WHERE code = ?", act === "off" ? 1 : 0, code || "@self");
      if (act === "off") await (code ? deskOf(this.env, code) : this).kickAll();
      return;
    }
    name = cleanName(name);
    if (!name) throw new Error("회사 이름을 넣어 주세요");
    if (act === "name") {
      const first = !String(code || "").trim();
      code = cleanCo(code);
      if (first) { this.setCoName(name); return; }
      if (!this.companyOk(code)) throw new Error("없는 회사입니다");
      this.sql.exec("UPDATE companies SET name = ? WHERE code = ?", name, code);
      await this.env.DESK.get(this.env.DESK.idFromName("co:" + code)).setCoName(name);
      return;
    }
    if (act !== "add") throw new Error("알 수 없는 요청입니다");
    code = "c" + Date.now().toString(36) + crypto.randomUUID().slice(0, 4);   // 회사 코드는 안에서만 쓰는 값이라 저절로 정한다
    id = cleanId(id);
    checkId(id);
    if (String(pw || "").length < 4) throw new Error("비밀번호는 4자 이상으로 해 주세요");
    if (await this.idTaken(id)) throw new Error("이미 있는 아이디입니다");
    // 목록에 먼저 넣고 저장소를 채운다. 채우다 실패하면 넣은 줄을 뺀다
    this.sql.exec("INSERT INTO companies (code, name, created) VALUES (?, ?, ?)", code, name, Date.now());
    try { await this.env.DESK.get(this.env.DESK.idFromName("co:" + code)).seedCompany(name, id, String(pw), disp || id); }
    catch (e) { this.sql.exec("DELETE FROM companies WHERE code = ?", code); throw new Error("회사를 만들지 못했습니다. 다시 해 주세요"); }
  }

  // 비상 비밀번호로 들어올 수 있는 아이디: 최고 관리자 · 운영자
  isOwner(uid) { return !![...this.sql.exec("SELECT 1 FROM members WHERE name = ? AND role IN ('owner', 'ops') AND active = 1", uid)].length; }
  // 운영자(ops): 회사와 그 사람들만 관리하는 계정. 어느 회사 사람도 아니다 — 프로젝트·팀·휴지통이 없고 /api/me 와 /api/companies 만 쓴다(fetch 에서 막음).
  //  인원 목록·권한·접속 목록에도 안 보인다. 계정은 첫 회사 저장소의 members 표에(role 'ops', 여러 명 — 운영자끼리 넣고 뺌 opsEdit).
  //  처음 한 번(첫 회사로 누가 로그인할 때): 첫 운영자 계정(OPS_NAME)을 만든다 — 최고 관리자는 그대로 최고 관리자.
  //  비밀번호 없이 만들어지므로 처음에는 비상 비밀번호로 들어와 설정에서 비밀번호를 정한다. 표시는 companies 표의 '@ops' 줄(백업 불러오기로 지워지지 않는 곳)
  opsInit() {
    if ([...this.sql.exec("SELECT 1 FROM companies WHERE code = '@ops'")].length) return;
    if ([...this.sql.exec("SELECT 1 FROM members WHERE name = ?", OPS_NAME)].length) this.sql.exec("UPDATE members SET role = 'ops', active = 1, grp = NULL WHERE name = ?", OPS_NAME);
    else this.sql.exec("INSERT INTO members (name, salt, hash, active, created, role, projects, disp) VALUES (?, '', '', 1, ?, 'ops', NULL, '운영자')", OPS_NAME, Date.now());
    this.sql.exec("INSERT INTO companies (code, name, created) VALUES ('@ops', '', ?)", Date.now());
  }

  opsList(uid) { return this.sql.exec("SELECT name, disp, active, seen FROM members WHERE role = 'ops' ORDER BY created").toArray().map((m) => ({ id: m.name, name: m.disp || m.name, active: !!m.active, fixed: m.name === OPS_NAME, seen: m.seen || 0, me: m.name === uid })); }
  // 운영자 추가·고치기·추방·삭제 (운영자만). 나 자신은 여기로 못 고친다(이름·비밀번호는 /api/me 로) → 그래서 운영자는 늘 한 명 이상 남는다
  async opsEdit({ act, name, newName, pw, disp }, uid) {
    name = cleanId(name);
    const checkPw = () => { if (String(pw || "").length < 4) throw new Error("비밀번호는 4자 이상으로 해 주세요"); };
    if (act === "add") {
      checkId(name); checkPw();
      if (await this.idTaken(name)) throw new Error("이미 있는 아이디입니다");
      const salt = newSalt(), hash = await pwHash(pw, salt);
      this.sql.exec("INSERT INTO members (name, salt, hash, active, created, role, projects, disp) VALUES (?, ?, ?, 1, ?, 'ops', NULL, ?)", name, salt, hash, Date.now(), cleanDisp(disp, name) || null);
      return;
    }
    if (![...this.sql.exec("SELECT 1 FROM members WHERE name = ? AND role = 'ops'", name)].length) throw new Error("없는 아이디입니다");
    if (name === uid) throw new Error("내 계정은 지우거나 막을 수 없습니다");
    // 처음 운영자 계정은 누구도 지우거나 막거나 아이디를 바꿀 수 없다
    if (name === OPS_NAME && (act === "del" || act === "off" || (act === "edit" && cleanId(newName ?? name) !== name))) throw new Error("처음 운영자 계정은 지우거나 바꿀 수 없습니다");
    if (act === "edit") {
      const nn = cleanId(newName ?? name);
      if (pw) checkPw();
      if (nn !== name) { checkId(nn); if (await this.idTaken(nn)) throw new Error("이미 있는 아이디입니다"); }
      if (disp !== undefined) this.setDisp(name, disp, nn);
      if (pw) {
        const salt = newSalt();
        this.sql.exec("UPDATE members SET salt = ?, hash = ? WHERE name = ?", salt, await pwHash(pw, salt), name);
        this.endSessionsOf(name, false);
      }
      if (nn !== name) { this.sql.exec("UPDATE members SET name = ? WHERE name = ?", nn, name); this.sql.exec("UPDATE sessions SET uid = ? WHERE uid = ?", nn, name); }
      return;
    }
    if (act === "off") { this.sql.exec("UPDATE members SET active = 0 WHERE name = ?", name); this.endSessionsOf(name, true); return; }
    if (act === "on") { this.sql.exec("UPDATE members SET active = 1 WHERE name = ?", name); return; }
    if (act === "del") { this.sql.exec("DELETE FROM members WHERE name = ?", name); this.endSessionsOf(name, true); return; }
    throw new Error("알 수 없는 요청입니다");
  }

  // ── 인원 ──
  // 로그인 확인: "ok" | "off"(막힘) | ""(없거나 틀림)
  async memberCheck(name, pw, main) {
    if (main) this.opsInit();
    const m = [...this.sql.exec("SELECT salt, hash, active FROM members WHERE name = ?", name)][0];
    if (!m || !sameText(await pwHash(pw, m.salt), m.hash)) return "";
    return m.active ? "ok" : "off";
  }
  endSessionsOf(uid, kicked) {
    const sids = new Set(this.sql.exec("SELECT sid FROM sessions WHERE uid = ?", uid).toArray().map((r) => r.sid));
    this.sql.exec("DELETE FROM sessions WHERE uid = ?", uid);
    const gone = this.ctx.getWebSockets().filter((ws) => this.ctx.getTags(ws).some((t) => sids.has(t)));
    for (const ws of gone) try { if (kicked) ws.send(JSON.stringify({ type: "kicked" })); ws.close(4001, "kicked"); } catch {}
    if (gone.length) this.sendPresence(gone);
  }
  // 관리자 화면에서 바꾸기. 틀리면 오류 문구를 던짐
  // 인원 고치기. 규칙은 역할로만: 최고 관리자는 모두, 관리자는 나보다 낮은 역할(회원)만 고치고 같은 역할 이상은 보기만.
  //  역할 바꾸기·관리자 이상 만들기는 최고 관리자만. 최고 관리자는 늘 한 명 이상(마지막 한 명은 내리거나 막거나 지울 수 없음)
  async memberEdit({ act, name, newName, pw, role, disp, grp, dept, title, old }, me = {}) {
    // 소속·직급: 보여 주기만 하는 글(권한과 상관없음). 본인이 설정에서 적고, 관리자는 인원 관리에서도 적는다
    const setJob = (n) => { if (dept !== undefined) this.sql.exec("UPDATE members SET dept = ? WHERE name = ?", cleanName(dept) || null, n); if (title !== undefined) this.sql.exec("UPDATE members SET title = ? WHERE name = ?", cleanName(title) || null, n); };
    name = cleanId(name);
    const m = [...this.sql.exec("SELECT name, role, active FROM members WHERE name = ?", name)][0];
    const owner = me.sid === "local" || !!me.owner;
    const rank = (r) => (r === "owner" ? 3 : r === "admin" ? 2 : 1);
    const self = name === me.uid;
    // 아이디는 모든 회사를 통틀어 하나 (로그인할 때 아이디로 회사를 찾으므로)
    const checkFree = async (n) => { if (await (me.co ? deskOf(this.env, "") : this).idTaken(n, me.co || "")) throw new Error("이미 있는 아이디입니다"); };
    const checkName = (n) => { if (!n) throw new Error("아이디를 넣어 주세요"); };
    const checkPw = (p) => { if (String(p || "").length < 4) throw new Error("비밀번호는 4자 이상으로 해 주세요"); };
    const roleV = role === "owner" ? "owner" : role === "admin" ? "admin" : role === "view" ? "view" : "edit";
    const admin = rank(act === "edit" && role === undefined ? m?.role : roleV) >= 2;
    const grpV = admin ? null : grp && [...this.sql.exec("SELECT 1 FROM groups WHERE id = ?", String(grp))].length ? String(grp) : this.groups()[0]?.id || null;   // 권한 묶음 (관리자 이상은 없음, 안 고르면(운영자가 추가·내림) 목록의 첫 권한)
    if (act === "add") {
      checkId(name); checkPw(pw);
      if (rank(roleV) >= 2 && !owner) throw new Error("관리자는 최고 관리자만 만들 수 있습니다");
      if (m) throw new Error("이미 있는 아이디입니다");
      await checkFree(name);
      const salt = newSalt();
      this.sql.exec("INSERT INTO members (name, salt, hash, active, created, role, projects, disp) VALUES (?, ?, ?, 1, ?, ?, ?, ?)", name, salt, await pwHash(pw, salt), Date.now(), roleV, "[]", cleanDisp(disp, name) || null);
      this.sql.exec("UPDATE members SET grp = ? WHERE name = ?", grpV, name);
      setJob(name);
      this.syncMember(name);
      this.linkNames(this.dispOf(name));   // 계정이 생기기 전에 이름으로 적어 둔 담당도 이 사람으로
      return;
    }
    if (!m || m.role === "ops") throw new Error("없는 아이디입니다");   // 운영자 계정은 인원 관리에서 다루지 않는다
    if (!self && !owner && rank(m.role) >= 2) throw new Error("같은 역할 이상은 고칠 수 없습니다");
    const roleChange = act === "edit" && role !== undefined && roleV !== (m.role || "edit");
    if (roleChange && !owner) throw new Error("역할은 최고 관리자만 바꿉니다");
    const gone = roleChange || act === "off" || act === "del";
    if (m.role === "owner" && gone
      && [...this.sql.exec("SELECT COUNT(*) AS n FROM members WHERE role = 'owner' AND active = 1")][0].n <= 1) throw new Error("최고 관리자는 한 명 이상 있어야 합니다");
    if (act === "edit") {
      const nn = cleanId(newName ?? name), was = this.dispOf(name);
      if (nn !== name) checkId(nn); else checkName(nn);
      if (nn !== name && [...this.sql.exec("SELECT 1 FROM members WHERE name = ?", nn)].length) throw new Error("이미 있는 아이디입니다");
      if (nn !== name) await checkFree(nn);
      if (roleChange) this.sql.exec("UPDATE members SET role = ? WHERE name = ?", roleV, name);
      if (grp !== undefined || roleChange) { this.sql.exec("UPDATE members SET grp = ? WHERE name = ?", grpV, name); this.syncMember(name); }
      if (disp !== undefined) this.setDisp(name, disp, nn);
      setJob(name);
      if (pw) {
        checkPw(pw);
        const salt = newSalt();
        this.sql.exec("UPDATE members SET salt = ?, hash = ? WHERE name = ?", salt, await pwHash(pw, salt), name);
        this.endSessionsOf(name, false);   // 예전 비밀번호로 열린 창은 끊음
      }
      if (nn !== name) {
        this.sql.exec("UPDATE members SET name = ? WHERE name = ?", nn, name);
        this.sql.exec("UPDATE sessions SET uid = ? WHERE uid = ?", nn, name);
        this.moveId(name, nn);
      }
      this.renamed(nn, was);
      if (old && !me.outer && this.loose().includes(String(old))) this.linkTo(nn, String(old));   // 예전 이름 연결
      this.resendTo(nn);
      return;
    }
    if ((act === "off" || act === "del") && name === me.uid) throw new Error("나 자신은 막거나 지울 수 없습니다");
    if (act === "off") { this.sql.exec("UPDATE members SET active = 0 WHERE name = ?", name); this.endSessionsOf(name, true); return; }
    if (act === "on") { this.sql.exec("UPDATE members SET active = 1 WHERE name = ?", name); return; }
    if (act === "del") { this.freezeId(name); this.sql.exec("DELETE FROM members WHERE name = ?", name); this.endSessionsOf(name, true); return; }
    throw new Error("알 수 없는 요청");
  }

  // ── 세션 (누가 들어와 있는지) ──
  sessionStart(sid, uid, admin, exp, ua) {
    const t = Date.now();
    this.sql.exec("DELETE FROM sessions WHERE exp < ?", t);
    this.sql.exec("INSERT INTO sessions (sid, uid, admin, exp, created, seen, ua) VALUES (?, ?, ?, ?, ?, ?, ?)", sid, uid, admin ? 1 : 0, exp, t, t, ua.slice(0, 200));
    this.sql.exec("UPDATE members SET seen = ? WHERE name = ?", t, uid);   // 마지막 접속 (로그아웃해도 남음)
  }
  session(sid) {
    const r = [...this.sql.exec("SELECT sid, uid, admin, exp, seen FROM sessions WHERE sid = ?", sid)][0];
    if (!r || r.exp < Date.now()) return null;
    if (Date.now() - r.seen > 60000) { this.sql.exec("UPDATE sessions SET seen = ? WHERE sid = ?", Date.now(), sid); this.sql.exec("UPDATE members SET seen = ? WHERE name = ?", Date.now(), r.uid); }
    // 권한은 그때그때 역할로 (역할을 바꾸면 다음 요청부터 바로)
    const m = [...this.sql.exec("SELECT role, active FROM members WHERE name = ?", r.uid)][0];
    const role = m && m.active ? m.role : "";
    return { sid: r.sid, uid: r.uid, admin: role === "admin" || role === "owner", owner: role === "owner", ops: role === "ops" };
  }
  sessionEnd(sid) {
    this.sql.exec("DELETE FROM sessions WHERE sid = ?", sid);
    const gone = this.ctx.getWebSockets().filter((ws) => this.ctx.getTags(ws).includes(sid));
    for (const ws of gone) try { ws.close(4001, "logout"); } catch {}
    this.sendPresence(gone);
  }
  // 인원 목록 + 접속 상태 (windows = 지금 열려 있는 창 수). 맨 위는 관리자
  // 소식이 끊긴 창은 닫고 빼고, 살아 있는 창만 돌려줌
  liveSockets(skip) {
    const sk = skipOf(skip), now = Date.now();
    return this.ctx.getWebSockets().filter((ws) => {
      if (sk.has(ws)) return false;
      const last = Math.max(this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() || 0, ws.deserializeAttachment()?.at || 0);
      if (now - last < STALE_MS) return true;
      try { ws.close(1001, "stale"); } catch {}
      return false;
    });
  }
  // 최고 관리자는 최고 관리자에게만 최고 관리자로 보이고, 다른 사람에게는 관리자로 보냄
  users(me, skip) {
    const online = {};
    for (const ws of this.liveSockets(skip)) for (const t of this.ctx.getTags(ws)) online[t] = (online[t] || 0) + 1;
    const top = me.sid === "local" || !!me.owner;
    const by = {};
    for (const m of this.sql.exec("SELECT name, active, role, projects, disp, ro, grp, dept, title, seen FROM members WHERE role IS NOT 'ops' ORDER BY created").toArray()) {
      const role = m.role === "owner" && !top ? "admin" : m.role || "edit";
      by[m.name] = { id: m.name, name: m.disp || m.name, admin: role === "admin" || role === "owner", active: !!m.active, role, projects: m.projects ? JSON.parse(m.projects) : null, ro: roOf(m.ro), grp: m.grp || "", dept: m.dept || "", title: m.title || "", windows: 0, seen: m.seen || 0, me: false };
    }
    for (const r of this.sql.exec("SELECT sid, uid, seen FROM sessions WHERE exp > ?", Date.now()).toArray()) {
      const u = by[r.uid];
      if (!u) continue;
      u.windows += online[r.sid] || 0; u.seen = Math.max(u.seen, r.seen);
      if (r.sid === me.sid) u.me = true;
    }
    if (me.sid === "local" && by[me.uid]) { by[me.uid].windows += online.local || 0; by[me.uid].seen = Date.now(); by[me.uid].me = true; }
    return { users: Object.values(by), groups: this.groups() };
  }
  // 지금 들어와 있는 사람 (상단바 초록 점): 창이 하나라도 열린 사람의 아이디·이름. 누가 들어오거나 나가면 모든 창에 보냄
  sendPresence(skip) {
    const users = this.users({ sid: "" }, skip).users;
    const live = this.liveSockets(skip);
    const local = users.find((u) => u.id === this.localUid());   // 내 PC(npm run dev)의 창
    if (local && live.some((ws) => this.ctx.getTags(ws).includes("local"))) local.windows++;
    const msg = JSON.stringify({ type: "presence", users: users.filter((u) => u.windows > 0).map((u) => ({ id: u.id, name: u.name })) });
    for (const ws of live) try { ws.send(msg); } catch {}
  }

  async fetch(request) {
    const url = new URL(request.url);
    let me = {};
    try { me = JSON.parse(decodeURIComponent(request.headers.get("X-PD-Session") || "") || "{}"); } catch {}
    if (me.sid === "local") me = { ...me, uid: this.localUid(), admin: true, owner: true };   // 내 PC: 최고 관리자
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

    // 운영자는 회사 관리와 자기 계정(이름·비밀번호)만: 데이터·인원·휴지통 길은 모두 막는다
    if (me.ops && url.pathname !== "/api/me" && url.pathname !== "/api/companies") return json({ error: "운영자는 회사 관리만 합니다" }, 403);

    // 나: 아이디·이름·관리자 여부. POST { name } 이면 내 이름만 바꿈 (아이디·로그인은 그대로)
    if (url.pathname === "/api/me") {
      const uid = me.uid || "";
      if (request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        try {
          // 내 비밀번호 바꾸기(설정 화면): 지금 비밀번호가 맞아야 바뀐다. 내 다른 창(다른 브라우저)의 로그인은 끊고 이 창은 그대로
          if (b.newPw !== undefined) {
            // 비상 비밀번호로 들어온 최고 관리자·운영자는 지금 비밀번호 칸에 비상 비밀번호를 넣는다 (새로 생긴 운영자 계정은 비밀번호가 비어 있음)
            const cur = String(b.pw || ""), okPw = uid && ((await this.memberCheck(uid, cur)) !== "" || (this.isOwner(uid) && (await samePw(cur, this.env.ADMIN_PASSWORD))));
            if (!okPw) throw new Error("지금 비밀번호가 맞지 않습니다");
            const pw = String(b.newPw || "");
            if (pw.length < 4) throw new Error("비밀번호는 4자 이상으로 해 주세요");
            const salt = newSalt();
            this.sql.exec("UPDATE members SET salt = ?, hash = ? WHERE name = ?", salt, await pwHash(pw, salt), uid);
            this.sql.exec("DELETE FROM sessions WHERE uid = ? AND sid != ?", uid, String(me.sid || ""));
          } else {
            // 내 정보(설정 화면의 수정 → 저장): 보낸 것만 바꾼다. 소속·직급은 보여 주기만 하는 글(비워도 됨)
            for (const k of ["dept", "title"]) if (b[k] !== undefined) this.sql.exec("UPDATE members SET " + k + " = ? WHERE name = ?", cleanName(b[k]) || null, uid);
            if (b.name !== undefined) { const was = this.dispOf(uid); this.setDisp(uid, b.name); if (!me.ops) this.renamed(uid, was); }
          }
        } catch (e) { return json({ error: e.message }, 400); }
      }
      const job = (uid && [...this.sql.exec("SELECT dept, title FROM members WHERE name = ?", uid)][0]) || {};
      return json({ id: uid, name: uid ? this.dispOf(uid) : "", dept: job.dept || "", title: job.title || "", co: me.co || "", coName: me.ops ? "" : this.coName(), ops: !me.co && !!me.ops, admin: !!me.admin, owner: !!me.owner, ai: this.aiLv(uid), ro: me.admin ? [] : [...(this.access(me).ro || [])] });
    }

    // 내 AI 연결 키: AI 연결을 쓸 수 있는 사람만(aiLv). 만들기 { act: "make", ro } → 키는 이때 한 번만 보냄(서버에는 해시만), 끊기 { act: "off" }
    if (url.pathname === "/api/ai") {
      const lv = this.aiLv(me.uid);
      if (!lv) return json({ error: "AI 연결 권한이 없습니다" }, 403);
      let key;
      if (request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        if (b.act === "make") {
          key = `pdk_${me.co || "main"}_${b64(crypto.getRandomValues(new Uint8Array(32)))}`;
          this.sql.exec("UPDATE members SET ai_hash = ?, ai_head = ?, ai_ro = ?, ai_at = ?, ai_used = NULL WHERE name = ?", await sha(key), key.slice(key.indexOf("_", 4) + 1).slice(0, 4), b.ro === false && lv === "rw" ? 0 : 1, Date.now(), me.uid);
        } else if (b.act === "off") this.sql.exec("UPDATE members SET ai_hash = NULL, ai_head = NULL, ai_ro = NULL, ai_used = NULL WHERE name = ?", me.uid);
        else return json({ error: "알 수 없는 요청" }, 400);
      }
      const r = [...this.sql.exec("SELECT ai_hash, ai_head, ai_ro, ai_at, ai_used FROM members WHERE name = ?", me.uid)][0];
      return json({ on: !!r?.ai_hash, head: r?.ai_head || "", ro: !!r?.ai_ro || lv === "ro", at: r?.ai_at || 0, used: r?.ai_used || 0, ...(key ? { key } : {}) });
    }

    // 회사 관리: 운영자만 (회사 목록 · 회사 추가 · 이름 바꾸기). 다른 회사에서는 없는 길
    if (url.pathname === "/api/companies") {
      if (me.co || !me.ops) return json({ error: "운영자만 할 수 있습니다" }, 403);
      if (request.method === "POST") {
        try { const b = await request.json().catch(() => ({})); if (b.act === "ops") await this.opsEdit(b.body || {}, me.uid); else await this.companyEdit(b); } catch (e) { return json({ error: e.message }, 400); }
      }
      return json({ items: await this.companies(), ops: this.opsList(me.uid) });
    }

    // 관리자만: 인원 목록 · 추가 · 수정 · 막기/풀기 · 삭제
    if (url.pathname === "/api/users") {
      if (!me.admin) return json({ error: "관리자만 할 수 있습니다" }, 403);
      if (request.method === "POST") {
        const body = await request.json().catch(() => ({}));
        try { if (body.act === "gput" || body.act === "gdel") this.groupEdit(body); else await this.memberEdit(body, me); } catch (e) { return json({ error: e.message }, 400); }
      }
      return json({ ...this.users(me), ...(request.method === "POST" || url.searchParams.has("loose") ? { loose: this.loose() } : {}) });   // 5초마다 다시 받는 목록에는 안 넣음 (항목을 다 읽으므로)
    }

    // 누구나: 담당으로 고를 우리 회사 사람 (이름·소속·직급만, 추방한 사람은 빼고)
    //  POST { old, to } (관리자): 계정과 안 이어진 이름을 그 사람(아이디) 것으로
    if (url.pathname === "/api/people") {
      if (request.method === "POST") {
        if (!me.admin) return json({ error: "관리자만 할 수 있습니다" }, 403);
        const b = await request.json().catch(() => ({})), old = String(b.old || ""), to = String(b.to || "");
        if (!this.names().has(to)) return json({ error: "없는 사람입니다" }, 400);
        if (!this.loose().includes(old)) return json({ error: "이미 이어진 이름입니다" }, 400);
        this.linkTo(to, old);
      }
      return json({ people: this.sql.exec("SELECT name, disp, dept, title FROM members WHERE role IS NOT 'ops' AND active = 1").toArray().map((m) => ({ ...(me.admin ? { id: m.name } : {}), name: m.disp || m.name, dept: m.dept || "", title: m.title || "" })).sort((a, b) => a.name.localeCompare(b.name, "ko")) });
    }

    // 관리자만: 휴지통 (지운 항목 목록 · 완전 삭제 · 비우기). 되살리기는 화면이 그 항목을 다시 저장하면 여기서 빠진다
    if (url.pathname === "/api/trash") {
      if (!me.admin) return json({ error: "관리자만 할 수 있습니다" }, 403);
      if (request.method === "POST") {
        const b = await request.json().catch(() => ({}));
        // 완전 삭제(하나·전부 비우기)는 최고 관리자만 — 관리자는 보고 되살리기만 (지운 것을 휴지통에서 되살릴 수 있다는 안전장치를 관리자가 없애지 못하게)
        if ((b.act === "empty" || b.act === "purge") && !(me.sid === "local" || me.owner)) return json({ error: "완전 삭제는 최고 관리자만 할 수 있습니다" }, 403);
        if (b.act === "empty") this.sql.exec("DELETE FROM trash");
        if (b.act === "purge") this.sql.exec("DELETE FROM trash WHERE col = ? AND id = ?", String(b.col || ""), String(b.id || ""));
      }
      this.sql.exec("DELETE FROM trash WHERE at < ?", Date.now() - TRASH_DAYS * 86400000);
      const names = this.names();
      return json({ days: TRASH_DAYS, items: this.sql.exec("SELECT col, id, data, by, at FROM trash ORDER BY at DESC").toArray().map((r) => ({ col: r.col, id: r.id, by: names.get(r.by) || r.by, at: r.at, data: toNames(JSON.parse(r.data), names) })) });
    }

    if (url.pathname === "/api/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, me.sid ? [me.sid] : []);   // Hibernation: 쉬는 동안은 사용량 없음 · 태그 = 세션 번호
      server.serializeAttachment({ at: Date.now() });              // 연 시각 (첫 ping 전까지 살아 있는 창으로 셈)
      server.send(JSON.stringify({ type: "snapshot", state: this.state(this.access(me.sid === "local" ? null : me)) }));
      this.sendPresence();
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/api/export") {
      const body = JSON.stringify({ exportedAt: now(), ...this.state(this.access(me.sid === "local" ? null : me)) });
      return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }

    return new Response("Not found", { status: 404 });
  }

  // 설정(settings)은 모두 같이 쓰지만 두 가지는 권한을 따른다:
  //  - 주간보고 글(reportTexts, 열쇠 "범위|주 끝 날짜"): 일부 프로젝트만 보는 사람에게는 그 프로젝트 것만 보낸다.
  //    그 사람의 "전체"(= 자기가 보는 프로젝트들) 글은 서버에 "all:아이디|날짜"로 따로 둔다 (남의 전체 글과 안 섞임).
  //  - 업무 흐름 단계(flowSteps): 관리자만 바꾼다.
  viewSettings(acc, st) {
    if (acc.all || !st || !st.reportTexts) return st;
    const rt = {}, mine = "all:" + acc.uid;
    for (const [k, v] of Object.entries(st.reportTexts)) {
      const i = k.lastIndexOf("|"), sc = k.slice(0, i), d = k.slice(i + 1);
      if (sc === mine) rt["all|" + d] = v; else if (acc.set.has(sc)) rt[k] = v;
    }
    return { ...st, reportTexts: rt };
  }
  // 받은 설정을 저장할 모양으로: 못 바꾸는 값은 지금 값 그대로, 안 보이는 주간보고 글은 남긴다
  mergeSettings(acc, data) {
    if (acc.admin || !data || typeof data !== "object") return data;
    const row = [...this.sql.exec("SELECT data FROM meta WHERE key = 'settings'")][0], cur = (row && JSON.parse(row.data)) || {};
    const out = { ...data };
    if ("flowSteps" in cur) out.flowSteps = cur.flowSteps; else delete out.flowSteps;
    if (!acc.all) {
      const rt = {}, mine = "all:" + acc.uid;
      const scOf = (k) => k.slice(0, k.lastIndexOf("|"));
      for (const [k, v] of Object.entries(cur.reportTexts || {})) { const sc = scOf(k); if (sc !== mine && !acc.set.has(sc)) rt[k] = v; }
      for (const [k, v] of Object.entries(data.reportTexts || {})) { const sc = scOf(k); if (sc === "all") rt[mine + k.slice(k.lastIndexOf("|"))] = v; else if (acc.set.has(sc)) rt[k] = v; }
      out.reportTexts = rt;
    }
    return out;
  }

  // 전체 상태: 화면에서 쓰는 모양 그대로 (배열 + 설정)
  state(acc = { all: true }) {
    const s = {}, ords = {}, names = this.names();
    for (const r of this.sql.exec("SELECT key, data FROM meta WHERE key != 'auth'").toArray()) s[r.key] = JSON.parse(r.data);
    if (s.settings) s.settings = this.viewSettings(acc, s.settings);
    for (const c of COLS) { s[c] = []; ords[c] = []; }
    for (const r of this.sql.exec("SELECT col, ord, data FROM items ORDER BY col, ord").toArray()) {
      if (!s[r.col]) continue;
      const x = JSON.parse(r.data);
      if (!this.sees(acc, r.col, x)) continue;   // 권한 밖 프로젝트 항목은 안 보냄
      s[r.col].push(toNames(x, names)); ords[r.col].push(r.ord);
    }
    return { ...s, _ords: ords };   // 순서 값: 화면이 다음 변경의 순서를 정할 때 씀
  }

  // AI 연결 한 번: 키가 맞고 그 사람이 지금도 AI 연결을 쓸 수 있을 때만 (아니면 null → 401). 보이는 것·고칠 수 있는 것은 그 사람의 권한 그대로(access · checkWrite)
  ai(hash, msg) {
    const m = [...this.sql.exec("SELECT name, role, ai_ro FROM members WHERE ai_hash = ?", String(hash || "-"))][0], lv = m && this.aiLv(m.name);
    if (!lv) return null;
    this.sql.exec("UPDATE members SET ai_used = ? WHERE name = ?", Date.now(), m.name);
    return aiHandle(this, { uid: m.name, name: this.dispOf(m.name), admin: m.role !== "edit" && m.role !== "view", owner: m.role === "owner", ro: !!m.ai_ro || lv === "ro" }, msg);
  }

  // 변경 저장: 권한 검사 → 한꺼번에 저장 → 다른 창에 알림. 화면(ws = 보낸 창)과 AI 연결(ws 없음)이 같이 쓴다. 안 되면 오류를 던짐
  save(acc, m, ws) {
    const made = this.checkWrite(acc, m);
    let moved = [];
    // 한 번에 온 변경은 전부 저장되거나 전부 안 되거나
    this.ctx.storage.transactionSync(() => {
      if (m.type === "replace") this.replace(m.state || {});
      else { const names = this.names(); for (const op of m.ops || []) {
        if (op.t === "meta" && op.key === "settings") op.data = this.mergeSettings(acc, op.data);
        this.apply(op, acc.uid || this.localUid(), names);
      } }
      if (made.length) {   // 만든 사람에게 권한이 붙는다: 묶음과 별개로 그 사람 것(own)
        this.sql.exec("UPDATE members SET projects = ? WHERE name = ?", JSON.stringify([...acc.set, ...made]), acc.uid);
        const own = roOf([...this.sql.exec("SELECT own FROM members WHERE name = ?", acc.uid)][0]?.own);
        this.sql.exec("UPDATE members SET own = ? WHERE name = ?", JSON.stringify([...new Set([...own, ...made])]), acc.uid);
      }
      if (m.type === "replace" || (m.ops || []).some((op) => op.col === "projects")) moved = this.syncAll();
    });
    if (ws) ws.send(JSON.stringify({ type: "ack", reqId: m.reqId }));
    // 다른 창에는 바뀐 것만 (통째로 바꾼 경우는 전체)
    if (m.type === "replace") this.broadcast({ type: "snapshot" }, ws);
    else this.broadcast({ type: "ops", ops: m.ops }, ws);
    moved.forEach((n) => this.resendTo(n));
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.type !== "ops" && m.type !== "replace") return;
    const acc = this.accessOfWs(ws);
    try {
      this.save(acc, m, ws);
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", reqId: m.reqId, message: e.message }));
      ws.send(JSON.stringify({ type: "snapshot", state: this.state(acc) }));
    }
  }

  // op: { t: "put", col, id, ord, data } | { t: "del", col, id } | { t: "meta", key, data }
  apply(op, by = "", names = this.names()) {
    if (op.t === "meta") {
      if (!META.includes(op.key)) throw new Error("알 수 없는 설정: " + op.key);
      this.sql.exec("INSERT INTO meta(key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data=excluded.data", op.key, JSON.stringify(op.data ?? null));
      return;
    }
    if (!COLS.includes(op.col)) throw new Error("알 수 없는 종류: " + op.col);
    if (typeof op.id !== "string" || !op.id) throw new Error("id 없음");
    if (op.t === "del") {
      // 지운 항목은 휴지통에 남긴다 (누가·언제). 예전 일정(events)은 업무로 합쳐지며 사라지는 것이라 뺀다
      const old = [...this.sql.exec("SELECT data FROM items WHERE col=? AND id=?", op.col, op.id)][0];
      if (old && op.col !== "events") this.sql.exec("INSERT OR REPLACE INTO trash(col, id, data, by, at) VALUES (?, ?, ?, ?, ?)", op.col, op.id, old.data, by, Date.now());
      this.sql.exec("DELETE FROM items WHERE col=? AND id=?", op.col, op.id);
      return;
    }
    if (op.t === "put") {
      if (!op.data || op.data.id !== op.id) throw new Error("내용과 id가 다름");
      const was = [...this.sql.exec("SELECT data FROM items WHERE col=? AND id=?", op.col, op.id)][0]?.data || "";
      const data = JSON.stringify(toIds(structuredClone(op.data), names, { was, by }));   // 사람은 아이디로 저장 (op 는 다른 창에 그대로 보내므로 안 건드림)
      this.sql.exec("DELETE FROM trash WHERE col=? AND id=?", op.col, op.id);   // 되살리기·실행 취소로 돌아온 항목은 휴지통에서 뺌
      this.sql.exec(`INSERT INTO items(col, id, ord, data, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(col, id) DO UPDATE SET ord=excluded.ord, data=excluded.data, updated_at=excluded.updated_at`,
        op.col, op.id, Number(op.ord) || 0, data, now());
      return;
    }
    throw new Error("알 수 없는 변경");
  }

  // 가져오기: 기존 데이터를 지우고 통째로 바꿈
  replace(s) {
    const names = this.names();
    this.sql.exec("DELETE FROM items"); this.sql.exec("DELETE FROM meta");
    for (const k of META) if (k in s) this.apply({ t: "meta", key: k, data: s[k] });
    for (const c of COLS) (Array.isArray(s[c]) ? s[c] : []).forEach((x, i) => { if (x && x.id) this.apply({ t: "put", col: c, id: String(x.id), ord: i, data: x }, "", names); });
  }

  // 다른 창에 알림: 권한마다 걸러서 (snapshot은 그 사람 몫 전체, ops는 못 보는 항목을 삭제로 바꿔서)
  broadcast(msg, except) {
    const cache = {};
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      const acc = this.accessOfWs(ws), ck = acc.all ? acc.key : acc.key + "|" + acc.uid;   // 일부만 보는 사람은 사람마다 (자기 전체 주간보고 글)
      if (!(ck in cache)) {
        let out = msg;
        if (msg.type === "snapshot") out = { type: "snapshot", state: this.state(acc) };
        else if (msg.type === "ops" && !acc.all) out = { type: "ops", ops: msg.ops.map((op) => (op.t === "put" && !this.sees(acc, op.col, op.data) ? { t: "del", col: op.col, id: op.id }
          : op.t === "meta" && op.key === "settings" ? { ...op, data: this.viewSettings(acc, op.data) } : op)) };
        cache[ck] = JSON.stringify(out);
      }
      try { ws.send(cache[ck]); } catch {}
    }
  }

  async webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} this.sendPresence(ws); }
  async webSocketError(ws) { this.sendPresence(ws); }
}
