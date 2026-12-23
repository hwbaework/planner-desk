import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as E from "../legacy/engine.js";
import { Avatar, Icon } from "./ui.jsx";

// 담당 고르기 (shadcn Combobox 모양): 누르면 우리 회사 사람 목록이 뜨고 눌러서 고른다. 위 칸에 적으면(@이름도 됨) 이름·소속·직급으로 거른다. 칸에서 @ 를 눌러도 목록이 뜬다.
//  담당을 적는 곳은 모두 이것 하나: 업무·이슈·산출물·WBS 창(칸 종류 "who"), 산출물·이슈 표와 간트의 담당 칸(WhoCell, 두 번 눌러 고침).
//  계정이 없는 외부 사람은 이름을 적고 맨 아래 "○○ (계정 없음)"을 골라 넣는다
let cache = [];
export const fetchPeople = () => fetch("/api/people", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => (cache = d?.people || cache)).catch(() => cache);

function List({ at, value, onPick, close, only }) {   // only = 계정 있는 사람만 (외부 이름·담당 없음 줄 없음)
  const [all, setAll] = useState(cache), [q, setQ] = useState(""), [act, setAct] = useState(0);
  const box = useRef(null);
  useEffect(() => { fetchPeople().then((l) => setAll([...l])); }, []);
  useEffect(() => {
    const off = (e) => { if (!box.current?.contains(e.target) && !at.contains(e.target)) close(); };
    document.addEventListener("mousedown", off, true); document.addEventListener("scroll", off, true); window.addEventListener("resize", close);
    return () => { document.removeEventListener("mousedown", off, true); document.removeEventListener("scroll", off, true); window.removeEventListener("resize", close); };
  }, []);
  const key = q.trim().replace(/^@/, ""), low = key.toLowerCase();
  const hits = all.filter((u, i) => all.findIndex((x) => x.name === u.name) === i && [u.name, u.dept, u.title].join(" ").toLowerCase().includes(low));
  const items = [...hits.map((u) => ({ v: u.name, id: u.id, sub: [u.dept, u.title].filter(Boolean).join(" · ") })),
    ...(!only && key && !all.some((u) => u.name === key) ? [{ v: key, sub: "계정 없음" }] : []), ...(!only && !key && value ? [{ v: "" }] : [])];
  const cur = Math.min(act, items.length - 1);
  useEffect(() => { box.current?.querySelector(".act")?.scrollIntoView({ block: "nearest" }); }, [cur]);
  const onKey = (e) => {
    if (e.nativeEvent.isComposing) return;
    e.stopPropagation();   // 뒤 창의 Esc(닫기)·Ctrl+Enter(저장)로 가지 않게
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAct(Math.max(0, Math.min(items.length - 1, cur + (e.key === "ArrowDown" ? 1 : -1)))); }
    else if (e.key === "Enter") { e.preventDefault(); if (items[cur]) onPick(items[cur].v, items[cur].id); }
    else if (e.key === "Tab") close();
  };
  const r = at.getBoundingClientRect(), w = Math.min(Math.max(r.width, 240), innerWidth - 16), up = innerHeight - r.bottom < 308 && r.top > innerHeight - r.bottom;
  return createPortal(
    <div ref={box} className="sel-pop who-pop" data-nosnap onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}
      style={{ width: w, left: Math.max(8, Math.min(r.left, innerWidth - w - 8)), ...(up ? { bottom: innerHeight - r.top + 4 } : { top: r.bottom + 4 }) }}>
      <input type="text" autoFocus placeholder="이름 찾기" value={q} onChange={(e) => { setQ(e.target.value); setAct(0); }} onKeyDown={onKey} />
      <div className="who-list" role="listbox">
        {items.map((o, i) => (
          <div key={o.v + "|" + o.sub} role="option" aria-selected={o.v === value} className={"sel-it" + (i === cur ? " act" : "")} onMouseEnter={() => setAct(i)} onClick={() => onPick(o.v, o.id)}>
            {o.v ? <Avatar name={o.v} withName size={24} /> : <span className="muted">담당 없음</span>}{o.sub ? <span className="muted small">{o.sub}</span> : null}{o.v && o.v === value ? <Icon n="check" className="sel-ck" /> : null}
          </div>))}
      </div>
    </div>, document.body);
}

// 창 안의 담당 칸: 셀렉트와 같은 모양
export function Who({ value, onChange, k }) {
  const [on, setOn] = useState(false), btn = useRef(null);
  const close = () => setOn(false);
  return <>
    <button type="button" ref={btn} data-k={k} className="who-btn" aria-haspopup="listbox" aria-expanded={on} onClick={() => setOn(!on)} onKeyDown={(e) => { if (e.key === "@") { e.preventDefault(); setOn(true); } }}>
      {value ? <Avatar name={value} withName size={20} /> : <span className="muted">담당 없음</span>}<Icon n="down" />
    </button>
    <input type="hidden" value={value} readOnly />
    {on ? <List at={btn.current} value={value} close={close} onPick={(v) => { onChange(v); close(); btn.current?.focus(); }} /> : null}
  </>;
}

// 표 안의 담당 칸: 두 번 누르면 목록이 뜨고 고르면 바로 저장. pid 가 "보기" 권한이면 안 열림
export function WhoCell({ value, pid, onPick }) {
  const [on, setOn] = useState(false), at = useRef(null);
  const close = () => setOn(false);
  return <>
    <span ref={at} className="who-cell" onDoubleClick={(e) => { if (!onPick || !E.canEdit(pid)) return; e.stopPropagation(); clearTimeout(window._rowT); setOn(true); }}><Avatar name={value} withName size={20} /></span>
    {on ? <List at={at.current} value={value || ""} close={close} onPick={(v) => { close(); if (v !== (value || "")) onPick(v); }} /> : null}
  </>;
}

// 어느 계정과도 안 이어진 이름(이름을 바꾸기 전의 옛 이름 등) 옆 아이콘 (관리자만): 누르고 사람을 고르면 그 이름으로 적힌 업무·팀·채팅이 모두 그 사람 것이 된다
export function WhoLink({ name }) {
  const [all, setAll] = useState(cache), [on, setOn] = useState(false), btn = useRef(null);
  const admin = E.isAdmin();
  useEffect(() => { if (admin) fetchPeople().then((l) => setAll([...l])); }, [admin, name]);
  if (!admin || !all.length || all.some((u) => u.name === name)) return null;
  const pick = async (v, id) => {
    setOn(false);
    const r = await fetch("/api/people", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ old: name, to: id }) });
    const j = await r.json().catch(() => ({}));
    E.toast(r.ok ? `${name} → ${v}` : j.error || "실패");
  };
  return <>
    <button type="button" ref={btn} className="ico-btn who-link" title={`${name}: 계정과 안 이어진 이름. 눌러서 사람 고르기`} aria-label="사람 연결" onClick={() => setOn(!on)}><Icon n="link" /></button>
    {on ? <List only at={btn.current} value="" close={() => setOn(false)} onPick={pick} /> : null}
  </>;
}
