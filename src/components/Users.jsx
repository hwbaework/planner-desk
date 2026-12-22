import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { openModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";
import { useStore, clearLocal } from "../lib/store.js";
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
  const me = useMe(), { S } = useStore();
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
const takeMe = (m) => { E.setAccount(m?.name || m?.id, !!(m?.admin || m?.role === "admin")); return m; };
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

// 사람 추가·수정 칸: 이름 · 역할(일반/관리자) · 비밀번호 · 볼 수 있는 프로젝트(하나씩 고름. 새 프로젝트는 여기 체크해야 보임)
// 관리자 역할 = 인원 관리·휴지통·모든 프로젝트. 처음 관리자(비밀번호만으로 들어오는 사람)는 역할을 못 바꿈
function MemberForm({ init, projects, onSave, onCancel, top }) {
  const isAdmin = !!init?.admin;   // 처음 관리자: 칸 모양은 같고 아이디·역할은 보이기만(누를 수 없음), 프로젝트는 늘 전부
  const edit = !!init;
  // 고칠 때는 지금 이름을 채워 둠 → 아이디만 바꿔도 이름은 그대로. 처음 관리자는 역할이 늘 관리자
  const [v, setV] = useState(() => ({ name: init?.id || "", disp: init?.name || "", pw: "", role: init?.admin || init?.role === "admin" ? "admin" : "edit", projects: init?.projects ?? (edit ? projects.map((p) => p.id) : []) }));
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const toggle = (id) => set("projects", v.projects.includes(id) ? v.projects.filter((x) => x !== id) : [...v.projects, id]);
  return (
    <div className="note-box" style={{ marginBottom: 12 }} data-nosnap>
      {/* 한 줄: 이름 · 비밀번호(자동) · 취소 · 저장. 좁으면 아래로 넘어감 */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
        <div style={{ flex: "1 1 130px", minWidth: 0 }}><label>아이디</label><input type="text" maxLength={20} value={v.name} disabled={isAdmin} title={isAdmin ? "관리자 아이디는 바꿀 수 없음" : undefined} onChange={(e) => set("name", e.target.value)} style={{ width: "100%" }} autoComplete="off" /></div>
        <div style={{ flex: "1 1 130px", minWidth: 0 }}><label>이름</label><input type="text" maxLength={20} value={v.disp} placeholder={v.name} onChange={(e) => set("disp", e.target.value)} style={{ width: "100%" }} /></div>
        <div style={{ flex: "0 0 110px" }}><label>역할</label>
          <select value={v.role} disabled={isAdmin || !top} title={top ? undefined : "역할은 최고 관리자만 바꿈"} onChange={(e) => set("role", e.target.value)} style={{ width: "100%" }}>
            <option value="edit">일반</option><option value="admin">관리자</option>
          </select></div>
        {/* 비밀번호: 새 사람은 처음 비밀번호(RESET_PW)로 만들고, 있는 사람은 "초기화"를 누르고 저장하면 그 값으로. 처음 관리자만 직접 적음 */}
        {isAdmin ? <div style={{ flex: "1 1 188px", minWidth: 0 }}><label>새 비밀번호</label>
          <input type="text" value={v.pw} onChange={(e) => set("pw", e.target.value)} style={{ width: "100%" }} autoComplete="off" /></div>
        : <div style={{ flex: "none", display: "flex", flexDirection: "column" }}><label>비밀번호</label>
          {edit ? <button type="button" className="btn" aria-pressed={!!v.pw} onClick={() => set("pw", v.pw ? "" : RESET_PW)}>{v.pw ? `초기화: ${RESET_PW}` : "초기화"}</button>
            : <input type="text" value={RESET_PW} readOnly style={{ width: 128 }} />}</div>}
        <div style={{ display: "flex", gap: 6, flex: "none", marginLeft: "auto" }}>
          <button type="button" className="btn" onClick={onCancel}>취소</button>
          <button type="button" className="btn primary" onClick={() => onSave(v)}>{edit ? "저장" : "추가"}</button>
        </div>
      </div>
      {!isAdmin && v.role !== "admin" && <div style={{ marginTop: 12 }}><label>볼 수 있는 프로젝트 · 팀</label>
        {E.SPACES.map(([k, nm]) => { const own = projects.filter((p) => E.kindOf(p) === k), ids = own.map((p) => p.id), every = ids.every((id) => v.projects.includes(id)); return own.length ? (
          <div key={k} className="perm-row">
            <span className="perm-k">{nm}</span>
            <button type="button" className={"chip" + (every ? " active" : "")} aria-pressed={every} onClick={() => set("projects", every ? v.projects.filter((id) => !ids.includes(id)) : [...new Set([...v.projects, ...ids])])}>모두</button>
            {own.map((p) => { const on = v.projects.includes(p.id); return <button type="button" key={p.id} className={"chip" + (on ? " active" : "")} aria-pressed={on} onClick={() => toggle(p.id)}>{p.name}</button>; })}
          </div>) : null; })}
      </div>}
    </div>
  );
}

// 인원 관리 (관리자만): 사람 추가 · 수정(이름·비밀번호·볼 수 있는 프로젝트) · 추방/다시 허용 · 삭제, 접속 상태
function UsersModal({ onCount }) {
  const { S } = useStore();
  const [d, setD] = useState(null);
  const [form, setForm] = useState(null);   // null | "new" | 이름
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
  const projName = (ids) => (ids == null ? "모두" : ids.map((id) => S.projects.find((p) => p.id === id)?.name).filter(Boolean).join(", ") || "없음");
  const save = async (v, old) => {
    const body = old === "#admin"
      ? { act: "admin", disp: v.disp || v.name, pw: v.pw || undefined }
      : old
      ? { act: "edit", name: old, newName: v.name, pw: v.pw || undefined, role: v.role, projects: v.projects, disp: v.disp || v.name }
      : { act: "add", name: v.name, pw: RESET_PW, role: v.role, projects: v.projects, disp: v.disp || v.name };
    if (await post(body)) { setForm(null); if (!old) E.toast(`${v.disp || v.name} 추가됨`); }
  };
  const users = d?.users || [];
  const top = users.some((u) => u.me && u.admin);   // 최고 관리자(처음 관리자)로 들어와 있나
  return (
    <Modal title={`인원 관리 · 접속 ${users.filter((u) => u.windows).length}명`} wide buttons={[{ l: "사람 추가", cls: "left primary", fn: () => setForm("new") }, { l: "닫기", close: true }]}>
      {form === "new" && <MemberForm top={top} projects={S.projects} onSave={(v) => save(v)} onCancel={() => setForm(null)} />}
      {d && (
        <div className="tbl-wrap">
          <table className="t">
            <thead><tr><th>이름 (아이디)</th><th>볼 수 있는 프로젝트 · 팀</th><th style={{ whiteSpace: "nowrap" }}>상태</th><th style={{ whiteSpace: "nowrap" }}>마지막 활동</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                form === u.id ? (
                  <tr key={u.id}><td colSpan={5} style={{ padding: "8px 0" }}><MemberForm top={top} init={u} projects={S.projects} onSave={(v) => save(v, u.admin ? "#admin" : u.id)} onCancel={() => setForm(null)} /></td></tr>
                ) : (
                  <tr key={u.id}>
                    <td style={{ whiteSpace: "nowrap" }}>{u.admin && top ? <span className="crown" title="최고 관리자"><Icon n="crown" /></span> : null}<Avatar name={u.name || u.id} withName />{u.name && u.name !== u.id ? <span className="muted small"> ({u.id})</span> : null}{u.admin || u.role === "admin" ? <span className="muted small"> 관리자</span> : null}{u.me ? <span className="muted small"> · 나</span> : null}</td>
                    <td style={{ whiteSpace: "normal", wordBreak: "keep-all" }}>{u.admin || u.role === "admin" ? "모두" : projName(u.projects)}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{!u.active ? <span style={{ color: "var(--danger)" }}>막힘</span>
                      : u.windows ? <b style={{ color: "var(--accent)" }}>접속 중{u.windows > 1 ? ` · 창 ${u.windows}개` : ""}</b>
                      : <span style={{ color: "var(--dim)" }}>{u.seen ? "나감" : "-"}</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{u.seen ? ago(u.seen) : ""}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }} onMouseLeave={() => setAsk(null)}>
                      {top || u.me || !(u.admin || u.role === "admin") ? <button type="button" className="btn sm" onClick={() => setForm(u.id)}>수정</button> : null}
                      {!u.admin && !u.me && (top || u.role !== "admin") && <>{" "}
                        {u.active
                          ? <button type="button" className="btn sm danger" onClick={() => twice("off:" + u.id, () => post({ act: "off", name: u.id }))}>{ask === "off:" + u.id ? "한 번 더 누르면 추방" : "추방"}</button>
                          : <button type="button" className="btn sm" onClick={() => post({ act: "on", name: u.id })}>다시 허용</button>}{" "}
                        <button type="button" className="btn sm danger" onClick={() => twice("del:" + u.id, () => post({ act: "del", name: u.id }))}>{ask === "del:" + u.id ? "한 번 더 누르면 삭제" : "삭제"}</button>
                      </>}
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
