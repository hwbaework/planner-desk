import { useEffect, useRef } from "react";
import * as E from "../legacy/engine.js";
import { Icon } from "./ui.jsx";
import { fillForm } from "../lib/forms.js";

// "양식 복사" 메뉴 (shadcn DropdownMenu 모양 = .sel-pop): 버튼 위로 펼침. 줄을 누르면 양식을 복사.
//  업무·이슈 창에서 씀(그 창 값으로 채움). 메모 화면은 늘 보이는 "보고 양식" 카드(Notes.jsx)
export function CopyMenu({ at, items, v, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const off = (e) => { if (!ref.current?.contains(e.target)) close(); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("mousedown", off, true); document.addEventListener("keydown", key, true);
    return () => { document.removeEventListener("mousedown", off, true); document.removeEventListener("keydown", key, true); };
  }, [close]);
  const list = items.filter((f) => !f.only || f.only(v));
  return (
    <div ref={ref} className="sel-pop" role="menu" style={{ ...(at.x > window.innerWidth / 2 ? { right: window.innerWidth - at.r } : { left: at.x }), ...(at.y > 320 ? { bottom: window.innerHeight - at.y + 4 } : { top: at.b + 4 }) }}>
      {list.map((f) => (
        <div key={f.id} className="sel-it" role="menuitem" title={f.where} onClick={() => { E.copyText(fillForm(f, v), `${f.l} 양식 복사됨`); close(); }}>
          <Icon n="copy" />{f.l}<span className="cmd-sub" style={{ marginLeft: "auto", paddingLeft: 12 }}>{f.where}</span>
        </div>
      ))}
    </div>
  );
}

// 누른 버튼 위치: 위에 자리가 있으면 그 위로(없으면 아래로), 화면 오른쪽 버튼이면 오른쪽 끝을 맞춤
export const btnAt = (el = document.activeElement) => { const r = el?.getBoundingClientRect(); return r && r.width ? { x: r.left, r: r.right, y: r.top, b: r.bottom } : { x: 200, r: 300, y: 400, b: 420 }; };
