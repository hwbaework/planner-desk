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

// 챙길 것 (shadcn dashboard-01: Section Cards + 표): 숫자 카드 넷이 곧 탭 — 누른 카드(진한 테두리)의 목록이 아래 표에. 카드의 수 = 표의 줄 수
//  지난 것(마감 지연·테스트 대기·이슈 기한 지남) | 날짜 없음(마감일 없는 업무·산출물, 일정 없는 WBS) | 오늘 | 이번 주(내일부터 7일)
//  처음 탭 = 놓치고 있는 것부터: 지난 것 → 날짜 없음 → 오늘 → 이번 주 가운데 처음으로 항목이 있는 것. 표는 높이가 정해져 있고 안에서 스크롤
function Watch({ pid }) {
  const { S } = useStore();
  const t = E.today(), src = { task: S.tasks, doc: S.docs, risk: S.risks, recur: S.recurring, wbs: S.wbs };
  const who = (kind, id) => (src[kind] || []).find((x) => x.id === id)?.owner || "";
  const open = { task: E.editTask, doc: E.editDoc, risk: E.editRisk, recur: E.editRecur, wbs: E.editWBS };
  const all = E.computeAlerts(pid), dueKeys = new Set(all.filter((a) => a.due).map((a) => a.ref.join()));
  const late = all.filter((a) => a.due || !dueKeys.has(a.ref.join())).map((a) => {   // 같은 업무가 지연이면서 테스트 대기면 지연 한 줄만
    const [k, id] = a.ref, x = (src[k] || []).find((v) => v.id === id);
    return { key: a.kind + id, icon: k === "risk" ? "bug" : k === "task" && x ? E.taskKind(x) : k, title: a.title, pid: a.pid, owner: x?.owner || "",
      badge: a.due ? `${E.shortD(a.due)} · ${a.days}일 지남` : `${a.kind} ${a.days}일`, red: 1, on: () => open[k]?.(id) };
  });
  const m = E.missingDates(pid);
  const none = [...m.task.map((x) => ({ key: "t" + x.id, icon: E.taskKind(x), title: x.title, pid: x.projectId, owner: x.owner, badge: "마감일 없음", on: () => E.editTask(x.id) })),
    ...m.doc.map((x) => ({ key: "d" + x.id, icon: "doc", title: x.name, pid: x.projectId, owner: x.owner, badge: "마감일 없음", on: () => E.editDoc(x.id) })),
    ...m.wbs.map((x) => ({ key: "w" + x.id, icon: "wbs", title: `${x.wid ? x.wid + " " : ""}${x.title}`, pid: x.projectId, owner: x.owner, badge: "일정 없음", on: () => E.editWBS(x.id) }))];
  const cal = (a, b) => E.calUniq(E.calItems(a, b, pid, { event: 1, task: 1, doc: 1, recur: 1, wbs: 0 }).filter((i) => !i.done))
    .map((i, n) => ({ key: i.kind + i.id + n, icon: i.icon || i.kind, title: i.title, pid: i.pid, owner: who(i.kind, i.id), badge: i.noDue ? `${E.shortD(i.date)} 시작` : E.shortD(i.date), on: () => open[i.kind]?.(i.id) }));
  const tabs = [["late", "지난 것", late, "밀린 일 없음"], ["none", "날짜 없음", none, "날짜 없는 항목 없음"], ["today", "오늘", cal(t, t), "오늘 잡힌 일정 없음"], ["week", "이번 주", cal(E.addDays(t, 1), E.addDays(t, 7)), "다음 7일 일정 없음"]];
  const [sel, setSel] = useState(null);
  const cur = tabs.find((x) => x[0] === sel) || tabs.find((x) => x[2].length) || tabs[0];
  return (
    <>
      <div className="stats">
        {tabs.map(([k, l, rows]) => <div key={k} className={`stat${cur[0] === k ? " on" : ""}${k === "late" && rows.length ? " danger" : ""}`} onClick={() => setSel(k)}><div className="stat-l">{l}</div><div className="stat-v">{rows.length}</div></div>)}
      </div>
      <div className="dash-tbl"><table className="t"><thead><tr><th>항목</th>{pid ? null : <th>{E.spaceName()}</th>}<th>담당</th><th>기한</th></tr></thead><tbody>
        {cur[2].length ? cur[2].map((r) => (
          <tr key={r.key} onClick={r.on}><td className="dash-n"><span><TypeIcon kind={r.icon} />{r.title}</span></td>{pid ? null : <td><ProjTag id={r.pid} /></td>}
            <td><Avatar name={r.owner} withName size={20} /></td><td><span className={`badge ${r.red ? "late" : "out"}`}>{r.badge}</span></td></tr>
        )) : <tr className="none"><td colSpan={pid ? 3 : 4}>{cur[3]}</td></tr>}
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
      <StatDonut title="산출물" parts={[["안 냄", ds.filter((x) => x.status !== "완료").length], by(ds, "완료")]} onOpen={() => selTab("docs")} />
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

