import { lazy, Suspense } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { PageHead, TypeIcon, Raw, MonthJump } from "../components/ui.jsx";
import WbsCols from "./timeline/WbsCols.jsx";

export const tabs = ["timeline", "wbs"];   // 예전 WBS 화면 주소로 들어와도 여기로

// 간트 차트(SVAR React Gantt)는 이 화면을 열 때만 불러온다
const GanttChart = lazy(() => import("./timeline/GanttChart.jsx"));

const ui = (fn) => () => { fn(E.S.ui); E.persistUI(); E.render(); };

function ProjTag({ id }) {
  return <span className="ptag"><i style={{ background: E.projColor(id) }}></i>{E.projName(id)}</span>;
}

// 볼 프로젝트 고르기 (key = tlProjs)
function ProjChips({ k }) {
  const set = E.projSet(k);
  return (
    <>
      <button className={`chip ${set.length ? "" : "active"}`} onClick={() => E.toggleProjSet(k, "all")}>전체</button>
      {E.activeProjects().map((p) => (
        <button key={p.id} className={`chip ${set.includes(p.id) ? "active" : ""}`} onClick={() => E.toggleProjSet(k, p.id)} title={set.includes(p.id) ? "누르면 빼기" : "누르면 같이 보기"}><ProjTag id={p.id} /></button>
      ))}
    </>
  );
}

function Tog({ on, onClick, label, icon }) {
  return <button className={`chip kchip ${on ? "active" : ""}`} onClick={ui(onClick)} title={on ? "누르면 끄기" : "누르면 켜기"}>{icon}{label}</button>;
}

let qTimer;

export default function Timeline() {
  const { S } = useStore();
  if (!E.TL_ZOOM[S.ui.tlZoom]) S.ui.tlZoom = "year";   // 예전 '분기' 보기 → 연도
  const set = E.projSet("tlProjs"), pid = set.length ? set : null, t = E.today();
  const rows = E.tlRows(pid);
  const { r0, r1 } = E.tlRange(rows);
  const anc = E.parseD(S.ui.tlAnchor || t), per = E.tlPeriod(rows);
  const tlTitle = S.ui.tlZoom === "all" ? (per.start && per.end ? `${per.start.replace(/-/g, ".")} ~ ${per.end.replace(/-/g, ".")}` : "전체 기간")
    : S.ui.tlZoom === "year" ? E.tlYearSpan(pid).title : `${anc.getFullYear()}년 ${anc.getMonth() + 1}월`;
  // 고른 달로 이동. 사업 기간 보기는 날짜를 옮길 수 없으니 연도 보기로 바꿈
  const jump = (ym) => { S.ui.tlAnchor = ym + "-01"; if (S.ui.tlZoom === "all") S.ui.tlZoom = "year"; E.persistUI(); E.render(); };
  const empty = rows.length <= (pid ? pid.length : 0);
  // 연도 보기의 기간은 프로젝트 정보에 적어 둔 사업 기간·차년도를 따른다 → 제목 옆에 보여 주고, 누르면 그 설정이 열림
  const shown = pid ? pid.map((id) => E.proj(id)).filter(Boolean) : E.activeProjects();
  const one = shown.length === 1 ? shown[0] : null;
  const dot = (d) => (d || "?").replace(/-/g, ".");
  const yi = one ? (one.years || []).findIndex((y) => y.start <= t && t <= y.end) : -1;
  const title = one ? (
    <>타임라인 (WBS) <span className="proj-period" onClick={() => E.editProject(one.id)} title="사업 기간·차년도 설정">사업 기간 {one.start || one.end ? `${dot(one.start)} ~ ${dot(one.end)}` : "없음"}{yi >= 0 ? <> · <span className="on">{yi + 1}차년도</span></> : null}</span></>
  ) : "타임라인 (WBS)";
  // 상태 개요: 프로젝트 하나를 볼 때 WBS 작업 수·평균 진척·지연
  const wbsSum = () => {
    const T = E.wbsTree(one.id), lv = S.wbs.filter((w) => w.projectId === one.id && w.code && !(T.kids[w.code] || []).length);
    if (!lv.length) return "";
    const pr = lv.map((w) => E.wbsLeafProg(w).progress);
    return `작업 ${lv.length} · 진척 ${Math.round(pr.reduce((a, b) => a + b, 0) / lv.length)}% · 지연 ${lv.filter((w, i) => w.end && w.end < t && pr[i] < 100).length}`;
  };

  return (
    <>
      <PageHead title={title} meta={one ? wbsSum() : ""}
        actions={<button className="btn primary" onClick={() => E.tlAdd()}>+ 추가</button>} />
      <div className="cal-bar">
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.tlShift(-1)} title="이전" aria-label="이전" html={E.ICO_PREV} />
        <MonthJump value={(S.ui.tlAnchor || t).slice(0, 7)} onPick={jump}><Raw tag="b" className="cal-title" html={tlTitle} /></MonthJump>
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.tlShift(1)} title="다음" aria-label="다음" html={E.ICO_NEXT} />{" "}
        <button className="btn sm ghost" onClick={() => { S.ui.tlAnchor = ""; E.render(); }}>오늘</button>{" "}
        <span className="f-right items-center">
          <input className="search" placeholder="타임라인 검색" defaultValue={S.ui.tlQ || ""}
            onInput={(e) => { S.ui.tlQ = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(() => E.render(), 250); }} />{" "}
          <div className="seg">{Object.entries(E.TL_ZOOM).map(([k, v]) => (
            <button key={k} className={S.ui.tlZoom === k ? "on" : ""} onClick={ui((u) => { u.tlZoom = k; })}>{v.l}</button>
          ))}</div>
        </span>
      </div>
      <div className="filters"><ProjChips k="tlProjs" /><span className="f-sep"></span>
        {Object.entries(E.TL_KIND).map(([k, K]) => (
          <Tog key={k} on={S.ui.tlKinds[k]} onClick={(u) => { u.tlKinds[k] = u.tlKinds[k] ? 0 : 1; }} label={K.l} icon={<TypeIcon kind={k} />} />
        ))}{" "}
        <span className="f-right">
          <Tog on={S.ui.tlHideDone} onClick={(u) => { u.tlHideDone = u.tlHideDone ? 0 : 1; }} label="완료 빼고 보기" />
          <Tog on={S.ui.tlMissing} onClick={(u) => { u.tlMissing = u.tlMissing ? 0 : 1; }} label="날짜 없는 것도" />
        </span>
      </div>
      {one && S.ui.tlKinds.wbs ? <div className="filters"><WbsCols p={one} /></div> : null}
      {/* 항목이 없는 기간(예: 2030년)도 달력 눈금은 그대로 보여 준다 */}
      <Suspense fallback={<div className="card"><div className="empty">간트 차트 불러오는 중</div></div>}>
        <GanttChart rows={rows} r0={r0} r1={r1} zoom={S.ui.tlZoom} cols={one ? E.wbsCols(one.id) : []} />
      </Suspense>
    </>
  );
}
