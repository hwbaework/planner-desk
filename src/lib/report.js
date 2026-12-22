import { S } from "./store.js";
import { today } from "./date.js";
import { addDays, reportWeekEnd, proj, docStats, currentPhase, flowIdx, isOpenTask, AUTO_LOG, shortD, computeAlerts, riskScore, calUniq, calItems, wbsLeafProg, wbsElapsed, CAL_TAG, phase, esc, toast } from "../legacy/engine.js";

// 주간보고 글 (주간보고 창 src/modals/Report.jsx 가 씀): 금주 실적 → 이슈 → 차주 계획 (개조식). wk=0 이번 주, -1 지난 주
export function buildReport(pids, wk) {
  // 기간: 최근 7일(기본) 또는 월~일. 차주 계획은 오늘(지난 주 보고면 그 주 끝) 다음 날부터 다음 주 끝까지
  let t = addDays(today(), 7 * wk);
  t = reportWeekEnd(t, pids.length === 1 ? pids[0] : null);
  const ws = addDays(t, -6), nx = addDays(t, 7), pFrom = t > today() ? today() : t;
  const inW = (d) => d && d.slice(0, 10) >= ws && d.slice(0, 10) <= t;
  const body = pids.map((pid) => {
    const p = proj(pid), ds = docStats(pid), ph = currentPhase(pid), L = [];
    const tasks = S.tasks.filter((x) => x.projectId === pid), dev = flowIdx("개발");
    // 빈 줄은 쓰지 않는다: 0건뿐인 줄·내용 없는 칸·할 게 없는 프로젝트는 빠지고, 다 비면 "이번 주 내용 없음"
    const A = [], B = [], C = [];
    const tDone = tasks.filter((x) => x.status === "완료" && inW(x.completedAt || x.updatedAt));
    const tOpen = tasks.filter(isOpenTask);
    if (tDone.length || tOpen.length) A.push(`  - 업무: 완료 ${tDone.length}건 · 현재 진행 ${tOpen.length}건`);
    tDone.forEach((x) => A.push(`    · 완료: ${x.title}`));
    // 이번 주 진행 기록이 있는 업무를 먼저, 최근 기록 한 줄과 함께
    const wkLog = (x) => (x.log || []).filter((e) => e.type === "comment" && !AUTO_LOG.test(e.text || "") && inW(e.at)).sort((a, b) => (a.at + (a.ts || "")).localeCompare(b.at + (b.ts || "")));
    const logged = tasks.filter((x) => wkLog(x).length);
    logged.forEach((x) => { const lg = wkLog(x), e = lg[lg.length - 1]; A.push(`    · 진행: ${x.title} — ${shortD(e.at)} ${e.text.split("\n")[0].slice(0, 60)}${lg.length > 1 ? ` (이번 주 기록 ${lg.length}건)` : ""}`); });
    tOpen.filter((x) => !logged.includes(x) && (x.priority === "high" || (x.due && x.due <= nx))).slice(0, Math.max(0, 6 - logged.length)).forEach((x) => A.push(`    · 진행: ${x.title}${x.due ? ` (마감 ${shortD(x.due)})` : ""}${x.owner ? ` / ${x.owner}` : ""}`));
    S.recurring.filter((r) => r.projectId === pid && (r.history || []).some(inW)).forEach((r) => A.push(`    · 정기: ${r.title} 완료`));
    // 산출물은 완료 · 안 끝남 둘뿐 (상태를 고르지 않음): 금주에 완료한 것만 줄로
    const docW = S.docs.filter((d) => d.projectId === pid && d.status === "완료" && inW(d.approvedAt));
    if (ds.total) A.push(`  - 산출물(현재): 완료 ${ds.ok}/${ds.total}${docW.length ? ` (금주 완료 ${docW.length})` : ""}`);
    docW.forEach((d) => A.push(`    · 완료: ${d.name}`));
    // 개발: 이번 주 개발로 넘긴 것 · 개발 다음 단계(테스트)로 온 것 · 개발을 거쳐 끝난 것 · 지금 개발 단계 이후에 있는 것
    const devs = tasks.filter((x) => x.devAt), sentW = devs.filter((x) => inW(x.devAt)), doneW = devs.filter((x) => flowIdx(x.stage) > dev && inW(x.stageAt)), verW = devs.filter((x) => x.status === "완료" && inW(x.completedAt));
    const devOpen = tasks.filter((x) => isOpenTask(x) && flowIdx(x.stage) >= dev);
    if (sentW.length || doneW.length || verW.length || devOpen.length) A.push(`  - 개발: 넘김 ${sentW.length} · 개발 완료 ${doneW.length} · 테스트 완료 ${verW.length} · 현재 진행 중 ${devOpen.length}`);
    sentW.forEach((x) => A.push(`    · 개발로: ${x.code ? "[" + x.code + "] " : ""}${x.title}${x.owner ? " → " + x.owner : ""}`));
    // 2. 이슈
    const al = computeAlerts(pid).filter((a) => a.ref[0] !== "risk");
    const rk = S.risks.filter((r) => r.projectId === pid && r.status !== "완료" && (r.type === "리스크" || r.type === "이슈")).sort((a, b) => riskScore(b) - riskScore(a));
    const decW = S.risks.filter((r) => r.projectId === pid && r.type === "결정" && inW(r.raisedAt));
    rk.slice(0, 8).forEach((r) => B.push(`  - [중요도 ${r.level || "중"}] ${r.title}${r.plan ? " → " + r.plan.split("\n")[0].slice(0, 50) : ""}${r.owner ? " / " + r.owner : ""}${r.due ? " (~" + shortD(r.due) + ")" : ""}`));
    decW.forEach((r) => B.push(`  - [결정] ${r.title}`));
    al.slice(0, 8).forEach((a) => B.push(`  - [${a.kind}] ${a.title} — ${a.desc}`));
    // 3. 차주 계획
    const plan = calUniq(calItems(addDays(pFrom, 1), nx, pid, { task: 1, doc: 1, recur: 1, wbs: 1 }).filter((i) => !i.done));
    const wbsRun = S.wbs.filter((w) => w.projectId === pid && wbsLeafProg(w).progress < 100 && w.start && w.end && w.start <= nx && w.end > t);
    plan.forEach((i) => C.push(`  - ${i.date <= t ? "(이번 주) " : ""}${shortD(i.date)} [${CAL_TAG[i.kind]}] ${i.title}`));
    wbsRun.filter((w) => !plan.some((i) => i.kind === "wbs" && i.title.endsWith(w.title))).forEach((w) => C.push(`  - [WBS 진행] ${w.title} 완성 ${wbsLeafProg(w).progress}% · 기간 ${wbsElapsed(w.start, w.end)}% 지남 (~${shortD(w.end)})`));
    if (!A.length && !B.length && !C.length) return "";
    L.push(`■ ${p.name}${ph ? ` (현재 ${ph} ${phase(ph).name})` : ""}`);
    if (A.length) L.push(`1. 금주 실적`, ...A);
    if (B.length) L.push(`2. 이슈 / 리스크: 대장 ${rk.length}건 · 확인 필요 ${al.length}건`, ...B);
    if (C.length) L.push(`3. 차주 계획 (${shortD(addDays(t, 1))} ~ ${shortD(nx)})${pFrom < t ? ` · 이번 주 남은 일정 ${shortD(addDays(pFrom, 1))}~ 포함` : ""}`, ...C);
    return L.join("\n");
  }).filter(Boolean).join("\n\n");
  return body || "이번 주 내용 없음";
}
// 주간보고 텍스트를 보고서 모양으로 인쇄 (브라우저 인쇄 창에서 PDF로 저장 가능)
export function printReport(text, title) {
  const lines = text.split("\n");
  const body = (title ? `<h1>${esc(title)}</h1>` : "") + lines.map((l) => {
    if (/^주간 보고/.test(l)) return `<h1>${esc(l)}</h1>`;
    if (/^■ /.test(l)) return `<h2>${esc(l.slice(2))}</h2>`;
    if (/^\d\. /.test(l)) return `<h3>${esc(l)}</h3>`;
    if (/^\s{4}· /.test(l)) return `<div class="l3">${esc(l.trim().slice(2))}</div>`;
    if (/^\s{2}- /.test(l)) return `<div class="l2">${esc(l.trim().slice(2))}</div>`;
    return l.trim() ? `<div>${esc(l)}</div>` : "";
  }).join("");
  const w = window.open("", "_blank");
  if (!w) { toast("팝업이 막혀 있어 — 이 사이트의 팝업을 허용해줘"); return; }
  w.document.write(`<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>주간보고 ${today()}</title>
    <style>body{font-family:"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;color:#0a0a0a;margin:28px 36px;font-size:13px;line-height:1.6}
    h1{font-size:19px;border-bottom:1px solid #e5e5e5;padding-bottom:8px;margin:0 0 16px}h2{font-size:15px;margin:20px 0 8px;color:#0a0a0a}
    h3{font-size:13.5px;margin:12px 0 4px}.l2{padding-left:16px;position:relative}.l2:before{content:"-";position:absolute;left:4px}
    .l3{padding-left:30px;color:#737373}@page{margin:16mm}</style></head><body>${body}
    <div style="margin-top:24px;font-size:11px;color:#737373">Planner Desk · ${new Date().toLocaleString("ko-KR")}</div></body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
