import { useEffect, useMemo, useRef, useState } from "react";
import { Gantt, Willow } from "@svar-ui/react-gantt";
import "@svar-ui/react-gantt/all.css";
import "./gantt.css";
import * as E from "../../legacy/engine.js";
import { TypeIcon, IconBtn } from "../../components/ui.jsx";

// 타임라인의 간트 차트 (SVAR React Gantt).
// 줄 구성은 engine.tlRows() 그대로 받고, 여기서는 "그리기"와 "끌어서 날짜 바꾸기"만 맡는다.
// 데이터의 주인은 store(S)다. 간트 안에서 바뀐 날짜는 곧바로 S에 쓰고 저장한다.

const OPEN = { wbs: (x) => E.editWBS(x.id), task: (x) => E.editTask(x.id), ho: (x) => E.openHO(x.id), data: (x) => E.openData(x.id), doc: (x) => E.editDoc(x.id) };
const KINDS = ["wbs", "task", "ho", "data", "doc"];
const STATES = ["", "done", "late"];
// 막대 색은 종류·상태별 클래스로 (gantt.css). 예: k-task, k-task-done, k-task-late
const TASK_TYPES = [
  { id: "summary", label: "묶음" }, { id: "milestone", label: "마감" }, { id: "task", label: "작업" }, { id: "k-none", label: "날짜 없음" },
  ...KINDS.flatMap((k) => STATES.map((s) => ({ id: `k-${k}${s ? "-" + s : ""}`, label: k }))),
];

const day = (d) => E.parseD(d);
const WD = "일월화수목금토";

// 보기(일·주·개월·연도·사업 기간)별 머리줄 눈금과 한 칸 폭
function scalesOf(zoom, r0, r1, width) {
  const ym = (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  if (zoom === "day") return { cellWidth: 64, scales: [{ unit: "month", step: 1, format: ym }, { unit: "day", step: 1, format: (d) => `${d.getDate()} ${WD[d.getDay()]}` }] };
  if (zoom === "week") return { cellWidth: 30, scales: [{ unit: "month", step: 1, format: ym }, { unit: "day", step: 1, format: (d) => String(d.getDate()) }] };
  if (zoom === "month") return { cellWidth: 64, scales: [{ unit: "month", step: 1, format: ym }, { unit: "week", step: 1, format: (d) => `${d.getMonth() + 1}/${d.getDate()}` }] };
  // 연도·사업 기간: 달 단위, 화면 폭에 맞춤
  const months = Math.max(1, (day(r1).getFullYear() - day(r0).getFullYear()) * 12 + day(r1).getMonth() - day(r0).getMonth() + 1);
  return { cellWidth: Math.max(46, Math.floor(width / months)), scales: [{ unit: "year", step: 1, format: (d) => `${d.getFullYear()}년` }, { unit: "month", step: 1, format: (d) => `${d.getMonth() + 1}월` }] };
}

// tlRows 한 줄 → 간트 작업 하나. 날짜는 하루 끝까지(마감일 포함)로 넘긴다
function toTask(r, i, today) {
  const id = String(i + 1);
  const span = (s, e) => ({ start: day(s), end: day(E.addDays(e, 1)) });
  const none = { type: "k-none", unscheduled: true };   // 날짜가 없으면 막대를 그리지 않음 (gantt.css)
  if (r.grp) return { id, text: r.p.name, ...(r.p.start && r.p.end ? { type: "summary", ...span(r.p.start, r.p.end) } : none) };
  if (r.epic) return { id, text: r.title, ...(r.s && r.e ? { type: "summary", ...span(r.s, r.e) } : none) };
  const { x: it, K, kind } = r, s0 = K.s ? it[K.s] : "", e0 = it[K.e], done = K.done(it);
  const text = K.title(it);
  if (!e0) return { id, text, ...none };
  if (!s0) return { id, text, type: "milestone", start: day(e0) };
  const [a, b] = s0 <= e0 ? [s0, e0] : [e0, s0];
  return { id, text, type: `k-${kind}${done ? "-done" : b < today ? "-late" : ""}`, ...span(a, b) };
}

// 지금 그리는 줄들 (간트 id → tlRows 한 줄). 칸 부품과 이벤트가 같이 본다
let ROWS = {};

const FoldBtn = ({ r }) => (
  <button className="tl-fold" onClick={() => E.tlFold(r.fk)} title={r.folded ? "펼치기" : "접기"}>
    <svg className="ico w-3.5 h-3.5 m-0" viewBox="0 0 24 24"><path d={r.folded ? "m9 18 6-6-6-6" : "m6 9 6 6 6-6"} /></svg>
  </button>
);

// 왼쪽 표의 "항목" 칸: 접기 버튼, 종류 아이콘, 이름(누르면 창 열기), 추가·삭제
function NameCell({ row }) {
  const r = ROWS[row.id];
  if (!r) return null;
  if (r.grp) return (
    <div className="gt-name grp"><FoldBtn r={r} /><span className="ptag"><i style={{ background: E.projColor(r.p.id) }}></i>{r.p.name}</span>
      <span className="muted small">{r.n}</span>
      <IconBtn icon="plus" className="gt-act" title="이 프로젝트에 추가" onClick={() => E.tlAdd(r.p.id)} /></div>
  );
  if (r.epic) return (
    <div className="gt-name epic" style={{ paddingLeft: (r.lvl || 0) * 16 }}><FoldBtn r={r} />
      <i className="gt-dot" style={{ background: r.color }}></i>
      <span className={`nm${r.wid ? " cursor-pointer" : ""}`} onClick={r.wid ? () => E.editWBS(r.wid) : undefined}>{r.title}</span>
      {r.wid ? null : <IconBtn icon="plus" className="gt-act" title="이 단계에 WBS 작업 추가" onClick={() => E.editWBS(null, r.phase, r.pid)} />}</div>
  );
  const { x: it, K, kind } = r, title = K.title(it);
  return (
    <div className="gt-name" style={{ paddingLeft: typeof r.indent === "number" ? 4 + r.indent * 16 : r.indent ? 20 : 0 }}>
      <TypeIcon kind={K.icon ? K.icon(it) : kind} />
      <span className="nm cursor-pointer" onClick={() => OPEN[kind](it)} title={title}>{title}</span>
      <IconBtn icon="del" className="gt-act" title="삭제" onClick={() => E.tlDel(kind, it.id)} /></div>
  );
}

// "상태 · 담당" 칸
function StateCell({ row }) {
  const r = ROWS[row.id];
  if (!r) return null;
  if (r.grp) return <span className="gt-who">{r.p.start && r.p.end ? "사업 기간" : "사업 기간 없음"}</span>;
  if (r.epic) return <span className="gt-who">{r.st}</span>;
  const who = r.K.who(r.x), noDate = !r.x[r.K.e];
  return <span className="gt-who">{noDate ? "날짜 없음 · " : ""}{r.K.st(r.x)}{who ? " · " + who : ""}</span>;
}

// 시작·종료 날짜 칸 (월/일)
const md = (d) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "");
const datesOf = (r) => (r.grp ? [r.p.start, r.p.end] : r.epic ? [r.s, r.e] : [r.K.s ? r.x[r.K.s] : "", r.x[r.K.e]]);
const StartCell = ({ row }) => { const r = ROWS[row.id]; return r ? <span className="gt-who">{md(datesOf(r)[0])}</span> : null; };
const EndCell = ({ row }) => { const r = ROWS[row.id]; return r ? <span className="gt-who">{md(datesOf(r)[1])}</span> : null; };

const GRID_W = 520;   // 왼쪽 표 폭
const COLUMNS = [
  { id: "text", header: "항목", flexgrow: 1, cell: NameCell },
  { id: "from", header: "시작", width: 56, cell: StartCell },
  { id: "to", header: "종료", width: 56, cell: EndCell },
  { id: "state", header: "상태 · 담당", width: 140, cell: StateCell },
];

// 간트가 알려 준 새 날짜를 원래 항목(업무·WBS·개발 전달…)에 쓰고 저장
function saveDates(r, task) {
  const { x: it, K, kind } = r;
  const s = task.start ? E.fmtD(task.start) : "", e = task.end ? E.addDays(E.fmtD(task.end), -1) : "";
  const hasStart = K.s && it[K.s];
  const next = hasStart
    ? { [K.s]: s || it[K.s], [K.e]: e && e >= (s || it[K.s]) ? e : it[K.e] }
    : { [K.e]: s || it[K.e] };   // 마감만 있는 항목(마름모)은 그 날짜가 마감
  if (Object.keys(next).every((k) => next[k] === it[k])) return;
  Object.assign(it, next);
  if ("updatedAt" in it || kind === "task") it.updatedAt = new Date().toISOString();
  E.commit(); E.toast("날짜 저장");
}

export default function GanttChart({ rows, r0, r1, zoom }) {
  const today = E.today();
  const box = useRef(null);
  // 창 폭이 바뀌면 년·전체 보기의 칸 폭을 다시 맞춘다
  const [boxW, setBoxW] = useState(1100);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBoxW(Math.round(e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  ROWS = useMemo(() => Object.fromEntries(rows.map((r, i) => [String(i + 1), r])), [rows]);
  const tasks = useMemo(() => rows.map((r, i) => toTask(r, i, today)), [rows, today]);
  const { scales, cellWidth } = scalesOf(zoom, r0, r1, boxW - GRID_W);

  const init = (api) => {
    const item = (id) => { const r = ROWS[id]; return r && !r.grp && !r.epic ? r : null; };
    // 묶음 줄은 끌 수 없고, 선(연결)·기본 편집 창은 쓰지 않는다
    api.intercept("drag-task", (ev) => !!item(ev.id));
    api.intercept("add-link", () => false);
    api.intercept("show-editor", () => false);
    api.on("update-task", (ev) => { const r = item(ev.id); if (r && !ev.inProgress && ev.task) saveDates(r, ev.task); });
  };

  // 막대를 두 번 누르면 그 항목의 창(업무·WBS·개발 전달…)을 연다
  const openBar = (e) => {
    const id = e.target.closest?.(".wx-bar")?.getAttribute("data-task-id")?.replace(/^:/, "");
    const r = ROWS[id];
    if (r && !r.grp && !r.epic) OPEN[r.kind](r.x);
  };
  // 오늘이 든 칸(일 보기는 그 날, 개월 보기는 그 주, 연도 보기는 그 달)과 주말·공휴일 칸에 색
  const mark = (d, unit) => {
    const next = new Date(d); if (unit === "day") next.setDate(d.getDate() + 1); else if (unit === "week") next.setDate(d.getDate() + 7); else next.setMonth(d.getMonth() + 1);
    const now = day(today);
    if (now >= d && now < next) return "gt-now";
    return unit === "day" && (d.getDay() === 0 || d.getDay() === 6 || E.holidayName(E.fmtD(d))) ? "wx-weekend" : "";
  };

  return (
    <div className="gt-box" ref={box} onDoubleClick={openBar}>
      <Willow fonts={false}>
        <Gantt tasks={tasks} links={[]} taskTypes={TASK_TYPES} columns={COLUMNS} scales={scales} cellWidth={cellWidth} cellHeight={34} scaleHeight={30} gridWidth={GRID_W}
          start={day(r0)} end={day(E.addDays(r1, 1))} unscheduledTasks highlightTime={mark} init={init} />
      </Willow>
    </div>
  );
}
