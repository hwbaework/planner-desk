import { useEffect, useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { TypeIcon, Icon } from "./ui.jsx";
import { NAV_ICON } from "./Side.jsx";

// 통합 검색 (Ctrl+K) = shadcn/ui Command 모양 (ui.shadcn.com/docs/components/command).
//  라이브러리는 설치하지 않고 모양만: 상단바 입력칸 아래로 목록이 펼쳐짐 — 묶음 제목 · 항목(아이콘 + 이름 + 오른쪽 작은 글) · 묶음 사이 줄.
//  비어 있으면 바로 가기(메뉴)·추가, 적으면 그것까지 걸러서 + 데이터 검색 결과(E.gSearchItems)
export default function Search() {
  useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const box = useRef(null), input = useRef(null);
  const t = q.trim(), tl = t.toLowerCase();
  const has = (s) => !tl || s.toLowerCase().includes(tl);

  // 묶음: [제목, 항목들]. 항목 = { icon | kind, title, sub, pid, open }
  const label = Object.fromEntries(E.TABS);
  const pages = E.navGroups().flatMap(([, keys]) => keys).filter((k) => label[k] && has(label[k]))
    .map((k) => ({ icon: NAV_ICON[k] || "dash", title: label[k], open: () => E.selTab(k) }));
  const adds = E.QUICK.filter(([k]) => k !== "proj" || E.makeKind() !== null).map(([, name, , fn]) => ({ icon: "add", title: `${name} 추가`, open: fn })).filter((x) => has(x.title));
  const found = t ? E.gSearchItems(t).slice(0, 40) : [];
  const groups = [];
  let cur = null;
  found.forEach((r) => { if (!cur || cur[0] !== r.group) groups.push((cur = [r.group, []])); cur[1].push(r); });
  if (pages.length) groups.push(["바로 가기", pages]);
  if (adds.length) groups.push(["추가", adds]);
  const flat = groups.flatMap(([, l]) => l);

  useEffect(() => {
    const onDown = (e) => { if (!e.target.closest(".gsearch")) setOpen(false); };
    addEventListener("mousedown", onDown);
    return () => removeEventListener("mousedown", onDown);
  }, []);
  useEffect(() => { box.current?.querySelector(".cmd-item.on")?.scrollIntoView({ block: "nearest" }); }, [sel, open]);

  const show = (v) => { setQ(v); setSel(0); setOpen(true); };
  const go = (r) => { if (!r) return; setOpen(false); setQ(""); input.current.blur(); r.open(); };
  const onKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); if (!flat.length) return;
      setOpen(true); setSel((s) => (s + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter" && flat[sel]) { e.preventDefault(); go(flat[sel]); }
    else if (e.key === "Escape") { setOpen(false); e.target.blur(); }
  };
  const mark = (s) => {
    const i = tl ? s.toLowerCase().indexOf(tl) : -1;
    return i < 0 ? s : <>{s.slice(0, i)}<mark>{s.slice(i, i + t.length)}</mark>{s.slice(i + t.length)}</>;
  };

  let n = -1;
  return (
    <div className={`gsearch ${open ? "open" : ""}`}>
      <Icon n="search" />
      <input ref={input} id="gq" type="text" placeholder="검색" autoComplete="off"
        value={q} onChange={(e) => show(e.target.value)} onKeyDown={onKey} onFocus={() => setOpen(true)} />
      {open ? null : <span className="kbd-group"><kbd className="kbd">Ctrl</kbd><kbd className="kbd">K</kbd></span>}
      {open ? (
        <div ref={box} className="cmd-list" role="listbox">
          {flat.length ? groups.map(([g, l], gi) => (
            <div key={g + gi}>
              {gi ? <div className="cmd-sep" /> : null}
              <div className="cmd-group">
                <div className="cmd-h">{g}</div>
                {l.map((r) => {
                  const i = ++n, p = r.pid && E.proj(r.pid);
                  return (
                    <div key={i} role="option" aria-selected={i === sel} className={`cmd-item ${i === sel ? "on" : ""}`}
                      onMouseMove={() => i !== sel && setSel(i)} onMouseDown={(e) => { e.preventDefault(); go(r); }}>
                      {r.kind ? <TypeIcon kind={r.kind} /> : <Icon n={r.icon} />}
                      <span className="nm">{mark(r.title)}</span>
                      {r.sub ? <span className="cmd-sub">{r.sub}</span> : null}
                      {r.pid ? <span className="cmd-sub"><span className="ptag"><i style={{ background: E.projColor(r.pid) }}></i>{p ? p.name : E.projName(r.pid)}</span></span> : null}
                    </div>
                  );
                })}
              </div>
            </div>
          )) : <div className="cmd-empty">결과 없음</div>}
        </div>
      ) : null}
    </div>
  );
}
