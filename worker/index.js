// Planner Desk 기획 데스크 — 데이터 서버 (Cloudflare Worker + Durable Object(SQLite) + WebSocket)
//
//  브라우저 ──WebSocket──▶ Worker ──▶ Durable Object "main" (하나)
//                                       ├ SQLite: items(종류, id, 내용, 순서), meta(설정·번호)
//                                       └ 바뀐 항목만 받아서 저장 → 열어 둔 다른 창에도 바로 반영
//
//  접속 제한은 아래 로그인(이름 + 비밀번호). OWNER_EMAIL을 넣어 두면 Cloudflare Access 그 메일로 로그인한 요청만 받는다.

import { DurableObject } from "cloudflare:workers";

// 화면의 상태(S)에서 배열로 들고 있는 항목 종류. 이 밖의 값(설정·번호)은 meta에 통째로 저장
export const COLS = ["projects", "tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs", "notes"];
const META = ["v", "updatedAt", "settings", "seq"];

// ── 로그인 (이름 + 비밀번호) ──────────────────────────────────
//  첫 화면에서 이름과 비밀번호를 묻는다.
//   - PASSWORD       : 다 같이 쓰는 비밀번호  (`npx wrangler secret put PASSWORD`)
//   - ADMIN_PASSWORD : 관리자 비밀번호. 이걸로 들어오면 상단바 "접속 N명"에서 접속자 보기·추방 가능
//  맞으면 30일짜리 쿠키(세션 번호 + 서명)를 준다. 세션은 서버(sessions 표)에 남아서
//  관리자가 추방하면 그 이름의 세션을 지우고 열린 창도 끊는다. 추방한 이름은 차단 해제 전까지 다시 못 들어온다.
//  비밀번호를 바꾸면 기존 쿠키는 전부 무효가 된다.
const COOKIE = "pd_auth";
const SESSION_DAYS = 30;
const enc = new TextEncoder();

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]);
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const samePw = async (given, pw) => !!pw && sameText(await hmac("pw", given), await hmac("pw", pw));

function readCookie(request, name) {
  const all = request.headers.get("Cookie") || "";
  for (const part of all.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
}

// 쿠키 → 서버에 남아 있는 세션 ({ sid, uid, admin }) 또는 null
async function readSession(request, env, desk) {
  const [exp, sid, sig] = readCookie(request, COOKIE).split(".");
  if (!exp || !sid || !sig || Number(exp) < Date.now()) return null;
  if (!sameText(sig, await hmac(env.PASSWORD, `session:${exp}:${sid}`))) return null;
  return desk.session(sid);
}

const esc = (t) => String(t || "").replace(/[<>&"]/g, "");

function loginPage(wrong, id = "") {
  const msg = { locked: "여러 번 틀려서 잠겼습니다. 1시간 뒤에 다시 해 주세요", blocked: "관리자가 내보낸 이름입니다", noid: "이름을 넣어 주세요", taken: "다른 이름을 써 주세요", kicked: "접속이 끊겼습니다. 다시 들어와 주세요" }[wrong] || (wrong ? "비밀번호가 맞지 않습니다" : "");
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>기획 데스크</title><style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f6f8;font-family:'Pretendard','Malgun Gothic',sans-serif;color:#1f2937}
form{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:32px 28px;width:min(320px,calc(100vw - 32px));box-sizing:border-box;box-shadow:0 4px 16px rgba(0,0,0,.05)}
h1{font-size:18px;margin:0 0 20px}
input{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #d1d5db;border-radius:8px;font-size:15px}
input+input{margin-top:8px}
input:focus{outline:none;border-color:#2563eb}
button{margin-top:12px;width:100%;padding:10px;border:0;border-radius:8px;background:#2563eb;color:#fff;font-size:15px;cursor:pointer}
p{color:#dc2626;font-size:13px;margin:10px 0 0}
</style></head><body><form method="post" action="/__login">
<h1>기획 데스크</h1>
<input name="id" placeholder="이름" maxlength="20" value="${esc(id)}" ${id ? "" : "autofocus"} autocomplete="username" aria-label="이름">
<input type="password" name="pw" placeholder="비밀번호" ${id ? "autofocus" : ""} autocomplete="current-password" aria-label="비밀번호">
<button>들어가기</button>${msg ? `<p>${msg}</p>` : ""}
</form></body></html>`;
  return new Response(html, { status: wrong && wrong !== "kicked" ? 401 : 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

// 통과하면 { session }, 막히면 { res }
async function gate(request, env) {
  const url = new URL(request.url);
  const pw = env.PASSWORD || "";
  const desk = env.DESK.get(env.DESK.idFromName("main"));
  if (!pw) {
    // 내 PC에서 npm run dev 할 때만 비밀번호 없이 열림 (관리자로). 배포본은 비밀번호가 없으면 닫아 둔다.
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1") {
      if (url.pathname === "/__logout") return { res: new Response(null, { status: 303, headers: { Location: "/" } }) };
      return { session: { sid: "local", uid: "로컬", admin: true } };
    }
    return { res: new Response("비밀번호가 설정되지 않았습니다 (wrangler secret put PASSWORD)", { status: 503 }) };
  }
  if (url.pathname === "/__login" && request.method === "POST") {
    // 5번 틀리면 1시간 잠금 (비밀번호를 바꾸면 잠금도 풀린다)
    const tag = await hmac(pw, "lock");
    const form = await request.formData();
    let id = String(form.get("id") || "").replace(/[<>&"'\s]+/g, " ").trim().slice(0, 20);
    if (await desk.authLocked(tag)) return { res: loginPage("locked", id) };
    const given = String(form.get("pw") || "");
    // 관리자는 이름 없이 관리자 비밀번호만으로 들어옴 (이름은 "관리자")
    const admin = await samePw(given, env.ADMIN_PASSWORD);
    if (admin) id = "관리자";
    else if (!id) return { res: loginPage("noid") };
    else if (id === "관리자") return { res: loginPage("taken", id) };
    if (!admin && !(await samePw(given, pw))) {
      await desk.authFail(tag);
      await new Promise((r) => setTimeout(r, 1000));   // 마구 넣어 보기 늦추기
      return { res: loginPage(true, id) };
    }
    await desk.authOk(tag);
    if (!admin && (await desk.isBlocked(id))) return { res: loginPage("blocked", id) };
    const exp = Date.now() + SESSION_DAYS * 86400000;
    const sid = crypto.randomUUID().replace(/-/g, "");
    await desk.sessionStart(sid, id, admin, exp, request.headers.get("User-Agent") || "");
    const value = `${exp}.${sid}.${await hmac(pw, `session:${exp}:${sid}`)}`;
    return { res: new Response(null, {
      status: 303,
      headers: {
        Location: "/",
        "Set-Cookie": `${COOKIE}=${value}; Path=/; Max-Age=${SESSION_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`,
      },
    }) };
  }
  const session = await readSession(request, env, desk);
  if (url.pathname === "/__logout") {
    // 로그아웃: 이 브라우저의 세션을 지우고 쿠키도 비움 → 이름 넣는 첫 화면으로
    if (session) await desk.sessionEnd(session.sid);
    return { res: new Response(null, { status: 303, headers: { Location: "/", "Set-Cookie": `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } }) };
  }
  if (session) return { session };
  if (url.pathname.startsWith("/api/")) return { res: new Response("Unauthorized", { status: 401 }) };
  return { res: loginPage(readCookie(request, COOKIE).split(".").length === 3 ? "kicked" : false) };
}

export default {
  async fetch(request, env) {
    const { res, session } = await gate(request, env);
    if (res) return res;
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const owner = (env.OWNER_EMAIL || "").toLowerCase();
      const email = (request.headers.get("Cf-Access-Authenticated-User-Email") || "").toLowerCase();
      if (owner && email !== owner) return new Response("Forbidden", { status: 403 });
      // 누가 보낸 요청인지 Durable Object에 넘김 (브라우저가 보낸 같은 이름 헤더는 덮어씀)
      const req = new Request(request);
      req.headers.set("X-PD-Session", encodeURIComponent(JSON.stringify(session)));
      const stub = env.DESK.get(env.DESK.idFromName("main"));
      return stub.fetch(req);
    }
    return env.ASSETS.fetch(request);
  },
};

const now = () => new Date().toISOString();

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
      CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, uid TEXT NOT NULL, admin INTEGER DEFAULT 0, exp INTEGER, created INTEGER, seen INTEGER, ua TEXT);
      CREATE TABLE IF NOT EXISTS blocked (uid TEXT PRIMARY KEY, at INTEGER);
    `);
    // 연결 유지용 ping은 객체를 깨우지 않고 자동 응답
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  // ── 비밀번호 잠금 기록 (틀린 횟수) ──
  authRead(tag) {
    const row = [...this.sql.exec("SELECT data FROM meta WHERE key = 'auth'")][0];
    const a = row ? JSON.parse(row.data) : {};
    return a.tag === tag ? a : { tag, fails: 0, until: 0 };
  }
  authWrite(a) {
    this.sql.exec("INSERT OR REPLACE INTO meta (key, data) VALUES ('auth', ?)", JSON.stringify(a));
  }
  authLocked(tag) {
    return this.authRead(tag).until > Date.now();
  }
  authFail(tag) {
    const a = this.authRead(tag);
    if (a.until && a.until <= Date.now()) { a.fails = 0; a.until = 0; }
    a.fails += 1;
    if (a.fails >= 5) a.until = Date.now() + 3600000;
    this.authWrite(a);
  }
  authOk(tag) {
    this.authWrite({ tag, fails: 0, until: 0 });
  }

  // ── 세션 (누가 들어와 있는지) ──
  sessionStart(sid, uid, admin, exp, ua) {
    const t = Date.now();
    this.sql.exec("DELETE FROM sessions WHERE exp < ?", t);
    this.sql.exec("INSERT INTO sessions (sid, uid, admin, exp, created, seen, ua) VALUES (?, ?, ?, ?, ?, ?, ?)", sid, uid, admin ? 1 : 0, exp, t, t, ua.slice(0, 200));
  }
  session(sid) {
    const r = [...this.sql.exec("SELECT sid, uid, admin, exp, seen FROM sessions WHERE sid = ?", sid)][0];
    if (!r || r.exp < Date.now()) return null;
    if (Date.now() - r.seen > 60000) this.sql.exec("UPDATE sessions SET seen = ? WHERE sid = ?", Date.now(), sid);
    return { sid: r.sid, uid: r.uid, admin: !!r.admin };
  }
  sessionEnd(sid) {
    this.sql.exec("DELETE FROM sessions WHERE sid = ?", sid);
    for (const ws of this.ctx.getWebSockets()) if (this.ctx.getTags(ws).includes(sid)) try { ws.close(4001, "logout"); } catch {}
  }
  isBlocked(uid) {
    return [...this.sql.exec("SELECT 1 FROM blocked WHERE uid = ?", uid)].length > 0;
  }
  // 이름별로 묶은 접속자 목록 (windows = 지금 열려 있는 창 수)
  users(me) {
    const online = {};
    for (const ws of this.ctx.getWebSockets()) for (const t of this.ctx.getTags(ws)) online[t] = (online[t] || 0) + 1;
    const by = {};
    for (const r of this.sql.exec("SELECT sid, uid, admin, created, seen FROM sessions WHERE exp > ?", Date.now()).toArray()) {
      const u = (by[r.uid] ||= { id: r.uid, admin: false, devices: 0, windows: 0, seen: 0, me: false });
      u.admin ||= !!r.admin; u.devices += 1; u.windows += online[r.sid] || 0;
      u.seen = Math.max(u.seen, r.seen);
      if (r.sid === me.sid) u.me = true;
    }
    if (me.sid === "local") by[me.uid] = { id: me.uid, admin: true, devices: 1, windows: online.local || 0, seen: Date.now(), me: true };
    const blocked = this.sql.exec("SELECT uid FROM blocked ORDER BY at DESC").toArray().map((r) => r.uid);
    return { users: Object.values(by).sort((a, b) => b.windows - a.windows || b.seen - a.seen), blocked };
  }
  // 추방: 그 이름의 세션을 지우고 열린 창을 끊고, 다시 못 들어오게 막음
  kick(uid) {
    const sids = new Set(this.sql.exec("SELECT sid FROM sessions WHERE uid = ?", uid).toArray().map((r) => r.sid));
    this.sql.exec("DELETE FROM sessions WHERE uid = ?", uid);
    this.sql.exec("INSERT OR REPLACE INTO blocked (uid, at) VALUES (?, ?)", uid, Date.now());
    for (const ws of this.ctx.getWebSockets()) {
      if (!this.ctx.getTags(ws).some((t) => sids.has(t))) continue;
      try { ws.send(JSON.stringify({ type: "kicked" })); ws.close(4001, "kicked"); } catch {}
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    let me = {};
    try { me = JSON.parse(decodeURIComponent(request.headers.get("X-PD-Session") || "") || "{}"); } catch {}
    const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

    if (url.pathname === "/api/me") return json({ id: me.uid || "", admin: !!me.admin });

    // 관리자만: 접속자 보기 · 추방 · 차단 해제
    if (url.pathname === "/api/users" || url.pathname === "/api/kick" || url.pathname === "/api/unblock") {
      if (!me.admin) return json({ error: "관리자만 할 수 있습니다" }, 403);
      if (url.pathname === "/api/users") return json(this.users(me));
      if (request.method !== "POST") return new Response("POST only", { status: 405 });
      const { id } = await request.json().catch(() => ({}));
      if (!id || typeof id !== "string") return json({ error: "이름 없음" }, 400);
      if (url.pathname === "/api/kick") {
        if (id === me.uid) return json({ error: "나는 내보낼 수 없습니다" }, 400);
        this.kick(id);
      } else this.sql.exec("DELETE FROM blocked WHERE uid = ?", id);
      return json(this.users(me));
    }

    if (url.pathname === "/api/ws") {
      if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket only", { status: 426 });
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, me.sid ? [me.sid] : []);   // Hibernation: 쉬는 동안은 사용량 없음 · 태그 = 세션 번호
      server.send(JSON.stringify({ type: "snapshot", state: this.state() }));
      return new Response(null, { status: 101, webSocket: client });
    }

    if (url.pathname === "/api/export") {
      const body = JSON.stringify({ exportedAt: now(), ...this.state() });
      return new Response(body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    }

    return new Response("Not found", { status: 404 });
  }

  // 전체 상태: 화면에서 쓰는 모양 그대로 (배열 + 설정)
  state() {
    const s = {}, ords = {};
    for (const r of this.sql.exec("SELECT key, data FROM meta WHERE key != 'auth'").toArray()) s[r.key] = JSON.parse(r.data);
    for (const c of COLS) { s[c] = []; ords[c] = []; }
    for (const r of this.sql.exec("SELECT col, ord, data FROM items ORDER BY col, ord").toArray()) if (s[r.col]) { s[r.col].push(JSON.parse(r.data)); ords[r.col].push(r.ord); }
    return { ...s, _ords: ords };   // 순서 값: 화면이 다음 변경의 순서를 정할 때 씀
  }

  async webSocketMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (m.type !== "ops" && m.type !== "replace") return;
    try {
      // 한 번에 온 변경은 전부 저장되거나 전부 안 되거나
      this.ctx.storage.transactionSync(() => {
        if (m.type === "replace") this.replace(m.state || {});
        else for (const op of m.ops || []) this.apply(op);
      });
      ws.send(JSON.stringify({ type: "ack", reqId: m.reqId }));
      // 다른 창에는 바뀐 것만 (통째로 바꾼 경우는 전체)
      if (m.type === "replace") this.broadcast({ type: "snapshot", state: this.state() }, ws);
      else this.broadcast({ type: "ops", ops: m.ops }, ws);
    } catch (e) {
      ws.send(JSON.stringify({ type: "error", reqId: m.reqId, message: e.message }));
      ws.send(JSON.stringify({ type: "snapshot", state: this.state() }));
    }
  }

  // op: { t: "put", col, id, ord, data } | { t: "del", col, id } | { t: "meta", key, data }
  apply(op) {
    if (op.t === "meta") {
      if (!META.includes(op.key)) throw new Error("알 수 없는 설정: " + op.key);
      this.sql.exec("INSERT INTO meta(key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data=excluded.data", op.key, JSON.stringify(op.data ?? null));
      return;
    }
    if (!COLS.includes(op.col)) throw new Error("알 수 없는 종류: " + op.col);
    if (typeof op.id !== "string" || !op.id) throw new Error("id 없음");
    if (op.t === "del") { this.sql.exec("DELETE FROM items WHERE col=? AND id=?", op.col, op.id); return; }
    if (op.t === "put") {
      if (!op.data || op.data.id !== op.id) throw new Error("내용과 id가 다름");
      this.sql.exec(`INSERT INTO items(col, id, ord, data, updated_at) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(col, id) DO UPDATE SET ord=excluded.ord, data=excluded.data, updated_at=excluded.updated_at`,
        op.col, op.id, Number(op.ord) || 0, JSON.stringify(op.data), now());
      return;
    }
    throw new Error("알 수 없는 변경");
  }

  // 가져오기: 기존 데이터를 지우고 통째로 바꿈
  replace(s) {
    this.sql.exec("DELETE FROM items"); this.sql.exec("DELETE FROM meta");
    for (const k of META) if (k in s) this.apply({ t: "meta", key: k, data: s[k] });
    for (const c of COLS) (Array.isArray(s[c]) ? s[c] : []).forEach((x, i) => { if (x && x.id) this.apply({ t: "put", col: c, id: String(x.id), ord: i, data: x }); });
  }

  broadcast(msg, except) {
    const s = JSON.stringify(msg);
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue;
      try { ws.send(s); } catch {}
    }
  }

  async webSocketClose(ws) { try { ws.close(1000, "bye"); } catch {} }
}
