import { useEffect, useMemo, useRef, useState } from "react";
import { Gantt, Willow } from "@svar-ui/react-gantt";
import "@svar-ui/react-gantt/all.css";
import "./gantt.css";
import * as E from "../../legacy/engine.js";
import { TypeIcon, IconBtn, Avatar, Icon, DelIcon } from "../../components/ui.jsx";
import { addWbs, finishWbs, editingId } from "./wbsAdd.js";
import { WhoCell } from "../../components/Who.jsx";
import { ColMenu } from "../../components/ColMenu.jsx";
import WbsCols from "./WbsCols.jsx";

// 타임라인(WBS)의 간트 차트 (SVAR React Gantt).
// 줄 구성은 engine.tlRows() 그대로 받고, 여기서는 "그리기"와 간트가 알려 주는 조작(끌기·칸 고치기·순서 바꾸기·추가)을
// 우리 데이터에 옮겨 적는 일만 맡는다. 데이터의 주인은 store(S)다.

const KINDS = ["wbs", "task", "doc", "risk"];
const STATES = ["", "done", "late"];
// 막대 색은 종류·상태별 클래스로 (gantt.css). 예: k-task, k-task-done, k-task-late
const TASK_TYPES = [
  { id: "summary", label: "묶음" }, { id: "milestone", label: "마감" }, { id: "task", label: "작업" }, { id: "k-none", label: "날짜 없음" },
  ...KINDS.flatMap((k) => STATES.map((s) => ({ id: `k-${k}${s ? "-" + s : ""}`, label: k }))),
];

const day = (d) => E.parseD(d);
const WD = "일월화수목금토";

// 보기(일·주·월·년·전체)별 머리줄 눈금과 한 칸 폭
function scalesOf(zoom, r0, r1, width, today) {
  const ym = (d) => `${d.getFullYear()}년 ${d.getMonth() + 1}월`;
  // 날짜 칸 머리: 오늘은 검정 동그라미(gt-sc-now), 주말·공휴일은 옅은 회색(gt-sc-off) — 아래 칸의 gt-now·wx-weekend 와 같은 기준
  const dcss = (d) => { const k = E.fmtD(d); return k === today ? "gt-sc-now" : d.getDay() === 0 || d.getDay() === 6 || E.holidayName(k) ? "gt-sc-off" : ""; };
  const num = { unit: "day", step: 1, format: (d) => String(d.getDate()), css: (d) => "gt-sc-d " + dcss(d) };
  // 일 보기: 날짜 위 · 요일 아래 두 줄
  if (zoom === "day") return { cellWidth: 48, scales: [{ unit: "month", step: 1, format: ym }, num, { unit: "day", step: 1, format: (d) => WD[d.getDay()], css: (d) => "gt-sc-w " + dcss(d) }] };
  if (zoom === "week") return { cellWidth: 32, scales: [{ unit: "month", step: 1, format: ym }, num] };
  if (zoom === "month") return { cellWidth: 64, scales: [{ unit: "month", step: 1, format: ym }, { unit: "week", step: 1, format: (d) => `${d.getMonth() + 1}/${d.getDate()}` }] };
  // 년·전체: 달 단위, 화면 폭에 맞춤
  const months = Math.max(1, (day(r1).getFullYear() - day(r0).getFullYear()) * 12 + day(r1).getMonth() - day(r0).getMonth() + 1);
  return { cellWidth: Math.max(46, Math.floor(width / months)), scales: [{ unit: "year", step: 1, format: (d) => `${d.getFullYear()}년` }, { unit: "month", step: 1, format: (d) => `${d.getMonth() + 1}월` }] };
}

// 지금 그리는 줄들 (간트 id → tlRows 한 줄). 칸 부품과 이벤트가 같이 본다
let ROWS = {};

// 그 줄의 WBS 작업 (WBS 묶음 줄·WBS 항목 줄만. 나머지는 null)
const wbsOf = (r) => (!r || r.grp ? null : r.epic ? (r.wid ? E.S.wbs.find((x) => x.id === r.wid) : null) : r.kind === "wbs" ? r.x : null);
const cfKey = (cid) => "cf_" + cid;

// tlRows 한 줄 → 간트 작업 하나. 날짜는 하루 끝까지(마감일 포함)로 넘긴다
function toTask(r, i, today, cols) {
  const id = String(i + 1);
  const span = (s, e) => ({ start: day(s), end: day(E.addDays(e, 1)) });
  const none = { type: "k-none", unscheduled: true };   // 날짜가 없으면 막대를 그리지 않음 (gantt.css)
  // 표의 칸 값: 담당, 직접 만든 컬럼 (WBS 줄만)
  const w = wbsOf(r), cells = { owner: w ? w.owner || "" : r.grp || r.epic ? "" : r.K.who(r.x) || "" };
  if (w) cols.forEach((c) => { cells[cfKey(c.id)] = (w.cf || {})[c.id] || ""; });
  if (r.grp) return { id, text: r.p.name, ...cells, ...(r.p.start && r.p.end ? { type: "summary", ...span(r.p.start, r.p.end) } : none) };
  if (r.epic) return { id, text: r.title, ...cells, ...(r.s && r.e ? { type: "summary", ...span(r.s, r.e) } : none) };
  const { x: it, K, kind } = r, s0 = K.s ? it[K.s] : "", e0 = it[K.e], done = K.done(it);
  const text = kind === "wbs" ? it.title : K.title(it);   // 막대에는 이름만 (WBS 번호는 왼쪽 표에)
  if (!e0) return { id, text, ...cells, ...none };
  if (!s0) return { id, text, ...cells, type: "milestone", start: day(e0) };
  const [a, b] = s0 <= e0 ? [s0, e0] : [e0, s0];
  return { id, text, ...cells, type: `k-${kind}${done ? "-done" : b < today ? "-late" : ""}`, ...span(a, b) };
}

// 막대 글: 막대 안에 들어가면 안에, 짧은 막대는 오른쪽 바깥에 (글 폭은 캔버스로 잼)
let CTX;
const textW = (t) => { CTX = CTX || document.createElement("canvas").getContext("2d"); CTX.font = "600 12px Pretendard, system-ui, sans-serif"; return CTX.measureText(t).width; };
function BarText({ data }) {
  const t = data.text || "";
  if (!t || data.type === "summary" || data.type === "milestone") return null;
  return <div className={"wx-content " + (textW(t) + 16 <= (data.$w || 0) ? "gt-in" : "gt-out")}>{t}</div>;
}

const FoldBtn = ({ r }) => (
  <button className="tl-fold" onClick={() => E.tlFold(r.fk)} title={r.folded ? "펼치기" : "접기"}>
    <Icon n={r.folded ? "right" : "down"} className="w-4 h-4 m-0" />
  </button>
);

// WBS 줄에만: 한 단계 올리기·내리기
const LevelBtns = ({ w }) => (w?.code ? (
  <>
    <IconBtn icon="outdent" className="gt-act" title="한 단계 올리기" onClick={() => E.wbsOutdent(w.id)} />
    <IconBtn icon="indent" className="gt-act" title="한 단계 내리기" onClick={() => E.wbsIndent(w.id)} />
  </>
) : null);

// "항목" 칸: 접기 버튼, 종류 아이콘, 이름(누르면 창 열기), WBS 단계 옮기기·삭제
function NameCell({ row }) {
  const r = ROWS[row.id];
  if (!r) return null;
  if (r.grp) return (
    <div className="gt-name grp"><FoldBtn r={r} /><span className="ptag cursor-pointer" title="눌러서 프로젝트 정보·사업 기간" onClick={() => E.editProject(r.p.id)}><i style={{ background: E.projColor(r.p.id) }}></i>{r.p.name}</span>
      <span className="muted small">{r.n}</span>
      {E.S.wbs.some((w) => w.projectId === r.p.id) ? <DelIcon gate={false} className="gt-act" title="이 프로젝트의 WBS 전부 삭제" onDel={() => E.delAllWbs(r.p.id)} /> : null}</div>
  );
  const w = wbsOf(r);
  if (r.epic) return (
    <div className={"gt-name epic" + (r.wid ? " wbs-parent" : "")} style={{ paddingLeft: (r.lvl || 0) * 16 }}><FoldBtn r={r} />
      {r.wid ? <TypeIcon kind="wbs" /> : <i className="gt-dot" style={{ background: r.color }}></i>}   {/* 하위가 생겨도 WBS 작업은 같은 아이콘 그대로 */}
      {w?.wid ? <><span className="gt-code">{w.wid}</span><span className="nm cursor-pointer" onClick={() => E.editWBS(r.wid)} title={w.title}>{w.title}</span></>
        : <span className={`nm${r.wid ? " cursor-pointer" : ""}`} onClick={r.wid ? () => E.editWBS(r.wid) : undefined}>{r.title}</span>}
      <LevelBtns w={w} />
      {r.wid ? <DelIcon gate={false} className="gt-act" onDel={() => E.tlDel("wbs", r.wid)} /> : null /* 상위 WBS 를 지우면 하위 작업도 같이 (delWbs) */}</div>
  );
  const { x: it, K, kind } = r, title = K.title(it);
  // 방금 "＋"로 만든 줄: 이름을 바로 적음 (Enter·칸 밖 누르면 저장, Esc·비우면 취소)
  const typing = it.id === editingId;
  return (
    <div className="gt-name" style={{ paddingLeft: typeof r.indent === "number" ? 4 + r.indent * 16 : r.indent ? 20 : 0 }}>
      <TypeIcon kind={K.icon ? K.icon(it) : kind} />
      {typing ? <><span className="gt-code">{it.code}</span><input type="text" className="gt-new" autoFocus placeholder="작업 이름"
          onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { e.currentTarget.value = ""; e.currentTarget.blur(); } }}
          onMouseDown={(e) => e.stopPropagation()} onBlur={(e) => finishWbs(it.id, e.currentTarget.value)} /></>
        : kind === "wbs" && it.wid ? <><span className="gt-code">{it.wid}</span><span className="nm cursor-pointer" onClick={() => E.openItem(kind, it.id)} title={it.title}>{it.title}</span></>   /* WBS 줄은 항목 칸에 ID(KAN-…)를 기본으로 */
        : <span className="nm cursor-pointer" onClick={() => E.openItem(kind, it.id)} title={title}>{title}</span>}
      <LevelBtns w={w} />
      {kind === "recur" ? null : <DelIcon gate={false} className="gt-act" onDel={() => E.tlDel(kind, it.id)} />}</div>
  );
}

// WBS = 일정 계획(엑셀 WBS 처럼): "계획" = 오늘 기준 기간이 얼마나 지났나(%, 계산), "실적" = 직접 적는 완성률(%). 상위는 하위 가중 평균
//  실적이 계획보다 낮으면 빨강(늦음). 업무 줄은 실적 칸에 단계
const late = (act, plan) => (act < plan ? { color: "var(--danger)", fontWeight: 600 } : undefined);
function PlanCell({ row }) {
  const r = ROWS[row.id];
  if (!r || r.grp) return null;
  if (r.epic) return r.plan === undefined ? null : <span className="gt-who">{r.plan}%</span>;
  const w = wbsOf(r);
  return w ? <span className="gt-who">{E.wbsElapsed(w.start, w.end)}%</span> : null;
}
function StateCell({ row }) {
  const r = ROWS[row.id];
  if (!r) return null;
  if (r.grp) return <span className="gt-who gt-set" onClick={() => E.editProject(r.p.id)}>{r.p.start && r.p.end ? "사업 기간" : "사업 기간 설정"}</span>;
  if (r.epic) return <span className="gt-who" style={r.plan === undefined ? undefined : late(parseInt(r.st) || 0, r.plan)}>{r.st}</span>;
  const w = wbsOf(r);
  if (w) {
    const act = E.wbsLeafProg(w).progress;
    const put = (el) => { const n = Math.max(0, Math.min(100, Math.round(Number(el.value) || 0))); el.value = n; if (n !== (Number(w.progress) || 0)) E.setWBS(w.id, "progress", n); };
    return (
      <span className="gt-who">
        <input key={act} type="number" inputMode="numeric" min="0" max="100" className="progress" defaultValue={act} style={late(act, E.wbsElapsed(w.start, w.end))}
          onMouseDown={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") e.currentTarget.blur(); }}
          onBlur={(e) => put(e.currentTarget)} />%
      </span>
    );
  }
  return <span className="gt-who">{r.x[r.K.e] ? "" : "날짜 없음 · "}{r.K.st(r.x)}</span>;
}

// "+" 칸: 고르는 창 없이 바로 아래에 새 WBS 줄 (프로젝트 줄이면 그 프로젝트 맨 끝). 업무 등 다른 줄에는 없음
function AddCell({ row }) {
  const r = ROWS[row.id], w = wbsOf(r);
  if (!r?.grp && !w?.code) return null;
  return <button className="gt-add" title="하위 작업 추가" aria-label="하위 작업 추가"
    onClick={(e) => { e.stopPropagation(); r.grp ? addWbs(r.p.id) : addWbs(w.projectId, w); }}><Icon n="add" /></button>;
}

// 시작·종료 날짜 칸 (월/일)
const md = (d) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "");
const datesOf = (r) => (r.grp ? [r.p.start, r.p.end] : r.epic ? [r.s, r.e] : [r.K.s ? r.x[r.K.s] : "", r.x[r.K.e]]);
const StartCell = ({ row }) => { const r = ROWS[row.id]; return r ? <span className="gt-who">{md(datesOf(r)[0])}</span> : null; };
const EndCell = ({ row }) => { const r = ROWS[row.id]; return r ? <span className="gt-who">{md(datesOf(r)[1])}</span> : null; };

// 직접 만든 컬럼은 WBS 줄에서만 칸을 두 번 눌러 바로 고친다 (간트의 칸 편집기)
const wbsEditor = (row) => (wbsOf(ROWS[row?.id]) ? "text" : null);
function OwnerCell({ row }) {
  const r = ROWS[row.id], w = wbsOf(r);
  return <WhoCell value={row.owner} pid={w?.projectId} onPick={w ? (v) => saveCells(r, { owner: v }) : null} />;
}
const CF_W = 90;
// 숨길 수 있는 칸: 직접 만든 컬럼 · 담당 · 시작 · 종료 · 계획 · 실적 (항목·"추가" 칸은 늘 보임). 숨긴 것은 S.ui.tlHide (이 브라우저에 기억)
const FIXED_W = { owner: 90, from: 54, to: 54, plan: 60, state: 90 };
const hideable = (cols) => [...cols.map((c) => [cfKey(c.id), c.name]), ["owner", "담당"], ["from", "시작"], ["to", "종료"], ["plan", "계획"], ["state", "실적"]];
const columnsOf = (cols, hid) => [
  { id: "text", header: "항목", flexgrow: 1, cell: NameCell },
  ...cols.map((c) => ({ id: cfKey(c.id), header: c.name, width: CF_W, editor: wbsEditor })),
  { id: "owner", header: "담당", width: 92, cell: OwnerCell },   // 담당은 사람 목록에서 고름 (WBS 줄만)
  { id: "from", header: "시작", width: 56, cell: StartCell },
  { id: "to", header: "종료", width: 56, cell: EndCell },
  { id: "plan", header: "계획", width: 60, cell: PlanCell },
  { id: "state", header: "실적", width: 92, cell: StateCell },
  { id: "add", header: "", width: 40, cell: AddCell },   // "+" 칸: 프로젝트·WBS 줄에만 (업무 등은 업무 관리에서 추가)
].filter((c) => !hid.has(c.id));
const gridW = (cols, hid) => 300 + 40 + hideable(cols).filter(([k]) => !hid.has(k)).reduce((w, [k]) => w + (FIXED_W[k] || CF_W), 0);


// 간트가 알려 준 새 날짜를 원래 항목(업무·WBS·산출물…)에 쓰고 저장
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

// 칸에서 고친 담당·컬럼 값을 WBS 작업에 쓰고 저장 (상위를 고치면 비어 있던 하위도 같이). 바뀐 게 있으면 true
function saveCells(r, task) {
  const w = wbsOf(r);
  if (!w) return false;
  let changed = false, casc = 0;
  Object.keys(task).filter((k) => k === "owner" || k.startsWith("cf_")).forEach((k) => {
    const key = k === "owner" ? "owner" : "cf." + k.slice(3);
    const old = (k === "owner" ? w.owner : (w.cf || {})[k.slice(3)]) || "", nv = String(task[k] ?? "").trim();
    if (nv === old) return;
    if (k === "owner") w.owner = nv; else w.cf = { ...(w.cf || {}), [k.slice(3)]: nv };
    casc += E.wbsCascade(w, key, old, nv) || 0;
    changed = true;
  });
  if (changed) { E.commit(); if (casc) E.toast(`하위 ${casc}개도 같이 바꿨어`, true); }
  return changed;
}

// 줄을 끌어 옮기면 WBS 번호 순서를 바꾼다 (WBS 줄끼리만)
function moveWbs(a, b, mode) {
  if (mode !== "after") { E.wbsDropBefore(a.id, b.id); return; }
  const parent = (c) => c.split(".").slice(0, -1).join("."), no = (x) => Number(x.code.split(".").pop());
  const next = E.S.wbs.filter((x) => x.projectId === b.projectId && x.code && x !== a && parent(x.code) === parent(b.code) && no(x) > no(b)).sort((x, y) => no(x) - no(y))[0];
  if (next) E.wbsDropBefore(a.id, next.id);
  else if (E.wbsDropBefore(a.id, b.id)) E.wbsDropBefore(b.id, a.id);   // 맨 끝으로: 앞에 넣은 뒤 서로 자리 바꿈 (앞에 넣기가 막혔으면 그대로 둠)
}

export default function GanttChart({ rows, r0, r1, zoom, cols = [], proj = null }) {
  const today = E.today();
  const box = useRef(null);
  // 창 폭이 바뀌면 년·전체 보기의 칸 폭을 다시 맞춘다
  const [boxW, setBoxW] = useState(1100);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBoxW(Math.round(e.contentRect.width)));
    ro.observe(box.current.querySelector(".wx-willow-theme") || box.current);   // 좁은 화면에서는 간트가 칸보다 넓고(옆 스크롤) 그 폭이 기준
    return () => ro.disconnect();
  }, []);
  const colSig = cols.map((c) => c.id + ":" + c.name).join("|");
  const [hideV, setHideV] = useState(0);
  const hid = useMemo(() => new Set(E.S.ui.tlHide || []), [hideV]);
  const [menu, setMenu] = useState(null);
  const toggleCol = (k) => { const h = new Set(hid); if (h.has(k)) h.delete(k); else h.add(k); E.S.ui.tlHide = [...h]; E.persistUI(); setHideV((v) => v + 1); };
  const onMenu = (e) => { if (!e.target.closest?.(".wx-table-box .wx-header")) return; e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); };
  const narrow = matchMedia("(max-width: 600px)").matches;   // 모바일: 왼쪽 표는 항목 칸만 (표가 화면을 다 차지해 막대가 안 보였음)
  const columns = useMemo(() => columnsOf(cols, hid).filter((c) => !narrow || c.id === "text"), [colSig, hid, narrow]);
  const GRID_W = narrow ? 160 : Math.min(gridW(cols, hid), Math.round(boxW * 0.62));
  ROWS = useMemo(() => Object.fromEntries(rows.map((r, i) => [String(i + 1), r])), [rows]);
  const tasks = useMemo(() => rows.map((r, i) => toTask(r, i, today, cols)), [rows, today, colSig]);
  const { scales, cellWidth } = scalesOf(zoom, r0, r1, boxW - GRID_W, today);

  const init = (api) => {
    const item = (id) => { const r = ROWS[id]; return r && !r.grp && !r.epic && r.kind !== "recur" ? r : null; };
    // 묶음 줄은 끌 수 없고, 선(연결)·기본 편집 창·간트 자체 삭제는 쓰지 않는다
    api.intercept("drag-task", (ev) => !!item(ev.id));
    api.intercept("add-link", () => false);
    api.intercept("show-editor", () => false);
    api.intercept("delete-task", () => false);
    api.intercept("add-task", () => false);   // 추가는 우리 "+" 칸(AddCell)만
    // 줄 끌어 옮기기: WBS 줄끼리만, 끝났을 때 번호 순서를 바꾸고 화면은 우리 데이터로 다시 그림
    api.intercept("move-task", (ev) => {
      const a = wbsOf(ROWS[ev.id]), b = wbsOf(ROWS[ev.target]);
      if (!a?.code || !b?.code || a === b) return false;
      if (ev.inProgress) return true;
      moveWbs(a, b, ev.mode);
      return false;
    });
    api.on("update-task", (ev) => {
      const r = ROWS[ev.id];
      if (!r || ev.inProgress || !ev.task) return;
      if (saveCells(r, ev.task)) return;
      if (item(ev.id)) saveDates(r, ev.task);
    });
  };

  // 막대를 두 번 누르면 그 항목의 창(업무·WBS·산출물…)을 연다. 프로젝트 줄은 프로젝트 정보(사업 기간), 하위가 있는 WBS 줄은 그 WBS
  const openBar = (e) => {
    const id = e.target.closest?.(".wx-bar")?.getAttribute("data-task-id")?.replace(/^:/, "");
    const r = ROWS[id];
    if (!r) return;
    if (r.grp) E.editProject(r.p.id);
    else if (r.epic) { if (r.wid) E.editWBS(r.wid); }
    else E.openItem(r.kind, r.x.id);
  };
  // 오늘이 든 칸(일·주 보기는 그 날, 월 보기는 그 주)과 주말·공휴일 칸에 옅은 회색.
  // 년·전체 보기(달 칸)는 칠하지 않음 — 달 하나가 화면 대부분이라 전체가 칠해져 보임
  const mark = (d, unit) => {
    if (unit !== "day" && unit !== "week") return "";
    const next = new Date(d); if (unit === "day") next.setDate(d.getDate() + 1); else next.setDate(d.getDate() + 7);
    const now = day(today);
    if (now >= d && now < next) return "gt-now";
    return unit === "day" && (d.getDay() === 0 || d.getDay() === 6 || E.holidayName(E.fmtD(d))) ? "wx-weekend" : "";
  };

  return (
    <div className="gt-box" ref={box} onDoubleClick={openBar} onContextMenu={onMenu}>
      {menu ? <ColMenu x={menu.x} y={menu.y} items={hideable(cols)} hid={hid} toggle={toggleCol} close={() => setMenu(null)} extraH={proj ? 48 + cols.length * 36 : 0}>{proj ? <WbsCols p={proj} /> : null}</ColMenu> : null}
      <Willow fonts={false}>
        <Gantt tasks={tasks} links={[]} taskTypes={TASK_TYPES} columns={columns} scales={scales} cellWidth={cellWidth} cellHeight={34} scaleHeight={30} gridWidth={GRID_W}
          start={day(r0)} end={day(E.addDays(r1, 1))} unscheduledTasks highlightTime={mark} taskTemplate={BarText} init={init} />
      </Willow>
    </div>
  );
}
