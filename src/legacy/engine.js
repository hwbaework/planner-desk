/* eslint-disable */
// 자동 생성: node tools/make-engine.cjs  (원본 offline/index.html, 직접 고쳐도 됨 — 다시 생성하면 덮어씀)
// 오프라인판 화면 코드. React로 옮긴 화면은 src/views/ 에 있고, 나머지는 여기 함수가 HTML을 그린다.
import * as desk from "../lib/store.js";
import { MI, ico } from "../lib/icons.js";

// 왼쪽 메뉴바는 상단바 바로 아래에 붙어 따라옴: 상단바 높이(줄바꿈되면 달라짐)를 CSS로 넘김
const setTopH = () => document.documentElement.style.setProperty("--top-h", document.querySelector(".top").getBoundingClientRect().height + "px");
  
// 날짜 칸은 아이콘이 아니라 칸 어디를 눌러도 달력이 뜸
document.addEventListener("click", (e) => { const d = e.target.closest?.('input[type="date"]'); if (d && !d.disabled && !d.readOnly) try { d.showPicker(); } catch (_) {} });
// ─────────────────────────────────────────────────────────────
//  Planner Desk — 단일 HTML. 데이터는 브라우저(localStorage)에 자동 저장되고,
//  [저장]을 누르면 현재 데이터를 내장한 HTML 파일로 저장된다.
// ─────────────────────────────────────────────────────────────
var EMBEDDED_DATA = null; /*EMBEDDED_DATA_PLACEHOLDER*/
// ?selftest 로 열면 실제 데이터와 분리된 저장 공간을 쓴다 (tests/selftest.html)
const STORE_KEY = new URLSearchParams(location.search).has("selftest") ? "planner-desk-selftest" : "planner-desk-v1";

// 수행방법론 > 추진 체계 (Phase / Activity / 산출물)
// WBS 작업이 끝나면 나와야 하는 산출물. 방법론 목록에 없는 것은 '권장'(필요하면 한 번에 만들기)
const ACT_DOCS = {
  "프로젝트 계획수립": ["착수보고서", "프로젝트 수행 계획서(WBS)"],
  "현행 프로세스 분석": ["As-Is 프로세스 분석서"],
  "현행 시스템 분석": ["현행 시스템 분석서"],
  "개발 요구 사항 수집": ["요구사항 정의서", "URS"],
  "아키텍처 설계": ["아키텍처 설계서"],
  "To-Be 이미지 설계": ["To-Be 프로세스 정의서", "프로토타이핑"],
  "Fit-Gap 분석": ["Fit-Gap 분석서"],
  "개발 설계서 작성": ["화면설계서", "인터페이스 정의서"],
  "개발 환경 구축": ["개발환경 구성 정의서"],
  "어플리케이션 개발": ["프로그램 목록"],
  "테스트 데이터 수집": ["테스트 데이터 목록"],
  "단위 테스트": ["단위테스트 케이스", "단위테스트 결과서"],
  "운영환경 구축": ["운영환경 구성 정의서"],
  "통합 테스트": ["통합 테스트 계획서", "통합 테스트 결과서"],
  "FDS 작성": ["FDS"],
  "시스템 교육 실시": ["사용자 교육 계획서", "사용자 매뉴얼", "운영자 매뉴얼"],
  "프로젝트 완료 보고": ["프로젝트 검수/완료보고서"],
  "인수인계": ["프로젝트 인수인계서"],
};
const PHASES = [
  { id: "P1", name: "Preparation", color: "#2f5d8a",
    acts: ["프로젝트 계획수립"],
    docs: ["착수보고서", "프로젝트 수행 계획서(WBS)"] },
  { id: "P2", name: "Analysis", color: "#d9473f",
    acts: ["현행 프로세스 분석", "현행 시스템 분석", "개발 요구 사항 수집"],
    docs: ["As-Is 프로세스 분석서", "요구사항 정의서", "URS"] },
  { id: "P3", name: "Design", color: "#d47414",
    acts: ["아키텍처 설계", "To-Be 이미지 설계", "Fit-Gap 분석", "개발 설계서 작성"],
    docs: ["To-Be 프로세스 정의서", "프로토타이핑", "화면설계서", "아키텍처 설계서"] },
  { id: "P4", name: "Construction", color: "#3a97b0",
    acts: ["개발 환경 구축", "어플리케이션 개발", "테스트 데이터 수집", "단위 테스트"],
    docs: ["인터페이스 정의서", "단위테스트 결과서"] },
  { id: "P5", name: "Integration Test", color: "#2e6b57",
    acts: ["운영환경 구축", "통합 테스트", "FDS 작성"],
    docs: ["통합 테스트 계획서", "통합 테스트 결과서", "FDS"] },
  { id: "P6", name: "Stabilize", color: "#4a59a5",
    acts: ["시스템 교육 실시", "프로젝트 완료 보고", "인수인계"],
    docs: ["사용자 교육 계획서", "운영자 매뉴얼", "사용자 매뉴얼", "프로젝트 검수/완료보고서", "프로젝트 인수인계서"] },
];
const SCREEN_ST = ["작성중", "검토중", "확정", "변경중"];
const SCREEN_ROW = { 작성중: "sc-draft", 검토중: "sc-review", 확정: "sc-done", 변경중: "sc-change" };
const TABS = [["dash", "대시보드"], ["board", "보드"], ["cal", "캘린더"], ["timeline", "타임라인 (WBS)"], ["tasks", "업무"], ["data", "데이터 협의"], ["docs", "산출물"], ["reqs", "요구사항"], ["risks", "이슈·리스크"], ["screens", "화면설계서"], ["wbs", "WBS"], ["funcs", "기능정의서"], ["tc", "테스트 케이스"], ["notes", "메모·회의록"]];
// 프로젝트 색 = Tailwind 500 (shadcn/ui 차트·배지와 같은 색 계열). 예전 색은 불러올 때 같은 자리 새 색으로 (OLD_PROJ_COLORS)
const PROJ_COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6", "#06b6d4", "#ec4899", "#71717a"];
const OLD_PROJ_COLORS = ["#2563eb", "#d9473f", "#18864b", "#d47414", "#6d4fd8", "#0e8a9a", "#b5487a", "#5b6474"];
// 참고: 내 업무는 아니지만 알고 있어야 하는 것 (할 일 개수·마감 경고에서 빠짐)
const TASK_ST = ["진행중", "대기", "완료"];   // 대기 = 회신·자료 기다리는 중. 시작 전은 시작일로 '예정' 표시
const isOpenTask = (x) => x.status !== "완료";
const isFutureTask = (x) => x.status !== "완료" && x.start && x.start > today();
const TASK_CLS = { "진행중": "blue", "대기": "amber", "완료": "green" };
const EVENT_TYPES = ["회의", "출장", "시연", "보고", "교육", "휴가", "기타"];
const DATA_ST = ["협의 전", "협의 중", "합의", "수신 중", "수신 완료", "보류"];
const DATA_CLS = { "협의 전": "gray", "협의 중": "violet", "합의": "blue", "수신 중": "amber", "수신 완료": "green", "보류": "muted" };
const DATA_METHOD = ["API", "파일(엑셀/CSV)", "DB 연계", "RTU/계측기", "수기 입력", "미정"];
const DATA_CYCLE = ["실시간", "15분", "1시간", "일", "주", "월", "1회", "미정"];
const DATA_LOG = ["회의", "메일", "전화", "공문", "수신", "기타"];
const REQ_ST = ["접수", "검토중", "확정", "보류", "제외"];
const RISK_ST = ["오픈", "진행", "완료"];   // 업무로 넘기면 진행, 연결 업무가 끝나면 완료
const RISK_LV = ["상", "중", "하"];   // 이슈 중요도 (개발 가능 여부 등은 대응 방안 메모에)
const devImpactBadge = () => "";
const TC_RES = ["미수행", "Pass", "Fail", "Block"];
const CAL_KINDS = [["task", "일정·업무"], ["recur", "정기 업무"], ["doc", "산출물"]];
// 캘린더 화면: 일정 · 업무(개발 단계 업무 포함) · 정기 업무 · 산출물
const calViewKinds = () => { const k = S.ui.calKinds || {}; return { event: k.task, task: k.task, recur: k.recur, doc: k.doc, data: 0, wbs: 0 }; };
const CAL_TAG = { event: "", task: "업무", data: "데이터", doc: "산출물", recur: "정기", wbs: "WBS" };

let S;                 // 전체 상태

// ───────────── utils ─────────────
// Jira 이슈 유형처럼 색 사각 아이콘으로 항목 종류를 구분한다.
// 종류 아이콘: 색 네모 안에 흰 Lucide 선 아이콘(src/lib/icons.js). 색은 간트 막대(gantt.css)와 같음
//  [색, 이름, 아이콘 이름]
const TYPE_ICON = {
  task: ["#3b82f6", "업무", "check"],
  bug: ["#ef4444", "결함", "warning"],
  doc: ["#8b5cf6", "산출물", "report"],
  data: ["#06b6d4", "데이터", "storage"],
  tc: ["#f97316", "테스트", "checklist"],
  event: ["#64748b", "일정", "calendar"],
  recur: ["#64748b", "정기 업무", "repeat"],
  done: ["#10b981", "완료", "check"],
  wbs: ["#6366f1", "WBS", "tree"],
  proj: ["#6366f1", "프로젝트", "folder"],
};
function typeIcon(kind) {
  const t = TYPE_ICON[kind]; if (!t) return "";
  return `<svg class="ti" viewBox="0 0 16 16" aria-label="${t[1]}"><title>${t[1]}</title><rect width="16" height="16" rx="4" fill="${t[0]}"/><svg x="3" y="3" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${MI[t[2]]}</svg></svg>`;
}
const EPIC_COLORS = [["#5e4db2", "#f3f0ff"], ["#0055cc", "#e9f2ff"], ["#216e4e", "#dcfff1"], ["#206a83", "#e7f9ff"], ["#a54800", "#fff3eb"], ["#943d73", "#ffecf8"]];
// 끝난 일 (보류는 아님): 단계와 상관없이 보드에서는 완료 칸
const workDone = (w) => ((w.kind === "task" || w.kind === "doc") && w.x.status === "완료") || (w.kind === "data" && w.x.status === "수신 완료");
const workDoneAt = (w) => (w.kind === "doc" ? w.x.approvedAt || "" : w.x.completedAt || w.x.updatedAt || w.x.createdAt || "");
// 업무 아이콘 = 그 항목의 종류 하나 (단계마다 바꾸지 않음). 결함·이슈는 빨강, 끝난 것은 초록 체크
function stageIcon(w) {
  if (w.kind === "risk" || (w.kind === "task" && w.x.bug)) return "bug";
  if (workDone(w)) return "done";
  return TYPE_ICON[w.kind] ? w.kind : "task";
}
const $ = (id) => document.getElementById(id);
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function pad(n) { return String(n).padStart(2, "0"); }
function fmtD(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function today() { return fmtD(new Date()); }
function parseD(s) { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); }
function addDays(s, n) { const d = parseD(s); d.setDate(d.getDate() + n); return fmtD(d); }
function calDays(a, b = today()) { return Math.round((parseD(b) - parseD(a)) / 864e5); }
// 한국 공휴일 (대체공휴일·선거일·임시공휴일 포함). 회사 휴무는 설정 > 추가 휴일에서
const HOLIDAYS = {
  "2023-01-01": "신정", "2023-01-21": "설날", "2023-01-22": "설날", "2023-01-23": "설날", "2023-01-24": "대체공휴일", "2023-03-01": "삼일절", "2023-05-05": "어린이날", "2023-05-27": "부처님오신날", "2023-05-29": "대체공휴일", "2023-06-06": "현충일", "2023-08-15": "광복절", "2023-09-28": "추석", "2023-09-29": "추석", "2023-09-30": "추석", "2023-10-02": "임시공휴일", "2023-10-03": "개천절", "2023-10-09": "한글날", "2023-12-25": "성탄절",
  "2024-01-01": "신정", "2024-02-09": "설날", "2024-02-10": "설날", "2024-02-11": "설날", "2024-02-12": "대체공휴일", "2024-03-01": "삼일절", "2024-04-10": "국회의원선거", "2024-05-05": "어린이날", "2024-05-06": "대체공휴일", "2024-05-15": "부처님오신날", "2024-06-06": "현충일", "2024-08-15": "광복절", "2024-09-16": "추석", "2024-09-17": "추석", "2024-09-18": "추석", "2024-10-01": "국군의날", "2024-10-03": "개천절", "2024-10-09": "한글날", "2024-12-25": "성탄절",
  "2025-01-01": "신정", "2025-01-27": "임시공휴일", "2025-01-28": "설날", "2025-01-29": "설날", "2025-01-30": "설날", "2025-03-01": "삼일절", "2025-03-03": "대체공휴일", "2025-05-05": "어린이날·부처님오신날", "2025-05-06": "대체공휴일", "2025-06-03": "대통령선거", "2025-06-06": "현충일", "2025-08-15": "광복절", "2025-10-03": "개천절", "2025-10-05": "추석", "2025-10-06": "추석", "2025-10-07": "추석", "2025-10-08": "대체공휴일", "2025-10-09": "한글날", "2025-12-25": "성탄절",
  "2026-01-01": "신정", "2026-02-16": "설날", "2026-02-17": "설날", "2026-02-18": "설날", "2026-03-01": "삼일절", "2026-03-02": "대체공휴일", "2026-05-05": "어린이날", "2026-05-24": "부처님오신날", "2026-05-25": "대체공휴일", "2026-06-03": "지방선거", "2026-06-06": "현충일", "2026-08-15": "광복절", "2026-08-17": "대체공휴일", "2026-09-24": "추석", "2026-09-25": "추석", "2026-09-26": "추석", "2026-10-03": "개천절", "2026-10-05": "대체공휴일", "2026-10-09": "한글날", "2026-12-25": "성탄절",
  "2027-01-01": "신정", "2027-02-06": "설날", "2027-02-07": "설날", "2027-02-08": "설날", "2027-02-09": "대체공휴일", "2027-03-01": "삼일절", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날", "2027-06-06": "현충일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일", "2027-09-14": "추석", "2027-09-15": "추석", "2027-09-16": "추석", "2027-10-03": "개천절", "2027-10-04": "대체공휴일", "2027-10-09": "한글날", "2027-10-11": "대체공휴일", "2027-12-25": "성탄절", "2027-12-27": "대체공휴일",
};
// 설정의 추가 휴일: "2026-12-31 종무식" 처럼 줄마다
function extraHolidays() { const o = {}; String(S.settings.extraHolidays || "").split(/\r?\n/).forEach((l) => { const m = l.trim().match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/); if (m) o[m[1]] = m[2] || "휴무"; }); return o; }
function holidayName(d) { return HOLIDAYS[d] || extraHolidays()[d] || ""; }
function isOffDay(d) { const w = parseD(d).getDay(); return w === 0 || w === 6 || !!holidayName(d); }
function bizDays(from, to = today()) {
  if (!from) return 0;
  const d = parseD(from), e = parseD(to); let n = 0;
  while (d < e) { d.setDate(d.getDate() + 1); if (!isOffDay(fmtD(d))) n++; }
  return n;
}
function wd(s) { return "일월화수목금토"[parseD(s).getDay()]; }
function shortD(s) { return s ? s.slice(5).replace("-", "/") + `(${wd(s)})` : ""; }
// 내려받는 파일 이름: 날짜가 맨 앞 (탐색기에서 날짜순으로 정렬되고 무슨 파일인지 바로 보이게)
function fileName(ext, ...parts) { return `${stamp()}_${parts.filter(Boolean).map((x) => String(x).replace(/[\\/:*?"<>|]/g, " ").trim()).join("_")}.${ext}`; }
function projShortNames() { const ps = activeProjects(); return ps.length > 3 ? "전체" : ps.map((p) => p.name.split(/\s+/)[0]).join("·"); }
function stamp() { const d = new Date(); return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`; }
function dday(s) {
  if (!s) return "";
  const n = calDays(today(), s);
  return n === 0 ? "D-day" : n > 0 ? `D-${n}` : `D+${-n}`;
}
function toast(msg, withUndo) { desk.toast(String(msg), { withUndo: !!withUndo }); }
// 브라우저 확인 창(confirm) 대신: 처음엔 알림만 띄우고, 같은 동작을 4초 안에 한 번 더 하면 true (앱 안 브라우저 창에서는 confirm 이 바로 "취소"가 됨)
let _twice = null;
function twice(q) { const now = Date.now(); if (_twice && _twice.q === q && now - _twice.t < 4000) { _twice = null; return true; } _twice = { q, t: now }; toast(`${q} 한 번 더 누르면 진행해`); return false; }
async function copyText(text, msg = "클립보드에 복사됨") {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
  toast(msg);
}
// 내 컴퓨터 폴더·파일 경로: 파일로 연 앱이면 바로 열고, 아니면(서버로 연 경우 브라우저가 막음) 경로를 복사해서 탐색기 주소창에 붙여넣기
function openPath(path) {
  path = String(path || "").trim().replace(/^"|"$/g, ""); if (!path) return;
  if (/^https?:/i.test(path)) { window.open(path, "_blank"); return; }
  // tools/explorer/install.cmd 를 한 번 실행해두면 탐색기로 열림 (폴더는 그 폴더, 파일은 들어있는 폴더에서 선택된 채로)
  copyText(path, "탐색기로 여는 중 · 경로도 복사됨");
  location.href = "plannerdesk-open:" + encodeURIComponent(path);
}
const ICO_LINK = ico("link", "width:14px;height:14px;margin:0");
const ICO_FOLDER = ico("folder", "width:14px;height:14px;margin:0");
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type: type + ";charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function phase(id) { return PHASES.find((p) => p.id === id); }
function phaseColor(id) { return phase(id)?.color || "#8b93a1"; }

function load() {}
let lastJson = null, undoStack = [], lastPushAt = 0, lastCount = 0, suppressUndo = false;
function snapshot() { const copy = Object.assign({}, S); delete copy._embeddedOlder; return JSON.stringify(copy); }
function writeLocal(trackUndo) { desk.commit(!!trackUndo && !suppressUndo); }
function undo() {
  if (noteFlush) noteFlush();
  const left = desk.undo();
  if (left === false) { toast("되돌릴 변경이 없어"); return; }
  closeModal(); render(); toast(`되돌림 (남은 ${left}단계)`);
}
// 화면에 배치된 기능마다 단위테스트 1건: 없으면 만들고, 이름·화면 바뀌면 따라감. 배치가 풀리거나 지워지면 미수행 건은 지움
function syncFuncTCs() {
  const live = new Set();
  (S.funcs || []).forEach((f) => {
    const w = f.wbsId && S.wbs.find((x) => x.id === f.wbsId);
    if (!w || f.review === "불가") return;
    live.add(f.id);
    const scr = (w.screenIds || [])[0] || "";
    let c = funcTC(f);
    if (!c) { c = { id: uid("tc"), code: nextTCCode(), projectId: f.projectId, funcId: f.id, stage: "단위", screenId: scr, scenario: f.name, pre: "", steps: "", expected: f.desc || "", result: f._pass ? "Pass" : "미수행", createdAt: new Date().toISOString() }; if (f._pass) c.testedAt = today(); S.tcs.push(c); }
    delete f._pass;
    c.scenario = f.name; c.screenId = scr; if (f.code) c.code = f.code; if (!c.expected && f.desc) c.expected = f.desc;
  });
  S.tcs = S.tcs.filter((c) => !c.funcId || live.has(c.funcId) || (c.result !== "미수행" && (delete c.funcId, true)));
}
// 일정 = 업무: 따로 있던 일정을 업무로 합침 (캘린더·타임라인·D-day·알림이 모두 업무 하나를 봄)
// 지난 일정은 완료로, 앞으로의 일정은 진행중으로. 일정으로 등록한 이슈(srcRef)도 업무로 옮김
function syncEvents() {
  if (!S.events.length) return false;
  const t0 = today();
  S.events.forEach((e) => {
    const end = e.end && e.end > e.start ? e.end : e.start || "";
    let t = S.tasks.find((x) => x.eventId === e.id || (e.taskId && x.id === e.taskId) || x.id === "t" + e.id);
    if (!t) {
      const past = !!end && end < t0;
      t = { id: "t" + e.id, title: e.title || "일정", projectId: e.projectId, status: past ? "완료" : "진행중", priority: e.priority || "mid", stage: "", owner: e.owner || "",
        start: e.start || "", due: end, memo: [e.location ? "장소: " + e.location : "", e.memo].filter(Boolean).join("\n"), createdAt: e.createdAt || new Date().toISOString() };
      if (past) t.completedAt = end;
      logTask(t, "status", `캘린더 일정(${e.type || "일정"})에서 옮김`);
      S.tasks.push(t);
    } else { if (!t.start) t.start = e.start || ""; if (!t.due) t.due = end; }
    delete t.eventId;
    S.risks.forEach((r) => { if (r.srcRef === "event:" + e.id) r.srcRef = "task:" + t.id; });
  });
  S.events = [];
  return true;
}
function persist() {
  syncEvents(); mergeHandoffs(); syncFuncTCs(); syncCodes(); syncScreens();
  S.updatedAt = new Date().toISOString();
  ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "screens", "wbs", "notes"].forEach((k) => S[k].forEach((x) => { if (x.createdAt === undefined) x.createdAt = S.updatedAt; }));
  writeLocal(true);
}
function commit() { persist(); render(); }

function saveFile() { toast("서버에 자동 저장돼요"); }
// 왼쪽 메뉴바 접기 (접은 상태는 기억)
// 왼쪽 메뉴 접기·펴기: shadcn Sidebar 처럼 폭이 천천히(200ms) 줄고 늘어남. 접을 때는 글자를 둔 채 폭부터 줄이고, 다 줄면 접힌 모양으로
let sideAnim = 0;
function toggleSide() {
  if (sideAnim) return;
  if (!S.ui.sideFold && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    sideAnim = 1; document.body.classList.add("side-folding");
    setTimeout(() => { sideAnim = 0; document.body.classList.remove("side-folding"); S.ui.sideFold = 1; persistUI(); render(); }, 200);
    return;
  }
  S.ui.sideFold = S.ui.sideFold ? 0 : 1; persistUI(); render();
}
function updateSaveDir() {}
function importFile(ev) {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const txt = r.result;
      let m = txt.match(/var EMBEDDED_DATA = ([\s\S]+?); \/\*EMBEDDED_DATA_PLACEHOLDER\*\//);
      if (m && m[1].trim() !== "null") {
        const d = JSON.parse(m[1]);
        desk.replaceAll(d); boot(); render(); toast("불러오기 완료"); return;
      }
      m = txt.match(/var EMBEDDED_BACKUP_DATA = ([\s\S]+?); \/\*EMBEDDED_BACKUP_PLACEHOLDER\*\//);
      if (m && m[1].trim() !== "null") { importLegacy(JSON.parse(m[1])); return; }
      const d = JSON.parse(txt);
      if (d.tasks && !d.handoffs) { importLegacy(d); return; }
      desk.replaceAll(d); boot(); render(); toast("불러오기 완료");
    } catch (e) { alert("불러오기 실패: " + e.message); }
  };
  r.readAsText(f, "utf-8");
}
// 기존 '사업관리 대시보드' 백업 → 프로젝트/WBS(업무)/메모로 합치기
function importLegacy(d) {
  const ps = (d.projects || []).filter((p) => p.name);
  const ts = Array.isArray(d) ? d : d.tasks || [];
  const ns = d.notes || [];
  const byName = {};
  S.projects.forEach((p) => (byName[p.name] = p.id));
  const ensure = (name) => {
    name = name || "기타";
    if (!byName[name]) { const p = { id: uid("p"), name, client: "", start: "", end: "", memo: "기존 대시보드에서 가져옴", archived: false, color: PROJ_COLORS[S.projects.length % PROJ_COLORS.length] }; S.projects.push(p); byName[name] = p.id; }
    return byName[name];
  };
  ps.forEach((p) => { const id = ensure(p.name); if (p.archived) S.projects.find((x) => x.id === id).archived = true; });
  ts.forEach((t) => S.tasks.push(legacyTask(t, ensure(t.project))));
  const linked = new Set(ts.map((t) => t.calendarEventId).filter(Boolean));   // 업무에서 만든 캘린더 일정은 업무 마감으로 이미 표시됨
  (d.events || []).filter((e) => !linked.has(e.id)).forEach((e) => S.events.push(legacyEvent(e, ensure(e.project))));
  (d.recurring || []).forEach((r) => S.recurring.push(legacyRecur(r, ensure(r.project))));
  ns.forEach((n) => S.notes.push({ id: uid("n"), projectId: ensure(n.project), title: n.title || "", date: n.date || today(), content: n.content || "", updatedAt: new Date().toISOString() }));
  commit(); toast("기존 데이터 가져오기 완료");
}

function legacyTask(t, pid) {
  return { id: uid("t"), projectId: pid, title: t.title || "(제목 없음)", status: TASK_ST.includes(t.status) ? t.status : "진행중",
    priority: { high: "high", medium: "mid", low: "low" }[t.priority] || "mid", start: t.awarenessDate || (t.createdAt || "").slice(0, 10),
    due: t.due || "", owner: t.owner || "", memo: t.notes || "", updatedAt: t.updatedAt || "" };
}
function legacyEvent(e, pid) {
  return { id: uid("ev"), projectId: pid, title: e.title || "", type: EVENT_TYPES.includes(e.type) ? e.type : "기타", start: e.startDate || "", end: e.endDate || "", location: e.location || "", memo: e.notes || "" };
}
function legacyRecur(r, pid) {
  return { id: uid("r"), projectId: pid, title: r.title || "", freq: r.recurType === "monthly" ? "monthly" : "weekly", day: Number(r.recurDay) || 0,
    nextDue: r.nextDue || "", recipient: r.recipient || "", path: r.filePath || "", memo: r.notes || "", lastDone: r.lastCompleted || "", history: (r.history || []).map((h) => h.date) };
}

// ───────────── domain helpers ─────────────
function proj(id) { return S.projects.find((p) => p.id === id); }
function projName(id) { return proj(id)?.name || "-"; }
function projColor(id) { return proj(id)?.color || "#8b93a1"; }
function activeProjects() { return S.projects.filter((p) => !p.archived); }
function inScope(x) { return S.ui.pid === "all" ? !proj(x.projectId)?.archived : x.projectId === S.ui.pid; }

// 이 WBS 작업의 산출물: 직접 고른 것(docIds) 또는 작업명 기준 기본 목록. 없는 문서는 doc: null
function wbsDocs(w) {
  const pd = S.docs.filter((d) => d.projectId === w.projectId);
  if (Array.isArray(w.docIds)) return w.docIds.map((id) => pd.find((d) => d.id === id)).filter(Boolean).map((d) => ({ name: d.name, doc: d }));
  const key = Object.keys(ACT_DOCS).find((k) => k.replace(/\s/g, "") === String(w.title || "").replace(/\s/g, ""));
  return (key ? ACT_DOCS[key] : []).map((name) => ({ name, doc: pd.find((d) => d.name.replace(/\s/g, "") === name.replace(/\s/g, "")) || null }));
}

// 확인 필요 항목(마감 지연, 테스트 대기, 승인 회신 없음 등)
function computeAlerts(pid) {
  const out = [], t = today(), st = S.settings;
  const scope = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  // 개발 다음 단계(테스트 등)로 넘어온 지 며칠 지난 업무 = 테스트 대기. 개발 기한은 업무 "마감 지연" 하나로 봄
  const dev = flowIdx("개발");
  S.tasks.filter(scope).forEach((x) => {
    if (x.status !== "진행중" || !x.stageAt || flowIdx(x.stage) <= dev) return;
    const bd = bizDays(x.stageAt);
    if (bd >= Number(st.verifyDays || 2)) out.push({ level: "mine", kind: "테스트 대기", ref: ["task", x.id], pid: x.projectId, days: bd, title: x.title, desc: `${x.stage} ${shortD(x.stageAt)}부터 ${bd}일 지남` });
  });
  S.docs.filter(scope).forEach((d) => {
    if (d.status === "검토중" && d.requestedAt) {
      const bd = bizDays(d.requestedAt);
      if (bd > Number(st.approvalDays)) out.push({ level: "danger", kind: "승인 회신 없음", ref: ["doc", d.id], pid: d.projectId, days: bd, title: d.name, desc: `${shortD(d.requestedAt)} 검토요청 후 영업일 ${bd}일 · 승인자 ${d.approver || "미지정"}` });
    }
    if (d.plan && d.plan < t && !["완료", "해당없음", "검토중"].includes(d.status)) {
      out.push({ level: "warn", kind: "산출물 일정 지연", ref: ["doc", d.id], pid: d.projectId, due: d.plan, dueL: "마감", days: calDays(d.plan), title: `${d.phase} ${d.name}`, desc: `계획 ${shortD(d.plan)} (${dday(d.plan)}) · ${d.status}` });
    }
  });
  S.wbs.filter(scope).forEach((w) => {
    if ((wbsLeafProg(w).progress >= 100 || (w.end && w.end < t)) && wbsDocs(w).some((x) => !x.doc || !["완료", "해당없음"].includes(x.doc.status))) {
      const miss = wbsDocs(w).filter((x) => !x.doc || !["완료", "해당없음"].includes(x.doc.status));
      out.push({ level: "warn", kind: "산출물 미완료", ref: ["wbs", w.id], pid: w.projectId, days: w.end ? calDays(w.end) : 0, title: w.title, desc: miss.map((x) => `${x.name} ${x.doc ? x.doc.status : "없음"}`).join(" · ") });
    }
    if (w.end && w.end < t && !wbsScr(w).auto && wbsLeafProg(w).progress < 100) out.push({ level: "warn", kind: "WBS 지연", ref: ["wbs", w.id], pid: w.projectId, due: w.end, dueL: "종료", days: calDays(w.end), title: w.title, desc: `종료 ${shortD(w.end)} (${dday(w.end)}) · 진척 ${wbsLeafProg(w).progress}%` });
  });
  S.tasks.filter(scope).forEach((x) => {
    const due = isOpenTask(x) ? taskDueOf(x) : "";
    if (due && due < t) out.push({ level: "warn", kind: "마감 지연", ref: ["task", x.id], pid: x.projectId, due, dueL: x.due ? "마감" : "WBS 종료", days: calDays(due), title: x.title, desc: `${x.due ? "마감" : "WBS 종료"} ${shortD(due)} (${dday(due)}) · ${x.status}${x.owner ? " · " + x.owner : ""}` });
  });
  S.datas.filter(scope).forEach((x) => {
    if (["합의", "수신 중"].includes(x.status) && x.dueDate && x.dueDate < t && !(x.lastReceivedAt && x.lastReceivedAt >= x.dueDate))
      out.push({ level: "danger", kind: "데이터 미수신", ref: ["data", x.id], pid: x.projectId, days: calDays(x.dueDate), title: x.name, desc: `${x.org || "제공 기관"} · 수신 예정 ${shortD(x.dueDate)} (${dday(x.dueDate)}) 지남${x.contact ? " · " + x.contact : ""}` });
    else if (x.status === "협의 중") {
      const last = [...x.log].sort((a, b) => a.at.localeCompare(b.at)).pop()?.at || x.requestedAt;
      const bd = last ? bizDays(last) : 0;
      if (bd > Number(st.quietDays)) out.push({ level: "warn", kind: "데이터 협의 지연", ref: ["data", x.id], pid: x.projectId, days: bd, title: x.name, desc: `${x.org || "제공 기관"} · 마지막 협의 ${shortD(last)} 이후 영업일 ${bd}일` });
    }
  });
  S.tcs.filter(scope).forEach((c) => {
    const tk = c.taskId && S.tasks.find((x) => x.id === c.taskId);
    if (c.result === "Fail" && !tk) out.push({ level: "mine", kind: "결함 미전달", ref: ["tc", c.id], pid: c.projectId, days: c.testedAt ? calDays(c.testedAt) : 0, title: `${c.code} ${c.scenario}`, desc: `Fail ${c.testedAt ? shortD(c.testedAt) : ""} · 개발에 결함을 전달하지 않음` });
    if (["Fail", "Block"].includes(c.result) && tk && (tk.status === "완료" || flowIdx(tk.stage) > dev)) out.push({ level: "mine", kind: "재테스트 필요", ref: ["tc", c.id], pid: c.projectId, days: 0, title: `${c.code} ${c.scenario}`, desc: `결함 ${tk.code || ""} ${tk.status === "완료" ? "완료" : tk.stage} → 다시 테스트해서 결과 갱신` });
  });
  S.risks.filter(scope).forEach((r) => {
    if (r.status === "완료" || r.type === "결정" || r.type === "가정") return;
    if (r.due && r.due < t) out.push({ level: "danger", kind: "이슈·리스크 기한 지남", ref: ["risk", r.id], pid: r.projectId, due: r.due, dueL: "기한", days: calDays(r.due), title: `${r.code} ${r.title}`, desc: `${r.type} · 대응 기한 ${shortD(r.due)} (${dday(r.due)}) · ${r.owner || "담당 미정"}` });
    else if (riskScore(r) >= 3 && !(r.plan || "").trim()) out.push({ level: "warn", kind: "대응 방안 없음", ref: ["risk", r.id], pid: r.projectId, days: 0, title: `${r.code} ${r.title}`, desc: `${r.type} · 영향 ${r.impact} × 가능성 ${r.prob} · 대응 방안을 적어줘` });
  });
  S.recurring.filter(scope).forEach((r) => {
  });
  const rank = { danger: 0, mine: 1, warn: 2 };
  return out.sort((a, b) => rank[a.level] - rank[b.level] || b.days - a.days);
}

function currentPhase(pid) {
  const t = today();
  const ws = S.wbs.filter((w) => w.projectId === pid && w.phase && w.start && w.end && w.start <= t && t <= w.end);
  if (ws.length) return ws.map((w) => w.phase).sort()[0];
  for (const ph of PHASES) {
    const ds = S.docs.filter((d) => d.projectId === pid && d.phase === ph.id && d.status !== "해당없음");
    if (ds.some((d) => d.status !== "완료")) return ph.id;
  }
  return null;
}
function docStats(pid, phId) {
  const ds = S.docs.filter((d) => d.projectId === pid && (!phId || d.phase === phId) && d.status !== "해당없음");
  return { total: ds.length, ok: ds.filter((d) => d.status === "완료").length, req: ds.filter((d) => d.status === "검토중").length, wip: ds.filter((d) => d.status === "작성중").length };
}

// ───────────── render: shell ─────────────
function render() {
  if (noteFlush) noteFlush();   // 메모 입력 중 화면을 바꾸면 먼저 저장
  setTimeout(setTopH, 30); updateSaveDir(); wbsTasksOf._c = null;
  document.body.classList.toggle("side-fold", !!S.ui.sideFold);
  if (S.ui.pid !== "all" && !proj(S.ui.pid)) S.ui.pid = "all";
  document.documentElement.setAttribute("data-theme", S.settings.theme === "dark" ? "dark" : "light");
  document.body.style.zoom = Number(S.settings.fontScale) || 1;
  // 화면은 모두 React(src/views). 예전 주소(보드·피드·데이터 등)는 맞는 화면으로
  if (S.ui.tab === "board" || S.ui.tab === "ho") S.ui.tab = "tasks";
  if (S.ui.tab === "wbs") S.ui.tab = "timeline";
  if (!window.__reactTabs?.has(S.ui.tab)) S.ui.tab = "dash";
  desk.touch();
}
const NAV_SHORT = { dash: "대시", cal: "일정", timeline: "타임", tasks: "업무", risks: "이슈", docs: "산출", wbs: "WBS", funcs: "기능", screens: "화면", tc: "테스트", notes: "메모" };
// WBS와 타임라인은 같은 계획 → 메뉴는 "타임라인" 하나, 캘린더 다음 (지라의 타임라인 자리). WBS 표는 그 화면 안에서 본다
const NAV_GROUPS = [["한눈에", ["dash", "cal", "timeline"]], ["관리", ["tasks", "risks", "docs"]], ["설계", ["funcs", "screens", "tc"]], ["기록", ["notes"]]];
const NAV_ALERT = { risks: ["risk"], reqs: ["req"], screens: ["screen"], tasks: ["task", "recur", "req"], data: ["data"], docs: ["doc"], wbs: ["wbs"], tc: ["tc"] };
function selProject(id) { S.ui.pid = id; persistUI(); render(); }
function selTab(k) {
  if (k === "wbs") { k = "timeline"; S.ui.tlKinds.wbs = 1; }   // WBS 화면은 타임라인(WBS) 하나로 합침
  S.ui.tab = k === "ho" || k === "data" || k === "board" ? "tasks" : k; persistUI(); render();
}
// 업무 화면을 한 유형만 골라서 열기
function goWork(kind) { S.ui.workKinds = { req: 0, task: 0, data: 0, risk: 0, [kind]: 1 }; S.ui.taskFilter = "open"; selTab("tasks"); }
// 로고 = 홈: 전체 보기 대시보드, 맨 위로
function goHome() { closeModal(); S.ui.pid = "all"; S.ui.tab = "dash"; persistUI(); render(); window.scrollTo(0, 0); }
function persistUI() { writeLocal(); }

function weekSummary(pid) {
  const t = today(), from = addDays(t, -6), to7 = addDays(t, 7);
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const inW = (d) => d && d.slice(0, 10) >= from && d.slice(0, 10) <= t;
  let done = 0, upd = 0, made = 0;
  S.tasks.filter(sc).forEach((x) => { if (x.status === "완료" && inW(x.updatedAt)) done++; if (inW(x.updatedAt)) upd++; });
  S.docs.filter(sc).forEach((d) => { if (d.history.some((e) => inW(e.at) && /→ 승인/.test(e.text))) done++; if (d.history.some((e) => inW(e.at))) upd++; });
  S.datas.filter(sc).forEach((d) => { if (d.status === "수신 완료" && d.log.some((e) => inW(e.at))) done++; if (d.log.some((e) => inW(e.at))) upd++; });
  S.tcs.filter(sc).forEach((c) => { if (c.result === "Pass" && inW(c.testedAt)) done++; if (inW(c.testedAt)) upd++; });
  ["tasks", "events", "datas", "tcs", "docs", "screens", "notes"].forEach((k) => S[k].filter(sc).forEach((x) => { if (inW(x.createdAt)) made++; }));
  const due = calItems(addDays(t, 1), to7, pid, { event: 0, task: 1, data: 1, doc: 1, recur: 0, wbs: 0 }).filter((i) => !i.done && !i.mid).length;
  return { done, upd, made, due };
}
function missingDates(pid) {
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  return {
    task: S.tasks.filter((x) => sc(x) && isOpenTask(x) && !x.due),
    wbs: S.wbs.filter((x) => sc(x) && x.code && x.code.includes(".") && !S.wbs.some((y) => y.projectId === x.projectId && y.code && y.code.startsWith(x.code + ".")) && wbsLeafProg(x).progress < 100 && (!x.start || !x.end)),
    doc: S.docs.filter((x) => sc(x) && !["완료", "해당없음"].includes(x.status) && !x.plan),
  };
}

// ───────────── 만들기 (Jira '+ 만들기'처럼 어디서든) ─────────────
const QUICK = [
  ["task", "업무·일정", "할 일·회의·출장", () => editTask()],
  ["risk", "이슈·리스크", "리스크·이슈·결정", () => editRisk()],
  ["req", "요구사항", "REQ 등록", () => editReq()],
  ["note", "메모·회의록", "회의록", () => { selTab("notes"); newNote(); }],
  ["proj", "프로젝트", "새 사업 등록", () => editProject()],
];
function quickCreate(...a) { return window.__reactModals.quickCreate(...a); }
let quickOpen = false;

// ───────────── 알림 ─────────────
// 설정에서 알림을 켜면, 앱이 열려 있는 동안 '빨간 경고' 중 오늘 아직 알리지 않은 것을
// 오른쪽 아래 알림 카드(Sonner 모양)로 띄우고, 브라우저가 허락했으면 윈도우 알림으로도 보낸다.
const NOTIFY_KINDS = ["데이터 미수신", "승인 회신 없음", "이슈·리스크 기한 지남", "마감 지연"];
const goDash = () => { window.focus(); S.ui.tab = "dash"; persistUI(); render(); };
function sendNotify(title, body) {
  desk.toast(body, { title, ms: 10000, onClick: goDash });
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try { const n = new Notification(title, { body, tag: "planner-desk" }); n.onclick = () => { goDash(); n.close(); }; } catch (e) {}
}
// 켤 때: 윈도우 알림 권한을 묻고, 어떻게 오는지 시험 알림을 하나 보냄
function enableNotify() {
  const test = () => { sendNotify("Planner Desk · 알림 켜짐", "확인할 것이 생기면 이렇게 알려 줍니다"); setTimeout(() => checkNotify(true), 1500); };
  if (!("Notification" in window) || Notification.permission !== "default") { test(); return; }
  Notification.requestPermission().then(test, test);
}
function notifiedLog() { try { return JSON.parse(localStorage.getItem(STORE_KEY + ":notified")) || { date: "", keys: [] }; } catch (e) { return { date: "", keys: [] }; } }
function pendingNotifications() {
  const t = today(), nf = notifiedLog(), sent = nf.date === t ? nf.keys : [];
  return computeAlerts(null).filter((a) => NOTIFY_KINDS.includes(a.kind) && !sent.includes(a.kind + ":" + a.ref[1]));
}
function checkNotify() {
  if (S.settings.desktopNotify !== "on") return [];
  const list = pendingNotifications(); if (!list.length) return [];
  const t = today();
  const nf = notifiedLog(); if (nf.date !== t) { nf.date = t; nf.keys = []; }
  nf.keys.push(...list.map((a) => a.kind + ":" + a.ref[1]));
  try { localStorage.setItem(STORE_KEY + ":notified", JSON.stringify(nf)); } catch (e) {}
  const head = list.slice(0, 3).map((a) => `${a.kind}: ${a.title}`).join("\n");
  sendNotify(`확인 필요 ${list.length}건`, head + (list.length > 3 ? `\n외 ${list.length - 3}건` : ""));
  return list;
}

// ───────────── 통합 검색 (Ctrl+K) ─────────────
// 보관된 프로젝트는 빼고, 제목·코드·담당·메모를 대상으로 찾는다.
function gSearchItems(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const live = (x) => !proj(x.projectId)?.archived;
  const hit = (...f) => f.some((v) => String(v || "").toLowerCase().includes(q));
  const out = [];
  // open: 함수. 프로젝트별 화면(화면·테스트·메모)은 그 프로젝트로 전환해서 연다.
  const inProj = (x, fn) => () => { if (S.ui.pid !== "all" && S.ui.pid !== x.projectId) selProject(x.projectId); fn(); };
  const add = (group, kind, x, title, sub, open) => out.push({ group, kind, title, sub, open, pid: x.projectId });
  S.tasks.filter(live).forEach((x) => hit(x.code, x.title, x.owner, x.memo, x.epic) && add("업무", x.bug ? "bug" : "task", x, x.title, `${x.status}${x.due ? " · 마감 " + shortD(x.due) : ""}`, () => editTask(x.id)));
  S.datas.filter(live).forEach((x) => hit(x.name, x.org, x.contact, x.memo, x.spec) && add("데이터 협의", "data", x, `${x.org ? x.org + " · " : ""}${x.name}`, x.status, () => openData(x.id)));
  S.docs.filter(live).forEach((x) => hit(x.name, x.owner, x.memo, x.path) && add("산출물", "doc", x, `${x.phase} ${x.name}`, `${x.status} ${x.version || ""}`, () => editDoc(x.id)));
  S.risks.filter(live).forEach((x) => hit(x.code, x.title, x.desc, x.plan, x.owner) && add("이슈·리스크", x.type === "이슈" ? "bug" : "data", x, `${x.code} ${x.title}`, `${x.type} · ${x.status}`, () => editRisk(x.id)));
  S.screens.filter(live).forEach((x) => hit(x.code, x.name, x.menu, x.memo) && add("화면", "doc", x, `${x.code} ${x.name}`, x.status, () => { selProject(x.projectId); selTab("screens"); editScreen(x.id); }));
  S.tcs.filter(live).forEach((x) => hit(x.code, x.scenario, x.steps, x.expected) && add("테스트 케이스", x.result === "Fail" ? "bug" : "tc", x, `${x.code} ${x.scenario}`, x.result, inProj(x, () => editTC(x.id))));
  S.notes.filter(live).forEach((x) => hit(x.title, x.content) && add("메모·회의록", "doc", x, x.title || "(제목 없음)", x.date || "", () => { S.ui.noteId = x.id; selProject(x.projectId); selTab("notes"); }));
  // 같은 그룹 안에서는 끝난 항목(완료·검수완료·승인·수신 완료·Pass)을 뒤로
  const order = [...new Set(out.map((r) => r.group))];
  const isDone = (r) => /^(완료|검수완료|승인|수신 완료|Pass)/.test(r.sub || "");
  return out.map((r, i) => [r, i]).sort((a, b) => order.indexOf(a[0].group) - order.indexOf(b[0].group) || isDone(a[0]) - isDone(b[0]) || a[1] - b[1]).map(([r]) => r);
}

// ───────────── 타임라인 (Jira 타임라인 구조) ─────────────
// 막대 = 시작~종료. 날짜 없는 항목은 그 자리에서 바로 날짜를 입력한다.
const TL_KIND = {
  wbs: { l: "WBS", list: () => S.wbs, title: (x) => (x.code ? x.code + " " : "") + x.title, s: "start", e: "end", who: (x) => x.owner, st: (x) => `${wbsLeafProg(x).progress}%`, done: (x) => wbsLeafProg(x).progress >= 100, open: (x) => `editWBS('${x.id}')` },
  task: { l: "업무", list: () => S.tasks, title: (x) => x.title, s: "start", e: "due", who: (x) => x.owner, st: (x) => (x.status === "완료" ? "완료(제출)" : (x.stage ? (x.stage === "협의" ? "협의(회의)" : x.stage) : "일반 업무") + (x.status === "대기" ? " · 대기" : "")), done: (x) => !isOpenTask(x), open: (x) => `editTask('${x.id}')`, icon: (x) => (x.bug ? "bug" : "task") },
  data: { l: "데이터 협의", list: () => S.datas, title: (x) => `${x.org ? x.org + " · " : ""}${x.name}`, s: "requestedAt", e: "dueDate", who: (x) => x.contact, st: (x) => x.status, done: (x) => x.status === "수신 완료", open: (x) => `openData('${x.id}')` },
  doc: { l: "산출물 계획", list: () => S.docs, title: (x) => x.name, s: null, e: "plan", who: (x) => x.owner, st: (x) => x.status, done: (x) => ["완료", "해당없음"].includes(x.status), open: (x) => `editDoc('${x.id}')` },
};
const TL_ZOOM = { day: { l: "일", days: 21, px: 64 }, week: { l: "주", days: 42, px: 30 }, month: { l: "월", days: 120, px: 9 }, year: { l: "년" }, all: { l: "전체" } };
const TL_COL = { wbs: "wbs", task: "tasks", data: "datas", doc: "docs" };
// 보이는 프로젝트들의 사업 기간 (시작 가장 빠른 것 ~ 종료 가장 늦은 것)
function tlPeriod(rows) {
  const ps = (rows || []).filter((r) => r.grp).map((r) => r.p);
  const st = ps.map((p) => p.start).filter(Boolean).sort(), en = ps.map((p) => p.end).filter(Boolean).sort();
  return { start: st[0] || "", end: en[en.length - 1] || "", ps };
}
// 연도 보기 기간: 프로젝트 하나를 보고 있고 차년도 기간이 있으면 그 차년도, 아니면 달력 1년
function tlYearSpan(pids) {
  const a = S.ui.tlAnchor || today();
  const p = pids && pids.length === 1 ? proj(pids[0]) : null;
  const ys = (p?.years || []).filter((y) => y.start && y.end);
  const dot = (d) => d.replace(/-/g, ".");
  // 차년도 기간 안이면 그 차년도, 사업 기간 밖(예: 2030년)으로 가면 달력 연도로
  if (ys.length && a >= ys[0].start && a <= ys[ys.length - 1].end) {
    let i = ys.findIndex((y) => a >= y.start && a <= y.end);
    if (i < 0) i = a < ys[0].start ? 0 : ys.findIndex((y) => y.start > a) > 0 ? ys.findIndex((y) => y.start > a) : ys.length - 1;
    return { r0: ys[i].start, r1: ys[i].end, title: `${i + 1}차년도 <span class="muted small">${dot(ys[i].start)} ~ ${dot(ys[i].end)}</span>`, ys, i };
  }
  const y = parseD(a).getFullYear(), n = p?.start ? y - parseD(p.start).getFullYear() + 1 : 0;
  return { r0: `${y}-01-01`, r1: `${y}-12-31`, title: `${y}년${n > 0 ? ` <span class="muted small">${n}차년도</span>` : ""}` };
}
function tlFold(k) { S.ui.tlFold = S.ui.tlFold || {}; if (S.ui.tlFold[k]) delete S.ui.tlFold[k]; else S.ui.tlFold[k] = 1; persistUI(); render(); }
function tlPids() { const set = projSet("tlProjs"); return set.length ? set : null; }
// 연도·사업 기간 보기는 오른쪽 칸 폭에 꽉 차게
function tlFitPx(days) {
  const w = document.getElementById("tlRight")?.clientWidth || Math.max(600, window.innerWidth - 720);
  return Math.max(0.5, (w - 2) / days);
}
function tlRange(rows) {
  const per = tlPeriod(rows), fit = (r0, r1, l) => { const days = calDays(r0, r1) + 1; return { z: { l, days, px: tlFitPx(days) }, r0, r1 }; };
  if (S.ui.tlZoom === "year") { const ys = tlYearSpan(tlPids()); return fit(ys.r0, ys.r1, "연도"); }
  if (S.ui.tlZoom === "all") {
    // 사업 기간이 있으면 그 기간, 없으면 항목 날짜의 처음~끝
    const ds = per.start && per.end ? [per.start, per.end] : [today()], exact = !!(per.start && per.end);
    if (!(per.start && per.end)) (rows || []).forEach((r) => { if (!r.grp && !r.epic) ds.push(r.K.s ? r.x[r.K.s] : "", r.x[r.K.e]); });
    const v = ds.filter(Boolean).sort(), end = parseD(v[v.length - 1]);
    if (exact) return fit(per.start, per.end, "사업 기간");   // 사업 기간은 입력한 날짜 그대로
    return fit(v[0].slice(0, 8) + "01", fmtD(new Date(end.getFullYear(), end.getMonth() + 1, 0)), "사업 기간");
  }
  const z = TL_ZOOM[S.ui.tlZoom];
  const anchor = S.ui.tlAnchor || today();
  let r0 = addDays(anchor, -Math.round(z.days * 0.25));
  r0 = addDays(r0, -((parseD(r0).getDay() + 6) % 7));   // 월요일부터
  // 기본 폭만큼 보여주되, 사업 종료일이 뒤에 있으면 거기까지 이어서 (옆으로 스크롤)
  let r1 = addDays(r0, z.days - 1);
  const cap = addDays(r0, S.ui.tlZoom === "day" ? 60 : S.ui.tlZoom === "week" ? 180 : 730);
  if (per.end && per.end > r1) r1 = per.end < cap ? per.end : cap;
  return { z: Object.assign({}, z, { days: calDays(r0, r1) + 1 }), r0, r1 };
}
function tlRows(pid) {
  const kinds = S.ui.tlKinds, hide = S.ui.tlHideDone, q = (S.ui.tlQ || "").toLowerCase(), fold = S.ui.tlFold || {};
  // 연도 보기: 그해에 걸친 항목만 (그해에 할 일)
  const yr = S.ui.tlZoom === "year" ? (({ r0, r1 }) => [r0, r1])(tlYearSpan(tlPids())) : null;
  const out = [];
  const projects = Array.isArray(pid) ? pid.map(proj).filter(Boolean) : pid ? [proj(pid)] : activeProjects();
  const keep = (k, K) => (x) => !(k === "doc" && x.status === "해당없음") && (!hide || !K.done(x)) && (!q || K.title(x).toLowerCase().includes(q))
    && (S.ui.tlMissing || x[K.e] || (K.s && x[K.s])) && (!yr || (() => { const a = (K.s && x[K.s]) || x[K.e], b = x[K.e] || a; return !a || (b >= yr[0] && a <= yr[1]); })());
  projects.forEach((p) => {
    const rows = [];
    // WBS 작업에 연결된 산출물은 그 작업 아래에 보여주고, 따로 '산출물 계획'에는 연결 안 된 것만
    const nestTk = kinds.wbs && kinds.task, underW = new Set(), tkRows = (w, ind) => { if (!nestTk) return; wbsLinked(w).filter((x) => !underW.has(x.id)).filter(keep("task", TL_KIND.task)).forEach((x) => { underW.add(x.id); rows.push({ kind: "task", x, K: TL_KIND.task, indent: ind }); }); };
    const nest = kinds.wbs && kinds.doc, linked = new Set(nest ? S.wbs.filter((w) => w.projectId === p.id).flatMap((w) => wbsDocs(w).map((o) => o.doc?.id).filter(Boolean)) : []);
    Object.entries(TL_KIND).forEach(([k, K]) => {
      if (!kinds[k]) return;
      let items = K.list().filter((x) => x.projectId === p.id && !(k === "doc" && linked.has(x.id))).filter(keep(k, K));
      if (k === "wbs") {
        // WBS는 단계(에픽) 아래에 묶는다
        // 메뉴별 WBS(번호 트리): 상위 줄은 하위 기간·진척을 합친 막대, 하위는 들여쓰기
        const T = wbsTree(p.id), kept = new Set(items.filter((x) => x.code).map((x) => x.id));
        const vis = (w) => ((T.kids[w.code] || []).length ? T.kids[w.code].some(vis) : kept.has(w.id));
        const walk = (w, lv) => {
          if (!vis(w)) return;
          const ch = T.kids[w.code] || [], r = T.roll.get(w.id);
          if (ch.length) {
            const fk = `w:${p.id}:${w.code}`;
            rows.push({ epic: true, kind: "wbs", title: `${w.code} ${w.title}`, color: lv === 0 ? "#2f5d8a" : lv === 1 ? "#3a97b0" : "#4688ec", s: r.start, e: r.end, st: `${r.progress}%`, pid: p.id, fk, folded: !!fold[fk], lvl: lv, wid: w.id });
            if (!fold[fk]) { ch.forEach((c) => walk(c, lv + 1)); tkRows(w, lv + 1); }
          } else {
            rows.push({ kind: k, x: w, K, indent: lv + 1 });
            tkRows(w, lv + 2);
            if (nest) wbsDocs(w).map((o) => o.doc).filter(Boolean).filter(keep("doc", TL_KIND.doc)).forEach((dc) => rows.push({ kind: "doc", x: dc, K: TL_KIND.doc, indent: lv + 2 }));
          }
        };
        T.roots.forEach((w) => walk(w, 0));
        // 방법론 단계(P1~P6)는 WBS가 아니라서 타임라인에 넣지 않음 (WBS = 메뉴·화면)
        const groups = [];
        groups.forEach(([gid, gl]) => {
          const ch = items.filter((x) => !x.code && (x.phase || "") === gid);
          if (!ch.length) return;
          const ds = ch.flatMap((x) => [x.start, x.end]).filter(Boolean).sort();
          const fk = `e:${p.id}:${gid}`;
          rows.push({ epic: true, kind: "wbs", phase: gid, title: gl, color: gid ? phaseColor(gid) : "#8590a2", s: ds[0], e: ds[ds.length - 1], st: `${ch.length}개`, pid: p.id, fk, folded: !!fold[fk] });
          if (!fold[fk]) ch.sort((a, b) => (a.start || "9").localeCompare(b.start || "9")).forEach((x) => {
            rows.push({ kind: k, x, K, indent: true });
            if (nest) wbsDocs(x).map((o) => o.doc).filter(Boolean).filter(keep("doc", TL_KIND.doc)).forEach((dc) => rows.push({ kind: "doc", x: dc, K: TL_KIND.doc, indent: 2 }));
          });
        });
      } else items.filter((x) => !(k === "task" && underW.has(x.id))).sort((a, b) => (a[K.e] || "9").localeCompare(b[K.e] || "9")).forEach((x) => rows.push({ kind: k, x, K }));
    });
    const fk = `p:${p.id}`;
    if (rows.length || pid) out.push({ grp: true, p, n: rows.filter((r) => !r.epic).length, fk, folded: !!fold[fk] }, ...(fold[fk] ? [] : rows));
  });
  return out;
}
function tlShift(k) {
  const a = S.ui.tlAnchor || today();
  if (S.ui.tlZoom === "all") S.ui.tlZoom = "year";
  if (S.ui.tlZoom === "year") {
    const sp = tlYearSpan(tlPids());
    if (sp.ys) {
      const j = sp.i + k, last = sp.ys[sp.ys.length - 1];
      // 마지막(첫) 차년도를 넘어가면 그 다음(앞) 해로
      S.ui.tlAnchor = j >= sp.ys.length ? addDays(last.end, 1) : j < 0 ? addDays(sp.ys[0].start, -1) : sp.ys[j].start;
    }
    else { const d = parseD(a); S.ui.tlAnchor = `${d.getFullYear() + k}-${pad(d.getMonth() + 1)}-01`; }
  }
  else S.ui.tlAnchor = addDays(a, Math.round(TL_ZOOM[S.ui.tlZoom].days / 2) * k);
  persistUI(); render();
}
// 막대 끌기: 가운데 = 시작·종료 함께 이동, 오른쪽 끝 = 종료만 조정 (일 단위로 맞춤)
document.addEventListener("mousedown", (e) => {
  const bar = e.target.closest(".tl-bar.drag, .tl-ms.drag"); if (!bar || e.button !== 0) return;
  const px = Number($("tlRight")?.dataset.px) || 9, resize = e.target.classList.contains("tl-grip");
  const x0 = e.clientX, left0 = bar.offsetLeft, w0 = bar.offsetWidth; let days = 0;
  window._tlDragged = false; e.preventDefault();
  const move = (ev) => {
    days = Math.round((ev.clientX - x0) / px);
    if (Math.abs(ev.clientX - x0) > 3) window._tlDragged = true;
    if (resize) bar.style.width = Math.max(px, w0 + days * px) + "px"; else bar.style.left = left0 + days * px + "px";
  };
  const up = () => {
    document.removeEventListener("mousemove", move); document.removeEventListener("mouseup", up);
    if (window._tlDragged && days) {
      const { k, id, s: sf, e: ef } = bar.dataset, it = TL_KIND[k].list().find((x) => x.id === id);
      if (it) {
        if (!resize && sf && it[sf]) it[sf] = addDays(it[sf], days);
        it[ef] = addDays(it[ef], days);
        if (sf && it[sf] && it[ef] < it[sf]) it[ef] = it[sf];
        it.updatedAt = new Date().toISOString(); commit(); toast(`${resize ? "종료" : "일정"} ${days > 0 ? "+" : ""}${days}일`, true);
      }
    } else if (window._tlDragged) render();
    setTimeout(() => (window._tlDragged = false), 0);
  };
  document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
});
function tlDel(kind, id) {
  const K = TL_KIND[kind], it = K.list().find((x) => x.id === id); if (!it) return;
  if (!twice(`'${K.title(it)}' (${K.l})을 삭제할까?`)) return;
  S[TL_COL[kind]] = S[TL_COL[kind]].filter((x) => x.id !== id);
  commit(); toast("삭제했어", true);
}

// ───────────── 캘린더 ─────────────
// 기간 안의 표시 항목: 일정 · 업무 마감 · 산출물 계획 · 정기 업무 · WBS
// 목록용: 여러 날에 걸쳐 보이는 업무는 한 줄만 (첫 날 기준)
const calUniq = (a) => { const seen = new Set(); return a.filter((i) => { if (i.kind !== "task") return true; if (seen.has(i.id)) return false; seen.add(i.id); return true; }); };
function calItems(from, to, pid, kinds = calViewKinds()) {
  const out = [], inR = (d) => d && d >= from && d <= to;
  const sc = (x) => (Array.isArray(pid) ? pid.includes(x.projectId) : pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const add = (date, kind, title, x, click, extra = {}) => out.push(Object.assign({ date, kind, title, pid: x.projectId, id: x.id, click }, extra));
  if (kinds.event) S.events.filter(sc).forEach((e) => {
    if (!e.start) return;
    const end = e.end && e.end > e.start ? e.end : e.start;
    for (let d = e.start > from ? e.start : from; d <= end && d <= to; d = addDays(d, 1)) add(d, "event", e.title, e, `editEvent('${e.id}')`, { sub: e.type });
  });
  if (kinds.data) S.datas.filter(sc).forEach((x) => { if (inR(x.dueDate) && x.status !== "보류") add(x.dueDate, "data", `${x.name}${x.org ? " · " + x.org : ""}`, x, `openData('${x.id}')`, { done: x.status === "수신 완료" }); });
  // 업무 = 일정: 캘린더에는 마감일 하나에만 (기간이 있어도 매일 늘어놓지 않음), 마감이 없으면 시작일에
  if (kinds.task) S.tasks.filter(sc).forEach((t) => { if (inR(t.due || t.start)) add(t.due || t.start, "task", t.title, t, `editTask('${t.id}')`, { done: t.status === "완료", icon: t.bug ? "bug" : undefined }); });
  if (kinds.doc) S.docs.filter(sc).forEach((d) => { if (inR(d.plan) && d.status !== "해당없음") add(d.plan, "doc", d.name, d, `editDoc('${d.id}')`, { done: d.status === "완료" }); });
  // 정기 업무: 그 회차 앞뒤(매주 ±3일, 매월 ±15일)에 한 기록(history)이 있으면 끝난 것 (주간보고를 쓰면 자동으로 남음)
  const recDone = (r, d) => (r.history || []).some((h) => Math.abs(calDays(h, d)) <= (r.freq === "monthly" ? 15 : 3));
  if (kinds.recur) S.recurring.filter(sc).forEach((r) => recurDates(r, from, to).forEach((d) => add(d, "recur", r.title, r, `editRecur('${r.id}')`, { done: recDone(r, d) })));
  if (kinds.wbs) S.wbs.filter(sc).forEach((w) => {
    if (inR(w.start)) add(w.start, "wbs", "시작 " + w.title, w, `editWBS('${w.id}')`, { edge: "start" });
    if (inR(w.end) && w.end !== w.start) add(w.end, "wbs", "종료 " + w.title, w, `editWBS('${w.id}')`, { edge: "end", done: wbsLeafProg(w).progress >= 100 });
  });
  // 지연: 날짜가 지났는데 아직 안 끝난 마감성 항목 (일정·WBS 시작은 제외)
  const t = today();
  out.forEach((i) => (i.late = !i.done && i.date < t && i.kind !== "event" && i.kind !== "recur" && i.edge !== "start" && !i.mid));
  const order = { event: 0, recur: 1, task: 2, data: 3, doc: 4, wbs: 5 };
  return out.sort((a, b) => a.date.localeCompare(b.date) || b.late - a.late || order[a.kind] - order[b.kind]);
}
// 캘린더에서 볼 프로젝트: 사이드바에서 하나 골랐으면 그것, 전체 보기면 칩으로 고른 것들(없으면 전부)
// 캘린더·타임라인 공통 (key = calProjs / tlProjs)
// 캘린더·타임라인에서 볼 프로젝트 = 왼쪽 메뉴에서 고른 것 하나 (전체 보기면 전부). 화면 안 프로젝트 칩은 없앰: 프로젝트마다 들어가서 봄
function projSet(key) {
  if (S.ui.pid !== "all") return [S.ui.pid];
  return [];
}
function calProjSet() { return projSet("calProjs"); }
const ICO_PREV = ico("back"), ICO_NEXT = ico("forward");
function calMove(k) {
  const [y, m] = (S.ui.calMonth || today().slice(0, 7)).split("-").map(Number);
  const d = new Date(y, m - 1 + k, 1);
  S.ui.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; S.ui.calSel = ""; persistUI(); render();
}
function calPick(d) { S.ui.calSel = d; render(); }
// 캘린더 항목 원본 목록
const CAL_SRC = { event: () => S.events, task: () => S.tasks, data: () => S.datas, doc: () => S.docs, recur: () => S.recurring, wbs: () => S.wbs };
// 끌어다 다른 날에 놓으면 그 항목의 날짜가 바뀐다 (일정은 기간째로 이동, 정기 업무는 제외)
function calDrag(ev, ref) { ev.dataTransfer.setData("text/plain", ref); ev.dataTransfer.effectAllowed = "move"; }
function calDrop(ev, to) {
  ev.preventDefault(); ev.currentTarget.classList.remove("drop");
  const [kind, id, from, edge] = ev.dataTransfer.getData("text/plain").split("|");
  if (!CAL_SRC[kind] || from === to) return;
  const x = CAL_SRC[kind]().find((o) => o.id === id); if (!x) return;
  if (kind === "event") { const n = calDays(from, to); x.start = addDays(x.start, n); if (x.end) x.end = addDays(x.end, n); }
  else if (kind === "wbs") {
    if (edge === "start" ? x.end && to > x.end : x.start && to < x.start) { toast("시작일이 종료일보다 늦을 수 없어"); return; }
    x[edge === "start" ? "start" : "end"] = to;
  } else if (kind === "task") {
    // 마감일(없으면 시작일)만 옮김. 시작일이 새 마감보다 늦어지면 시작일도 그날로
    if (x.due) { x.due = to; if (x.start && x.start > to) x.start = to; }
    else x.start = to;
  } else x[{ data: "dueDate", doc: "plan" }[kind]] = to;
  if ("updatedAt" in x || kind === "task") x.updatedAt = new Date().toISOString();
  S.ui.calSel = to; commit(); toast(`${shortD(to)}(으)로 옮겼어`);
}
function calToIssue(kind, id, date) {
  const x = CAL_SRC[kind]().find((o) => o.id === id); if (!x) return;
  const name = x.title || x.name, label = CAL_TAG[kind] || "일정";
  editRisk(null, { type: "이슈", impact: "M", prob: "H", projectId: x.projectId, srcRef: `${kind}:${id}`,
    title: `${label} 지연: ${name}`, desc: `${shortD(date)} 예정이던 ${label} 항목이 ${calDays(date)}일 지났어` });
}
function editEvent(...a) { return window.__reactModals.editEvent(...a); }

function setData(id, k, v) {
  const x = S.datas.find((d) => d.id === id); const prev = x[k]; x[k] = v;
  if (k === "status") {
    if (v === "합의" && !x.agreedAt) x.agreedAt = today();
    if (v === "수신 완료" && !x.lastReceivedAt) x.lastReceivedAt = today();
    x.log.push({ id: uid("l"), at: today(), ts: new Date().toISOString(), type: "기타", text: `상태 ${prev} → ${v}` });
  }
  commit();
}
function dataFields(x) {
  return [
    { k: "name", l: "데이터 항목", t: "text", full: true, req: true, ph: "예: 연료전지 발전량 (15분 단위)" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "org", l: "제공 기관 (컨소시엄 참여사)", t: "text", ph: "예: 참여기관 A" },
    { k: "contact", l: "기관 담당자 / 연락처", t: "text", ph: "예: 홍길동 대리 010-..." },
    { k: "status", l: "상태", t: "select", opts: DATA_ST },
    { k: "method", l: "제공 방식", t: "select", opts: DATA_METHOD },
    { k: "cycle", l: "수집 주기", t: "select", opts: DATA_CYCLE },
    { k: "requestedAt", l: "요청일", t: "date" },
    { k: "agreedAt", l: "합의일", t: "date" },
    { k: "dueDate", l: "수신 예정일", t: "date", hint: "지나도 수신 기록이 없으면 '데이터 미수신' 표시" },
    { k: "lastReceivedAt", l: "최근 수신일", t: "date" },
    { k: "usage", l: "활용처 (화면·지표)", t: "text", full: true, ph: "예: 상황실 대시보드 발전 현황, RE100 지표" },
    { k: "spec", l: "데이터 명세 (항목·단위·형식)", t: "textarea", side: true, ph: "예: 일시, 발전량(kWh), 가동상태 / CSV, UTF-8" },
    { k: "memo", l: "메모 / 이슈", t: "textarea", side: true },
  ];
}
function editData(...a) { return window.__reactModals.editData(...a); }
function openData(...a) { return window.__reactModals.openData(...a); }

// ───────────── 업무 · 정기 업무 ─────────────
// ── 일의 흐름: 협의 → 기획 → 개발 → 완료 (한 줄이 단계를 따라 넘어감) ──
// 데이터 협의 →(기획으로) 업무 하나가 기획 → 개발 → (테스트) → 완료로 단계만 바뀜. 개발로 넘겨도 새 항목이 생기지 않음
// 흐름 단계: 협의 · 기획 · 개발 · 완료는 고정, 그 사이 단계(예: 테스트)는 설정에서 추가·삭제
const FLOW_FIXED = ["협의", "기획", "개발", "완료"];
const FLOW_DEFAULT = ["협의", "기획", "개발", "테스트", "완료"];
function flowSteps() {
  const v = Array.isArray(S.settings.flowSteps) ? S.settings.flowSteps : FLOW_DEFAULT;
  const fx = v.filter((x) => FLOW_FIXED.includes(x));
  return fx.join() === FLOW_FIXED.join() && v[v.length - 1] === "완료" && v[0] === "협의" ? v : FLOW_DEFAULT;
}
const flowIdx = (name) => flowSteps().indexOf(name);
const flowLast = () => flowSteps().length - 1;
// 다음 단계로 (업무 줄·업무 창·보드 공통)
function flowAdvance(kind, id) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  const st = flowSteps(), nxt = st[Math.max(0, st.indexOf(t.stage)) + 1];
  if (!nxt || nxt === "완료") { setTask(id, "status", "완료"); return; }
  setStage(t, nxt); t.updatedAt = new Date().toISOString(); commit(); toast(`${nxt}(으)로`);
}
// 단계 바꾸기 (업무 하나): 바뀐 날을 기억(테스트 대기 알림). 처음 개발에 들어가면 개발 시작일과 넘긴 화면 버전을 남김.
// 결함 업무가 테스트로 넘어왔는데 걸린 테스트 케이스가 이미 모두 Pass면 바로 완료
function setStage(t, name) {
  if (t.stage === name) return;
  t.stage = name; t.stageAt = today();
  const dev = flowIdx("개발"), i = flowIdx(name);
  if (i === dev && !t.devAt) t.devAt = today();
  if (i === dev) (t.screenIds || []).forEach((sid) => { const sc = S.screens.find((z) => z.id === sid); if (sc) { sc.taskId = t.id; sc.lastSentVer = sc.version || ""; sc.lastSentAt = new Date().toISOString(); } });
  if (t.bug && i > dev) { const tcs = S.tcs.filter((c) => c.taskId === t.id); if (tcs.length && tcs.every((c) => c.result === "Pass")) { const prev = t.status; t.status = "완료"; markDone(t, prev); } }
}
function flowNextName(kind, x) {
  const st = flowSteps();
  return st[Math.max(0, st.indexOf(x.stage)) + 1] || "완료";
}
const dataOfTask = (t) => (t && S.datas.find((d) => d.taskId === t.id)) || null;
// 업무 창의 다음 단계 버튼: 지금 단계에 맞게 (저장한 뒤 실행)
// 다음 단계 버튼은 늘 "다음 →" 하나. 어디로 넘어가는지는 마우스를 올리면 (많이 누르는 버튼이라 짧게)
function flowNextTip(n) { return n === "완료" ? "완료(제출) 처리" : `${n === "협의" ? "협의(회의)" : n} 단계로`; }
function flowNext(id) { flowAdvance("task", id); }
// 요구사항(기획) → 개발: 같은 일을 업무 하나로 만들어 개발 단계에
function reqToDev(id) {
  const r = S.reqs.find((x) => x.id === id); if (!r) return;
  const t = { id: uid("t"), code: nextTaskCode(r.projectId), projectId: r.projectId, reqIds: [r.id], title: r.title, status: "진행중", stage: "", start: today(), due: "", owner: myName(),
    screenIds: r.screenIds || [], memo: r.desc || "", log: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  S.tasks.push(t); setStage(t, "개발");
  if (r.status !== "확정") { r.status = "확정"; r.confirmedAt = r.confirmedAt || today(); }
  commit(); toast(`개발 단계로 넘어갔어 — ${t.code}`);
}
// 같은 WBS로 이슈·리스크에도 등록
function workAddIssue(v, memo) {
  const r = { id: uid("ri"), code: nextRiskCode(), projectId: v.projectId, wbsId: v.wbsId || "", title: v.title, type: "이슈", status: "오픈", level: v.priority === "high" ? "상" : v.priority === "low" ? "하" : "중",
    owner: v.owner || "", due: v.due || "", raisedAt: v.start || today(), desc: memo || v.memo || "", plan: "", log: [], createdAt: new Date().toISOString() };
  S.risks.push(r); return r;
}
// 데이터 협의 → 기획: 결정된 내용으로 기획 업무를 만들고 연결 (데이터 수신 관리는 데이터 협의에서 계속)
function dataToPlan(id, quiet) {
  const d = S.datas.find((x) => x.id === id); if (!d) return;
  if (d.taskId && S.tasks.some((t) => t.id === d.taskId)) { editTask(d.taskId); return; }
  const t = { id: uid("t"), projectId: d.projectId, title: d.name, status: "진행중", priority: "mid", stage: flowSteps()[1], start: today(), due: "", owner: "", via: "회의",
    memo: [d.memo, d.spec ? "데이터 명세: " + d.spec : ""].filter(Boolean).join("\n"), updatedAt: new Date().toISOString(), log: [] };
  logTask(t, "comment", `데이터 협의에서 넘어옴 — ${d.org ? d.org + " · " : ""}${d.name}`);
  S.tasks.push(t); d.taskId = t.id; commit(); toast("기획 단계로 — 업무로 이어져"); if (!quiet) editTask(t.id);
}
// 데이터가 있어야 기획·개발을 할 수 있음 → 연결된 데이터 협의가 아직 수신 전이면 '데이터 대기'
function dataWait(t) {
  const d = dataOfTask(t); if (!d) return null;
  return ["수신 중", "수신 완료"].includes(d.status) ? null : d;
}
function workItems(pid) {
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const out = [];
  const absorbedData = new Set(S.tasks.map((t) => dataOfTask(t)?.id).filter(Boolean));
  const absorbedReq = new Set([...S.tasks.flatMap((t) => t.reqIds || []), ...S.datas.map((d) => d.reqId).filter(Boolean)]);
  S.reqs.filter((x) => sc(x) && !absorbedReq.has(x.id) && !["보류", "제외"].includes(x.status)).forEach((x) => out.push({ kind: "req", x, title: x.title, code: x.code,
    flow: x.status === "확정" ? flowIdx("기획") : 0, open: true, st: x.status, pri: x.priority, start: x.receivedAt, due: "", who: "", click: `editReq('${x.id}')`, text: (x.desc || "") + (x.source || "") }));
  S.tasks.filter(sc).forEach((x) => out.push({ kind: "task", x, title: x.title, code: x.code, flow: x.stage ? (x.status === "완료" ? flowLast() : Math.max(0, flowIdx(x.stage))) : -1,
    st: x.status, open: isOpenTask(x), pri: x.priority, start: x.start, due: x.due, who: x.owner, click: `editTask('${x.id}')`, text: (x.memo || "") + (x.epic || "") }));
  S.datas.filter((x) => sc(x) && !absorbedData.has(x.id)).forEach((x) => out.push({ kind: "data", x, title: `${x.org ? x.org + " · " : ""}${x.name}`, flow: 0,
    st: x.status, open: !["수신 완료", "보류"].includes(x.status), pri: "", start: x.requestedAt, due: x.dueDate, who: x.contact, click: `openData('${x.id}')`, text: (x.memo || "") + (x.spec || "") }));
  // 산출물 = 문서 작업 업무: 업무 목록·보드에도 같은 산출물 하나로 보임 (복사하지 않음). 안 낸 것은 일반 업무 칸, 낸 것(완료)은 완료(제출) 칸. 해당없음은 빠짐
  S.docs.filter((x) => sc(x) && x.status !== "해당없음").forEach((x) => out.push({ kind: "doc", x, title: x.name, code: "", flow: x.status === "완료" ? flowLast() : -1,
    st: x.status === "완료" ? "완료" : "", open: x.status !== "완료", pri: "", start: "", due: x.plan || "", who: x.owner || "", click: `editDoc('${x.id}')`, text: (x.memo || "") + (x.phase || "") }));
  // 이슈·리스크는 별도 메뉴 (업무 목록에 섞지 않음)
  return out;
}
// 보드에서 카드를 다른 단계 칸에 놓기: 앞뒤 어디로든 한 번에 (업무 하나의 단계만 바뀜)
function flowMove(kind, id, target) {
  const FL = flowSteps(), last = FL.length - 1;
  if (kind === "recur") return [kind, id];
  if (target === -2) { toast("정기 업무 칸에는 정기 업무만 있어"); return [kind, id]; }
  // 산출물(문서 작업)은 일반 업무 ↔ 완료(제출)만: 완료 칸에 놓으면 낸 것, 다른 칸이면 아직 안 낸 것
  if (kind === "doc") { setDocStatus(id, target === last ? "완료" : "작성중"); if (target >= 0 && target < last) toast("산출물은 일반 업무 칸과 완료(제출) 칸만"); return [kind, id]; }
  // 데이터·요구사항은 넘어가면 업무가 됨: 그 업무를 따라감
  const locate = (k, i) => {
    if (k === "data") { const d = S.datas.find((x) => x.id === i); if (d?.taskId && S.tasks.some((t) => t.id === d.taskId)) return ["task", d.taskId]; }
    if (k === "req") { const t = S.tasks.find((x) => (x.reqIds || []).includes(i)); if (t) return ["task", t.id]; const d = S.datas.find((x) => x.reqId === i); if (d) return locate("data", d.id); }
    return [k, i];
  };
  for (let n = 0; n < 5; n++) {
    [kind, id] = locate(kind, id);
    if (kind === "task") {
      const t = S.tasks.find((x) => x.id === id); if (!t) return [kind, id];
      const prev = t.status;
      if (target === last) { if (prev !== "완료") setTask(id, "status", "완료"); return [kind, id]; }
      if (prev === "완료") { t.status = "진행중"; markDone(t, prev); }   // 완료 칸에서 꺼내면 다시 진행중
      if (target === -1) t.stage = "";
      else setStage(t, FL[target]);
      t.updatedAt = new Date().toISOString(); commit(); toast(target === -1 ? "일반 업무로" : `${FL[target]}(으)로`); return [kind, id];
    }
    if (target === -1) { toast("일반 업무로는 업무만 옮길 수 있어"); return [kind, id]; }
    if (kind === "data") { dataToPlan(id, true); continue; }
    if (kind === "req") {
      const r = S.reqs.find((x) => x.id === id);
      if (target <= FL.indexOf("기획")) { if (r.status !== "확정") setReq(id, "status", "확정"); return [kind, id]; }
      reqToDev(id); continue;
    }
    return [kind, id];
  }
  return locate(kind, id);
}
// 카드를 다른 카드 위에 놓기 = 그 칸으로 옮기고 그 카드 앞에 끼움 (칸 안 순서는 bo 숫자로 기억)
function flowDropBefore(kind, id, target, beforeKind, beforeId) {
  const [k, i] = flowMove(kind, id, target) || [kind, id];
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const col = boardSort(workItems(pid).filter((w) => w.flow === target));
  const obj = (w) => w.x, me = col.find((w) => w.kind === k && w.x.id === i); if (!me) return;
  const rest = col.filter((w) => w !== me), at = rest.findIndex((w) => w.kind === beforeKind && w.x.id === beforeId);
  rest.splice(at < 0 ? rest.length : at, 0, me);
  rest.forEach((w, n) => (obj(w).bo = n));
  commit();
}
const boardSort = (items) => items.map((w, n) => [w, n]).sort((a, b) => (a[0].x.bo ?? 1e9) - (b[0].x.bo ?? 1e9) || a[1] - b[1]).map((a) => a[0]);
function markDone(x, prevStatus) {
  if (x.status === "완료" && prevStatus !== "완료") {
    x.completedAt = today(); riskTaskDone(x);
    if (!x.bug) (x.screenIds || []).forEach((sid) => { const sc = S.screens.find((z) => z.id === sid); if (sc && sc.status !== "변경중") sc.status = "확정"; });   // 개발이 끝난 화면은 확정
  }
  if (x.status !== "완료") x.completedAt = "";
}
// 업무 기록에는 사람이 쓴 것만 남긴다(이슈·리스크는 상태·중요도 변경도 남김). 상태·단계가 바뀔 때 자동으로 쓰던 줄("기획(으)로", "진행중 → 완료")은 왔다갔다 할 때마다 쌓여 쓸모없어 남기지 않음
const AUTO_LOG = /\(으\)로( 되돌림.*)?$|^협의 결정 → 기획으로$/;
function logTask(x, type, text, at, extra) { if (!S.risks.includes(x) && (type === "status" || AUTO_LOG.test(text || ""))) return; x.log = x.log || []; x.log.push(Object.assign({ id: uid("l"), at: at || today(), ts: new Date().toISOString(), type, text }, extra || {})); }
function setTask(id, k, v) { const x = S.tasks.find((t) => t.id === id); const prev = x.status; x[k] = v; x.updatedAt = new Date().toISOString(); if (k === "status") { markDone(x, prev); if (prev !== v) logTask(x, "status", `${prev} → ${v}`); } commit(); if (k === "status" && v === "완료") toast("완료 처리"); }
function editTask(...a) { return window.__reactModals.editTask(...a); }
const ICO_EDIT = ico("edit");
const ICO_DEL = ico("del");
function recurLabel(r) { return r.freq === "monthly" ? `매월 ${r.day}일` : `매주 ${"일월화수목금토"[Number(r.day) || 0]}요일`; }
function recurStep(r, d) {
  if (r.freq === "monthly") {
    const x = parseD(d), n = new Date(x.getFullYear(), x.getMonth() + 1, 1);
    n.setDate(Math.min(Number(r.day) || 1, new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate()));
    return fmtD(n);
  }
  // 매주: d 다음 날부터 설정한 요일이 되는 첫 날 (다음 예정일이 다른 요일로 들어가 있어도 요일을 맞춘다)
  const n = addDays(d, 1);
  return addDays(n, ((Number(r.day) || 0) - parseD(n).getDay() + 7) % 7);
}
function recurFirst(r) {
  const t = today();
  if (r.freq === "monthly") {
    const x = parseD(t), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    const d = fmtD(new Date(x.getFullYear(), x.getMonth(), Math.min(Number(r.day) || 1, last)));
    return d >= t ? d : recurStep(r, d);
  }
  return addDays(t, ((Number(r.day) || 0) - parseD(t).getDay() + 7) % 7);
}
function recurDates(r, from, to) {
  // 기간 안의 회차 날짜 전부 (주기 기준)
  const lo = from, out = [];
  let d;
  if (r.freq === "monthly") { const x = parseD(lo), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); d = fmtD(new Date(x.getFullYear(), x.getMonth(), Math.min(Number(r.day) || 1, last))); if (d < lo) d = recurStep(r, d); }
  else d = recurStep(r, addDays(lo, -1));
  let g = 0; while (d <= to && g++ < 500) { out.push(d); d = recurStep(r, d); }
  return out;
}
// 다음 예정 = 오늘 이후 첫 회차 (정기 업무는 항목으로만: 완료 체크 없음)
function recurNext(r) { return recurDates(r, today(), addDays(today(), 400))[0] || ""; }
function editRecur(...a) { return window.__reactModals.editRecur(...a); }

// 업무 번호: 프로젝트 ID 키 + T + 세 자리 (KAN-T001). 개발로 넘어가도 이 번호를 그대로 씀
function nextTaskCode(pid) {
  const key = wbsIdPrefix(pid), re = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-T(\\d+)$`);
  const n = S.tasks.filter((x) => x.projectId === pid).map((x) => Number((String(x.code || "").match(re) || [])[1]) || 0);
  return `${key}-T${String((n.length ? Math.max(...n) : 0) + 1).padStart(3, "0")}`;
}
// 화면은 WBS를 따라감: 메뉴 아래 끝 줄은 화면이 저절로 생기고, 화면ID = WBS ID, 화면명 = WBS 작업명
function syncScreens() {
  S.wbs.forEach((w) => {
    if (!w.code || !w.code.includes(".") || (w.screenIds || []).length) return;
    if (S.wbs.some((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + "."))) return;
    const sc = { id: uid("s"), projectId: w.projectId, code: w.wid || "", name: w.title || "", status: "작성중", owner: me(), history: [] };
    S.screens.push(sc); w.screenIds = [sc.id];
  });
  S.wbs.forEach((w) => {
    const ids = w.screenIds || []; if (ids.length !== 1) return;
    const sc = S.screens.find((x) => x.id === ids[0]); if (!sc) return;
    if (w.wid && sc.code !== w.wid) sc.code = w.wid;
    if (w.title && sc.name !== w.title) sc.name = w.title;
  });
}
// 예전 개발 전달(handoffs)을 업무 하나로 합침 (한 번만, 저장됨). 개발로 넘긴 일은 따로 된 두 번째 항목이 아니라 같은 업무의 단계
//  짝 업무(t.hoId 또는 h.taskId)가 있으면 그 업무에, 없으면 업무를 새로 만듦(id "t_" + 전달 id → 여러 창에서 돌아도 하나).
//  단계(개발·테스트·완료), 마감(업무에 없을 때), 개발 시작일, 연결 화면·산출물·요구사항, 사람이 쓴 개발 기록을 업무로 옮김.
//  원본 전달은 지우지 않고 merged = 업무 id 만 표시 (화면은 더 이상 보지 않음). 테스트 케이스·화면·이슈가 가리키던 전달도 업무로.
function mergeHandoffs() {
  const todo = S.handoffs.filter((h) => !h.merged); if (!todo.length) return false;
  const st = flowSteps(), dev = st.indexOf("개발"), at = new Date().toISOString();
  const evText = { question: "질의 받음", answer: "답변함", progress: "진행 공유", done: "개발 완료", reject: "반려/재작업", verified: "테스트 완료", nudge: "독촉", note: "메모", ack: "개발 착수", confirm: "컨펌", planned: "기획 완료" };
  const lastAt = (h, type) => (h.events || []).filter((e) => e.type === type).map((e) => e.at).sort().pop() || "";
  todo.forEach((h) => {
    let t = S.tasks.find((x) => x.hoId === h.id) || (h.taskId && S.tasks.find((x) => x.id === h.taskId)) || S.tasks.find((x) => x.id === "t_" + h.id);
    if (!t) { t = { id: "t_" + h.id, projectId: h.projectId, title: h.title || "(제목 없음)", status: "진행중", stage: "", start: h.sentAt || "", due: "", owner: h.to || "", link: h.link || "", memo: h.memo || "", log: [], createdAt: h.createdAt || at }; S.tasks.push(t); }
    if (!t.code && h.code) t.code = h.code;
    if (!t.due && h.dueDate) t.due = h.dueDate;
    if (!t.owner && h.to) t.owner = h.to;
    if (!t.link && h.link) t.link = h.link;
    if (/^\[결함\]/.test(h.title || "")) t.bug = true;
    t.devAt = t.devAt || h.sentAt || lastAt(h, "sent") || "";
    ["screenIds", "docIds", "reqIds"].forEach((k) => { const v = [...new Set([...(t[k] || []), ...(h[k] || [])])]; if (v.length) t[k] = v; });
    // 단계: 예전 전달 상태 → 업무 단계
    const step = h.status === "plan" ? "기획" : h.step && st.indexOf(h.step) > dev ? h.step : h.status === "done" ? st[Math.min(dev + 1, st.length - 1)] : "개발";
    t.stage = step === "완료" ? "개발" : step; t.stageAt = h.status === "done" ? lastAt(h, "done") || t.devAt : t.stageAt || t.devAt;
    if (h.status === "verified" && t.status !== "완료") { t.status = "완료"; t.completedAt = t.completedAt || lastAt(h, "verified") || today(); }
    else if (h.status === "hold" && t.status !== "완료") t.status = "대기";
    // 사람이 쓴 개발 기록만 업무 기록으로 (전달·단계 변경 같은 자동 줄은 뺌)
    t.log = t.log || [];
    (h.events || []).filter((e) => !e.toStatus && e.type !== "sent" && (e.text || "").trim()).forEach((e) => {
      const id = "lh_" + e.id; if (t.log.some((l) => l.id === id)) return;
      t.log.push({ id, at: e.at || today(), ts: e.ts || "", type: "comment", text: `${evText[e.type] || "기록"} — ${e.text}` });
    });
    delete t.hoId;
    h.merged = t.id;
  });
  const to = Object.fromEntries(S.handoffs.filter((h) => h.merged).map((h) => [h.id, h.merged]));
  S.tcs.forEach((c) => {
    if (c.hoId && to[c.hoId]) { c.taskId = to[c.hoId]; delete c.hoId; }
    if (c.prevHoIds) { c.prevTaskIds = [...new Set([...(c.prevTaskIds || []), ...c.prevHoIds.map((x) => to[x]).filter(Boolean)])]; delete c.prevHoIds; }
    (c.history || []).forEach((y) => { if (y.ho !== undefined) { y.task = y.ho; delete y.ho; } });
  });
  S.screens.forEach((sc) => { if (sc.hoId && to[sc.hoId]) { sc.taskId = to[sc.hoId]; delete sc.hoId; } });
  S.risks.forEach((r) => { const m = /^ho:(.+)$/.exec(r.srcRef || ""); if (m && to[m[1]]) r.srcRef = "task:" + to[m[1]]; });
  S.tasks.forEach((t) => { if (t.hoId) delete t.hoId; });
  return true;
}
function syncCodes() {
  const born = (t) => t.createdAt || (t.log || []).map((e) => e.ts || e.at || "").filter(Boolean).sort()[0] || t.start || t.completedAt || "";
  S.tasks.filter((t) => !t.code).sort((a, b) => born(a).localeCompare(born(b))).forEach((t) => (t.code = nextTaskCode(t.projectId)));

}
// 내 이름 = 로그인한 계정 이름(설정에 따로 적지 않음). 예전 설정값은 계정을 모를 때만
let ACCOUNT = "";
function setAccount(n) { ACCOUNT = n || ""; }
// 새로 만드는 항목의 담당 기본값 = 들어온 사람 이름 (모르면 빈칸)
function myName() { return ACCOUNT; }
function me() { return ACCOUNT || S.settings.me || "기획 담당"; }

function setDocDate(id, k, v) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  d[k] = v; d.history = d.history || []; d.history.push({ at: today(), ts: new Date().toISOString(), text: `${k === "plan" ? "마감일" : "공유(검토요청)일"} ${v || "지움"}` });
  commit();
}
function setDocStatus(id, st) {
  const d = S.docs.find((x) => x.id === id); if (!d || d.status === st) return;
  const prev = d.status; d.status = st;
  if (st === "검토중" && !d.requestedAt) d.requestedAt = today();
  if (st === "완료") d.approvedAt = d.approvedAt || today();
  if (st === "작성중" && prev === "완료") { d.approvedAt = ""; d.requestedAt = ""; }
  d.history.push({ at: today(), ts: new Date().toISOString(), text: `${prev} → ${st}` });
  commit();
}
function editDoc(...a) { return window.__reactModals.editDoc(...a); }

// ───────────── 이슈 · 리스크 대장 (RAID: 리스크·이슈·결정·가정) ─────────────
function riskScore(r) { return { 상: 3, 중: 2, 하: 1 }[r.level] || 2; }
function riskLevel(r) { const l = r.level || "중"; return [l, { 상: "red", 중: "amber", 하: "gray" }[l]]; }
function nextRiskCode() { S.seq.risk = (S.seq.risk || 0) + 1; return `RI-${String(S.seq.risk).padStart(3, "0")}`; }
function setRisk(id, k, v) { const r = S.risks.find((x) => x.id === id); if (k === "status" && r.status !== v) logTask(r, "status", `${r.status} → ${v}`); r[k] = v; if (k === "status" && v === "완료") r.closedAt = today(); commit(); }
function editRisk(...a) { return window.__reactModals.editRisk(...a); }
// 이슈 → 업무: 같은 내용으로 협의 단계 업무를 만들고 서로 연결 (이슈에서 업무 단계·완료가 보임)
function riskTask(r) { return r.taskId && S.tasks.find((t) => t.id === r.taskId); }
function riskTaskState(r) {
  const t = riskTask(r); if (!t) return null;
  const done = t.status === "완료";
  return { t, done, stage: done ? "완료" : t.stage || "일반 업무" };
}
function riskToTask(id) {
  const r = S.risks.find((x) => x.id === id); if (!r || riskTask(r)) return;
  const t = { id: uid("t"), projectId: r.projectId, title: r.title, status: "진행중", priority: r.level === "상" ? "high" : r.level === "하" ? "low" : "mid", stage: flowSteps()[0], start: today(), due: r.due || "", owner: r.owner || "", via: "",
    wbsId: r.wbsId || "", memo: [r.desc ? "원인: " + r.desc : "", r.plan ? "대응 방안: " + r.plan : ""].filter(Boolean).join("\n"), riskId: r.id, updatedAt: new Date().toISOString(), log: [] };
  logTask(t, "comment", `이슈 ${r.code}에서 넘어옴`);
  S.tasks.push(t); r.taskId = t.id; logTask(r, "comment", `업무로 넘김 — 협의 단계`);
  if (r.status === "오픈") { logTask(r, "status", "오픈 → 진행"); r.status = "진행"; }
  commit(); toast("업무로 넘겼어 (협의 단계)"); editTask(t.id);
}
// 연결 업무가 끝나면 이슈 기록에 남김
function riskTaskDone(t) {
  const r = t && t.riskId && S.risks.find((x) => x.id === t.riskId); if (!r) return;
  if (!(r.log || []).some((e) => e.text === `연결 업무 완료 — ${t.title}`)) logTask(r, "comment", `연결 업무 완료 — ${t.title}`);
  if (r.status !== "완료") { logTask(r, "status", `${r.status} → 완료`); r.status = "완료"; r.closedAt = today(); }
}

function reqTrace(r) {
  const screens = (r.screenIds || []).map((id) => S.screens.find((x) => x.id === id)).filter(Boolean);
  const tcs = S.tcs.filter((c) => c.reqId === r.id || (!c.reqId && screens.some((sc) => sc.id === c.screenId)));
  return { screens, tcs, pass: tcs.filter((c) => c.result === "Pass").length, fail: tcs.filter((c) => c.result === "Fail").length };
}
const reqTasks = (pid) => S.tasks.filter((t) => t.kind === "req" && (!pid || t.projectId === pid));
function reqScreens(t) { const w = t.wbsId && S.wbs.find((x) => x.id === t.wbsId); return [...new Set([...(t.screenIds || []), ...((w && w.screenIds) || [])])]; }
// 예전 요구사항(S.reqs)의 값 하나 고치기 (업무 목록의 상태 고르기·"기획 →" 버튼)
function setReq(id, k, v) { const r = S.reqs.find((x) => x.id === id); if (!r) return; r[k] = v; r.updatedAt = new Date().toISOString(); commit(); }
function editReq(id) { if (id && S.tasks.some((t) => t.id === id)) editTask(id); else editTask(null, { kind: "req" }); }
function exportReqCsv() {
  const rows = [["번호", "요구사항", "단계", "출처", "반영 화면", "테스트 케이스", "Pass", "Fail"]];
  reqTasks(S.ui.pid).forEach((r0) => { const r = Object.assign({}, r0, { screenIds: reqScreens(r0) }), t = reqTrace(r); rows.push([r.code, r.title, r.stage || "", r.link || "", t.screens.map((x) => x.code).join(" "), t.tcs.map((c) => c.code).join(" "), t.pass, t.fail]); });
  download(fileName("csv", projName(S.ui.pid), "요구사항추적표"), "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv");
}

// 행 클릭 → 창 열기 (더블클릭과 겹치지 않게 잠깐 기다림). 입력칸·버튼·링크 클릭은 제외
function rowClick(e, open) {
  if (e.target.closest("input, select, textarea, button, a, .link, .ico-btn")) return;
  clearTimeout(window._rowT); if (e.detail > 1) return;
  window._rowT = setTimeout(open, 250);
}
// 칸 더블클릭 → 그 자리에서 입력 (Enter·바깥 클릭 저장, Esc 취소)
function dblEdit(td, id, k, coll = "screens") {
  clearTimeout(window._rowT);
  if (td.querySelector("input, textarea")) return;
  const s = (S[coll] || []).find((x) => x.id === id); if (!s) return;
  const multi = td.dataset.multi === "1";
  // 칸 크기는 그대로: 지금 너비·높이를 고정하고 입력칸이 그 안을 채움 (여러 줄은 높이만 늘어날 수 있음)
  td.style.width = td.offsetWidth + "px"; if (!multi) td.style.height = td.offsetHeight + "px";
  const get = () => (k.startsWith("cf.") ? (s.cf || {})[k.slice(3)] : s[k]) || "";
  td.innerHTML = multi ? `<textarea class="dbl-inp dbl-ta" style="min-height:${Math.max(60, td.offsetHeight - 8)}px">${esc(get())}</textarea>` : `<input class="dbl-inp" value="${esc(get())}">`;
  const inp = td.firstChild; inp.focus(); inp.select();
  let done = false;
  const fin = (save) => { if (done) return; done = true; const nv = inp.value.trim(), ov = get();
    if (coll === "funcs" && k === "name" && !nv && window._newFunc === id) { window._newFunc = null; S.funcs = S.funcs.filter((x) => x.id !== id); render(); return; }
    if (coll === "funcs" && window._newFunc === id) window._newFunc = null;
    if (save && nv !== ov) { if (k.startsWith("cf.")) s.cf = Object.assign({}, s.cf, { [k.slice(3)]: nv }); else s[k] = nv; s.updatedAt = new Date().toISOString();
      const n = coll === "wbs" ? wbsCascade(s, k, ov, nv) : 0; commit(); if (n) toast(`하위 ${n}개도 같이 바꿨어`, true); } else render(); };
  inp.onkeydown = (e) => { if (e.key === "Enter" && (!multi || e.ctrlKey)) { e.preventDefault(); fin(true); } if (e.key === "Escape") fin(false); };
  inp.onblur = () => fin(true);
}
function setScreen(id, k, v) { const s = S.screens.find((x) => x.id === id); s[k] = v; commit(); }
// 화면은 메뉴(WBS) 아래에만 있음: 새 화면 = 고른 메뉴 아래 WBS 항목 + 화면, ID는 WBS ID 그대로
function editScreen(...a) { return window.__reactModals.editScreen(...a); }

// ───────────── WBS ─────────────
// ── WBS 번호 트리 (메뉴별 WBS): code "1.2.1" → 상위 "1.2". 상위 항목의 기간·진척은 하위에서 자동 계산 ──
const wbsCodeKey = (c) => String(c || "").split(".").map((n) => String(Number(n) || 0).padStart(4, "0")).join(".");
const wbsParentCode = (c) => String(c || "").split(".").slice(0, -1).join(".");
const funcTC = (f) => S.tcs.find((c) => c.funcId === f.id);
// 화면(WBS) 진척: 단위테스트 Pass 건수 ÷ 배치된 기능 건수 (불가 기능 제외). 메뉴별 WBS는 직접 넣지 않음 (기능이 없으면 0). 예전 수행 단계 작업만 직접 넣은 값
// 화면(WBS) 진척 = 화면 상태: 기획 25 · 개발 50 · 테스트 75 · 완료 100 (예전 수행 단계 작업만 직접 넣은 값)
const SCR_ST = ["기획", "개발", "테스트", "완료"];
const SCR_PCT = { 기획: 25, 개발: 50, 테스트: 75, 완료: 100 };
// WBS 줄에 붙은 업무 = 업무의 관련 WBS(wbsId) 이거나 같은 화면(screenIds). 같은 일을 WBS 와 업무에 따로 적지 않게, 진척·지연은 이 업무를 따라간다
function wbsLinked(w) {
  const sc = w.code ? w.screenIds || [] : [];
  return S.tasks.filter((t) => t.projectId === w.projectId && (t.wbsId === w.id || (sc.length && (t.screenIds || []).some((y) => sc.includes(y)))));
}
// 업무 단계 → 화면 진척 이름: 완료 → 완료, 개발 다음 단계 → 테스트, 개발 → 개발, 그 앞 → 기획
const taskScr = (t) => (t.status === "완료" ? "완료" : flowIdx(t.stage) > flowIdx("개발") ? "테스트" : t.stage === "개발" ? "개발" : "기획");
// WBS 진척 이름: 붙은 업무(결함 제외)가 있으면 그중 가장 덜 된 것 (auto), 없으면 직접 고른 값
function wbsScr(w) {
  const tk = wbsLinked(w).filter((t) => !t.bug);
  if (!tk.length) return { st: w.scrSt || "", auto: false, n: 0 };
  return { st: tk.map(taskScr).sort((a, b) => SCR_ST.indexOf(a) - SCR_ST.indexOf(b))[0], auto: true, n: tk.length };
}
function wbsLeafProg(w) {
  if (!w.code) return { progress: Number(w.progress) || 0, n: 0, auto: false };
  const s = wbsScr(w);
  return { progress: SCR_PCT[s.st] || 0, n: s.n, auto: s.auto };
}
// 업무에 마감이 없으면 붙은 WBS 의 종료일을 마감으로 봄 (지연은 업무 한 곳에서만 잡힘)
function taskDueOf(t) {
  if (t.due) return t.due;
  if (t.bug) return "";
  const sc = t.screenIds || [];
  return S.wbs.filter((w) => w.projectId === t.projectId && w.code && w.end && (t.wbsId === w.id || (w.screenIds || []).some((y) => sc.includes(y)))).map((w) => w.end).sort()[0] || "";
}
function wbsTree(pid) {
  const coded = S.wbs.filter((w) => w.projectId === pid && w.code).sort((a, b) => wbsCodeKey(a.code).localeCompare(wbsCodeKey(b.code)));
  const kids = {};
  coded.forEach((w) => (kids[wbsParentCode(w.code)] = kids[wbsParentCode(w.code)] || []).push(w));
  const roll = new Map();
  const calc = (w) => {
    if (roll.has(w.id)) return roll.get(w.id);
    const ch = kids[w.code] || [];
    let r;
    if (!ch.length) { const lp = wbsLeafProg(w); r = { start: w.start || "", end: w.end || "", progress: lp.progress, n: lp.n, auto: lp.auto, leaf: true }; }
    else {
      const cs = ch.map(calc), ds = cs.flatMap((c) => [c.start, c.end]).filter(Boolean).sort(), byN = cs.some((c) => c.n > 0);
      let wt = 0, sum = 0;
      cs.forEach((c) => { const d = byN ? c.n : c.start && c.end ? calDays(c.start, c.end) + 1 : 1; wt += d; sum += d * c.progress; });
      r = { start: ds[0] || w.start || "", end: ds[ds.length - 1] || w.end || "", progress: wt ? Math.round(sum / wt) : 0, n: cs.reduce((a, c) => a + (c.n || 0), 0), auto: cs.some((c) => c.auto), leaf: false };
    }
    roll.set(w.id, r); return r;
  };
  coded.forEach(calc);
  // 상위 번호가 목록에 없으면(예: 1.1만 있고 1 없음) 맨 위로 취급
  const has = new Set(coded.map((w) => w.code));
  const roots = coded.filter((w) => !has.has(wbsParentCode(w.code)));
  return { coded, kids, roll, roots, level: (w) => w.code.split(".").length };
}
// WBS 고르는 목록: 메뉴는 ■, 아래 단계는 들여쓰기 + └ (단계가 한눈에 보이게)
function wbsSelectOpts(pid) {
  return S.wbs.filter((w) => w.projectId === pid && w.code).sort((a, b) => wbsCodeKey(a.code).localeCompare(wbsCodeKey(b.code))).map((w) => {
    const lv = w.code.split(".").length;
    return [w.id, lv === 1 ? `■ ${w.title}` : `${"　".repeat(lv - 1)}└ ${w.title}`];
  });
}
// ── WBS 단계 옮기기: 번호만 다시 매기고 ID는 그대로, 하위 항목도 같이 ──
function wbsSiblings(pid, parent) { return S.wbs.filter((x) => x.projectId === pid && x.code && wbsParentCode(x.code) === parent).sort((a, b) => wbsCodeKey(a.code).localeCompare(wbsCodeKey(b.code))); }
function wbsNextChild(pid, parent) { const n = wbsSiblings(pid, parent).map((x) => Number(x.code.split(".").pop()) || 0); return (parent ? parent + "." : "") + ((n.length ? Math.max(...n) : 0) + 1); }
function wbsMove(w, newCode) {
  const old = w.code, kids = S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(old + "."));
  kids.forEach((k) => (k.code = newCode + k.code.slice(old.length)));
  w.code = newCode;
}
// 같은 단계에서 뒤 번호들을 하나씩 당겨 빈 번호를 메움
function wbsCloseGap(pid, parent) { wbsSiblings(pid, parent).forEach((x, i) => { const c = (parent ? parent + "." : "") + (i + 1); if (x.code !== c) wbsMove(x, c); }); }
// WBS ID 키: 프로젝트마다 정할 수 있고, 안 정하면 KAN (Jira 기본처럼)
function wbsIdPrefix(pid) { return proj(pid)?.idPrefix || "KAN"; }
// WBS ID는 위치를 따라감: 메뉴 n번째 = KEY-n00, 그 아래는 단계와 상관없이 순서대로 n01, n02 …
// 바뀌면 화면 ID · 요구사항 번호 · 기능 ID도 같이 바꿈
function wbsIdMap(pid) {
  const key = wbsIdPrefix(pid), map = {};
  wbsSiblings(pid, "").forEach((m, mi) => {
    const block = (mi + 1) * 100;
    map[m.id] = `${key}-${block}`;
    let k = 0;
    const walk = (x) => wbsSiblings(pid, x.code).forEach((c) => { k++; map[c.id] = `${key}-${block + k}`; walk(c); });
    walk(m);
  });
  return map;
}
function wbsAutoIds(pid) {
  const map = wbsIdMap(pid);
  const ren = {};   // 옛 ID → 새 ID
  S.wbs.filter((x) => x.projectId === pid && map[x.id]).forEach((x) => { if (x.wid && x.wid !== map[x.id]) ren[x.wid] = map[x.id]; x.wid = map[x.id]; });
  if (!Object.keys(ren).length) return;
  const swap = (code) => { const k = Object.keys(ren).filter((o) => code === o || code.startsWith(o + "-")).sort((a, b) => b.length - a.length)[0]; return k ? ren[k] + code.slice(k.length) : code; };
  S.screens.filter((x) => x.projectId === pid).forEach((x) => (x.code = swap(x.code)));
  S.reqs.filter((x) => x.projectId === pid).forEach((x) => (x.code = swap(x.code)));
  (S.funcs || []).filter((x) => x.projectId === pid).forEach((x) => (x.code = swap(x.code)));
}
// 드래그해서 다른 줄 앞으로: 그 줄과 같은 단계·같은 메뉴로 들어가고 번호는 다시 매김 (ID는 그대로)
function wbsDropBefore(dragId, targetId) {
  const d = S.wbs.find((x) => x.id === dragId), t = S.wbs.find((x) => x.id === targetId);
  if (!d || !t || d === t || !d.code || !t.code || t.code.startsWith(d.code + ".")) return;
  const pid = d.projectId, from = wbsParentCode(d.code), to = wbsParentCode(t.code);
  const dep = (c) => (c ? c.split(".").length : 0), sub = S.wbs.filter((x) => x.projectId === pid && x.code && x.code.startsWith(d.code + "."));
  if (Math.max(dep(d.code), ...sub.map((x) => dep(x.code))) - dep(d.code) + dep(to) + 1 > WBS_MAX_DEPTH) { toast(`WBS는 ${WBS_MAX_DEPTH}단계까지만`); return; }
  const list = wbsSiblings(pid, to).filter((x) => x !== d); list.splice(list.indexOf(t), 0, d);
  list.forEach((x, i) => wbsMove(x, `~${i}`));   // 잠깐 다른 번호로 비켜 두고
  list.forEach((x, i) => wbsMove(x, (to ? to + "." : "") + (i + 1)));
  if (from !== to) wbsCloseGap(pid, from);
  wbsAutoIds(pid); commit(); toast(`${d.code} · ${d.wid}(으)로 옮겼어`);
}
function wbsOutdent(id) {   // 한 단계 위로: 부모의 다음 형제가 됨
  const w = S.wbs.find((x) => x.id === id); if (!w) return;
  const parent = wbsParentCode(w.code); if (!parent) { toast("이미 맨 위 단계야"); return; }
  const gp = wbsParentCode(parent), pidp = w.projectId;
  // 부모 다음 자리에 넣기 위해 뒤 형제 번호를 하나씩 밀어 둠
  const pNo = Number(parent.split(".").pop());
  wbsSiblings(pidp, gp).filter((x) => Number(x.code.split(".").pop()) > pNo).reverse().forEach((x) => wbsMove(x, (gp ? gp + "." : "") + (Number(x.code.split(".").pop()) + 1)));
  wbsMove(w, (gp ? gp + "." : "") + (pNo + 1));
  wbsCloseGap(pidp, parent); wbsAutoIds(pidp); commit(); toast(`${w.code} · ${w.wid}(으)로 올렸어`);
}
function wbsIndent(id) {    // 한 단계 아래로: 바로 위 형제의 마지막 하위가 됨
  const w = S.wbs.find((x) => x.id === id); if (!w) return;
  const parent = wbsParentCode(w.code), sib = wbsSiblings(w.projectId, parent), i = sib.findIndex((x) => x.id === id);
  if (i <= 0) { toast("바로 위에 같은 단계 항목이 없어"); return; }
  const prev = sib[i - 1];
  const depthOf = (x) => x.code.split(".").length, sub = S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + "."));
  const maxDepth = Math.max(depthOf(w), ...sub.map(depthOf)) - depthOf(w) + depthOf(prev) + 1;
  if (maxDepth > WBS_MAX_DEPTH) { toast(`WBS는 ${WBS_MAX_DEPTH}단계까지만`); return; }
  wbsMove(w, wbsNextChild(w.projectId, prev.code));
  wbsCloseGap(w.projectId, parent); wbsAutoIds(w.projectId); commit(); toast(`${w.code} · ${w.wid}(으)로 내렸어`);
}
// 상위에 담당·컬럼 값을 넣으면 아래로 같이: 비어 있거나 상위의 예전 값과 같은 하위만 바꿈 (다른 사람이 따로 정해진 건 그대로)
function wbsCascade(w, k, oldV, newV) {
  if (!w.code || oldV === newV) return 0;
  const get = (x) => (k.startsWith("cf.") ? (x.cf || {})[k.slice(3)] : x[k]) || "";
  let n = 0;
  S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + ".")).forEach((x) => {
    const cur = get(x); if (cur && cur !== (oldV || "")) return;
    if (k.startsWith("cf.")) x.cf = Object.assign({}, x.cf, { [k.slice(3)]: newV }); else x[k] = newV;
    n++;
  });
  return n;
}
// WBS 사용자 컬럼 (프로젝트마다): proj.wbsCols = [{ id, name }], 값은 w.cf[id]
const wbsCols = (pid) => proj(pid)?.wbsCols || [];
// ＋ 누르면 바로 생기고 머리에서 이름 입력. 머리 더블클릭 = 이름 바꾸기, 머리 끌기 = 순서 바꾸기
const WBS_MAX_COLS = 5;
// WBS에 걸린 업무 (업무의 관련 WBS) — 메뉴 줄은 하위까지 모아서
function wbsTasksOf(w) {
  if (!wbsTasksOf._c || wbsTasksOf._c.at !== w.projectId) {
    const byW = {};
    workItems(w.projectId).forEach((it) => { const wid = it.x.wbsId; if (wid) (byW[wid] = byW[wid] || []).push(it); });
    wbsTasksOf._c = { at: w.projectId, byW, T: wbsTree(w.projectId) };
  }
  const { byW, T } = wbsTasksOf._c;
  const all = (x) => [...(byW[x.id] || []), ...(x.code ? (T.kids[x.code] || []).flatMap(all) : [])];
  return all(w);
}
// 시작 ≤ 종료: 어긋나면 저장하지 않고 원래 값으로 (start-end, start-due 짝)
function badPeriod(x, k, v) {
  const endK = "end" in x || k === "end" ? "end" : "due";
  const s0 = k === "start" ? v : x.start, e0 = k === "end" || k === "due" ? v : x[endK];
  if (["start", "end", "due"].includes(k) && s0 && e0 && s0 > e0) { toast("시작일이 종료일보다 늦을 수 없어"); render(); return true; }
  return false;
}
function setWBS(id, k, v) { const w = S.wbs.find((x) => x.id === id); if (badPeriod(w, k, v)) return; w[k] = v; commit(); }
const WBS_MAX_DEPTH = 4;
function editWBS(...a) { return window.__reactModals.editWBS(...a); }
function normDate(s) {
  if (!s) return "";
  let m = String(s).match(/(\d{4})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = String(s).match(/^(\d{2})[-/](\d{1,2})[-/](\d{1,2})(\s|$)/);   // 26-08-20 (점 구분은 WBS 번호와 헷갈려서 제외)
  if (m) return `20${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = String(s).match(/^(\d{1,2})[./-](\d{1,2})$/);
  if (m) return `${new Date().getFullYear()}-${pad(m[1])}-${pad(m[2])}`;
  m = String(s).match(/(\d{1,2})[\/\- ](jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\/\- ](\d{2,4})/i);   // Jira: 15/Oct/26
  if (m) { const mo = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 + 1; const y = m[3].length === 2 ? "20" + m[3] : m[3]; return `${y}-${pad(mo)}-${pad(m[1])}`; }
  return "";
}
// ───────────── 테스트 케이스 (통합 테스트) ─────────────
// stage: "단위" | "통합" (없으면 전체). 단계가 비어 있는 TC는 통합테스트로 본다
function tcStats(pid, stage) {
  const l = S.tcs.filter((c) => c.projectId === pid && (!stage || (c.stage || "통합") === stage)), n = (r) => l.filter((c) => c.result === r).length;
  return { total: l.length, pass: n("Pass"), fail: n("Fail"), block: n("Block"), todo: n("미수행") };
}
function nextTCCode() { S.seq.tc = (S.seq.tc || 0) + 1; return `TC-${String(S.seq.tc).padStart(3, "0")}`; }
function tcResultChanged(c) {
  c.testedAt = c.result === "미수행" ? "" : today(); c.tester = c.tester || me();
  const tk = c.taskId && S.tasks.find((x) => x.id === c.taskId);
  if (c.result !== "미수행") {
    // 같은 날 같은 수행자가 연달아 바꾼 것은 마지막 것만 (잘못 고른 결과 정정)
    const hs = c.history || [], last = hs[hs.length - 1];
    c.history = last && last.at === today() && last.tester === (c.tester || "") && !last.task ? [...hs.slice(0, -1)] : hs;
    c.history = [...c.history, { at: today(), result: c.result, tester: c.tester || "", task: tk?.code || "" }];
  }
  if (!tk) return;
  const testing = tk.status !== "완료" && flowIdx(tk.stage) > flowIdx("개발");
  if (c.result === "Pass") {
    if (!testing) { if (tk.status !== "완료") toast(`${tk.code || tk.title} 아직 개발 중이야 — 테스트 단계로 넘어오면 완료 처리돼`); return; }
    // 테스트 단계 결함을 재테스트해서 Pass → 이 결함에 걸린 TC가 모두 Pass면 완료
    const linked = S.tcs.filter((x) => x.taskId === tk.id);
    if (linked.every((x) => x.result === "Pass")) { tk.status = "완료"; markDone(tk, "진행중"); tk.updatedAt = new Date().toISOString(); logTask(tk, "comment", `재테스트 Pass (${linked.map((x) => x.code).join(", ")})`); toast(`${tk.code || tk.title} 재테스트 Pass — 완료로 바꿨어`); }
    return;
  }
  if (!["Fail", "Block"].includes(c.result)) return;
  if (testing) {   // 테스트 단계에서 다시 실패 → 같은 업무를 개발로 되돌림
    setStage(tk, "개발"); tk.updatedAt = new Date().toISOString(); logTask(tk, "comment", `재테스트 ${c.result} (${c.code})${c.actual ? "\n" + c.actual : ""}`);
    toast(`${tk.code || tk.title} 개발로 되돌림 — 개발에 다시 알려줘`);
  } else if (tk.status === "완료") {
    c.prevTaskIds = [...(c.prevTaskIds || []), c.taskId]; c.taskId = "";   // 끝난 뒤 다시 실패 = 재발
    toast(`끝난 결함 ${tk.code || ""}이 다시 ${c.result} — 결함을 다시 전달해줘`);
  }
}
function editTC(...a) { return window.__reactModals.editTC(...a); }
// Fail TC → 결함 업무(개발 단계) 하나. 담당은 화면의 개발 담당자
function tcDefect(...a) { return window.__reactModals.tcDefect(...a); }
function tcDefectSend(id, v) {
  const c = S.tcs.find((x) => x.id === id), sc = S.screens.find((x) => x.id === c.screenId), at = new Date().toISOString();
  const t = { id: uid("t"), code: nextTaskCode(c.projectId), projectId: c.projectId, title: `[결함] ${c.code} ${c.scenario}`, bug: true, status: "진행중", stage: "", start: today(), due: v.dueDate || addDays(today(), 3),
    owner: v.to || "", screenIds: sc ? [sc.id] : [], log: [], createdAt: at, updatedAt: at,
    memo: `[테스트 케이스] ${c.code}\n[사전 조건] ${c.pre || "-"}\n[절차]\n${c.steps || "-"}\n[예상 결과] ${c.expected || "-"}\n[실제 결과] ${c.actual || "-"}` };
  S.tasks.push(t); setStage(t, "개발"); c.taskId = t.id;
  if (c.history?.length) c.history[c.history.length - 1].task = t.code;
  commit(); toast(`${t.code} 결함 업무 추가 — 개발 단계`);
}

function bindNoteEditor() {
  const ids = ["noteTitle", "noteProj", "noteDate", "noteContent"];
  if (!$("noteContent")) return;
  const list = S.notes.filter((n) => S.ui.pid === "all" ? !proj(n.projectId)?.archived : n.projectId === S.ui.pid).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  const cur = S.notes.find((n) => n.id === S.ui.noteId && list.includes(n)) || list[0];
  ids.forEach((i) => $(i).addEventListener("input", () => {
    const vals = { title: $("noteTitle").value, projectId: $("noteProj").value, date: $("noteDate").value, content: $("noteContent").value };
    clearTimeout(noteTimer); $("noteSaved").textContent = "입력 중…";
    noteFlush = () => {
      noteFlush = null; clearTimeout(noteTimer);
      const n = S.notes.find((x) => x.id === cur.id); if (!n) return;
      Object.assign(n, vals, { updatedAt: new Date().toISOString() }); persist();
      if ($("noteSaved")) $("noteSaved").textContent = "자동 저장됨 " + new Date().toLocaleTimeString("ko-KR");
    };
    noteTimer = setTimeout(() => noteFlush && noteFlush(), 500);
  }));
}
let noteTimer = null, noteFlush = null;
// 회의록 양식: [결정]·[액션]·[리스크] 칸이 들어 있어서 다 쓰고 바로 업무·결정·리스크로 등록할 수 있다
// 메모 = 회의록 양식 하나 (고르는 창 없음). [결정]·[액션]·[리스크] 칸은 '업무·결정·리스크 등록'이 읽음
const NOTE_TEMPLATES = {
  meeting: ["회의", "일시: {date} \n참석: \n\n[논의 내용]\n- \n\n[결정]\n- \n\n[액션]\n- 담당: 내용 (~MM/DD)\n\n[리스크]\n- "],
};
function newNote(...a) { return window.__reactModals.newNote(...a); }
// 회의록 → 업무: [액션]/[Action]/할 일 아래 줄, 또는 "- [ ]"·"TODO" 줄을 후보로 뽑는다.
// "담당: 내용 (~10/20)" 형식이면 담당과 마감일도 채운다.
// 줄 어디에 있든 날짜를 찾는다: 2026-10-20 · 10/20 · 10.20 · 10월 20일 (버전 번호 v1.2는 제외)
function findDate(line) {
  const pats = [/(?:^|[\s(~])(\d{4}[.\-/]\d{1,2}[.\-/]\d{1,2})(?=$|[\s),.까])/, /(?:^|[\s(~])(\d{1,2})\s*월\s*(\d{1,2})\s*일/, /(?:^|[\s(~])(\d{1,2})[./](\d{1,2})(?=$|[\s),까~])/];
  for (const re of pats) {
    const m = line.match(re); if (!m) continue;
    const d = m.length === 2 ? normDate(m[1]) : normDate(`${m[1]}/${m[2]}`);
    if (!d) continue;
    const start = m.index + (m[0].length - m[0].trimStart().length);
    const rest = (line.slice(0, m.index) + " " + line.slice(m.index + m[0].length)).replace(/\(\s*\)|~\s*$|^\s*~|까지/g, " ").replace(/\s{2,}/g, " ").trim();
    const opens = (rest.match(/\(/g) || []).length, closes = (rest.match(/\)/g) || []).length;
    const fixed = closes > opens ? rest.replace(/\s*\)/, "") : opens > closes ? rest.replace(/\(\s*(?!.*\))/, "") : rest;
    return { due: d, rest: fixed.replace(/\s{2,}/g, " ").trim() };
  }
  return { due: "", rest: line };
}
function noteActions(text) {
  const lines = String(text || "").split(/\r?\n/);
  const out = []; let inAct = false;
  lines.forEach((raw) => {
    const l = raw.trim();
    if (/^\[?(액션|액션\s*아이템|action\s*items?|todo|할\s*일|후속\s*조치)\]?\s*:?$/i.test(l)) { inAct = true; return; }
    if (/^\[.+\]$/.test(l) || /^#+\s/.test(l)) { inAct = false; return; }
    if (inAct && l && !/^(?:[-*•·]|\d+[.)]|\[\s?\])/.test(l) && l.length <= 20) { inAct = false; return; }   // '결정사항' 같은 짧은 소제목에서 끝
    if (/MM\/DD/.test(l)) return;   // 양식 자리표시 줄은 건너뜀
    const m = l.match(/^(?:[-*•·]|\d+[.)])\s*(?:\[\s?\]\s*)?(.+)$/);
    const isTodo = /^(?:[-*]\s*)?\[\s?\]\s+/.test(l) || /^todo\s*[:：]/i.test(l);
    if (!(inAct && m) && !isTodo) return;
    let body = (m ? m[1] : l).replace(/^\[\s?\]\s*/, "").replace(/^todo\s*[:：]\s*/i, "").trim();
    if (!body) return;
    let owner = "", due = "";
    const om = body.match(/^([^:：\d\s][^:：]{0,14})\s*[:：]\s*(.+)$/);   // 숫자로 시작하면(14:00) 담당 아님
    if (om) { owner = om[1].trim(); body = om[2].trim(); }
    const fd = findDate(body); due = fd.due; body = fd.rest || body;
    out.push({ title: body, owner, due });
  });
  return out;
}
// 표시가 없는 회의록용: "~하기/필요/요청/확인/검토/회신/예정…"으로 끝나는 줄을 제안 액션으로
function noteSuggestions(text) {
  // 날짜를 먼저 떼고 끝말로 판단. '예정'은 요청·필요·확인·할 것이 같이 있을 때만(일정 공지는 제외), '하자'(결정)는 제외
  const verb = /(하기|주기|보기|필요|요청|확인|검토|회신|전달|작성|준비|공유|정리|해야\s*함?|할\s*것|예정)\s*[.!]?$/;
  return String(text || "").split(/\r?\n/).map((l) => l.trim().replace(/^(?:[-*•·]|\d+[.)])\s*/, "")).filter((l) => l.length >= 6 && l.length <= 90 && !/^\[.*\]$/.test(l))
    .map((l) => { const fd = findDate(l); return { title: fd.rest, owner: "", due: fd.due, suggested: true }; })
    .filter((a) => verb.test(a.title) && (!/예정\s*[.!]?$/.test(a.title) || /(요청|필요|확인|할\s*것)/.test(a.title)));
}
// [결정]/[합의] 아래 줄은 결정, [리스크]/[이슈]/[문제] 아래 줄은 리스크·이슈 후보
function noteSections(text) {
  const out = []; let kind = "";
  String(text || "").split(/\r?\n/).forEach((raw) => {
    const l = raw.trim();
    const hm = l.match(/^\[?\s*(결정\s*사항|결정|합의\s*사항|합의|리스크|위험|이슈|문제)\s*\]?\s*:?$/);
    if (hm) { kind = /결정|합의/.test(hm[1]) ? "결정" : /이슈|문제/.test(hm[1]) ? "이슈" : "리스크"; return; }
    if (/^\[.+\]$/.test(l) || /^#+\s/.test(l)) { kind = ""; return; }
    const m = l.match(/^(?:[-*•·]|\d+[.)])\s*(.+)$/);
    if (kind && m && m[1].trim().length >= 3 && !/MM\/DD/.test(l)) out.push({ title: m[1].trim(), owner: "", due: "", type: kind });
  });
  return out;
}
function noteToTasks(...a) { return window.__reactModals.noteToTasks(...a); }
function delNote(id) { if (!twice("메모를 삭제할까?")) return; S.notes = S.notes.filter((n) => n.id !== id); commit(); toast("메모를 삭제했어", true); }

// ───────────── 프로젝트 / 설정 / 보고 ─────────────
function editProject(...a) { return window.__reactModals.editProject(...a); }
function openSettings(...a) { return window.__reactModals.openSettings(...a); }
function openHelp(...a) { return window.__reactModals.openHelp(...a); }
function toggleTheme() { S.settings.theme = S.settings.theme === "dark" ? "light" : "dark"; persist(); render(); }
// 주간보고: 금주 실적 → 이슈 → 차주 계획 (개조식). wk=0 이번 주, -1 지난 주
// 한 주의 기준 (설정 > 주간보고 기간): 최근 7일, 또는 시작 요일을 정한 7일 (월~일, 수~화 …)
const WEEK_START = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 };
const REPORT_WEEKS = [["rolling", "오늘 기준 최근 7일"], ...Object.entries(WEEK_START).map(([k, d]) => [k, `${"일월화수목금토"[d]}요일 ~ ${"일월화수목금토"[(d + 6) % 7]}요일`])];
// 날짜 t가 든 주의 마지막 날 (최근 7일 기준이면 t 그대로)
// 한 주의 기준은 프로젝트마다 (프로젝트 정보 "주간보고 기준"). 안 정한 프로젝트·전체 보기는 예전 값(settings) → 최근 7일
function weekBasis(pid) { return (pid && pid !== "all" && proj(pid)?.reportWeek) || S.settings.reportWeek || "rolling"; }
function reportWeekEnd(t, pid) { const s = WEEK_START[weekBasis(pid)]; return s == null ? t : addDays(t, ((s + 6) % 7 - parseD(t).getDay() + 7) % 7); }
function buildReport(pids, wk) {
  // 기간: 최근 7일(기본) 또는 월~일. 차주 계획은 오늘(지난 주 보고면 그 주 끝) 다음 날부터 다음 주 끝까지
  let t = addDays(today(), 7 * wk);
  t = reportWeekEnd(t, pids.length === 1 ? pids[0] : null);
  const ws = addDays(t, -6), nx = addDays(t, 7), pFrom = t > today() ? today() : t;
  const inW = (d) => d && d.slice(0, 10) >= ws && d.slice(0, 10) <= t;
  const inN = (d) => d && d > t && d <= nx;
  const body = pids.map((pid) => {
    const p = proj(pid), ds = docStats(pid), ph = currentPhase(pid), L = [];
    const tasks = S.tasks.filter((x) => x.projectId === pid), dev = flowIdx("개발");
    const datas = S.datas.filter((x) => x.projectId === pid), tcs = tcStats(pid);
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
    const apprW = S.docs.filter((d) => d.projectId === pid && inW(d.approvedAt)), reqW = S.docs.filter((d) => d.projectId === pid && inW(d.requestedAt));
    if (ds.total) A.push(`  - 산출물(현재): 승인 ${ds.ok}/${ds.total}${apprW.length ? ` (금주 승인 ${apprW.length})` : ""} · 검토요청 ${ds.req} · 작성중 ${ds.wip}`);
    apprW.forEach((d) => A.push(`    · 승인: ${d.name} ${d.version || ""}`));
    reqW.forEach((d) => A.push(`    · 검토요청: ${d.name} ${d.version || ""}`));
    // 개발: 이번 주 개발로 넘긴 것 · 개발 다음 단계(테스트)로 온 것 · 개발을 거쳐 끝난 것 · 지금 개발 단계 이후에 있는 것
    const devs = tasks.filter((x) => x.devAt), sentW = devs.filter((x) => inW(x.devAt)), doneW = devs.filter((x) => flowIdx(x.stage) > dev && inW(x.stageAt)), verW = devs.filter((x) => x.status === "완료" && inW(x.completedAt));
    const devOpen = tasks.filter((x) => isOpenTask(x) && flowIdx(x.stage) >= dev);
    if (sentW.length || doneW.length || verW.length || devOpen.length) A.push(`  - 개발: 넘김 ${sentW.length} · 개발 완료 ${doneW.length} · 테스트 완료 ${verW.length} · 현재 진행 중 ${devOpen.length}`);
    sentW.forEach((x) => A.push(`    · 개발로: ${x.code ? "[" + x.code + "] " : ""}${x.title}${x.owner ? " → " + x.owner : ""}`));
    if (datas.length) {
      const logW = datas.filter((x) => x.log.some((e) => inW(e.at)));
      A.push(`  - 데이터 협의: 수신 완료 ${datas.filter((x) => x.status === "수신 완료").length}/${datas.length} · 협의 중 ${datas.filter((x) => x.status === "협의 중").length}`);
      logW.forEach((x) => { const e = [...x.log].filter((l) => inW(l.at)).pop(); A.push(`    · ${x.org || "기관"} ${x.name}: ${e.type} — ${(e.text || "").split("\n")[0].slice(0, 50)}`); });
    }
    if (tcs.total) A.push(`  - 테스트: ${tcs.total}건 중 수행 ${tcs.total - tcs.todo} · Pass ${tcs.pass} · Fail ${tcs.fail} · Block ${tcs.block}`);
    // 2. 이슈
    const al = computeAlerts(pid).filter((a) => a.ref[0] !== "risk");
    const rk = S.risks.filter((r) => r.projectId === pid && r.status !== "완료" && (r.type === "리스크" || r.type === "이슈")).sort((a, b) => riskScore(b) - riskScore(a));
    const decW = S.risks.filter((r) => r.projectId === pid && r.type === "결정" && inW(r.raisedAt));
    rk.slice(0, 8).forEach((r) => B.push(`  - [중요도 ${r.level || "중"}] ${r.title}${r.plan ? " → " + r.plan.split("\n")[0].slice(0, 50) : ""}${r.owner ? " / " + r.owner : ""}${r.due ? " (~" + shortD(r.due) + ")" : ""}`));
    decW.forEach((r) => B.push(`  - [결정] ${r.title}`));
    al.slice(0, 8).forEach((a) => B.push(`  - [${a.kind}] ${a.title} — ${a.desc}`));
    // 3. 차주 계획
    const plan = calUniq(calItems(addDays(pFrom, 1), nx, pid, { event: 1, task: 1, data: 1, doc: 1, recur: 1, wbs: 1 }).filter((i) => !i.done));
    const wbsRun = S.wbs.filter((w) => w.projectId === pid && wbsLeafProg(w).progress < 100 && w.start && w.end && w.start <= nx && w.end > t);
    plan.forEach((i) => C.push(`  - ${i.date <= t ? "(이번 주) " : ""}${shortD(i.date)} ${CAL_TAG[i.kind] ? "[" + CAL_TAG[i.kind] + "] " : "[" + (i.sub || "일정") + "] "}${i.title}`));
    wbsRun.filter((w) => !plan.some((i) => i.kind === "wbs" && i.title.endsWith(w.title))).forEach((w) => C.push(`  - [WBS 진행] ${w.title} ${wbsLeafProg(w).progress}% (~${shortD(w.end)})`));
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
function printReport(text, title) {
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
    h1{font-size:19px;border-bottom:1px solid #e5e5e5;padding-bottom:6px;margin:0 0 14px}h2{font-size:15px;margin:18px 0 6px;color:#0a0a0a}
    h3{font-size:13.5px;margin:10px 0 4px}.l2{padding-left:14px;position:relative}.l2:before{content:"-";position:absolute;left:4px}
    .l3{padding-left:30px;color:#737373}@page{margin:16mm}</style></head><body>${body}
    <div style="margin-top:24px;font-size:11px;color:#737373">Planner Desk · ${new Date().toLocaleString("ko-KR")}</div></body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
function openReport(...a) { return window.__reactModals.openReport(...a); }

function setMemo(col, id, v) {
  const o = S[col].find((z) => z.id === id); if (!o) return;
  o.memo = v.trim(); if ("updatedAt" in o) o.updatedAt = new Date().toISOString();
  persist(); render(); toast("메모 저장");
}
function openModal(title, body, buttons = [], wide = false) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = body;
  $("modal").className = "modal" + (wide ? " wide" : "");
  const f = $("modalFoot"); f.innerHTML = "";
  buttons.forEach((b, i) => {
    const isLeft = /\bleft\b/.test(b.cls || "");
    if (!isLeft && i > 0 && /\bleft\b/.test(buttons[i - 1].cls || "")) { const sp = document.createElement("span"); sp.style.flex = "1"; f.appendChild(sp); }
    const el = document.createElement("button"); el.className = "btn " + (b.cls || "").replace(/\bleft\b/, ""); el.textContent = b.l; el.onclick = b.fn === closeModal ? tryCloseModal : b.fn; if (/primary/.test(b.cls || "")) el.title = "Ctrl+Enter"; f.appendChild(el);
  });
  f.style.display = buttons.length ? "flex" : "none";
  $("modalBg").classList.add("open");
  window._modalSnap = null; setTimeout(() => (window._modalSnap = modalSnap()), 60);
}
// 창 안 입력값을 한 줄로: 열 때와 다르면 '고친 게 있다'
function modalSnap() { return [...$("modalBody").querySelectorAll("input, textarea, select")].map((el) => (el.type === "checkbox" ? el.checked : el.value)).join(""); }
// Esc · × · 바깥 클릭 · 취소: 고친 게 있을 때만 물어보고 닫음 (저장은 그대로)
function tryCloseModal() {
  if (!$("modalBg").classList.contains("open")) return;
  if (window._modalSnap != null && modalSnap() !== window._modalSnap && !twice("작성 중인 내용이 있어. 저장하지 않고 닫을까?")) return;
  closeModal();
}
function closeModal() { window.__closeReactModal?.(); quickOpen = false; closeModalInner(); const b = window._modalBack; window._modalBack = null; if (b) setTimeout(b, 0); }
function closeModalInner() { $("modalBg").classList.remove("open"); }

 

// 단축키: Ctrl+S(서버 자동 저장 알림), Ctrl+K(검색), C(추가 창), Ctrl+Z(되돌리기)
document.addEventListener("keydown", (e) => {
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (mod && (e.code === "KeyS" || k === "s")) { e.preventDefault(); saveFile(); }
  if (mod && (e.code === "KeyK" || k === "k")) { e.preventDefault(); $("gq")?.focus(); $("gq")?.select(); }
  if (e.key === "Escape" && $("modalBg")?.classList.contains("open")) tryCloseModal();
  const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
  if (!inField && !mod && !e.altKey && !$("modalBg")?.classList.contains("open") && !window.__reactModalOpen && (e.code === "KeyC" || k === "c" || e.key === "ㅊ")) { e.preventDefault(); quickCreate(); return; }
  if (mod && !e.shiftKey && (e.code === "KeyZ" || k === "z") && !inField) { e.preventDefault(); undo(); }
});

let lastTick = { date: "", n: -1 };
function tick() {
  checkNotify();
  const a = document.activeElement, typing = a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (document.hidden || typing || $("modalBg").classList.contains("open") || window.__reactModalOpen) return;
  const now = { date: today(), n: computeAlerts(null).length };
  if (now.date !== lastTick.date || now.n !== lastTick.n) { lastTick = now; render(); }
}
   // 열어 둔 채로 날짜·경고가 바뀌면 갱신 (입력 중엔 건너뜀)

// 키가 바뀐 프로젝트는 WBS ID와 연결 번호를 새 키로 다시 매김
function reidPending() { const ps = S.projects.filter((p) => p._reid); if (!ps.length) return; ps.forEach((p) => { delete p._reid; wbsAutoIds(p.id); }); persist(); render(); }


// ── 웹판 연결 ──
S = desk.S;
// 데이터를 받은 뒤 한 번: 오프라인판 부팅 때 하던 정리
function boot() { const a = syncEvents(), b = mergeHandoffs(); if (a || b) persist(); syncFuncTCs(); syncCodes(); syncScreens(); reidPending(); lastTick = { date: today(), n: computeAlerts(null).length }; }
let _booted = false;
desk.onRemote((kind) => {
  if (!_booted || kind === "snapshot") { _booted = true; boot(); }
  // 입력 중이거나 창이 열려 있으면 다시 그리지 않음 (닫을 때 그려짐)
  const a = document.activeElement, typing = a && a !== document.body && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
  if (typing || $("modalBg")?.classList.contains("open") || window.__reactModalOpen) return;
  render();
});
setTimeout(() => checkNotify(), 3000);
setInterval(tick, 30 * 60 * 1000);

// HTML 안의 onclick="함수()" 가 찾을 수 있게 전부 window에 연결
const _G = {
  setStage: { get: () => setStage },
  mergeHandoffs: { get: () => mergeHandoffs },
  setTopH: { get: () => setTopH },
  EMBEDDED_DATA: { get: () => EMBEDDED_DATA, set: (v) => { EMBEDDED_DATA = v; } },
  STORE_KEY: { get: () => STORE_KEY },
  ACT_DOCS: { get: () => ACT_DOCS },
  PHASES: { get: () => PHASES },
  SCREEN_ST: { get: () => SCREEN_ST },
  SCREEN_ROW: { get: () => SCREEN_ROW },
  TABS: { get: () => TABS },
  PROJ_COLORS: { get: () => PROJ_COLORS },
  TASK_ST: { get: () => TASK_ST },
  isOpenTask: { get: () => isOpenTask },
  isFutureTask: { get: () => isFutureTask },
  TASK_CLS: { get: () => TASK_CLS },
  EVENT_TYPES: { get: () => EVENT_TYPES },
  DATA_ST: { get: () => DATA_ST },
  DATA_CLS: { get: () => DATA_CLS },
  DATA_METHOD: { get: () => DATA_METHOD },
  DATA_CYCLE: { get: () => DATA_CYCLE },
  DATA_LOG: { get: () => DATA_LOG },
  REQ_ST: { get: () => REQ_ST },
  RISK_ST: { get: () => RISK_ST },
  RISK_LV: { get: () => RISK_LV },
  devImpactBadge: { get: () => devImpactBadge },
  TC_RES: { get: () => TC_RES },
  CAL_KINDS: { get: () => CAL_KINDS },
  calViewKinds: { get: () => calViewKinds },
  CAL_TAG: { get: () => CAL_TAG },
  S: { get: () => S, set: (v) => { S = v; } },
  TYPE_ICON: { get: () => TYPE_ICON },
  typeIcon: { get: () => typeIcon },
  EPIC_COLORS: { get: () => EPIC_COLORS },
  workDone: { get: () => workDone },
  workDoneAt: { get: () => workDoneAt },
  stageIcon: { get: () => stageIcon },
  $: { get: () => $ },
  uid: { get: () => uid },
  esc: { get: () => esc },
  pad: { get: () => pad },
  fmtD: { get: () => fmtD },
  today: { get: () => today },
  parseD: { get: () => parseD },
  addDays: { get: () => addDays },
  calDays: { get: () => calDays },
  HOLIDAYS: { get: () => HOLIDAYS },
  extraHolidays: { get: () => extraHolidays },
  setAccount: { get: () => setAccount },
  myName: { get: () => myName },
  holidayName: { get: () => holidayName },
  isOffDay: { get: () => isOffDay },
  bizDays: { get: () => bizDays },
  wd: { get: () => wd },
  shortD: { get: () => shortD },
  fileName: { get: () => fileName },
  projShortNames: { get: () => projShortNames },
  stamp: { get: () => stamp },
  dday: { get: () => dday },
  toast: { get: () => toast },
  copyText: { get: () => copyText },
  openPath: { get: () => openPath },
  ICO_LINK: { get: () => ICO_LINK },
  ICO_FOLDER: { get: () => ICO_FOLDER },
  download: { get: () => download },
  phase: { get: () => phase },
  phaseColor: { get: () => phaseColor },
  load: { get: () => load },
  lastJson: { get: () => lastJson, set: (v) => { lastJson = v; } },
  undoStack: { get: () => undoStack, set: (v) => { undoStack = v; } },
  lastPushAt: { get: () => lastPushAt, set: (v) => { lastPushAt = v; } },
  lastCount: { get: () => lastCount, set: (v) => { lastCount = v; } },
  suppressUndo: { get: () => suppressUndo, set: (v) => { suppressUndo = v; } },
  snapshot: { get: () => snapshot },
  writeLocal: { get: () => writeLocal },
  undo: { get: () => undo },
  syncFuncTCs: { get: () => syncFuncTCs },
  persist: { get: () => persist },
  commit: { get: () => commit },
  saveFile: { get: () => saveFile },
  toggleSide: { get: () => toggleSide },
  updateSaveDir: { get: () => updateSaveDir },
  importFile: { get: () => importFile },
  importLegacy: { get: () => importLegacy },
  legacyTask: { get: () => legacyTask },
  legacyEvent: { get: () => legacyEvent },
  legacyRecur: { get: () => legacyRecur },
  proj: { get: () => proj },
  projName: { get: () => projName },
  projColor: { get: () => projColor },
  activeProjects: { get: () => activeProjects },
  inScope: { get: () => inScope },
  wbsDocs: { get: () => wbsDocs },
  computeAlerts: { get: () => computeAlerts },
  currentPhase: { get: () => currentPhase },
  docStats: { get: () => docStats },
  render: { get: () => render },
  NAV_SHORT: { get: () => NAV_SHORT },
  NAV_GROUPS: { get: () => NAV_GROUPS },
  NAV_ALERT: { get: () => NAV_ALERT },
  selProject: { get: () => selProject },
  selTab: { get: () => selTab },
  goWork: { get: () => goWork },
  goHome: { get: () => goHome },
  persistUI: { get: () => persistUI },
  weekSummary: { get: () => weekSummary },
  missingDates: { get: () => missingDates },
  QUICK: { get: () => QUICK },
  quickCreate: { get: () => quickCreate },
  quickOpen: { get: () => quickOpen, set: (v) => { quickOpen = v; } },
  NOTIFY_KINDS: { get: () => NOTIFY_KINDS },
  enableNotify: { get: () => enableNotify },
  notifiedLog: { get: () => notifiedLog },
  pendingNotifications: { get: () => pendingNotifications },
  checkNotify: { get: () => checkNotify },
  gSearchItems: { get: () => gSearchItems },
  TL_KIND: { get: () => TL_KIND },
  TL_ZOOM: { get: () => TL_ZOOM },
  TL_COL: { get: () => TL_COL },
  tlPeriod: { get: () => tlPeriod },
  tlYearSpan: { get: () => tlYearSpan },
  tlFold: { get: () => tlFold },
  tlPids: { get: () => tlPids },
  tlFitPx: { get: () => tlFitPx },
  tlRange: { get: () => tlRange },
  tlRows: { get: () => tlRows },
  tlShift: { get: () => tlShift },
  tlDel: { get: () => tlDel },
  calItems: { get: () => calItems },
  projSet: { get: () => projSet },
  calProjSet: { get: () => calProjSet },
  ICO_PREV: { get: () => ICO_PREV },
  ICO_NEXT: { get: () => ICO_NEXT },
  calMove: { get: () => calMove },
  calPick: { get: () => calPick },
  CAL_SRC: { get: () => CAL_SRC },
  calDrag: { get: () => calDrag },
  calDrop: { get: () => calDrop },
  calToIssue: { get: () => calToIssue },
  editEvent: { get: () => editEvent },
  setData: { get: () => setData },
  dataFields: { get: () => dataFields },
  editData: { get: () => editData },
  openData: { get: () => openData },
  FLOW_FIXED: { get: () => FLOW_FIXED },
  FLOW_DEFAULT: { get: () => FLOW_DEFAULT },
  flowSteps: { get: () => flowSteps },
  flowIdx: { get: () => flowIdx },
  flowLast: { get: () => flowLast },
  flowAdvance: { get: () => flowAdvance },
  flowNextName: { get: () => flowNextName },
  dataOfTask: { get: () => dataOfTask },
  flowNext: { get: () => flowNext },
  reqToDev: { get: () => reqToDev },
  workAddIssue: { get: () => workAddIssue },
  dataToPlan: { get: () => dataToPlan },
  dataWait: { get: () => dataWait },
  workItems: { get: () => workItems },
  flowMove: { get: () => flowMove },
  flowDropBefore: { get: () => flowDropBefore },
  boardSort: { get: () => boardSort },
  markDone: { get: () => markDone },
  logTask: { get: () => logTask },
  setTask: { get: () => setTask },
  editTask: { get: () => editTask },
  ICO_EDIT: { get: () => ICO_EDIT },
  ICO_DEL: { get: () => ICO_DEL },
  recurLabel: { get: () => recurLabel },
  recurStep: { get: () => recurStep },
  recurFirst: { get: () => recurFirst },
  recurDates: { get: () => recurDates },
  recurNext: { get: () => recurNext },
  editRecur: { get: () => editRecur },
  nextTaskCode: { get: () => nextTaskCode },
  syncScreens: { get: () => syncScreens },
  syncCodes: { get: () => syncCodes },
  me: { get: () => me },
  setDocDate: { get: () => setDocDate },
  setDocStatus: { get: () => setDocStatus },
  editDoc: { get: () => editDoc },
  riskScore: { get: () => riskScore },
  riskLevel: { get: () => riskLevel },
  nextRiskCode: { get: () => nextRiskCode },
  setRisk: { get: () => setRisk },
  editRisk: { get: () => editRisk },
  riskTask: { get: () => riskTask },
  riskTaskState: { get: () => riskTaskState },
  riskToTask: { get: () => riskToTask },
  riskTaskDone: { get: () => riskTaskDone },
  reqTrace: { get: () => reqTrace },
  reqTasks: { get: () => reqTasks },
  reqScreens: { get: () => reqScreens },
  setReq: { get: () => setReq },
  editReq: { get: () => editReq },
  exportReqCsv: { get: () => exportReqCsv },
  rowClick: { get: () => rowClick },
  dblEdit: { get: () => dblEdit },
  setScreen: { get: () => setScreen },
  editScreen: { get: () => editScreen },
  wbsCodeKey: { get: () => wbsCodeKey },
  wbsParentCode: { get: () => wbsParentCode },
  funcTC: { get: () => funcTC },
  SCR_ST: { get: () => SCR_ST },
  SCR_PCT: { get: () => SCR_PCT },
  wbsLeafProg: { get: () => wbsLeafProg },
  wbsLinked: { get: () => wbsLinked },
  wbsScr: { get: () => wbsScr },
  wbsTree: { get: () => wbsTree },
  wbsSelectOpts: { get: () => wbsSelectOpts },
  wbsSiblings: { get: () => wbsSiblings },
  wbsNextChild: { get: () => wbsNextChild },
  wbsMove: { get: () => wbsMove },
  wbsCloseGap: { get: () => wbsCloseGap },
  wbsIdPrefix: { get: () => wbsIdPrefix },
  wbsIdMap: { get: () => wbsIdMap },
  wbsAutoIds: { get: () => wbsAutoIds },
  wbsDropBefore: { get: () => wbsDropBefore },
  wbsOutdent: { get: () => wbsOutdent },
  wbsIndent: { get: () => wbsIndent },
  wbsCascade: { get: () => wbsCascade },
  wbsCols: { get: () => wbsCols },
  WBS_MAX_COLS: { get: () => WBS_MAX_COLS },
  wbsTasksOf: { get: () => wbsTasksOf },
  badPeriod: { get: () => badPeriod },
  setWBS: { get: () => setWBS },
  WBS_MAX_DEPTH: { get: () => WBS_MAX_DEPTH },
  editWBS: { get: () => editWBS },
  normDate: { get: () => normDate },
  tcStats: { get: () => tcStats },
  nextTCCode: { get: () => nextTCCode },
  tcResultChanged: { get: () => tcResultChanged },
  editTC: { get: () => editTC },
  tcDefect: { get: () => tcDefect },
  tcDefectSend: { get: () => tcDefectSend },
  bindNoteEditor: { get: () => bindNoteEditor },
  noteTimer: { get: () => noteTimer, set: (v) => { noteTimer = v; } },
  noteFlush: { get: () => noteFlush, set: (v) => { noteFlush = v; } },
  NOTE_TEMPLATES: { get: () => NOTE_TEMPLATES },
  newNote: { get: () => newNote },
  findDate: { get: () => findDate },
  noteActions: { get: () => noteActions },
  noteSuggestions: { get: () => noteSuggestions },
  noteSections: { get: () => noteSections },
  noteToTasks: { get: () => noteToTasks },
  delNote: { get: () => delNote },
  editProject: { get: () => editProject },
  openSettings: { get: () => openSettings },
  openHelp: { get: () => openHelp },
  toggleTheme: { get: () => toggleTheme },
  buildReport: { get: () => buildReport },
  printReport: { get: () => printReport },
  openReport: { get: () => openReport },
  setMemo: { get: () => setMemo },
  openModal: { get: () => openModal },
  modalSnap: { get: () => modalSnap },
  tryCloseModal: { get: () => tryCloseModal },
  closeModal: { get: () => closeModal },
  closeModalInner: { get: () => closeModalInner },
  lastTick: { get: () => lastTick, set: (v) => { lastTick = v; } },
  tick: { get: () => tick },
  reidPending: { get: () => reidPending },
};
for (const k in _G) Object.defineProperty(window, k, { ..._G[k], configurable: true });

export { setAccount, myName, flowNextTip, calUniq, reportWeekEnd, weekBasis, REPORT_WEEKS, setTopH, EMBEDDED_DATA, STORE_KEY, ACT_DOCS, PHASES, SCREEN_ST, SCREEN_ROW, TABS, PROJ_COLORS, TASK_ST, isOpenTask, isFutureTask, TASK_CLS, EVENT_TYPES, DATA_ST, DATA_CLS, DATA_METHOD, DATA_CYCLE, DATA_LOG, REQ_ST, RISK_ST, RISK_LV, devImpactBadge, TC_RES, CAL_KINDS, calViewKinds, CAL_TAG, S, TYPE_ICON, typeIcon, EPIC_COLORS, workDone, workDoneAt, stageIcon, $, uid, esc, pad, fmtD, today, parseD, addDays, calDays, HOLIDAYS, extraHolidays, holidayName, isOffDay, bizDays, wd, shortD, fileName, projShortNames, stamp, dday, toast, copyText, openPath, ICO_LINK, ICO_FOLDER, download, phase, phaseColor, load, lastJson, undoStack, lastPushAt, lastCount, suppressUndo, snapshot, writeLocal, undo, syncFuncTCs, persist, commit, saveFile, toggleSide, updateSaveDir, importFile, importLegacy, legacyTask, legacyEvent, legacyRecur, proj, projName, projColor, activeProjects, inScope, wbsDocs, computeAlerts, currentPhase, docStats, render, NAV_SHORT, NAV_GROUPS, NAV_ALERT, selProject, selTab, goWork, goHome, persistUI, weekSummary, missingDates, QUICK, quickCreate, quickOpen, NOTIFY_KINDS, enableNotify, notifiedLog, pendingNotifications, checkNotify, gSearchItems, TL_KIND, TL_ZOOM, TL_COL, tlPeriod, tlYearSpan, tlFold, tlPids, tlFitPx, tlRange, tlRows, tlShift, tlDel, calItems, projSet, calProjSet, ICO_PREV, ICO_NEXT, calMove, calPick, CAL_SRC, calDrag, calDrop, calToIssue, editEvent, setData, dataFields, editData, openData, FLOW_FIXED, FLOW_DEFAULT, flowSteps, flowIdx, flowLast, flowAdvance, flowNextName, dataOfTask, flowNext, reqToDev, workAddIssue, dataToPlan, dataWait, workItems, flowMove, flowDropBefore, boardSort, markDone, logTask, setTask, editTask, ICO_EDIT, ICO_DEL, recurLabel, recurStep, recurFirst, recurDates, recurNext, editRecur, nextTaskCode, syncScreens, syncCodes, me, setDocDate, setDocStatus, editDoc, riskScore, riskLevel, nextRiskCode, setRisk, editRisk, riskTask, riskTaskState, riskToTask, riskTaskDone, reqTrace, reqTasks, reqScreens, setReq, editReq, exportReqCsv, rowClick, dblEdit, setScreen, editScreen, wbsCodeKey, wbsParentCode, funcTC, SCR_ST, SCR_PCT, wbsLeafProg, wbsLinked, wbsScr, taskDueOf, wbsTree, wbsSelectOpts, wbsSiblings, wbsNextChild, wbsMove, wbsCloseGap, wbsIdPrefix, wbsIdMap, wbsAutoIds, wbsDropBefore, wbsOutdent, wbsIndent, wbsCascade, wbsCols, WBS_MAX_COLS, wbsTasksOf, badPeriod, setWBS, WBS_MAX_DEPTH, editWBS, normDate, tcStats, nextTCCode, tcResultChanged, editTC, tcDefect, tcDefectSend, bindNoteEditor, noteTimer, noteFlush, NOTE_TEMPLATES, newNote, findDate, noteActions, noteSuggestions, noteSections, noteToTasks, delNote, editProject, openSettings, openHelp, toggleTheme, buildReport, printReport, openReport, setMemo, openModal, modalSnap, tryCloseModal, closeModal, closeModalInner, lastTick, tick, reidPending, boot, setStage, mergeHandoffs };
