import { useEffect, useRef, useState } from "react";
import { onToast } from "../lib/store.js";
import * as E from "../legacy/engine.js";

// 오른쪽 아래 알림 카드 (shadcn Sonner 모양). 되돌리기 버튼이 있으면 6초, 제목 있는 알림(확인 필요 등)은 10초, 그 밖엔 2.6초
export default function Toast() {
  const [t, setT] = useState(null);
  const timer = useRef(null);
  useEffect(() => onToast((x) => {
    setT(x); clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), x.ms || (x.withUndo ? 6000 : 2600));
  }), []);
  const click = t?.onClick ? () => { t.onClick(); setT(null); } : undefined;
  return (
    <div id="toast" className={(t?.level === "danger" ? "danger" : "") + (t?.title ? " has-title" : "") + (click ? " clickable" : "")} style={{ display: t ? "flex" : "none" }} onClick={click}>
      <i className="toast-dot"></i>
      {t?.title ? <div className="toast-body"><b>{t.title}</b><span>{t.text}</span></div> : <span>{t?.text}</span>}
      {t?.withUndo && <> <button className="btn sm" style={{ marginLeft: "auto" }} onClick={() => E.undo()}>되돌리기</button></>}
    </div>
  );
}
