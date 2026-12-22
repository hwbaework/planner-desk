import { useEffect, useRef, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { Modal } from "../components/Modal.jsx";
import { Raw } from "../components/ui.jsx";
import WeekGantt from "./WeekGantt.jsx";
import { buildReport, printReport } from "../lib/report.js";

// 주간보고 초안 (글·인쇄는 src/lib/report.js 의 buildReport · printReport)
export const opens = ["openReport"];

// 보고 주의 날짜 (buildReport 와 같은 기준: 프로젝트의 주간보고 기준)
function weekRange(wk, sc) {
  const to = E.reportWeekEnd(E.addDays(E.today(), 7 * wk), sc);
  return [E.addDays(to, -6), to];
}
// 고친 주간보고 글은 쓰는 대로 범위·주 끝 날짜별로 저장 (settings.reportTexts, 최근 20개). 저장 버튼 없음
const textKey = (sc, end) => `${sc}|${end}`;
const savedText = (sc, end) => (E.S.settings.reportTexts || {})[textKey(sc, end)];
function saveText(sc, end, t) {
  const all = { ...(E.S.settings.reportTexts || {}) }, k = textKey(sc, end);
  if (t == null) delete all[k]; else if (all[k] === t) return; else all[k] = t;
  E.S.settings.reportTexts = Object.fromEntries(Object.entries(all).sort((a, b) => b[0].split("|")[1].localeCompare(a[0].split("|")[1])).slice(0, 20));
  E.commit();
}
const weekName = (wk) => (wk === 0 ? "이번 주" : wk === -1 ? "지난 주" : wk === 1 ? "다음 주" : wk < 0 ? `${-wk}주 전` : `${wk}주 뒤`);

export default function ReportModal({ args: [wk = 0, sc0] }) {
  const { S } = useStore();
  // 보고 범위: 전체 프로젝트 또는 프로젝트 하나 (처음엔 왼쪽 메뉴에서 보던 것). 주의 기준은 그 프로젝트 것
  const [scope, setScope] = useState(sc0 ?? S.ui.pid);   // 주를 넘겨도 고른 범위 그대로
  const [from, to] = weekRange(wk, scope);
  const build = (sc, w = wk) => buildReport(sc === "all" ? E.activeProjects().map((p) => p.id) : [sc], w);
  // 처음 글: 그 주에 고쳐 둔 글이 있으면 그것, 없으면 데이터로 만든 초안
  const load = (sc, end = to) => savedText(sc, end) ?? build(sc);
  const [txt, setTxt] = useState(() => load(scope));
  // 고치면 잠깐 멈췄을 때(0.8초)·창을 닫을 때 저장. 고치지 않은 초안은 저장하지 않음(다음에 열면 새 데이터로)
  const dirty = useRef(null);   // { sc, end, t } 아직 저장 안 한 글
  const flush = () => { const d = dirty.current; if (d) { dirty.current = null; saveText(d.sc, d.end, d.t); } };
  useEffect(() => { if (!dirty.current) return; const id = setTimeout(flush, 800); return () => clearTimeout(id); }, [txt]);
  useEffect(() => flush, []);
  const edit = (t) => { dirty.current = { sc: scope, end: to, t }; setTxt(t); };
  const pickScope = (sc) => { flush(); setScope(sc); setTxt(savedText(sc, weekRange(wk, sc)[1]) ?? build(sc)); };
  // 한 주의 기준(최근 7일, 월~일, 수~화 …)은 프로젝트마다. 여기서 고르면 그 프로젝트 정보의 "주간보고 기준"이 바뀜 (전체 보기에선 안 보임)
  const pickWeek = (v) => { const p = E.proj(scope); if (!p) return; flush(); p.reportWeek = v; E.commit(); setTxt(load(scope, weekRange(wk, scope)[1])); };
  // 초안 다시 만들기: 고친 글을 버리고 데이터로 새로 (두 번 눌러야)
  const [ask, setAsk] = useState(false);
  const rebuild = () => { if (!ask) { setAsk(true); setTimeout(() => setAsk(false), 3000); return; } setAsk(false); dirty.current = null; saveText(scope, to, null); setTxt(build(scope)); };
  // 주간보고를 쓰면(복사·인쇄·저장) 정기 업무 "주간보고"에 그날 한 것으로 남김. 없으면 매주 그 요일로 하나 만듦
  const done = () => {
    dirty.current = null; saveText(scope, to, txt);
    const pids = scope === "all" ? E.activeProjects().map((p) => p.id) : [scope];
    const home = scope !== "all" ? scope : pids.includes(S.ui.pid) ? S.ui.pid : pids[0];
    if (!home || wk !== 0) return;
    const t = E.today();
    let r = S.recurring.find((x) => pids.includes(x.projectId) && /주간.*보고/.test(x.title || ""));
    if (!r) {
      r = { id: E.uid("r"), title: "주간보고", projectId: home, freq: "weekly", day: E.parseD(t).getDay(), recipient: "", path: "", memo: "", history: [], lastDone: "" };
      r.nextDue = E.recurFirst(r); S.recurring.push(r); E.toast("정기 업무에 주간보고를 등록함");
    }
    if ((r.history || []).includes(t)) return;
    r.history = [...(r.history || []), t]; r.lastDone = t; E.commit();
  };
  // 지난주 가져오기: 지난주에 쓴 글(없으면 지난주 초안)을 불러와 이어서 고침
  const pullPrev = () => {
    const prev = savedText(scope, weekRange(wk - 1, scope)[1]);
    edit(prev || build(scope, wk - 1));
    E.toast(prev ? "지난주에 쓴 보고를 가져옴" : "지난주 초안을 가져옴");
  };
  return (
    <Modal title="주간보고 초안" wide buttons={[
      { l: "지난주 가져오기", cls: "left", fn: pullPrev },
      { l: ask ? "정말 다시 만들기?" : "초안 다시 만들기", cls: "left", fn: rebuild },
      { l: "인쇄·PDF", cls: "left", fn: () => { done(); printReport(txt, `주간 보고 (${from} ~ ${to})`); } },
      { l: ".txt 저장", cls: "left", fn: () => { done(); E.download(E.fileName("txt", "주간보고"), txt, "text/plain"); } },
      { l: "복사", cls: "primary", fn: () => { done(); E.copyText(txt); } },
    ]}>
      {/* 어느 주인지 날짜로 보여 주고 앞뒤로 넘김. 주를 바꾸면 창을 새로 연다 (고친 글은 그 주 초안으로 바뀜) */}
      <div className="cal-bar" style={{ marginBottom: 12 }} data-nosnap="1">
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.openReport(wk - 1, scope)} title="이전 주" aria-label="이전 주" html={E.ICO_PREV} />
        <b className="cal-title" style={{ minWidth: 192 }}>{E.shortD(from)} ~ {E.shortD(to)}</b>
        <Raw tag="button" className="btn sm icon-btn" onClick={() => E.openReport(wk + 1, scope)} title="다음 주" aria-label="다음 주" html={E.ICO_NEXT} />{" "}
        <span className="chip-ref">{weekName(wk)}</span>{" "}
        {scope !== "all" ? <select className="f-right" style={{ width: "auto" }} value={E.weekBasis(scope)} onChange={(e) => pickWeek(e.target.value)} aria-label="한 주의 기준">
          {E.REPORT_WEEKS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select> : null}{" "}
        <select style={{ width: "auto" }} value={scope} onChange={(e) => pickScope(e.target.value)} aria-label="보고 범위">
          <option value="all">전체 프로젝트</option>
          {E.activeProjects().map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <WeekGantt from={from} pids={scope === "all" ? E.activeProjects().map((p) => p.id) : [scope]} />
      <textarea id="rep" data-nosnap className="mono" style={{ minHeight: 320 }} value={txt} onChange={(e) => edit(e.target.value)} />
    </Modal>
  );
}
