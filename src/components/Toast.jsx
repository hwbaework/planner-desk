import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { onToast } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { Icon } from "./ui.jsx";

// 오른쪽 아래 알림 (shadcn/ui Toast — Base UI Toast 모양): 여러 개가 겹쳐 쌓이고(뒤의 것은 조금 작게 위로 살짝),
// 마우스를 올리면 펼쳐져 다 보임(올린 동안은 안 사라짐). 제목 + 설명, 마우스를 올리면 오른쪽 위 x.
// 되돌리기 버튼이 있으면 6초, 제목 있는 알림(확인 필요 등)은 10초, 그 밖엔 4초. 한 번에 3개까지 보임
const GAP = 8, PEEK = 10, MAX = 3;
let seq = 0;

export default function Toast() {
  const [list, setList] = useState([]);
  const [hover, setHover] = useState(false);
  const [h, setH] = useState({});
  const timers = useRef({}), refs = useRef({}), hoverRef = useRef(false);

  const remove = (id) => { setList((l) => l.map((t) => (t.id === id ? { ...t, out: true } : t))); setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), 200); clearTimeout(timers.current[id]); delete timers.current[id]; };
  const arm = (t) => { clearTimeout(timers.current[t.id]); timers.current[t.id] = setTimeout(() => (hoverRef.current ? arm(t) : remove(t.id)), t.ms || (t.withUndo ? 6000 : t.title ? 10000 : 4000)); };

  useEffect(() => onToast((x) => {
    const t = { ...x, id: ++seq, born: true };
    setList((l) => [t, ...l.filter((y) => !y.out)].slice(0, MAX + 1));
    requestAnimationFrame(() => requestAnimationFrame(() => setList((l) => l.map((y) => (y.id === t.id ? { ...y, born: false } : y)))));
    arm(t);
  }), []);
  // 펼칠 때 위치를 정하려고 각 알림 높이를 잼
  useLayoutEffect(() => {
    const n = {}; let ch = false;
    list.forEach((t) => { const el = refs.current[t.id]; if (el) { n[t.id] = el.offsetHeight; if (h[t.id] !== n[t.id]) ch = true; } });
    if (ch) setH((o) => ({ ...o, ...n }));
  });

  const enter = (v) => { hoverRef.current = v; setHover(v); };
  const live = list.filter((t) => !t.out);
  let acc = 0;
  return (
    <div id="toasts" className={hover ? "open" : ""} onMouseEnter={() => enter(true)} onMouseLeave={() => enter(false)}
      style={{ height: live.length ? (hover ? live.reduce((s, t) => s + (h[t.id] || 64) + GAP, 0) : (h[live[0]?.id] || 64) + PEEK * Math.min(live.length - 1, MAX - 1)) : 0 }}>
      {list.map((t) => {
        const i = live.indexOf(t), front = i === 0;
        const y = t.out ? 0 : hover ? -acc : -PEEK * Math.min(i, MAX - 1);
        if (!t.out) acc += (h[t.id] || 64) + GAP;
        const sc = hover || t.out ? 1 : 1 - 0.05 * Math.min(i, MAX - 1);
        const hidden = !t.out && i >= MAX;
        const click = t.onClick ? () => { t.onClick(); remove(t.id); } : undefined;
        return (
          <div key={t.id} ref={(el) => (refs.current[t.id] = el)}
            className={"toast" + (t.level === "danger" ? " danger" : "") + (click ? " clickable" : "") + (t.born ? " born" : "") + (t.out ? " out" : "") + (!front && !hover ? " behind" : "")}
            style={{ transform: t.born ? "translateY(100%)" : `translateY(${y}px) scale(${sc})`, zIndex: 100 - Math.max(i, 0), opacity: t.born || t.out || hidden ? 0 : 1 }}
            onClick={click}>
            {t.level === "danger" ? <span className="toast-ico"><Icon n="warning" /></span> : null}
            <div className="toast-body">
              <div className="toast-t">{t.title || t.text}</div>
              {t.title ? <div className="toast-d">{t.text}</div> : null}
            </div>
            {t.withUndo ? <button className="btn sm toast-act" onClick={(e) => { e.stopPropagation(); E.undo(); remove(t.id); }}>되돌리기</button> : null}
            <button className="toast-x" title="닫기" aria-label="닫기" onClick={(e) => { e.stopPropagation(); remove(t.id); }}><Icon n="close" /></button>
          </div>
        );
      })}
    </div>
  );
}
