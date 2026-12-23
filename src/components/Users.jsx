import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { openModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";
import { useStore, clearLocal, onRemote } from "../lib/store.js";
import { openTrash } from "./Trash.jsx";
import { Avatar, Icon } from "./ui.jsx";

// 계정: 상단바 내 이름·로그아웃, 왼쪽 맨 아래 관리자 메뉴(인원 관리·휴지통), 인원 관리 창
const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전"; };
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
export function Account() {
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
          <div className="me-h"><Avatar name={me.name || me.id} size={32} /><div><b>{me.name || me.id}</b><span>{me.id}</span></div></div>
          <div className="sel-sep"></div>
          <div className="sel-it" role="menuitem" onClick={go(() => E.openSettings())}><Icon n="settings" />설정</div>
          <div className="sel-it" role="menuitem" onClick={go(() => E.toggleTheme())}><Icon n="contrast" />{dark ? "라이트 모드" : "다크 모드"}</div>
          <div className="sel-sep"></div>
          <div className="sel-it" role="menuitem" onClick={go(() => { clearLocal(); location.href = "/__logout"; })}><Icon n="logout" />로그아웃</div>
        </div>
      ) : null}
    </span>
  );
}

// 로그인한 나 ({ id: 아이디, name: 이름, admin }). 한 번만 물어봄. 화면에 쓰는 내 이름은 name (아이디는 로그인용)
let meP = null;
const ME_EV = "pd-me";
const takeMe = (m) => { E.setAccount(m?.name || m?.id, !!m?.admin, m?.feats || [], !!m?.owner, m?.ro || []); return m; };
export function useMe() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    const get = () => (meP ||= fetch("/api/me", { cache: "no-store" }).then((r) => r.json()).then(takeMe).catch(() => null)).then(setMe);
    get();
    window.addEventListener(ME_EV, get);
    return () => window.removeEventListener(ME_EV, get);
  }, []);
  return me;
}
// 역할·기능 권한이 바뀌면 서버가 데이터를 통째로 다시 보낸다: 그때 내 계정(관리자·만들 수 있는 것)도 다시 받아 메뉴·버튼이 새로고침 없이 새 권한을 따르게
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

// 왼쪽 메뉴 맨 아래: 관리자만 보는 메뉴 (인원 관리 · 휴지통)
export function AdminNav() {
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
      <div className="navi" onClick={() => openModal(UsersModal, { onCount: setN })} data-tip="인원 관리">
        <Icon n="users" /><span className="nm">인원 관리</span><span className="nm-s">인원</span>{n ? <span className="cnt gray" title="지금 접속">{n}</span> : null}
      </div>
      <div className="navi" onClick={openTrash} data-tip="휴지통"><Icon n="del" /><span className="nm">휴지통</span><span className="nm-s">휴지통</span></div>
    </div>
  );
}

const RESET_PW = "a123456789";   // 처음 비밀번호 = 초기화하면 되는 값

// 역할: 최고 관리자(owner, 최고 관리자에게만 이렇게 보임) · 관리자(admin) · 회원(edit)
const ROLE_NAME = { owner: "최고 관리자", admin: "관리자", edit: "회원", view: "회원" };
const rankOf = (r) => (r === "owner" ? 3 : r === "admin" ? 2 : 1);

// 인원 관리 오른쪽 = 고른 사람 상세: 계정(아이디·이름·역할·비밀번호) · 기능 권한 · 보기 권한.
// 버튼은 제목 줄 오른쪽(삭제·추방은 이름 옆, 저장 맨 오른쪽). 모양은 누구나 같고, 고칠 수 있는지는 역할 규칙(ro)으로만
function MemberForm({ init, projects, onSave, top, extra, ro }) {   // ro = 보기만(같은 역할 이상: 칸이 잠기고 저장 없음)
  const edit = !!init, self = !!init?.me;
  const [v, setV] = useState(() => ({ name: init?.id || "", disp: init?.name || "", pw: "", role: init?.role === "view" ? "edit" : init?.role || "edit", projects: init?.projects ?? (edit ? projects.map((p) => p.id) : []), feats: init?.feats ?? [], ro: init?.ro ?? [] }));
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const toggle = (id) => set("projects", v.projects.includes(id) ? v.projects.filter((x) => x !== id) : [...v.projects, id]);
  const all = rankOf(v.role) >= 2;   // 관리자 이상은 기능·프로젝트 모두
  return (
    <div className="um-d" data-nosnap>
      <div className="um-dh">
        {edit ? <Avatar name={init.name || init.id} /> : null}
        <b className="um-dt">{init?.role === "owner" ? <span className="crown" title="최고 관리자"><Icon n="crown" /></span> : null}{edit ? init.name || init.id : "사람 추가"}</b>
        {extra}
        <span className="um-sp" />
        {ro ? null : <button type="button" className="btn primary" onClick={() => onSave(v)}>{edit ? "저장" : "추가"}</button>}
      </div>
      <div inert={ro ? "" : undefined}>
      <div className="um-sec">
        <div className="um-h">계정</div>
        <div className="um-grid">
          <div><label>아이디</label><input type="text" maxLength={20} value={v.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" /></div>
          <div><label>이름</label><input type="text" maxLength={20} value={v.disp} placeholder={v.name} onChange={(e) => set("disp", e.target.value)} /></div>
          <div><label>역할</label>
            <select value={v.role} disabled={!top} title={top ? undefined : "역할은 최고 관리자만 바꿈"} onChange={(e) => set("role", e.target.value)}>
              {(top ? ["edit", "admin", "owner"] : [...new Set(["edit", v.role])]).map((r) => <option key={r} value={r}>{ROLE_NAME[r]}</option>)}
            </select></div>
          {/* 비밀번호: 새 사람은 처음 비밀번호(RESET_PW)로 만들고, 남은 "초기화"를 누르고 저장하면 그 값으로. 나 자신은 새 비밀번호를 직접 적음 */}
          {self ? <div><label>새 비밀번호</label><input type="text" value={v.pw} onChange={(e) => set("pw", e.target.value)} autoComplete="off" /></div>
          : <div><label>비밀번호</label>
            {edit ? <button type="button" className="btn" aria-pressed={!!v.pw} onClick={() => set("pw", v.pw ? "" : RESET_PW)}>{v.pw ? `초기화: ${RESET_PW}` : "초기화"}</button>
              : <input type="text" value={RESET_PW} readOnly />}</div>}
        </div>
      </div>
      {/* 기능 권한 = 새로 만들 수 있는 것(프로젝트 · 팀). 켜 주면 그 사람이 직접 만들고(만든 사람이 팀장) 바로 씀. 서버도 막음 */}
      <div className="um-sec">
        <div className="um-h">기능 권한</div>
        {all ? <div className="um-all">관리자는 모두</div>
        : <div className="perm-row">{[["project", "프로젝트 만들기"], ["team", "팀 만들기"]].map(([k, nm]) => { const on = v.feats.includes(k); return <button type="button" key={k} className={"chip" + (on ? " active" : "")} aria-pressed={on} onClick={() => set("feats", on ? v.feats.filter((x) => x !== k) : [...v.feats, k])}>{nm}</button>; })}</div>}
      </div>
      <div className="um-sec">
        <div className="um-h">보기 권한</div>
        {all ? <div className="um-all">관리자는 모두</div>
        : E.SPACES.map(([k, nm]) => { const own = projects.filter((p) => E.kindOf(p) === k), ids = own.map((p) => p.id), every = ids.every((id) => v.projects.includes(id)); return own.length ? (
          <div key={k} className="perm-row">
            <span className="perm-k">{nm}</span>
            <button type="button" className={"chip" + (every ? " active" : "")} aria-pressed={every} onClick={() => set("projects", every ? v.projects.filter((id) => !ids.includes(id)) : [...new Set([...v.projects, ...ids])])}>모두</button>
            {/* 고른 것마다 오른쪽 칸에서 고침(추가·수정·삭제) | 보기(보이기만)를 바꾼다 */}
            {own.map((p) => { const on = v.projects.includes(p.id), ro = v.ro.includes(p.id); return (
              <span key={p.id} className="perm-pair">
                <button type="button" className={"chip" + (on ? " active" : "")} aria-pressed={on} onClick={() => toggle(p.id)}>{p.name}</button>
                {on ? <button type="button" className={"chip perm-m" + (ro ? " ro" : "")} title={ro ? "보기: 보이기만 (누르면 고침)" : "고침: 추가·수정·삭제 (누르면 보기)"} onClick={() => set("ro", ro ? v.ro.filter((x) => x !== p.id) : [...v.ro, p.id])}>{ro ? "보기" : "고침"}</button> : null}
              </span>); })}
          </div>) : null; })}
      </div>
      </div>
    </div>
  );
}

// 인원 관리 (관리자만): 왼쪽 사람 목록 | 오른쪽 고른 사람 상세(고치고 저장). 목록 위 "사람 추가"·찾기, 줄마다 접속 상태
function UsersModal({ onCount }) {
  const { S } = useStore();
  const [d, setD] = useState(null);
  const [sel, setSel] = useState(null);     // 고른 사람 아이디 | "new"
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState(null);     // 두 번 눌러야 하는 버튼 ("off:이름", "del:이름")
  const show = (x) => { if (!x) return; setD(x); onCount?.(x.users.filter((u) => u.windows).length); };
  useEffect(() => {
    const load = () => getUsers().then(show);
    load();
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
    const ro = (v.ro || []).filter((id) => v.projects.includes(id));   // 안 고른 것의 "보기"는 버림
    const body = old
      ? { act: "edit", name: old, newName: v.name, pw: v.pw || undefined, role: v.role, projects: v.projects, ro, feats: v.feats, disp: v.disp || v.name }
      : { act: "add", name: v.name, pw: RESET_PW, role: v.role, projects: v.projects, ro, feats: v.feats, disp: v.disp || v.name };
    if (await post(body)) { setSel(v.name); E.toast(old ? "저장됨" : `${v.disp || v.name} 추가됨`); }
  };
  const users = d?.users || [];
  const meU = users.find((u) => u.me), top = meU?.role === "owner";   // 내가 최고 관리자인가 (최고 관리자에게만 owner 로 옴)
  const cur = sel === "new" ? null : users.find((u) => u.id === sel) || users[0];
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
    <Modal title="인원 관리" wide buttons={[{ l: "닫기", close: true }]}>
      <div className="um">
        <div className="um-l">
          <div className="um-lh"><b>사람</b><span className="sub">{users.length}명</span><span className="um-sp" />
            <button type="button" className="btn sm primary" onClick={() => setSel("new")}><Icon n="add" />사람 추가</button></div>
          <input type="text" className="um-q" placeholder="찾기" value={q} onChange={(e) => setQ(e.target.value)} />
          <div className="um-rows">
            {shown.map((u) => (
              <div key={u.id} className={"um-row" + (cur && sel !== "new" && cur.id === u.id ? " on" : "")} onClick={() => setSel(u.id)}>
                <Avatar name={u.name || u.id} />
                <span className="um-nm"><b>{u.role === "owner" ? <span className="crown" title="최고 관리자"><Icon n="crown" /></span> : null}{u.name || u.id}</b><span className="muted small">{ROLE_NAME[u.role] || "회원"}</span></span>
                {st(u)}
              </div>
            ))}
          </div>
        </div>
        <div className="um-r">
          {sel === "new" ? <MemberForm key="new" top={top} projects={S.projects} onSave={(v) => save(v)} />
          : cur ? (mayEdit(cur)
            ? <MemberForm key={cur.id} top={top} init={cur} projects={S.projects} onSave={(v) => save(v, cur.id)} extra={extra(cur)} />
            : <MemberForm key={cur.id} top={top} init={cur} projects={S.projects} ro />)
          : null}
        </div>
      </div>
    </Modal>
  );
}
