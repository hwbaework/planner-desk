import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { openModal, closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { PageHead, Icon, Avatar } from "../components/ui.jsx";
import { Concept } from "./Dashboard.jsx";

export const tabs = ["feed"];

// 피드 (플로우 프로젝트 피드처럼): 위 칸에 제목·내용을 적어 "글 추가" → 아래 "전체"에 글 카드가 쌓임 (새 글이 위).
// 고정한 글은 맨 위 노란 줄. 글을 누르면 오른쪽 옆 패널에서 전체 내용 (수정·삭제, 고정은 핀 아이콘).
// 저장은 프로젝트의 posts {id, at, ts, who, title, text, pin}. 아이디·비밀번호 같은 접속 정보도 여기에 글로 적음.
// 전체 보기에서는 모든 프로젝트 글을 같이 보고, 쓸 때 프로젝트를 고름
const postTime = (x) => (x.ts ? new Date(x.ts).toLocaleString("sv-SE", { hour12: false }).slice(0, 16) : x.at || "");
const postTitle = (x) => x.title || String(x.text || "").split(/\r?\n/).find((l) => l.trim())?.trim() || "(제목 없음)";
const ProjTag = ({ id }) => <span className="ptag"><i style={{ background: E.projColor(id) }}></i>{E.projName(id)}</span>;
const findPost = (pid, id) => (E.proj(pid)?.posts || []).find((y) => y.id === id);
const PinBtn = ({ x, cls = "" }) => (
  <button className={"ico-btn pp-pinb " + cls + (x.pin ? " on" : "")} title={x.pin ? "고정 풀기" : "고정"} aria-label="고정"
    onClick={(e) => { e.stopPropagation(); x.pin = !x.pin; E.commit(); }}><Icon n="pin" /></button>
);

export default function Feed() {
  const { S } = useStore();
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const ps = pid ? [E.proj(pid)] : E.activeProjects();
  const [title, setTitle] = useState(""), [txt, setTxt] = useState(""), [more, setMore] = useState(false), [to, setTo] = useState("");
  const posts = ps.flatMap((p) => (p.posts || []).map((x) => ({ x, pid: p.id }))).sort((a, b) => (b.x.ts || b.x.at || "").localeCompare(a.x.ts || a.x.at || ""));
  const pins = posts.filter((o) => o.x.pin);
  const target = pid || to || ps[0]?.id;
  const add = () => {
    const t = txt.trim(), h = title.trim(), p = E.proj(target); if ((!t && !h) || !p) return;
    p.posts = [...(p.posts || []), { id: E.uid("pp"), at: E.today(), ts: new Date().toISOString(), who: E.myName(), title: h, text: t }]; E.commit(); setTxt(""); setTitle("");
  };
  const open = (o) => openModal(PostPanel, { pid: o.pid, id: o.x.id });
  const shown = more ? posts : posts.slice(0, 20);
  return (
    <>
      <PageHead title="피드" />
      <div className="pfeed">
        {ps.length ? <div className="card pp-new">
          {!pid ? <select value={target} onChange={(e) => setTo(e.target.value)}>{ps.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select> : null}
          <input type="text" value={title} placeholder="제목" onChange={(e) => setTitle(e.target.value)} />
          <textarea value={txt} placeholder="여기에 내용을 작성해 주세요" onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); add(); } }} />
          <div className="pp-btns"><button className="btn primary" onClick={add} disabled={!txt.trim() && !title.trim()}><Icon n="add" />글 추가</button></div>
        </div> : null}
        <div className="pp-all">전체 <span className="muted">{posts.length}</span></div>
        {pins.length ? <div className="pp-pins">{pins.map((o) => <div key={o.x.id} className="pp-pin" onClick={() => open(o)}><Icon n="pin" /><span className="nm">{postTitle(o.x)}</span>{!pid ? <ProjTag id={o.pid} /> : null}</div>)}</div> : null}
        {!posts.length ? <div className="empty">아직 글이 없어</div> : null}
        {shown.map((o) => (
          <div key={o.x.id} className="card pp-i" onClick={() => open(o)}>
            <div className="pp-h">{o.x.who ? <Avatar name={o.x.who} withName size={28} /> : null}<span className="muted small">{postTime(o.x)}</span>{!pid ? <ProjTag id={o.pid} /> : null}<PinBtn x={o.x} /></div>
            {o.x.title ? <div className="pp-t">{o.x.title}</div> : null}
            {o.x.text ? <div className="pp-x"><Concept t={o.x.text} /></div> : null}
          </div>
        ))}
        {posts.length > 20 ? <div className="pp-more"><button className="btn sm ghost" onClick={() => setMore(!more)}>{more ? "접기" : `더 보기 ${posts.length - 20}`}</button></div> : null}
      </div>
    </>
  );
}

// 글 하나를 오른쪽 옆 패널로: 처음엔 읽기, "수정"을 누르면 제목·내용 칸. 고정은 핀 아이콘, 삭제는 두 번
function PostPanel({ pid, id }) {
  useStore();
  const x = findPost(pid, id);
  const [edit, setEdit] = useState(false), [title, setTitle] = useState(x?.title || ""), [txt, setTxt] = useState(x?.text || "");
  if (!x) return null;
  const p = E.proj(pid);
  const save = () => { if (!txt.trim() && !title.trim()) return; x.title = title.trim(); x.text = txt.trim(); E.commit(); setEdit(false); };
  const buttons = [
    { l: "삭제", cls: "danger left", twice: true, fn: () => { p.posts = p.posts.filter((y) => y.id !== id); E.commit(); closeModal(); } },
    ...(edit ? [{ l: "취소", fn: () => { setEdit(false); setTitle(x.title || ""); setTxt(x.text || ""); } }, { l: "저장", cls: "primary", fn: save }] : [{ l: "수정", cls: "primary", fn: () => setEdit(true) }]),
  ];
  return (
    <Modal title={E.projName(pid)} side buttons={buttons}>
      <div className="pp-view">
        <div className="pp-h">{x.who ? <Avatar name={x.who} withName size={28} /> : null}<span className="muted small">{postTime(x)}</span><PinBtn x={x} /></div>
        {edit ? <div className="pp-edit">
          <input type="text" value={title} placeholder="제목" onChange={(e) => setTitle(e.target.value)} />
          <textarea autoFocus value={txt} onChange={(e) => setTxt(e.target.value)} />
        </div> : <>{x.title ? <div className="pp-t">{x.title}</div> : null}{x.text ? <div className="pp-x"><Concept t={x.text} /></div> : null}</>}
      </div>
    </Modal>
  );
}
