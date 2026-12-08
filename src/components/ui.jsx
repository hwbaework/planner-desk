import { useRef, useState } from "react";
import * as E from "../legacy/engine.js";
import { MI, ico } from "../lib/icons.js";

// 오프라인판 도우미가 만든 작은 HTML 조각(아이콘 SVG 등)을 그대로 넣을 때만. 화면 구조는 JSX로 쓴다
export function Raw({ html, tag: Tag = "span", ...rest }) {
  return <Tag {...rest} dangerouslySetInnerHTML={{ __html: html || "" }} />;
}
// 글자 대신 아이콘만 있는 작은 버튼 (복사·보기·편집·폴더·링크·삭제). 무엇인지는 마우스를 올리면 뜸
// 아이콘 하나 (모양은 src/lib/icons.js 의 Lucide). n: 이름
export const Icon = ({ n, className = "", style }) => <svg className={`ico ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style} dangerouslySetInnerHTML={{ __html: MI[n] || "" }} />;
export function IconBtn({ icon, title, className = "", ...rest }) {
  return (
    <button type="button" className={`ico-btn ${icon === "del" ? "del " : ""}${className}`} title={title} aria-label={title} {...rest}
      dangerouslySetInnerHTML={{ __html: ico(icon === "plus" ? "add" : icon) }} />
  );
}
// 줄 끝 삭제 아이콘 (앱 전체 한 모양): 회색 휴지통(올리면 빨강) → 처음 누르면 빨갛게(.on, 4초) → 한 번 더 누르면 삭제.
//  gate=false: 엔진 쪽이 두 번 누르기를 따로 셈(E.twice, 예: 메모·간트 줄) → 누를 때마다 onDel, 모양만 같이 바뀜
export function DelIcon({ onDel, gate = true, title = "삭제", className = "" }) {
  const [on, setOn] = useState(false), t = useRef(null);
  const click = (e) => {
    e.stopPropagation(); clearTimeout(t.current);
    if (!on) { setOn(true); t.current = setTimeout(() => setOn(false), 4000); if (!gate) onDel(e); return; }
    setOn(false); onDel(e);
  };
  return <IconBtn icon="del" className={`${className}${on ? " on" : ""}`} title={on ? "한 번 더 누르면 삭제" : title} onClick={click} />;
}
// 업무 상태 표시 이름: 저장값은 "완료" 그대로, 화면에는 "완료(제출)"
// 단계 표시 이름: 저장값은 그대로, 화면에는 협의(회의) · 완료(제출)
export const stageLabel = (s) => ({ "협의": "협의(회의)", "완료": "완료(제출)" })[s] || s;
export const stLabel = (s) => (s === "완료" ? "완료(제출)" : s);
export const Badge = ({ cls, children, ...rest }) => <span className={`badge b-${cls}`} {...rest}>{children}</span>;
export const TypeIcon = ({ kind }) => <Raw html={E.typeIcon(kind)} style={{ display: "contents" }} />;

// 오프라인판 epicTag 와 같은 색
export function EpicTag({ name }) {
  if (!name) return null;
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [fg, bg] = E.EPIC_COLORS[h % E.EPIC_COLORS.length];
  return <span className="epic-lz" style={{ color: fg, background: bg, borderColor: fg + "33" }}>{name}</span>;
}

// 오프라인판 pageHead
// 화면 제목 줄: 제목과 버튼만. 제목 아래 설명·숫자 줄은 두지 않는다 (모든 화면 같게)
export function PageHead({ title, actions }) {
  return (
    <div className="page-head">
      <div><h2>{title}</h2></div>
      <div className="actions">{actions}</div>
    </div>
  );
}

// 오프라인판의 onchange 와 같은 때(칸을 벗어나거나 Enter)에만 저장하는 입력칸.
// React의 onChange는 글자마다 불리므로, 오프라인판에서 onchange로 저장하던 글·날짜·숫자 칸은 이것을 쓴다.
// value가 바깥에서 바뀌면 다시 그린다(key). select·checkbox는 React onChange를 그대로 써도 된다.
export function ChangeInput({ value, onCommit, as: Tag = "input", ...rest }) {
  const v = value ?? "";
  // 날짜 칸은 오프라인판처럼 달력에서 고르는 순간 저장 (브라우저 change 와 같음)
  const isDate = rest.type === "date";
  return (
    <Tag key={String(v)} defaultValue={v} {...rest}
      onChange={isDate ? (e) => { rest.onChange?.(e); if (e.target.value !== String(v)) onCommit(e.target.value, e); } : rest.onChange}
      onBlur={(e) => { rest.onBlur?.(e); if (!isDate && e.target.value !== String(v)) onCommit(e.target.value, e); }}
      onKeyDown={(e) => { rest.onKeyDown?.(e); if (Tag === "input" && e.key === "Enter") e.currentTarget.blur(); }} />
  );
}

// 원하는 연도·월로 바로 가기 (캘린더·타임라인 공통): 제목(예: 2026년 12월)을 누르면 달 고르는 창이 뜸. value·onPick 모두 "YYYY-MM"
export function MonthJump({ value, onPick, children }) {
  const ref = useRef(null);
  return (
    <span className="month-jump" title="눌러서 연도·월 고르기" onClick={() => ref.current?.showPicker?.()}>
      {children}
      <input ref={ref} type="month" tabIndex={-1} aria-label="이동할 연도·월" min="2000-01" max="2099-12"
        value={value} onChange={(e) => e.target.value && onPick(e.target.value)} />
    </span>
  );
}


// 사람 표시 (shadcn/ui Avatar 모양): 동그라미 안에 이름 두 글자, 이름마다 정해진 색. withName 이면 옆에 이름
const AV_COLORS = [["#dbeafe", "#1d4ed8"], ["#dcfce7", "#15803d"], ["#fef3c7", "#b45309"], ["#fce7f3", "#be185d"], ["#ede9fe", "#6d28d9"], ["#cffafe", "#0e7490"], ["#ffe4e6", "#be123c"], ["#e2e8f0", "#334155"]];
const avName = (name) => String(name || "").trim().split(/[\s,/·]+/)[0] || "";
// 동그라미 글자는 두 글자: 사람 이름(3~4자)은 이름 두 글자(홍길동 → 길동), 두 글자 이름은 그대로(배씨), "관리자"처럼 직함은 앞 두 글자
const avText = (n) => (/(자|팀|님)$/.test(n) ? n.slice(0, 2) : /^[가-힣]{3,4}$/.test(n) ? n.slice(-2) : /^[가-힣]+$/.test(n) ? n.slice(0, 2) : n.split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || n.slice(0, 2));
// badge: 오른쪽 아래 초록 점 (shadcn AvatarBadge, 지금 들어와 있음)
export function Avatar({ name, withName = false, size = 22, badge = false }) {
  const n = avName(name);
  if (!n) return withName ? <span className="muted">-</span> : null;
  let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const [bg, fg] = AV_COLORS[h % AV_COLORS.length];
  const dot = <span className="avatar" title={name} style={{ width: size, height: size, fontSize: Math.round(size * 0.42), background: bg, color: fg }}>{avText(n)}{badge ? <i className="av-badge"></i> : null}</span>;
  return withName ? <span className="avatar-n">{dot}<span>{name}</span></span> : dot;
}
