import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { Modal } from "../components/Modal.jsx";
import { Raw } from "../components/ui.jsx";
import WeekGantt from "./WeekGantt.jsx";

// 주간보고 초안 (오프라인판 openReport — 글은 buildReport, 인쇄는 printReport 그대로)
export const opens = ["openReport"];
export const samples = () => [["openReport"], ["openReport", -1], ["openReport", 1]];

// 보고 주의 날짜 (engine.buildReport 와 같은 기준: 설정 > 주간보고 기간)
function weekRange(wk) {
  const to = E.reportWeekEnd(E.addDays(E.today(), 7 * wk));
  return [E.addDays(to, -6), to];
}
const weekName = (wk) => (wk === 0 ? "이번 주" : wk === -1 ? "지난 주" : wk === 1 ? "다음 주" : wk < 0 ? `${-wk}주 전` : `${wk}주 뒤`);

export default function ReportModal({ args: [wk = 0] }) {
  const { S } = useStore();
  const [from, to] = weekRange(wk);
  // 보고 범위: 전체 프로젝트 또는 프로젝트 하나 (처음엔 왼쪽 메뉴에서 보던 것)
  const [scope, setScope] = useState(S.ui.pid);
  const build = (sc) => E.buildReport(sc === "all" ? E.activeProjects().map((p) => p.id) : [sc], wk);
  const [txt, setTxt] = useState(() => build(scope));
  const pickScope = (sc) => { setScope(sc); setTxt(build(sc)); };
  return (
    <Modal title="주간보고 초안" wide buttons={[
      { l: "인쇄·PDF", cls: "left", fn: () => E.printReport(txt) },
      { l: ".txt 저장", cls: "left", fn: () => E.download(E.fileName("txt", "주간보고"), txt, "text/plain") },
      { l: "복사", cls: "primary", fn: () => E.copyText(txt) },
    ]}>
      {/* 어느 주인지 날짜로 보여 주고 앞뒤로 넘김. 주를 바꾸면 창을 새로 연다 (고친 글은 그 주 초안으로 바뀜) */}
      <div className="cal-bar" style={{ marginBottom: 10 }}>
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.openReport(wk - 1)} title="이전 주" aria-label="이전 주" html={E.ICO_PREV} />
        <b className="cal-title" style={{ minWidth: 190 }}>{E.shortD(from)} ~ {E.shortD(to)}</b>
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.openReport(wk + 1)} title="다음 주" aria-label="다음 주" html={E.ICO_NEXT} />{" "}
        <span className="chip-ref">{weekName(wk)}</span>{" "}
        {wk !== 0 ? <button className="btn sm ghost" onClick={() => E.openReport(0)}>이번 주로</button> : null}
        <select className="f-right" style={{ width: "auto" }} value={scope} onChange={(e) => pickScope(e.target.value)} aria-label="보고 범위">
          <option value="all">전체 프로젝트</option>
          {E.activeProjects().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <WeekGantt from={from} pids={scope === "all" ? E.activeProjects().map((p) => p.id) : [scope]} />
      <textarea id="rep" className="mono" style={{ minHeight: 320 }} value={txt} onChange={(e) => setTxt(e.target.value)} />
    </Modal>
  );
}
