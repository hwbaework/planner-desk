import { useRef, useState } from "react";
import * as E from "../../legacy/engine.js";
import { DelIcon, Icon } from "../../components/ui.jsx";

// WBS에 직접 만드는 컬럼 (프로젝트마다): 간트 표 머리 오른쪽 버튼 메뉴(ColMenu) 아래에 붙는다.
// 컬럼마다 이름 칸(고치면 Enter·바깥 누르기로 저장) + 삭제(두 번), 맨 아래 "컬럼 추가" → 이름 적고 Enter.
// 값은 간트 왼쪽 표의 그 칸을 두 번 눌러 적는다.
export default function WbsCols({ p }) {
  const cols = E.wbsCols(p.id);
  const [adding, setAdding] = useState(false);
  const inp = useRef(null);

  const add = () => {
    const v = (inp.current?.value || "").trim();
    setAdding(false);
    if (!v) return;
    p.wbsCols = [...cols, { id: E.uid("c"), name: v }]; E.commit();
  };
  const rename = (c, v) => {
    v = v.trim();
    if (v && v !== c.name) { c.name = v; E.commit(); }
  };
  const remove = (c) => {
    p.wbsCols = cols.filter((x) => x.id !== c.id);
    E.S.wbs.forEach((w) => { if (w.projectId === p.id && w.cf) delete w.cf[c.id]; });
    E.commit(); E.toast("삭제했어", true);
  };
  const keys = (e) => { if (e.key === "Enter") e.target.blur(); };

  return (
    <>
      <div className="sel-sep"></div>
      {cols.map((c) => (
        <div key={c.id} className="col-edit">
          <input type="text" defaultValue={c.name} maxLength={20} aria-label="컬럼 이름" onBlur={(e) => rename(c, e.target.value)} onKeyDown={keys} />
          <DelIcon onDel={() => remove(c)} />
        </div>
      ))}
      {cols.length >= E.WBS_MAX_COLS ? null : adding
        ? <div className="col-edit"><input type="text" ref={inp} autoFocus placeholder="컬럼 이름" maxLength={20} onBlur={add} onKeyDown={keys} /></div>
        : <div className="sel-it" role="menuitem" onClick={() => setAdding(true)}><Icon n="add" />컬럼 추가</div>}
    </>
  );
}
