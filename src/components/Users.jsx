import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { openModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";
import { useStore } from "../lib/store.js";

// 상단바: 내 이름 · 로그아웃, (관리자만) "접속 N명" → 인원 관리
const ago = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? "방금" : m < 60 ? m + "분 전" : m < 1440 ? Math.floor(m / 60) + "시간 전" : Math.floor(m / 1440) + "일 전"; };
const getUsers = () => fetch("/api/users", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

// 상단바 오른쪽: (관리자만) 접속 N명 · 내 이름 · 로그아웃
export function Account() {
  const [me, setMe] = useState(null);
  useEffect(() => { fetch("/api/me", { cache: "no-store" }).then((r) => r.json()).then(setMe).catch(() => {}); }, []);
  if (!me || !me.id) return null;
  return (
    <>
      {me.admin && <UsersButton />}
      <span className="me-name" style={{ fontSize: 13, color: "var(--dim)", whiteSpace: "nowrap" }}>{me.id}</span>
      <button className="btn ghost icon" title="로그아웃" onClick={() => (location.href = "/__logout")}>
        <svg className="ico" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
      </button>
    </>
  );
}

// 접속 인원 버튼: 15초마다 갱신
function UsersButton() {
  const [n, setN] = useState(null);
  useEffect(() => {
    let live = true;
    const load = () => getUsers().then((d) => live && d && setN(d.users.filter((u) => u.windows).length));
    load();
    const t = setInterval(load, 15000);
    return () => { live = false; clearInterval(t); };
  }, []);
  if (n == null) return null;
  return (
    <button className="btn" onClick={() => openModal(UsersModal, { onCount: setN })} title="인원 관리">
      <svg className="ico" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
      <span>접속 {n}명</span>
    </button>
  );
}

const ROLES = [["edit", "고치기"], ["view", "보기만"]];
const randPw = () => { const c = "abcdefghjkmnpqrstuvwxyz23456789"; return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => c[b % c.length]).join(""); };

// 사람 추가·수정 칸: 이름 · 비밀번호 · 권한 · 볼 수 있는 프로젝트
function MemberForm({ init, projects, onSave, onCancel }) {
  const edit = !!init;
  const [v, setV] = useState(() => ({ name: init?.id || "", pw: "", role: init?.role || "edit", projects: init?.projects ?? null }));
  const set = (k, x) => setV((o) => ({ ...o, [k]: x }));
  const all = v.projects == null;
  const toggle = (id) => set("projects", v.projects.includes(id) ? v.projects.filter((x) => x !== id) : [...v.projects, id]);
  return (
    <div className="note-box" style={{ marginBottom: 12 }} data-nosnap>
      <div className="form">
        <div><label>이름</label><input type="text" maxLength={20} value={v.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div>
          <label>비밀번호{edit ? " (바꿀 때만)" : ""}</label>
          <div style={{ display: "flex", gap: 6 }}>
            <input type="text" value={v.pw} onChange={(e) => set("pw", e.target.value)} style={{ flex: 1 }} autoComplete="off" />
            <button type="button" className="btn sm" onClick={() => set("pw", randPw())}>자동</button>
          </div>
        </div>
        <div><label>권한</label>
          <select value={v.role} onChange={(e) => set("role", e.target.value)}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </div>
        <div className="full"><label>볼 수 있는 프로젝트</label>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px" }}>
            <label style={{ display: "inline-flex", gap: 5, alignItems: "center", fontWeight: 400, color: "var(--text)", margin: 0 }}>
              <input type="checkbox" checked={all} onChange={() => set("projects", all ? [] : null)} />전체
            </label>
            {!all && projects.map((p) => (
              <label key={p.id} style={{ display: "inline-flex", gap: 5, alignItems: "center", fontWeight: 400, color: "var(--text)", margin: 0 }}>
                <input type="checkbox" checked={v.projects.includes(p.id)} onChange={() => toggle(p.id)} />{p.name}
              </label>
            ))}
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", marginTop: 10 }}>
        <button type="button" className="btn sm" onClick={onCancel}>취소</button>
        <button type="button" className="btn sm primary" onClick={() => onSave(v)}>{edit ? "저장" : "추가"}</button>
      </div>
    </div>
  );
}

// 인원 관리 (관리자만): 사람 추가 · 수정(이름·비밀번호·권한·프로젝트) · 막기/풀기 · 삭제, 접속 상태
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
  const projName = (ids) => (ids == null ? "전체" : ids.map((id) => S.projects.find((p) => p.id === id)?.name).filter(Boolean).join(", ") || "없음");
  const save = async (v, old) => {
    const body = old
      ? { act: "edit", name: old, newName: v.name, pw: v.pw || undefined, role: v.role, projects: v.projects }
      : { act: "add", name: v.name, pw: v.pw, role: v.role, projects: v.projects };
    if (await post(body)) { setForm(null); if (!old) E.toast(`${v.name} 추가됨`); }
  };
  const users = d?.users || [];
  return (
    <Modal title={`인원 관리 · 접속 ${users.filter((u) => u.windows).length}명`} wide buttons={[{ l: "사람 추가", cls: "left primary", fn: () => setForm("new") }, { l: "닫기", close: true }]}>
      {form === "new" && <MemberForm projects={S.projects} onSave={(v) => save(v)} onCancel={() => setForm(null)} />}
      {d && (
        <div className="tbl-wrap">
          <table className="t">
            <thead><tr><th>이름</th><th>권한</th><th>프로젝트</th><th>상태</th><th>마지막 활동</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => (
                form === u.id ? (
                  <tr key={u.id}><td colSpan={6}><MemberForm init={u} projects={S.projects} onSave={(v) => save(v, u.id)} onCancel={() => setForm(null)} /></td></tr>
                ) : (
                  <tr key={u.id}>
                    <td>{u.id}{u.me ? " · 나" : ""}</td>
                    <td>{u.admin ? "관리자" : u.role === "view" ? "보기만" : "고치기"}</td>
                    <td>{u.admin ? "전체" : projName(u.projects)}</td>
                    <td>{!u.active ? <span style={{ color: "var(--danger)" }}>막힘</span>
                      : u.windows ? <b style={{ color: "var(--accent)" }}>접속 중{u.windows > 1 ? ` · 창 ${u.windows}개` : ""}</b>
                      : <span style={{ color: "var(--dim)" }}>{u.seen ? "나감" : "-"}</span>}</td>
                    <td>{u.seen ? ago(u.seen) : ""}</td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }} onMouseLeave={() => setAsk(null)}>
                      {!u.admin && <>
                        <button type="button" className="btn sm" onClick={() => setForm(u.id)}>수정</button>{" "}
                        {u.active
                          ? <button type="button" className="btn sm danger" onClick={() => twice("off:" + u.id, () => post({ act: "off", name: u.id }))}>{ask === "off:" + u.id ? "정말 추방?" : "추방"}</button>
                          : <button type="button" className="btn sm" onClick={() => post({ act: "on", name: u.id })}>다시 허용</button>}{" "}
                        <button type="button" className="btn sm ghost" onClick={() => twice("del:" + u.id, () => post({ act: "del", name: u.id }))}>{ask === "del:" + u.id ? "정말 삭제?" : "삭제"}</button>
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
