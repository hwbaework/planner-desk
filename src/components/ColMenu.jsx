import { useEffect } from "react";
import { Icon } from "./ui.jsx";

// 표 머리에서 오른쪽 버튼: 칸 켜기·끄기 메뉴 (shadcn DropdownMenu 모양 = .sel-pop, 보이는 칸은 체크). 타임라인·산출물 표가 같이 씀
// items: [[키, 이름]], hid: 숨긴 키 Set
export function ColMenu({ x, y, items, hid, toggle, close, extraH = 0, children }) {
  useEffect(() => {
    const off = (e) => { if (!e.target.closest?.(".col-menu")) close(); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("mousedown", off, true); document.addEventListener("keydown", key, true); window.addEventListener("resize", close);
    return () => { document.removeEventListener("mousedown", off, true); document.removeEventListener("keydown", key, true); window.removeEventListener("resize", close); };
  }, [close]);
  return (
    <div className="sel-pop proj-menu col-menu" role="menu" style={{ left: Math.min(x, window.innerWidth - 180), top: Math.max(8, Math.min(y, window.innerHeight - 40 - items.length * 32 - extraH)) }}>
      {items.map(([k, l]) => (
        <div key={k} className="sel-it" role="menuitemcheckbox" aria-checked={!hid.has(k)} onClick={() => toggle(k)}>
          {l}{hid.has(k) ? null : <Icon n="check" className="sel-ck" />}
        </div>
      ))}
      {children}
    </div>
  );
}
