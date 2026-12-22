import { lazy, Suspense, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { stepOf, stepOpts } from "../lib/step.js";
import { ProjPosts } from "../components/Posts.jsx";
import { PageHead, TypeIcon, IconBtn, Icon, Avatar } from "../components/ui.jsx";

export const tabs = ["dash"];

const openCal = (i) => ({ task: E.editTask, doc: E.editDoc, recur: E.editRecur, wbs: E.editWBS })[i.kind]?.(i.id);
const selTab = (k) => E.selTab(k);

function ProjTag({ id }) {
  return <span className="ptag"><i style={{ background: E.projColor(id) }}></i>{E.projName(id)}</span>;
}

export default function Dashboard() {
  const { S } = useStore();
  const pid = S.ui.pid === "all" ? null : S.ui.pid;

  if (pid && E.proj(pid)) {
    const p = E.proj(pid);
    return (
      <>
        <PageHead title={p.name}
          actions={<><button className="btn" onClick={() => E.editProject(pid)}>{E.spaceName()} 정보</button><button className="btn primary" onClick={() => E.editTask(null, { _one: 1 })}><Icon n="add" />업무 추가</button></>} />
        <ProjPosts pid={pid} />
        <Watch pid={pid} />
        <ProjDash pid={pid} />
      </>
    );
  }
  return (
    <>
      <PageHead title={`전체 ${E.spaceName()} 현황`}
        actions={E.canMake(E.space()) ? <button className="btn primary" onClick={() => E.editProject()}><Icon n="add" />{E.spaceName()} 추가</button> : null} />
      <Watch pid={pid} />
      <div className="grid2 mt-[16px]">
        <div className="card"><div className="card-h"><h3>다가오는 일정</h3><div className="actions"><IconBtn icon="calendar" title="캘린더 보기" onClick={() => selTab("cal")} /></div></div><UpcomingList pid={pid} n={30} /></div>
        <div className="card"><div className="card-h"><h3>상태 개요</h3><div className="actions"><button className="btn sm" onClick={() => selTab("tasks")}>모든 업무 보기</button></div></div><div className="card-b"><Suspense fallback={<div className="sb-wrap" style={{ minHeight: 170 }}></div>}><StatusOverview pid={pid} /></Suspense></div></div>
      </div>
    </>
  );
}

// 챙길 것 (shadcn dashboard-01: Section Cards + 표): 표 하나에 항목 · 담당 · 기간(시작 ~ 마감) · 상태(며칠 지남 / 오늘 / 며칠 남음 / 마감일 없음)
//  차례 = 놓치고 있는 것부터: 지난 것(오래된 것 위) → 오늘 → 이번 주(내일부터 7일) → 날짜 없음. 같은 항목은 한 줄.
//  숫자 카드 넷은 그 묶음의 수이고, 누르면 그 묶음만(한 번 더 누르면 전부). 표는 높이가 정해져 있고 안에서 스크롤
function Watch({ pid }) {
  const { S } = useStore();
  const t = E.today(), src = { task: S.tasks, doc: S.docs, risk: S.risks, recur: S.recurring, wbs: S.wbs };
  const get = (k, id) => (src[k] || []).find((x) => x.id === id) || {};
  const open = { task: E.editTask, doc: E.editDoc, risk: E.editRisk, recur: E.editRecur, wbs: E.editWBS };
  const span = (k, x) => (k === "doc" ? ["", x.plan || ""] : k === "risk" ? [x.raisedAt || "", x.due || ""] : k === "wbs" ? [x.start || "", x.end || ""] : k === "recur" ? ["", ""] : [x.start || "", x.due || ""]);
  const icon = (k, x) => (k === "risk" ? "bug" : k === "task" ? E.taskKind(x) : k);
  const rows = new Map();   // 종류|id → 줄 (먼저 들어온 묶음이 남음: 지난 것 > 오늘 > 이번 주 > 날짜 없음)
  const put = (g, k, id, title, state, o = {}) => {
    const key = k + "|" + id, x = get(k, id);
    if (!rows.has(key)) rows.set(key, { key, g, icon: icon(k, x), title, pid: x.projectId, owner: x.owner || "", span: o.span || span(k, x), state, n: o.n || 0, on: () => open[k]?.(id) });
  };
  const alerts = E.computeAlerts(pid);
  alerts.filter((a) => a.due).forEach((a) => put("late", a.ref[0], a.ref[1], a.title, `${a.days}일 지남`, { n: -a.days }));
  alerts.filter((a) => !a.due).forEach((a) => put("late", a.ref[0], a.ref[1], a.title, `${a.kind} ${a.days}일`, { n: -a.days }));
  const cal = (g, a, b) => E.calUniq(E.calItems(a, b, pid, { event: 1, task: 1, doc: 1, recur: 1, wbs: 0 }).filter((i) => !i.done)).forEach((i) => {
    const d = E.calDays(t, i.date);
    put(g, i.kind, i.id, i.title, i.noDue ? "마감일 없음" : g === "today" ? "오늘" : `${Math.abs(d)}일 남음`, { n: Math.abs(d), span: i.kind === "recur" ? ["", i.date] : undefined });
  });
  cal("today", t, t); cal("week", E.addDays(t, 1), E.addDays(t, 7));
  const m = E.missingDates(pid);
  m.task.forEach((x) => put("none", "task", x.id, x.title, "마감일 없음"));
  m.doc.forEach((x) => put("none", "doc", x.id, x.name, "마감일 없음"));
  m.wbs.forEach((x) => put("none", "wbs", x.id, `${x.wid ? x.wid + " " : ""}${x.title}`, "일정 없음"));
  const G = [["late", "지난 것"], ["today", "오늘"], ["week", "이번 주"], ["none", "날짜 없음"]], rank = Object.fromEntries(G.map(([k], i) => [k, i]));
  const list = [...rows.values()].sort((a, b) => rank[a.g] - rank[b.g] || a.n - b.n);
  const [sel, setSel] = useState(null);
  const shown = sel ? list.filter((r) => r.g === sel) : list;
  const sd = (d) => (d ? E.shortD(d).replace(/\(.\)$/, "") : "");
  return (
    <>
      <div className="stats">
        {G.map(([k, l]) => { const n = list.filter((r) => r.g === k).length; return <div key={k} className={`stat${sel === k ? " on" : ""}${k === "late" && n ? " danger" : ""}`} onClick={() => setSel(sel === k ? null : k)}><div className="stat-l">{l}</div><div className="stat-v">{n}</div></div>; })}
      </div>
      <div className="dash-tbl"><table className="t"><thead><tr><th>항목</th>{pid ? null : <th>{E.spaceName()}</th>}<th>담당</th><th>기간</th><th>상태</th></tr></thead><tbody>
        {shown.length ? shown.map((r) => (
          <tr key={r.key} onClick={r.on}><td className="dash-n"><span><TypeIcon kind={r.icon} />{r.title}</span></td>{pid ? null : <td><ProjTag id={r.pid} /></td>}
            <td><Avatar name={r.owner} withName size={20} /></td><td className="dash-d">{r.span[0] || r.span[1] ? `${sd(r.span[0])} ~ ${sd(r.span[1])}` : ""}</td>
            <td><span className={`badge ${r.g === "late" ? "late" : r.g === "today" ? "now" : "out"}`}>{r.state}</span></td></tr>
        )) : <tr className="none"><td colSpan={pid ? 4 : 5}>챙길 것 없음</td></tr>}
      </tbody></table></div>
    </>
  );
}

// 프로젝트 한 곳의 현황: 상태 개요 (WBS 기간·진척은 타임라인에서 봄 — 대시보드에 늘어놓지 않음)
function ProjDash({ pid }) {
  return (
    <div className="card mt-[16px]"><div className="card-h"><h3>상태 개요</h3><div className="actions"><button className="btn sm" onClick={() => selTab("timeline")}>타임라인 (WBS)</button></div></div>
      <div className="card-b"><Suspense fallback={<div className="sb-wrap" style={{ minHeight: 170 }}></div>}><StatusOverview3 pid={pid} /></Suspense></div></div>
  );
}

// 상태 개요 도넛 (업무 상태 분포)
const charts = import("./dashboard/StatusCharts.jsx");
const StatDonut = lazy(() => charts.then((m) => ({ default: m.StatDonut })));
const TypeBars = lazy(() => charts.then((m) => ({ default: m.TypeBars })));

// 업무는 화면에서 고르는 "단계" 그대로 나눈다 = 보드 칸과 같은 이름 (일반 업무 · 설정의 흐름 단계 전부 · 완료(제출))
const taskParts = (ts) => {
  const opts = stepOpts(), n = (k) => ts.filter((x) => stepOf(x) === k).length;
  const extra = [...new Set(ts.map(stepOf))].filter((s) => !opts.some(([k]) => k === s));
  return [...opts.map(([k, l]) => [l, n(k)]), ...extra.map((s) => [s, n(s)])];
};

// 프로젝트 하나: 업무 · 이슈 · 산출물
function StatusOverview3({ pid }) {
  const { S } = useStore();
  const mine = (l) => l.filter((x) => x.projectId === pid);
  const rs = mine(S.risks), ds = mine(S.docs).filter((x) => x.status !== "해당없음");
  const by = (l, k, f = (x) => x.status === k) => [k, l.filter(f).length];
  return (
    <div className="sb-wrap">
      <StatDonut title="업무" parts={taskParts(mine(S.tasks))} onOpen={() => selTab("tasks")} />
      <StatDonut title="이슈 · 리스크" parts={[by(rs, "오픈", (x) => (x.status || "오픈") === "오픈"), by(rs, "진행"), by(rs, "완료")]} onOpen={() => selTab("risks")} />
      <StatDonut title="산출물" parts={[["안 끝남", ds.filter((x) => x.status !== "완료").length], by(ds, "완료")]} onOpen={() => selTab("docs")} />
    </div>
  );
}
// 전체 보기: 업무 상태 + 항목 수
function StatusOverview({ pid }) {
  const { S } = useStore();
  const sc = (x) => (pid ? x.projectId === pid : E.inAll(x));
  const types = [["task", "업무", S.tasks.filter(sc).length, "tasks"], ["doc", "산출물", S.docs.filter((d) => sc(d) && d.status !== "해당없음").length, "docs"],
    ["bug", "이슈", S.risks.filter(sc).length, "risks"]];
  return (
    <div className="sb-wrap">
      <StatDonut title="업무" parts={taskParts(S.tasks.filter(sc))} onOpen={() => selTab("tasks")} />
      <TypeBars items={types} onOpen={selTab} />
    </div>
  );
}

// 다가오는 일정: 오늘·이번 주(7일)는 위 "오늘 할 일"에 있으니 그 다음 날부터
function UpcomingList({ pid, n }) {
  const t = E.today();
  const items = E.calUniq(E.calItems(E.addDays(t, 8), E.addDays(t, n), pid, { event: 1, task: 1, doc: 1, recur: 1, wbs: 0 }).filter((i) => !i.done)).slice(0, 25);
  if (!items.length) return <div className="empty">일정 없음</div>;
  return items.map((i, k) => (
    <div key={k} className="alert cursor-pointer" onClick={() => openCal(i)}><span className="ic" style={{ background: E.projColor(i.pid) }}></span><div className="body">
      <div className="d"><b>{E.shortD(i.date)}</b> · {E.CAL_TAG[i.kind] || i.sub || "일정"} · {E.projName(i.pid)}</div>
      <div className="tt"><TypeIcon kind={i.icon || i.kind} /><span className="tlabel">{i.title}</span></div></div></div>
  ));
}

