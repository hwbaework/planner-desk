import { useState } from "react";
import * as E from "../../legacy/engine.js";
import { IconBtn, Icon } from "../../components/ui.jsx";

// WBS에 직접 만드는 컬럼 (프로젝트마다): 이름을 누르면 고치고, 지우기는 두 번 눌러야 지워진다.
// 값은 간트 왼쪽 표의 그 칸을 두 번 눌러 적는다.
export default function WbsCols({ p }) {
  const cols = E.wbsCols(p.id);
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null);

  const add = () => {
    const c = { id: E.uid("c"), name: "새 컬럼" };
    p.wbsCols = [...cols, c]; E.commit(); setEdit(c.id);
  };
  const rename = (c, v) => {
    setEdit(null);
    v = v.trim();
    if (v && v !== c.name) { c.name = v; E.commit(); }
  };
  const remove = (c) => {
    if (del !== c.id) { setDel(c.id); return; }
    p.wbsCols = cols.filter((x) => x.id !== c.id);
    E.S.wbs.forEach((w) => { if (w.projectId === p.id && w.cf) delete w.cf[c.id]; });
    setDel(null); E.commit(); E.toast("삭제했어", true);
  };

  return (
    <>
      <span className="muted small">WBS 컬럼</span>
      {cols.map((c) => (
        <span key={c.id} className="chip gt-col">
          {edit === c.id
            ? <input className="gt-col-inp" autoFocus defaultValue={c.name} onFocus={(e) => e.target.select()} onBlur={(e) => rename(c, e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setEdit(null); }} />
            : <span className="cursor-pointer" onClick={() => setEdit(c.id)} title="이름 바꾸기">{c.name}</span>}
          <IconBtn icon="del" title={del === c.id ? "한 번 더 누르면 삭제" : "컬럼 삭제"} className={del === c.id ? "danger" : ""} onClick={() => remove(c)} />
        </span>
      ))}
      {cols.length < E.WBS_MAX_COLS ? <button className="chip" onClick={add}><Icon n="add" />컬럼 추가</button> : null}
    </>
  );
}
