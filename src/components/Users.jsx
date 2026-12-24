import { useEffect, useId, useRef, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore, clearLocal, onRemote } from "../lib/store.js";
import { openTrash } from "./Trash.jsx";
import { Modal } from "./Modal.jsx";
import { openModal } from "../lib/modal.js";
import { held, leave, setAsker } from "../lib/unsaved.js";
import { Avatar, Icon, PageHead } from "./ui.jsx";
import { People } from "../modals/kit/form.jsx";

// 계정: 상단바 내 이름·로그아웃, 왼쪽 맨 아래 관리자 메뉴(인원 관리·휴지통), 인원 관리 창
export const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전"; };
const getUsers = () => fetch("/api/users", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// 상단바 오른쪽: 내 이름 · 로그아웃 (관리자 메뉴는 왼쪽 맨 아래)
// 지금 들어와 있는 다른 사람 (shadcn AvatarGroup + 초록 AvatarBadge): 겹친 동그라미 3개까지, 나머지는 +n 하나.
// 사람이 많아도 상단바엔 이 4칸뿐. 누르면 아래로 목록(이름순, 길면 스크롤)
function useOutside(open, setOpen, sel) {
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (!e.target.closest?.(sel)) setOpen(false); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    document.addEventListener("mousedown", off, true); document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("mousedown", off, true); document.removeEventListener("keydown", key, true); };
  }, [open]);
}
export function Online() {
  const me = useMe(), { presence } = useStore();
  const [open, setOpen] = useState(false);
  useOutside(open, setOpen, ".on-wrap");
  const others = (presence || []).filter((u) => u.id !== me?.id).map((u) => ({ id: u.id, name: u.name || u.id })).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  if (!me || !others.length) return null;
  return (
    <span className="me-wrap on-wrap">
      <button className="av-group" title={"지금 들어와 있음 " + others.length + "명"} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}>
        {others.slice(0, 3).map((u) => <Avatar key={u.id} name={u.name} size={28} badge />)}
        {others.length > 3 ? <span className="avatar av-count">+{others.length - 3 > 99 ? 99 : others.length - 3}</span> : null}
      </button>
      {open ? (
        <div className="sel-pop proj-menu me-menu on-menu" role="menu">
          <div className="on-h">지금 들어와 있음 <span className="badge cnt-b">{others.length}</span></div>
          <div className="sel-sep"></div>
          <div className="on-list">{others.map((u) => <div key={u.id} className="sel-it"><Avatar name={u.name} size={24} badge withName /></div>)}</div>
        </div>
      ) : null}
    </span>
  );
}
// 내 이름 동그라미 = 메뉴 (shadcn Sidebar 사용자 메뉴·DropdownMenu 모양): 맨 위 내 이름·아이디, 설정, 다크 모드, 로그아웃.
// 설정·테마·로그아웃 버튼을 상단바에 늘어놓지 않음
export function Account({ mine }) {   // mine = 운영자: 설정 대신 내 계정(운영자 관리)을 엶
  const me = useMe();
  useStore();
  const [open, setOpen] = useState(false);
  useOutside(open, setOpen, ".acc-wrap");
  if (!me || !me.id) return null;
  const go = (fn) => () => { setOpen(false); fn(); };
  const dark = E.pref("theme") === "dark";
  return (
    <span className="me-wrap acc-wrap">
      <button className="me-btn" title={me.name || me.id} onClick={() => setOpen(!open)} aria-haspopup="menu" aria-expanded={open}><Avatar name={me.name || me.id} size={28} /></button>
      {open ? (
        <div className="sel-pop proj-menu me-menu" role="menu">
          <div className="me-h"><Avatar name={me.name || me.id} size={32} /><b>{me.name || me.id}</b></div>
          <div className="sel-sep"></div>
          <div className="sel-it" role="menuitem" onClick={go(mine || (() => E.openSettings()))}><Icon n={mine ? "shield" : "settings"} />{mine ? "내 계정" : "설정"}</div>
          <div className="sel-it" role="menuitem" onClick={go(() => E.toggleTheme())}><Icon n="contrast" />{dark ? "라이트 모드" : "다크 모드"}</div>
          <div className="sel-sep"></div>
          <div className="sel-it" role="menuitem" onClick={go(() => leave(() => { clearLocal(); location.href = "/__logout"; }))}><Icon n="logout" />로그아웃</div>
        </div>
      ) : null}
    </span>
  );
}

// 로그인한 나 ({ id: 아이디, name: 이름, admin }). 한 번만 물어봄. 화면에 쓰는 내 이름은 name (아이디는 로그인용)
let meP = null;
const ME_EV = "pd-me";
const takeMe = (m) => { E.setAccount(m?.name || m?.id, !!m?.admin, !!m?.owner, m?.ro || [], !!m?.ops); return m; };
export const fetchMe = () => (meP ||= fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m) => m && takeMe(m)).catch(() => null).then((m) => { if (!m) meP = null; return m; }));
export function useMe() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    const get = () => fetchMe().then(setMe);
    get();
    window.addEventListener(ME_EV, get);
    return () => window.removeEventListener(ME_EV, get);
  }, []);
  return me;
}
// 역할·권한이 바뀌면 서버가 데이터를 통째로 다시 보낸다: 그때 내 계정(관리자·보기만인 곳)도 다시 받아 메뉴·버튼이 새로고침 없이 새 권한을 따르게
onRemote((kind, snap) => {
  if (!snap || !meP) return;   // 처음 받을 때는 useMe 가 물어봄
  fetch("/api/me", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((m) => {
    if (!m) return;
    meP = Promise.resolve(takeMe(m)); window.dispatchEvent(new Event(ME_EV));
    if (!window.__reactModalOpen) E.render();
  }).catch(() => {});
});
// 내 이름 바꾸기 (아이디·로그인은 그대로). 성공하면 모든 화면의 내 이름이 바뀜
export async function renameMe(name) {
  const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { E.toast(j.error || "실패"); return false; }
  meP = Promise.resolve(takeMe(j)); window.dispatchEvent(new Event(ME_EV)); E.toast("이름을 바꿨어"); return true;
}

// 내 정보(이름·소속·직급) 저장: 설정 화면의 수정 → 저장
export async function saveMyInfo(v) {
  const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { E.toast(j.error || "실패"); return false; }
  meP = Promise.resolve(takeMe(j)); window.dispatchEvent(new Event(ME_EV)); E.toast("저장됨"); return true;
}
// 내 비밀번호 바꾸기 (설정 화면): 지금 비밀번호가 맞아야 서버가 바꿈
export async function changeMyPw(pw, newPw) {
  const r = await fetch("/api/me", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pw, newPw }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { E.toast(j.error || "실패"); return false; }
  E.toast("비밀번호를 바꿨어"); return true;
}

// 왼쪽 메뉴 맨 아래: 관리자만 보는 메뉴 (인원 관리 · 휴지통)
// 왼쪽 메뉴 맨 아래 내 정보 줄: 동그라미 + 이름·그 아래 소속 · 직급(누르면 설정) + 오른쪽 로그아웃. 상단의 내 이름 동그라미(Account)와 같이 둔다
// 소속 · 직급 한 줄 (이름 아래 작은 글). 둘 다 비면 빈 글
export const jobOf = (u) => [u?.dept, u?.title].filter(Boolean).join(" · ");

// 내 이름 아래 작은 글: 회사 · 소속 · 직급 (있는 것만)
export const myLine = (m) => [m?.coName, jobOf(m)].filter(Boolean).join(" · ");

export function SideMe({ mine }) {
  const me = useMe();
  useStore();
  if (!me || !me.id) return null;
  return (
    <div className="side-me">
      <button type="button" className="side-me-b" title={mine ? "내 계정" : "설정"} onClick={mine || (() => E.openSettings())}>
        <Avatar name={me.name || me.id} size={32} />
        <span className="side-me-t"><b>{me.name || me.id}</b>{myLine(me) ? <span>{myLine(me)}</span> : null}</span>
      </button>
      <button type="button" className="ico-btn side-me-out" title="로그아웃" aria-label="로그아웃" onClick={() => leave(() => { clearLocal(); location.href = "/__logout"; })}><Icon n="logout" /></button>
    </div>
  );
}

export function AdminNav() {
  useStore();
  const me = useMe();
  const [n, setN] = useState(null);
  useEffect(() => {
    if (!me?.admin) return;
    let live = true;
    const load = () => getUsers().then((d) => live && d && setN(d.users.filter((u) => u.windows).length));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, [me?.admin]);
  if (!me?.admin) return null;
  return (
    <div className="side-admin">
      <div className="side-admin-h">관리자</div>
      <div className={"navi" + (E.viewTab() === "users" ? " active" : "")} onClick={() => E.selTab("users")} data-tip="인원 관리">
        <Icon n="users" /><span className="nm">인원 관리</span><span className="nm-s">인원</span>{n ? <span className="cnt gray" title="지금 접속">{n}</span> : null}
      </div>
      <div className="navi" onClick={openTrash} data-tip="휴지통"><Icon n="del" /><span className="nm">휴지통</span><span className="nm-s">휴지통</span></div>
    </div>
  );
}

// 아이디 칸: 영문·한글·숫자와 이메일에 쓰는 글자(@ . _ + -)만 적힌다. 이메일 모양이 맞는지는 서버 checkId 가 본다
export const cleanId = (t) => String(t || "").replace(/[^A-Za-z0-9ㄱ-ㅎㅏ-ㅣ가-힣@._+-]/g, "");
export const ID_MAX = 50;

// 서버에는 해시만 있어 저장한 직후의 로그인 안내에서만 보인다
export const RESET_PW = "a123456789";   // 새 계정의 처음 비밀번호와 "초기화"한 비밀번호는 늘 이 값
// Ctrl+Enter = 커서가 있는 칸 묶음의 저장·추가 버튼 (팝업의 Ctrl+Enter 와 같게, 인원 관리·회사 관리·내 계정이 같이 씀)
export const ctrlSave = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !e.repeat && !window.__reactModalOpen) { e.preventDefault(); e.currentTarget.querySelector(".um-dh .btn.primary")?.click(); } };
// 저장 안 하고 다른 사람·권한·화면을 고르면 묻는 팝업 (저장 안 함 · 취소 · 저장). 이동은 모두 lib/unsaved.js 의 leave 를 지난다
function LeaveModal({ list, go }) {
  const busy = useRef(false);
  const save = async () => {
    if (busy.current) return; busy.current = true;
    const after = [];
    for (const h of [...list].sort((a, b) => (a.kind === "member") - (b.kind === "member"))) {   // 권한 먼저, 사람은 나중 (사람에서 고른 권한이 이기게)
      const done = await h.save();
      if (!done) return E.closeModal();   // 저장이 안 됨(까닭은 알림으로): 고치던 칸에 그대로 있음
      after.push(done);
    }
    E.closeModal(); go(); after.forEach((f) => f());
  };
  return (
    <Modal title="저장할까요?" buttons={[{ l: "저장 안 함", cls: "left", fn: () => { E.closeModal(); go(); } }, { l: "취소", close: true }, { l: "저장", cls: "primary", fn: save }]}>
      <div>{list.map((h) => h.name).join(", ")}: 고친 내용이 아직 저장되지 않았습니다.</div>
    </Modal>);
}
setAsker((list, go) => openModal(LeaveModal, { list, go }));
// 칸 묶음의 값 v 가 처음과 다르면 "저장 안 함"으로 적어 둔다. 돌려주는 commit = 저장 버튼 (save 는 되면 뒤에 할 일(함수), 안 되면 null)
function useUnsaved(kind, name, v, save, saved) {
  const id = useId(), now = JSON.stringify(v), [base, setBase] = useState(now);
  const put = async () => { const f = await save(v); if (f) { setBase(JSON.stringify(saved ? saved(v) : v)); } return f; };
  useEffect(() => { if (now !== base) held.set(id, { kind, name, save: put }); else held.delete(id); });
  useEffect(() => () => { held.delete(id); }, [id]);
  return async () => { (await put())?.(); };
}
// 이 창에서 방금 만든 비밀번호(추가·초기화). 새로 고치거나 그 사람이 들어오면 잊는다 — 다른 곳에 남기지 않음
const madePw = new Map();
export const keepPw = (id, pw) => madePw.set(id, { pw, at: Date.now() });
export const pwOf = (u) => { const m = u && madePw.get(u.id); return m && !(u.seen > m.at) ? m.pw : ""; };
// 그 사람에게 그대로 복사해 보낼 로그인 안내 = 팝업: "로그인 안내" 버튼을 누르거나, 새로 추가·초기화한 직후 한 번 저절로 뜬다.
// 비밀번호는 서버에 해시만 있어 방금 만든 것만 글에 들어간다(다시 넣으려면 초기화)
const guideText = (co, u) => { const pw = pwOf(u); return ["[Planner Desk 로그인 안내]", co && "회사: " + co, "주소: " + location.origin, "아이디: " + u.id, "비밀번호: " + (pw || "처음 받은 비밀번호 (모르면 초기화를 요청해 주세요)"), pw && "들어간 뒤 비밀번호를 바꿔 주세요."].filter(Boolean).join("\n"); };
function GuideModal({ co, us }) {
  return (
    <Modal title="로그인 안내" buttons={[{ l: "닫기", close: true }]}>
      {us.map((u) => (
        <div key={u.id}>
          <div className="um-h co-h">{u.name || u.id}<button type="button" className="btn sm" onClick={() => E.copyText(guideText(co, u))}><Icon n="copy" />복사</button></div>
          <pre className="co-guide">{guideText(co, u)}</pre>
        </div>))}
    </Modal>);
}
export const openGuide = (co, us) => openModal(GuideModal, { co, us });

// 역할: 최고 관리자(owner, 최고 관리자에게만 이렇게 보임) · 관리자(admin) · 회원(edit)
const ROLE_NAME = { owner: "최고 관리자", admin: "관리자", edit: "회원", view: "회원" };
const rankOf = (r) => (r === "owner" ? 3 : r === "admin" ? 2 : 1);

// 권한 = 칸 하나에 프로젝트 줄 · 팀 줄. 줄마다 보기 | 전체(.seg)를 한 번 고르면 그 줄에 준 것 전부에 적용(프로젝트마다 따로 고르지 않는다).
// 준 것만 칩으로 보이고(팀 정보 "팀원" 칸과 같은 People) 이름을 적어 넣고 x 로 뺀다. 다 준 줄은 "○○ 모두" 칩 하나. lv(id) = "" 없음 | "ro" 보기 | "rw" 전체
function Levels({ groups, lv, put }) {
  const [mode, setMode] = useState(() => Object.fromEntries(groups.map((g) => { const on = [{ id: g.k === "team" ? "*team" : "*" }, ...g.items].filter((x) => lv(x.id)); return [g.k, on.length && on.every((x) => lv(x.id) === "ro") ? "ro" : "rw"]; })));
  return (
    <div className="um-sec">
      <div className="um-h">권한</div>
      {groups.map((g) => { const star = g.k === "team" ? "*team" : "*";   // 모두 = 나중에 만든 것까지
        const L = mode[g.k], on = g.items.filter((x) => lv(x.id)).map((x) => x.id), every = !!lv(star);
        const vals = every ? [star] : on;
        return (
          <div key={g.k} className="perm-line">
            <span className="perm-k">{g.nm}</span>
            <div className="seg">{[["ro", "보기", "보이기만"], ["rw", "전체", "추가·수정·삭제"]].map(([k, l, tip]) => <button type="button" key={k} title={tip} className={L === k ? "on" : ""} onClick={() => { setMode((o) => ({ ...o, [g.k]: k })); if (vals.length) put(vals, k); }}>{l}</button>)}</div>
            <People vals={vals} opts={[[star, g.nm + " 모두"], ...(every ? [] : g.items.map((x) => [x.id, x.name]))]} ph="이름" onChange={(nv) => {
              const add = nv.filter((v) => !vals.includes(v)), out = add.includes(star) ? on : vals.filter((v) => !nv.includes(v));
              if (out.length) put(out, ""); if (add.length) put(add, L);
            }} />
          </div>); })}
    </div>);
}
const uniq = (a) => [...new Set(a)];

// 인원 관리 오른쪽 = 고른 사람 상세: 계정(아이디·이름·역할·비밀번호) · 권한(권한 묶음 하나를 고름 — 권한 내용은 "권한" 쪽에서 정함).
// 버튼은 제목 줄 오른쪽(삭제·추방은 이름 옆, 저장 맨 오른쪽). 모양은 누구나 같고, 고칠 수 있는지는 역할 규칙(ro)으로만
export function MemberForm({ init, groups = [], onSave, top, extra, ro, pre, co, plain, outer, loose = [] }) {   // outer = 운영자가 보는 회사 사람: 그 회사의 권한은 안 보이고 최고 관리자인지만, plain = 계정 칸만(운영자: 권한·소속·직급 없음), co = 로그인 안내에 적을 회사 이름, pre = 맨 앞 칸(운영자의 인원 관리: 회사), ro = 보기만(같은 역할 이상: 칸이 잠기고 저장 없음)
  const edit = !!init, self = !!init?.me;
  const [v, setV] = useState(() => ({ name: init?.id || "", disp: init?.name || "", pw: init ? "" : RESET_PW, role: init?.role === "view" ? "edit" : init?.role || "edit", grp: init ? init.grp || "" : groups[0]?.id || "", dept: init?.dept || "", title: init?.title || "", old: "" }));
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const clear = (x) => (edit ? { ...x, pw: "", old: "" } : x);   // 저장된 뒤: 비밀번호·예전 이름은 한 번 쓰고 비움
  const commit = useUnsaved("member", edit ? init.name || init.id : plain ? "운영자 추가" : "사람 추가", v, async (x) => { const f = await onSave(x); if (f) setV(clear); return f; }, clear);
  const all = rankOf(v.role) >= 2;   // 관리자 이상은 기능·프로젝트 모두
  return (
    <div className="um-d" data-nosnap onKeyDown={ctrlSave}>
      <div className="um-dh">
        {edit ? <Avatar name={init.name || init.id} /> : null}
        <b className="um-dt">{rankOf(init?.role) >= 3 ? <span className="crown" title={ROLE_NAME[init.role]}><Icon n="crown" /></span> : null}{edit ? init.name || init.id : plain ? "운영자 추가" : "사람 추가"}</b>
        {extra}
        <span className="um-sp" />
        {edit && !self && !ro ? <button type="button" className="btn" onClick={() => openGuide(co, [init])}>로그인 안내</button> : null}
        {ro ? null : <button type="button" className="btn primary" onClick={commit}>{edit ? "저장" : "추가"}</button>}
      </div>
      <div inert={!!ro}>
      <div className="um-sec">
        <div className="um-grid">
          {pre}
          <div><label>아이디</label><input type="text" maxLength={ID_MAX} value={v.name} onChange={(e) => set("name", cleanId(e.target.value))} autoComplete="off" /></div>
          <div><label>이름</label><input type="text" maxLength={20} value={v.disp} placeholder={v.name} onChange={(e) => set("disp", e.target.value)} /></div>
          {/* 비밀번호: 새 사람도 남의 "초기화"도 늘 RESET_PW. 나 자신은 새 비밀번호를 직접 적음 */}
          {self ? <div><label>새 비밀번호</label><input type="text" value={v.pw} onChange={(e) => set("pw", e.target.value)} autoComplete="off" /></div>
          : <div><label>비밀번호</label>
            {edit ? <button type="button" className="btn" aria-pressed={!!v.pw} onClick={() => set("pw", v.pw ? "" : RESET_PW)}>{v.pw ? "저장 시 초기화" : "초기화"}</button>
              : <input type="text" value={v.pw} readOnly />}</div>}
          {/* 권한 하나만 고른다: 최고 관리자 · 관리자(고정 권한, 최고 관리자만 줌) · 권한 묶음. 역할 칸은 따로 없다(저장값은 role + grp 그대로) */}
          {plain ? null : <>{outer ? <div><label>권한</label><div className="seg">{[["edit", "일반"], ["owner", "최고 관리자"]].map(([k, l]) => <button type="button" key={k} aria-pressed={(v.role === "owner") === (k === "owner")} className={(v.role === "owner") === (k === "owner") ? "on" : ""} onClick={() => set("role", k)}>{l}</button>)}</div></div> : <div><label>권한</label>
            <select value={all ? "@" + v.role : v.grp} onChange={(e) => { const x = e.target.value; setV((o) => (x[0] === "@" ? { ...o, role: x.slice(1), grp: "" } : { ...o, role: "edit", grp: x })); }}>
              {(top ? ["owner", "admin"] : all ? [v.role] : []).map((r) => <option key={r} value={"@" + r}>{ROLE_NAME[r]}</option>)}
              {top || !all ? <>{groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</> : null}
            </select></div>}
          {/* 소속·직급: 직접 적는 글(본인도 설정에서 적음). 보여 주기만 — 권한과 상관없다 */}
          <div><label>소속</label><input type="text" maxLength={20} value={v.dept} onChange={(e) => set("dept", e.target.value)} /></div>
          <div><label>직급</label><input type="text" maxLength={20} value={v.title} onChange={(e) => set("title", e.target.value)} /></div></>}
          {/* 예전 이름: 업무·팀에 글자로만 남은 이름을 골라 저장하면 이 사람 것이 된다 (남은 이름이 있을 때만) */}
          {edit && !ro && loose.length ? <div><label>예전 이름 연결</label><select value={v.old} onChange={(e) => set("old", e.target.value)}><option value="">안 함</option>{loose.map((n) => <option key={n} value={n}>{n}</option>)}</select></div> : null}
        </div>
      </div>
      </div>
    </div>
  );
}

// 사람은 늘 권한 하나를 갖는다: 이미 들어 있는 사람은 여기서 빼지 못하고 다른 권한에 넣으면 저절로 빠진다
const keepIn = (had, now) => { const out = had.filter((u) => !now.includes(u.id)); if (out.length) E.toast(`${out[0].name || out[0].id}: 옮길 권한에 넣으면 여기서 빠져`); return [...out.map((u) => u.id), ...now]; };

// 권한 묶음 상세: 이름 · 프로젝트/팀(줄마다 보기 | 전체) · 사람(이 권한을 받는 회원, 한 사람 = 묶음 하나).
// 관리자가 권한을 먼저 정하고 거기에 사람을 넣는다. 사람마다 따로 권한을 주지 않는다
function GroupForm({ init, projects, users, onSave, extra }) {
  const [v, setV] = useState(() => ({ name: init?.name || "", projects: init?.projects ?? [], ro: init?.ro ?? [], ai: init?.ai || "", people: init ? users.filter((u) => u.grp === init.id).map((u) => u.id) : [] }));
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const commit = useUnsaved("group", init ? init.name : "권한 추가", v, onSave);
  const lv = (id) => (!v.projects.includes(id) ? "" : v.ro.includes(id) ? "ro" : "rw");
  const put = (ids, L) => setV((o) => ({ ...o, projects: L ? uniq([...o.projects, ...ids]) : o.projects.filter((x) => !ids.includes(x)), ro: L === "ro" ? uniq([...o.ro, ...ids]) : o.ro.filter((x) => !ids.includes(x)) }));
  return (
    <div className="um-d" data-nosnap onKeyDown={ctrlSave}>
      <div className="um-dh">
        <b className="um-dt">{init ? init.name : "권한 추가"}</b>
        {extra}
        <span className="um-sp" />
        <button type="button" className="btn primary" onClick={commit}>{init ? "저장" : "추가"}</button>
      </div>
      <div className="um-sec">
        <div className="um-h">이름</div>
        <input type="text" className="um-grp" maxLength={40} value={v.name} onChange={(e) => set("name", e.target.value)} />
      </div>
      <Levels lv={lv} put={put} groups={E.SPACES.map(([k, nm]) => ({ k, nm, items: projects.filter((p) => E.kindOf(p) === k) }))} />
      <div className="um-sec">
        <div className="um-h">AI 에이전트 연결</div>
        <div className="perm-line"><div className="seg">{[["", "안 함"], ["ro", "보기만"], ["rw", "보기·쓰기·수정"]].map(([k, l]) => <button type="button" key={k} aria-pressed={v.ai === k} className={v.ai === k ? "on" : ""} onClick={() => set("ai", k)}>{l}</button>)}</div></div>
      </div>
      <div className="um-sec">
        <div className="um-h">사람</div>
        <People vals={v.people} opts={users.filter((u) => rankOf(u.role) < 2).map((u) => [u.id, u.name || u.id])} ph="이름" onChange={(x) => set("people", keepIn(users.filter((u) => u.grp === init?.id), x))} />
      </div>
    </div>
  );
}

// 고정 권한(최고 관리자 · 관리자) 내용: 권한은 정해져 있고(고치지 않음) 사람만 넣고 뺀다 — 최고 관리자만. 빼려면 다른 권한에 넣는다
const FIXED = { owner: "모든 프로젝트·팀 · 인원 관리 · 휴지통 · 업무 흐름 단계 · 백업 불러오기 · 관리자 정하기 · AI 에이전트 연결", admin: "모든 프로젝트·팀 · 인원 관리(회원만) · 휴지통 · 업무 흐름 단계 · AI 에이전트 연결" };
function FixedForm({ role, users, top, onSave }) {
  const [people, setPeople] = useState(() => users.filter((u) => u.role === role).map((u) => u.id));
  const commit = useUnsaved("group", ROLE_NAME[role], people, onSave);
  return (
    <div className="um-d" data-nosnap onKeyDown={ctrlSave}>
      <div className="um-dh">
        <b className="um-dt">{ROLE_NAME[role]}</b>
        <span className="um-sp" />
        {top ? <button type="button" className="btn primary" onClick={commit}>저장</button> : null}
      </div>
      <div className="um-sec"><div className="um-h">권한</div><div className="um-all">{FIXED[role]}</div></div>
      <div className="um-sec" inert={!top}>
        <div className="um-h">사람</div>
        <People vals={people} opts={users.map((u) => [u.id, u.name || u.id])} ph="이름" onChange={(x) => setPeople(keepIn(users.filter((u) => u.role === role), x))} />
      </div>
    </div>
  );
}

// 인원 관리 (관리자만): 팝업이 아니라 화면 하나(왼쪽 메뉴 "관리자" 묶음에서 엶, `src/views/Admin.jsx`)
export function UsersView() {
  const { S } = useStore();
  const [d, setD] = useState(null);
  const [sel, setSel] = useState(null);     // 고른 사람 아이디 | "new"
  const [over, setOver] = useState(null);   // 사람을 끌어다 놓으려는 권한 묶음
  const [gid, setGid] = useState(null);     // 고른 권한 묶음 | "new"
  const me = useMe();
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState(null);     // 두 번 눌러야 하는 버튼 ("off:이름", "del:이름")
  const show = (x) => { if (x) setD((o) => ({ loose: o?.loose || [], ...x })); };   // loose = 아무 계정과도 안 이어진 이름 (처음 열 때·고친 뒤에만 받음)
  useEffect(() => {
    const load = () => getUsers().then(show);
    fetch("/api/users?loose=1", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(show).catch(() => {});
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  const post = async (body) => {
    const r = await fetch("/api/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { E.toast(j.error || "실패"); return false; }
    show(j); return true;
  };
  const twice = (key, fn) => { if (ask !== key) return setAsk(key); setAsk(null); fn(); };
  const save = async (v, old) => {
    const body = old
      ? { act: "edit", name: old, newName: v.name, pw: v.pw || undefined, role: v.role, grp: v.grp, disp: v.disp || v.name, dept: v.dept, title: v.title, old: v.old || undefined }
      : { act: "add", name: v.name, pw: v.pw, role: v.role, grp: v.grp, disp: v.disp || v.name, dept: v.dept, title: v.title };
    if (!await post(body)) return null;
    setSel(v.name); E.toast(old ? "저장됨" : `${v.disp || v.name} 추가됨`);
    if (!v.pw || old === meU?.id) return () => {};
    keepPw(v.name, v.pw); return () => openGuide(me?.coName, [{ id: v.name, name: v.disp }]);
  };
  const saveG = async (v, id) => {
    const had = (d?.groups || []).map((g) => g.id);
    const r = await fetch("/api/users", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ act: "gput", id: id || "", ...v }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { E.toast(j.error || "실패"); return null; }
    show(j); setGid(id || (j.groups || []).find((g) => !had.includes(g.id))?.id || null); E.toast(id ? "저장됨" : `${v.name} 추가됨`); return () => {};
  };
  const users = d?.users || [], groups = d?.groups || [];
  const meU = users.find((u) => u.me), top = rankOf(meU?.role) >= 3;   // 내가 최고 관리자인가 (그 사람에게만 그 역할로 옴)
  const cur = sel === "new" ? null : users.find((u) => u.id === sel) || users[0];
  const fixed = top ? ["owner", "admin"] : ["admin"];   // 고정 권한 줄 (최고 관리자 줄은 최고 관리자에게만)
  const fx = gid && gid[0] === "@" && fixed.includes(gid.slice(1)) ? gid.slice(1) : null;
  const curG = gid === "new" || fx ? null : groups.find((g) => g.id === gid) || (gid ? null : groups[0]);
  const saveFixed = async (role, people) => {   // 넣은 사람은 그 역할로 (빼는 것은 다른 권한에 넣는 것)
    for (const u of users) { if (people.includes(u.id) && u.role !== role && !await post({ act: "edit", name: u.id, role, grp: "" })) return null; }
    E.toast("저장됨"); return () => {};
  };
  const dropOn = async (e, key, name) => {   // 사람 줄을 끌어다 권한 줄에 놓음
    e.preventDefault(); setOver(null);
    const id = e.dataTransfer.getData("text/plain");
    if (id) leave(async () => { if (await post(key[0] === "@" ? { act: "edit", name: id, role: key.slice(1), grp: "" } : { act: "edit", name: id, role: "edit", grp: key })) { setGid(key); E.toast(`${name}에 넣음`); } }, cur?.id === id ? ["member", "group"] : ["group"]);
  };
  // 사람·권한을 고름: 고치던 칸이 닫히면 먼저 묻는다
  const openG = (k) => leave(() => setGid(k), (gid === "new" ? "new" : fx ? "@" + fx : curG?.id) === k ? [] : ["group"]);
  const openU = (u) => { const g = rankOf(u.role) >= 2 ? "@" + u.role : u.grp || gid, now = gid === "new" ? "new" : fx ? "@" + fx : curG?.id;
    leave(() => { setSel(u.id); setGid(g); }, [...(sel === "new" || cur?.id !== u.id ? ["member"] : []), ...(g && g !== now ? ["group"] : [])]); };
  const shown = users.filter((u) => !q || (u.name + " " + u.id).toLowerCase().includes(q.toLowerCase()));
  const st = (u) => (!u.active ? <span className="um-st off">막힘</span> : u.windows ? <span className="um-st on">접속 중</span> : <span className="um-st">{u.seen ? ago(u.seen) : "-"}</span>);
  // 규칙 하나: 최고 관리자는 모두, 그 밖에는 나보다 낮은 역할만 고침(나 자신은 고침)
  const mayEdit = (u) => u.me || top || rankOf(u.role) < rankOf(meU?.role);
  // 상세 제목 줄 왼쪽에 떨어뜨리는 버튼: 삭제(두 번) · 추방(두 번)/다시 허용
  const extra = (u) => !u.me && mayEdit(u) ? <div className="um-x" onMouseLeave={() => setAsk(null)}>
    <button type="button" className="btn danger" onClick={() => twice("del:" + u.id, async () => { if (await post({ act: "del", name: u.id })) setSel(null); })}>{ask === "del:" + u.id ? "한 번 더 누르면 삭제" : "삭제"}</button>
    {u.active
      ? <button type="button" className="btn" onClick={() => twice("off:" + u.id, () => post({ act: "off", name: u.id }))}>{ask === "off:" + u.id ? "한 번 더 누르면 추방" : "추방"}</button>
      : <button type="button" className="btn" onClick={() => post({ act: "on", name: u.id })}>다시 허용</button>}
  </div> : null;
  return (
    <div className="um-pg">
      <PageHead title="인원 관리" />
      {/* 한 화면 4등분: 위 = 사람(목록 | 계정), 아래 = 권한(묶음 목록 | 내용·들어 있는 사람). 탭으로 나누지 않는다.
          사람 줄을 끌어다 권한 줄에 놓으면 그 권한에 들어간다(사람을 누르면 그 사람의 권한이 아래에서 같이 골라짐) */}
      <div className="um um-p">
        <div className="um-l">
          <div className="um-lh"><b>사람</b><span className="sub">{users.length}명</span><span className="um-sp" />
            <button type="button" className="btn sm primary" onClick={() => leave(() => setSel("new"), sel === "new" ? [] : ["member"])}><Icon n="add" />사람 추가</button></div>
          <input type="text" className="um-q" placeholder="찾기" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="um-rows">
            {shown.map((u) => (
              <div key={u.id} className={"um-row" + (cur && sel !== "new" && cur.id === u.id ? " on" : "")} draggable={!u.me && mayEdit(u)} onDragStart={(e) => e.dataTransfer.setData("text/plain", u.id)}
                onClick={() => openU(u)}>
                <Avatar name={u.name || u.id} />
                <span className="um-nm"><b>{rankOf(u.role) >= 3 ? <span className="crown" title={ROLE_NAME[u.role]}><Icon n="crown" /></span> : null}{u.name || u.id}</b><span className="muted small">{rankOf(u.role) >= 2 ? ROLE_NAME[u.role] : groups.find((g) => g.id === u.grp)?.name || ""}</span></span>
                {st(u)}
              </div>
            ))}
          </div>
        </div>
        <div className="um-r">
          {sel === "new" ? <MemberForm key="new" top={top} groups={groups} onSave={(v) => save(v)} />
          : cur ? (mayEdit(cur)
            ? <MemberForm key={cur.id + ":" + cur.role + cur.grp + pwOf(cur) + (d?.loose || []).join()} loose={d?.loose} co={me?.coName} top={top} init={cur} groups={groups} onSave={(v) => save(v, cur.id)} extra={extra(cur)} />
            : <MemberForm key={cur.id + ":" + cur.grp} top={top} init={cur} groups={groups} ro />)
          : null}
        </div>
      </div>
      <div className="um um-g">
        <div className="um-l">
          <div className="um-lh"><b>권한</b><span className="sub">{groups.length + fixed.length}건</span><span className="um-sp" />
            <button type="button" className="btn sm primary" onClick={() => openG("new")}><Icon n="add" />권한 추가</button></div>
          <div className="um-rows">
            {fixed.map((r) => (
              <div key={r} className={"um-row" + (fx === r ? " on" : "") + (over === "@" + r ? " over" : "")} onClick={() => openG("@" + r)}
                onDragOver={top ? (e) => { e.preventDefault(); setOver("@" + r); } : undefined} onDragLeave={() => setOver(null)} onDrop={top ? (e) => dropOn(e, "@" + r, ROLE_NAME[r]) : undefined}>
                <span className="um-nm"><b>{rankOf(r) >= 3 ? <span className="crown"><Icon n="crown" /></span> : null}{ROLE_NAME[r]}</b></span>
                <span className="um-st">{users.filter((u) => u.role === r).length}명</span>
              </div>))}
            {groups.map((g) => (
              <div key={g.id} className={"um-row" + (curG?.id === g.id ? " on" : "") + (over === g.id ? " over" : "")} onClick={() => openG(g.id)}
                onDragOver={(e) => { e.preventDefault(); setOver(g.id); }} onDragLeave={() => setOver(null)} onDrop={(e) => dropOn(e, g.id, g.name)}>
                <span className="um-nm"><b>{g.name}</b></span>
                <span className="um-st">{users.filter((u) => u.grp === g.id).length}명</span>
              </div>))}
          </div>
        </div>
        <div className="um-r">
          {fx ? <FixedForm key={fx + ":" + users.filter((u) => u.role === fx).map((u) => u.id).join()} role={fx} users={users} top={top} onSave={(pp) => saveFixed(fx, pp)} />
          : gid === "new" ? <GroupForm key="new" projects={S.projects} users={users} onSave={(v) => saveG(v)} />
          : curG ? <GroupForm key={curG.id + ":" + users.filter((u) => u.grp === curG.id).map((u) => u.id).join()} init={curG} projects={S.projects} users={users} onSave={(v) => saveG(v, curG.id)}
              extra={<div className="um-x" onMouseLeave={() => setAsk(null)}><button type="button" className="btn danger" onClick={() => twice("gdel:" + curG.id, async () => { if (await post({ act: "gdel", id: curG.id })) setGid(null); })}>{ask === "gdel:" + curG.id ? "한 번 더 누르면 삭제" : "삭제"}</button></div>} />
          : null}
        </div>
      </div>
    </div>
  );
}
