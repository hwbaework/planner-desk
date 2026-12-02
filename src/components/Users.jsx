import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { openModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";

// 내 이름 · 로그아웃, 접속자 (관리자 비밀번호로 들어왔을 때만): 상단바 "접속 N명" → 이름별 열린 창 수 · 마지막 활동 · 추방 / 차단 해제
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
      <span className="me-name" style={{ fontSize: 13, color: "var(--dim)", whiteSpace: "nowrap" }}>{me.id}{me.admin ? " (관리자)" : ""}</span>
      <button className="btn ghost icon" title="로그아웃" onClick={() => { if (confirm("로그아웃할까?")) location.href = "/__logout"; }}>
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
    <button className="btn" onClick={() => openModal(UsersModal, { onCount: setN })} title="지금 접속한 사람">
      <svg className="ico" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
      <span>접속 {n}명</span>
    </button>
  );
}

function UsersModal({ onCount }) {
  const [d, setD] = useState(null);
  const show = (x) => { if (!x) return; setD(x); onCount?.(x.users.filter((u) => u.windows).length); };
  useEffect(() => {
    const load = () => getUsers().then(show);
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, []);
  const post = async (path, id) => {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return E.toast(j.error || "실패");
    show(j);
  };
  const kick = (id) => { if (confirm(`'${id}' 접속을 끊고 다시 못 들어오게 할까?`)) post("/api/kick", id); };
  return (
    <Modal title={d ? `접속자 ${d.users.filter((u) => u.windows).length}명` : "접속자"} buttons={[{ l: "닫기", close: true }]}>
      {d && (
        <div className="tbl-wrap">
          <table className="t">
            <thead><tr><th>이름</th><th>상태</th><th>마지막 활동</th><th></th></tr></thead>
            <tbody>
              {d.users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}{u.admin ? " (관리자)" : ""}{u.me ? " · 나" : ""}</td>
                  <td>{u.windows ? <b style={{ color: "var(--accent)" }}>접속 중{u.windows > 1 ? ` · 창 ${u.windows}개` : ""}</b> : <span style={{ color: "var(--dim)" }}>나감</span>}</td>
                  <td>{ago(u.seen)}</td>
                  <td style={{ textAlign: "right" }}>{!u.me && <button type="button" className="btn sm danger" onClick={() => kick(u.id)}>추방</button>}</td>
                </tr>
              ))}
              {d.blocked.map((id) => (
                <tr key={"b:" + id}>
                  <td>{id}</td>
                  <td style={{ color: "var(--danger)" }}>추방됨</td>
                  <td></td>
                  <td style={{ textAlign: "right" }}><button type="button" className="btn sm" onClick={() => post("/api/unblock", id)}>차단 해제</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}
