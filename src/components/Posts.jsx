import { useRef, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { openModal, closeModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";
import { Icon, Avatar } from "./ui.jsx";

// 프로젝트 글 (플로우 피드의 고정 글 줄처럼): 프로젝트 대시보드 제목 바로 아래 한 줄씩. 누르면 오른쪽 옆 패널에서 전체 내용.
// 쓰기·고치기·삭제(두 번)도 옆 패널에서. 고정은 핀 아이콘(고정한 글이 위).
// 저장은 프로젝트의 posts {id, at, ts, who, title, text, pin}. 메모·아이디·비밀번호 같은 접속 정보도 여기에 글로 적음
const postTime = (x) => (x.ts ? new Date(x.ts).toLocaleString("sv-SE", { hour12: false }).slice(0, 16) : x.at || "");
const postTitle = (x) => x.title || String(x.text || "").split(/\r?\n/).find((l) => l.trim())?.trim() || "(제목 없음)";
const PinBtn = ({ x }) => (
  <button className={"ico-btn pp-pinb" + (x.pin ? " on" : "")} title={x.pin ? "고정 풀기" : "고정"} aria-label="고정"
    onClick={(e) => { e.stopPropagation(); x.pin = !x.pin; E.commit(); }}><Icon n="pin" /></button>
);
const openPost = (pid, id) => openModal(PostPanel, { pid, id });

export function ProjPosts({ pid }) {
  useStore();
  const p = E.proj(pid) || {};
  const [more, setMore] = useState(false);
  const key = (x) => x.ts || x.at || "";
  // 순서: 고정한 글이 위, 그 안에서는 끌어 놓은 순서(order) — 아직 안 옮긴 글(새 글 포함)은 그 위에 새 것부터
  const ord = (x) => (typeof x.order === "number" ? x.order : -1);
  const posts = [...(p.posts || [])].sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || ord(a) - ord(b) || key(b).localeCompare(key(a)));
  // 줄을 끌어 순서 바꾸기 (같은 묶음 안에서: 고정 글끼리, 안 고정 글끼리). 놓을 자리에 줄 표시
  const dragId = useRef(null);
  const [drop, setDrop] = useState(null);   // { id, after }
  const move = (from, at) => {
    const a = posts.find((x) => x.id === from), t = posts.find((x) => x.id === at.id);
    if (!a || !t || a === t || !a.pin !== !t.pin) return;
    const list = posts.filter((x) => x !== a); list.splice(list.indexOf(t) + (at.after ? 1 : 0), 0, a);
    list.forEach((x, i) => (x.order = i)); E.commit();
  };
  const dnd = (x) => ({
    draggable: true,
    onDragStart: (e) => { dragId.current = x.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", x.id); },
    onDragOver: (e) => { const a = posts.find((y) => y.id === dragId.current); if (!a || a === x || !a.pin !== !x.pin) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; if (drop?.id !== x.id || drop.after !== after) setDrop({ id: x.id, after }); },
    onDrop: (e) => { e.preventDefault(); const from = dragId.current, at = drop; dragId.current = null; setDrop(null); if (from && at) move(from, at); },
    onDragEnd: () => { dragId.current = null; setDrop(null); },
  });
  const shown = more ? posts : posts.slice(0, 5);
  return (
    <div className="card pp-list">
      <div className="card-h"><h3>글</h3>{posts.length ? <span className="sub">{posts.length}건</span> : null}
        <div className="actions"><button className="btn sm" onClick={() => openPost(pid, null)}><Icon n="add" />글 추가</button></div></div>
      {shown.map((x) => (
        <div key={x.id} className={"pp-row" + (x.pin ? " pinned" : "") + (drop?.id === x.id ? (drop.after ? " drop-after" : " drop-before") : "")} onClick={() => openPost(pid, x.id)} {...dnd(x)}>
          <PinBtn x={x} /><span className="nm">{postTitle(x)}</span>
          <span className="pp-meta muted small">{x.who ? <>{x.who} · </> : null}{postTime(x).slice(0, 10)}</span>
        </div>
      ))}
      {posts.length > 5 ? <div className="pp-more"><button className="btn sm ghost" onClick={() => setMore(!more)}>{more ? "접기" : `더 보기 ${posts.length - 5}`}</button></div> : null}
    </div>
  );
}

// 글 하나를 오른쪽 옆 패널로: 열면 바로 제목·내용 칸(누르면 바로 고침, "수정" 버튼 없음). 저장해야 들어감, 고친 채로 닫으면 한 번 알림
function PostPanel({ pid, id }) {
  useStore();
  const p = E.proj(pid) || {}, x = id ? (p.posts || []).find((y) => y.id === id) : null;
  const [title, setTitle] = useState(x?.title || ""), [txt, setTxt] = useState(x?.text || "");
  if (id && !x) return null;
  const save = () => {
    const h = title.trim(), t = txt.trim(); if (!h && !t) return;
    if (x) { x.title = h; x.text = t; } else p.posts = [...(p.posts || []), { id: E.uid("pp"), at: E.today(), ts: new Date().toISOString(), who: E.myName(), title: h, text: t }];
    E.commit(); closeModal();
  };
  const buttons = [
    ...(x ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { p.posts = p.posts.filter((y) => y.id !== id); E.commit(); closeModal(); } }] : []),
    { l: "취소", close: true }, { l: "저장", cls: "primary", fn: save },
  ];
  return (
    <Modal pid={pid} title={x ? E.projName(pid) : "글 추가"} side buttons={buttons}>
      <div className="pp-view">
        {x ? <div className="pp-h">{x.who ? <Avatar name={x.who} withName size={28} /> : null}<span className="muted small">{postTime(x)}</span><PinBtn x={x} /></div> : null}
        <div className="pp-edit">
          <input type="text" className="pp-ti" value={title} placeholder="제목" autoFocus={!x} onChange={(e) => setTitle(e.target.value)} />
          <textarea value={txt} placeholder="여기에 내용을 작성해 주세요" onChange={(e) => setTxt(e.target.value)} />
        </div>
      </div>
    </Modal>
  );
}
