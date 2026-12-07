import { useRef, useState } from "react";
import * as E from "../../legacy/engine.js";
import { IconBtn, Icon } from "../../components/ui.jsx";

// WBS에 직접 만드는 컬럼 (프로젝트마다): "컬럼 추가"를 누르면 이름 칸(앱 입력칸 그대로) + 추가, Enter 로 추가·Esc 로 닫기.
// 이름을 누르면 고치고, 지우기는 두 번 눌러야 지워진다.
// 값은 간트 왼쪽 표의 그 칸을 두 번 눌러 적는다.
export default function WbsCols({ p }) {
  const cols = E.wbsCols(p.id);
  const [edit, setEdit] = useState(null), [del, setDel] = useState(null), [adding, setAdding] = useState(false);
  const inp = useRef(null);

  const add = () => {
    const v = (inp.current?.value || "").trim();
    setAdding(false);
    if (!v) return;
    p.wbsCols = [...cols, { id: E.uid("c"), name: v }]; E.commit();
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
            ? <input type="text" className="gt-col-inp" autoFocus defaultValue={c.name} onFocus={(e) => e.target.select()} onBlur={(e) => rename(c, e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setEdit(null); }} />
            : <span className="cursor-pointer" onClick={() => setEdit(c.id)} title="이름 바꾸기">{c.name}</span>}
          <IconBtn icon="del" title={del === c.id ? "한 번 더 누르면 삭제" : "컬럼 삭제"} className={del === c.id ? "danger" : ""} onClick={() => remove(c)} />
        </span>
      ))}
      {cols.length >= E.WBS_MAX_COLS ? null : adding
        ? <span className="gt-col-new">
            <input type="text" ref={inp} className="gt-col-inp" autoFocus placeholder="컬럼 이름" maxLength={20} onBlur={add}
              onKeyDown={(e) => { if (e.key === "Enter") add(); if (e.key === "Escape") { inp.current.value = ""; setAdding(false); } }} />
            <button className="btn sm" onMouseDown={(e) => e.preventDefault()} onClick={add}>추가</button>
          </span>
        : <button className="chip" onClick={() => setAdding(true)}><Icon n="add" />컬럼 추가</button>}
    </>
  );
}
