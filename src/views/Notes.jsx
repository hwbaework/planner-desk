import { useEffect, useState } from "react";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { PageHead, Icon } from "../components/ui.jsx";

export const tabs = ["notes"];

// 원본 회의록 링크 (비즈플레이 등): 주소를 붙여넣으면 "열기"로 새 창에서 연다
function NoteLink({ cur }) {
  const [link, setLink] = useState(cur.link || "");
  const save = () => {
    const v = link.trim();
    if (v === (cur.link || "")) return;
    cur.link = v; cur.updatedAt = new Date().toISOString(); E.persist();
  };
  const isUrl = /^https?:\/\//i.test(link.trim());
  return (
    <div className="full flex gap-1.5 items-center">
      <input type="url" value={link} placeholder="원본 회의록 링크 (비즈플레이 등)" className="flex-1 min-w-0"
        onChange={(e) => setLink(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }} />
      {isUrl ? <a className="btn sm flex-none" href={link.trim()} target="_blank" rel="noopener" onMouseDown={save}>열기</a> : null}
    </div>
  );
}

// 삭제: 빨간 글자 버튼, 처음 누르면 "한 번 더 누르면 삭제"(4초)
function NoteDel({ id }) {
  const [arm, setArm] = useState(false);
  useEffect(() => { if (!arm) return; const t = setTimeout(() => setArm(false), 4000); return () => clearTimeout(t); }, [arm]);
  return <button className="btn sm danger" onClick={() => (arm ? E.delNote(id) : setArm(true))}>{arm ? "한 번 더 누르면 삭제" : "삭제"}</button>;
}

// 편집칸은 오프라인판 bindNoteEditor가 id로 찾아 자동 저장을 건다 → 값은 React가 관리하지 않음(defaultValue).
// 메모가 바뀌면 key로 새 칸을 만들고 다시 건다.
function NoteEditor({ cur }) {
  const S = E.S;
  useEffect(() => {
    const el = document.getElementById("noteContent");
    if (!el || el.dataset.bound) return;
    el.dataset.bound = "1";
    E.bindNoteEditor();
  }, []);
  return (
    <>
      <div className="note-head">
        <input type="text" id="noteTitle" defaultValue={cur.title} placeholder="제목 (예: 1015 화면설계 리뷰 회의)" />
        <span className="muted small nowrap" id="noteSaved">저장됨</span>
        <NoteDel id={cur.id} />
        <button className="btn sm" onClick={() => E.copyText(document.getElementById("noteContent").value)}>복사</button>
        <button className="btn sm primary" onClick={() => E.saveNote()}>저장</button>
      </div>
      <div className="form mb-[10px]">{" "}
        <div><select id="noteProj" defaultValue={cur.projectId}>{S.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>{" "}
        <div><input type="date" id="noteDate" defaultValue={cur.date || ""} /></div>{" "}
        <NoteLink cur={cur} />
      </div>{" "}
      <textarea id="noteContent" placeholder="회의 내용, 결정사항, 액션아이템…" defaultValue={cur.content || ""}></textarea>{" "}
    </>
  );
}

export default function Notes() {
  const { S } = useStore();
  const list = S.notes.filter((n) => S.ui.pid === "all" ? !E.proj(n.projectId)?.archived : n.projectId === S.ui.pid).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const cur = S.notes.find((n) => n.id === S.ui.noteId && list.includes(n)) || list[0];
  return (
    <>
      <PageHead title="메모 · 회의록" actions={<button className="btn primary" onClick={() => E.newNote()}><Icon n="add" />메모 추가</button>} />
      <div className="notes-wrap">
        <div className="card note-list">
          {list.length ? list.map((n) => (
            <div key={n.id} className={`note-item ${cur && n.id === cur.id ? "active" : ""}`} onClick={() => { S.ui.noteId = n.id; E.render(); }}>
              <div className="t">{n.title || "(제목 없음)"}</div><div className="m">{n.date || ""} · {E.projName(n.projectId)}</div>
            </div>
          )) : <div className="empty">메모 없음</div>}
        </div>
        <div className="card"><div className="card-b">
          {cur ? <NoteEditor key={cur.id} cur={cur} /> : <div className="empty">왼쪽에서 메모를 고르거나 새로 만들어</div>}
        </div></div>
      </div>
    </>
  );
}
