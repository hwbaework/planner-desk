/* eslint-disable */
// 자동 생성: node tools/make-engine.cjs  (원본 offline/index.html, 직접 고쳐도 됨 — 다시 생성하면 덮어씀)
// 오프라인판 화면 코드. React로 옮긴 화면은 src/views/ 에 있고, 나머지는 여기 함수가 HTML을 그린다.
import * as desk from "../lib/store.js";

// 왼쪽 메뉴바는 상단바 바로 아래에 붙어 따라옴: 상단바 높이(줄바꿈되면 달라짐)를 CSS로 넘김
const setTopH = () => document.documentElement.style.setProperty("--top-h", document.querySelector(".top").getBoundingClientRect().height + "px");
  
// 날짜 칸은 아이콘이 아니라 칸 어디를 눌러도 달력이 뜸
document.addEventListener("click", (e) => { const d = e.target.closest?.('input[type="date"]'); if (d && !d.disabled && !d.readOnly) try { d.showPicker(); } catch (_) {} });
// ─────────────────────────────────────────────────────────────
//  Planner Desk — 단일 HTML. 데이터는 브라우저(localStorage)에 자동 저장되고,
//  [저장]을 누르면 현재 데이터를 내장한 HTML 파일로 저장된다.
// ─────────────────────────────────────────────────────────────
var EMBEDDED_DATA = null; /*EMBEDDED_DATA_PLACEHOLDER*/
const PRISTINE = "<!DOCTYPE html>\n" + document.documentElement.outerHTML;
const EMBED_RE = new RegExp("var EMBEDDED_DATA = [\\s\\S]*?/\\*EMBEDDED_DATA" + "_PLACEHOLDER\\*/");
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
// 산출물 상태: 미착수 · 작성중 · 검토중 · 완료 + 예외로 해당없음 (목록에는 남기고 기본은 숨김)
const DOC_ST = ["미착수", "작성중", "검토중", "완료", "해당없음"];
const DOC_CLS = { "미착수": "gray", "작성중": "blue", "검토중": "violet", "완료": "green", "해당없음": "muted" };
const DOC_OLD = { "검토요청": "검토중", "승인": "완료", "보류": "작성중", "필요시 제출": "미착수" };
// 기준 흐름: 협의(데이터) → 기획 → 개발중 → 테스트 → 완료. 예전 값(sent·ack)은 개발중으로 보임
const HO_ST = [["plan", "기획"], ["sent", "개발중"], ["ack", "개발중"], ["dev", "개발중"], ["done", "테스트"], ["verified", "완료"], ["hold", "보류"]];
const HO_CLS = { plan: "gray", sent: "violet", ack: "blue", dev: "blue", done: "amber", verified: "green", hold: "muted" };
const EV_TYPES = [
  ["planned", "기획 완료"], ["confirm", "컨펌"],
  ["sent", "개발로 전달"], ["ack", "개발 착수"], ["question", "질의 받음"], ["answer", "답변함"],
  ["progress", "진행 공유"], ["done", "개발 완료 → 테스트"], ["reject", "반려/재작업"], ["verified", "테스트 완료"],
  ["nudge", "독촉/리마인드"], ["note", "메모"],
];
const EV_TO_ST = { ack: "ack", progress: "dev", done: "done", reject: "dev", verified: "verified" };
const RESP_EV = ["ack", "question", "progress", "done"];   // 개발자 쪽에서 온 노티
const MINE_EV = ["planned", "confirm", "sent", "answer", "nudge", "verified", "reject"];
const SCREEN_ST = ["작성중", "검토중", "확정", "변경중"];
const SCREEN_ROW = { 작성중: "sc-draft", 검토중: "sc-review", 확정: "sc-done", 변경중: "sc-change" };
const SCREEN_CLS = { "작성중": "blue", "검토중": "violet", "확정": "green", "변경중": "amber" };
const TABS = [["dash", "대시보드"], ["board", "보드"], ["cal", "캘린더"], ["timeline", "타임라인 (WBS)"], ["tasks", "업무"], ["data", "데이터 협의"], ["ho", "개발 전달·노티"], ["docs", "산출물"], ["reqs", "요구사항"], ["risks", "이슈·리스크"], ["screens", "화면설계서"], ["wbs", "WBS"], ["funcs", "기능정의서"], ["tc", "테스트 케이스"], ["notes", "메모·회의록"]];
const PROJ_COLORS = ["#2563eb", "#d9473f", "#18864b", "#d47414", "#6d4fd8", "#0e8a9a", "#b5487a", "#5b6474"];
// 참고: 내 업무는 아니지만 알고 있어야 하는 것 (할 일 개수·마감 경고에서 빠짐)
const TASK_ST = ["진행중", "대기", "완료"];   // 대기 = 회신·자료 기다리는 중. 시작 전은 시작일로 '예정' 표시
const isOpenTask = (x) => x.status !== "완료";
const isFutureTask = (x) => x.status !== "완료" && x.start && x.start > today();
// 업무를 어떻게 받았는지 (근거)
const TASK_VIA = [["", "-"], ["메일", "메일"], ["구두", "구두"], ["전화", "전화"], ["회의", "회의"], ["메신저", "메신저"], ["공문", "공문"], ["기타", "기타"]];
function taskViaHtml(x) {
  if (!x.via && !x.link) return "";
  const isUrl = /^https?:\/\//i.test(x.link || "");
  const ln = x.link ? (isUrl ? `<a href="${esc(x.link)}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="${esc(x.link)}">링크</a>` : `<span class="link" onclick="event.stopPropagation();copyText(${esc(JSON.stringify(x.link))},'복사됨')" title="${esc(x.link)}">링크 복사</span>`) : "";
  return ` <span class="chip-ref">${esc(x.via || "출처")}${ln ? " · " + ln : ""}</span>`;
}
const TASK_CLS = { "진행중": "blue", "대기": "amber", "완료": "green" };
const PRI = [["high", "높음"], ["mid", "보통"], ["low", "낮음"]];
const EVENT_TYPES = ["회의", "출장", "시연", "보고", "교육", "휴가", "기타"];
const DATA_ST = ["협의 전", "협의 중", "합의", "수신 중", "수신 완료", "보류"];
const DATA_CLS = { "협의 전": "gray", "협의 중": "violet", "합의": "blue", "수신 중": "amber", "수신 완료": "green", "보류": "muted" };
const DATA_METHOD = ["API", "파일(엑셀/CSV)", "DB 연계", "RTU/계측기", "수기 입력", "미정"];
const DATA_CYCLE = ["실시간", "15분", "1시간", "일", "주", "월", "1회", "미정"];
const DATA_LOG = ["회의", "메일", "전화", "공문", "수신", "기타"];
const REQ_ST = ["접수", "검토중", "확정", "보류", "제외"];
const RISK_TYPE = ["리스크", "이슈", "결정", "가정"];
const RISK_ST = ["오픈", "진행", "완료"];   // 업무로 넘기면 진행, 연결 업무가 끝나면 완료
const DEV_IMPACT = ["영향 없음", "조건부", "개발 불가"];
const RISK_LV = ["상", "중", "하"];   // 이슈 중요도 (개발 가능 여부 등은 대응 방안 메모에)
const devImpactBadge = () => "";
const LVL = [["H", "높음"], ["M", "보통"], ["L", "낮음"]];
const LVL_N = { H: 3, M: 2, L: 1 };
const REQ_CLS = { "접수": "gray", "검토중": "violet", "확정": "green", "보류": "amber", "제외": "muted" };
const REQ_KIND = ["기능", "비기능", "데이터", "인터페이스", "보안", "기타"];
const TC_RES = ["미수행", "Pass", "Fail", "Block"];
const TC_CLS = { "미수행": "gray", "Pass": "green", "Fail": "red", "Block": "amber" };
// 화면 목록에서 기본 TC를 만들 때 쓰는 기획자용 표준 시나리오
const TC_TEMPLATES = [
  ["화면 진입 및 기본 표시", "메뉴 경로로 화면 진입 → 초기 데이터·레이아웃 확인", "화면설계서와 같은 항목·문구·버튼이 표시된다"],
  ["필수값·입력 검증", "필수 항목을 비우거나 잘못된 형식으로 입력 후 처리", "안내 문구가 표시되고 처리되지 않는다"],
  ["정상 처리", "올바른 값 입력 후 저장/조회/처리 실행", "처리 완료 안내 후 결과가 목록·상세에 반영된다"],
  ["권한·예외 상황", "권한 없는 사용자 접근, 데이터 없음, 네트워크 오류 상황 확인", "권한 안내 또는 빈 상태·오류 안내가 표시된다"],
];
const CAL_KINDS = [["task", "일정·업무"], ["recur", "정기 업무"], ["doc", "산출물"]];
// 캘린더 화면: 일정 · 업무(개발로 넘어간 업무 포함) · 정기 업무 · 산출물
const calViewKinds = () => { const k = S.ui.calKinds || {}; return { event: k.task, task: k.task, ho: k.task, recur: k.recur, doc: k.doc, data: 0, wbs: 0 }; };
const CAL_TAG = { event: "", task: "업무", data: "데이터", ho: "완료예정", doc: "산출물", recur: "정기", wbs: "WBS" };

let S;                 // 전체 상태
let fileHandle = null; // 저장 위치(File System Access API)
let fileTimer = null, lastFileSave = null, dirty = false;
let modalOnClose = null;

// ───────────── utils ─────────────
// Jira 이슈 유형처럼 색 사각 아이콘으로 항목 종류를 구분한다.
// 종류 아이콘: 색 네모 안에 Lucide 아이콘(shadcn/ui 기본 아이콘, ISC) 하나. 색은 간트 막대(gantt.css)와 같음
//  [색, 이름, Lucide 24px 모양]
const TYPE_ICON = {
  task: ["#3b82f6", "업무", '<path d="M20 6 9 17l-5-5"/>'],
  ho: ["#10b981", "개발 전달", '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'],
  bug: ["#ef4444", "결함", '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'],
  doc: ["#8b5cf6", "산출물", '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/>'],
  data: ["#06b6d4", "데이터", '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>'],
  tc: ["#f97316", "테스트", '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>'],
  event: ["#64748b", "일정", '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>'],
  recur: ["#64748b", "정기 업무", '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>'],
  gen: ["#94a3b8", "일반 업무", '<circle cx="12" cy="12" r="4"/>'],
  done: ["#10b981", "완료", '<path d="M20 6 9 17l-5-5"/>'],
  wbs: ["#6366f1", "WBS", '<path d="M21 12h-8"/><path d="M21 6H8"/><path d="M21 18h-8"/><path d="M3 6v4c0 1.1.9 2 2 2h3"/><path d="M3 10v6c0 1.1.9 2 2 2h3"/>'],
  proj: ["#6366f1", "프로젝트", '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>'],
};
function typeIcon(kind) {
  const t = TYPE_ICON[kind]; if (!t) return "";
  return `<svg class="ti" viewBox="0 0 16 16" aria-label="${t[1]}"><title>${t[1]}</title><rect width="16" height="16" rx="4" fill="${t[0]}"/><svg x="3" y="3" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${t[2]}</svg></svg>`;
}
const EPIC_COLORS = [["#5e4db2", "#f3f0ff"], ["#0055cc", "#e9f2ff"], ["#216e4e", "#dcfff1"], ["#206a83", "#e7f9ff"], ["#a54800", "#fff3eb"], ["#943d73", "#ffecf8"]];
function epicTag(name) {
  if (!name) return "";
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [fg, bg] = EPIC_COLORS[h % EPIC_COLORS.length];
  return `<span class="epic-lz" style="color:${fg};background:${bg};border-color:${fg}33">${esc(name)}</span>`;
}
function epicsOf(pid) { return [...new Set(S.tasks.filter((x) => (!pid || x.projectId === pid) && x.epic).map((x) => x.epic))].sort((a, b) => a.localeCompare(b, "ko")); }
// 끝난 일 (보류는 아님): 단계와 상관없이 보드에서는 완료 칸
const workDone = (w) => (w.kind === "task" && w.x.status === "완료") || (w.kind === "ho" && w.x.status === "verified") || (w.kind === "data" && w.x.status === "수신 완료");
const workDoneAt = (w) => (w.kind === "ho" ? (w.x.events || []).map((e) => e.ts || e.at || "").sort().pop() || "" : w.x.completedAt || w.x.updatedAt || w.x.createdAt || "");
// 업무 아이콘 = 지금 단계 (처음 만든 종류와 상관없이): 일반 업무 · 협의 · 기획 · 개발 · 그 사이(테스트 등) · 완료, 결함은 빨강
function stageIcon(w) {
  if (w.kind === "ho" && hoKind(w.x) === "bug") return "bug";
  if (w.kind === "risk") return "bug";
  if (workDone(w)) return "done";   // 보류는 완료가 아님 → 지금 단계 아이콘
  if (w.flow < 0) return "gen";
  const st = flowSteps(), name = st[w.flow];
  if (name === "완료") return "done";
  return { 협의: "data", 기획: "doc", 개발: "ho" }[name] || "tc";
}
function hoKind(h) { return /^\[결함\]/.test(h.title || "") ? "bug" : "ho"; }
function priIcon(p) {
  const d = { high: ["#e2483d", "높음", "M3 10.5l5-4.5 5 4.5"], mid: ["#f18d13", "보통", "M3 6.5h10M3 10h10"], low: ["#1d7afc", "낮음", "M3 6l5 4.5 5-4.5"] }[p];
  if (!d) return "";
  return `<svg class="ti" viewBox="0 0 16 16" aria-label="우선순위 ${d[1]}"><title>우선순위 ${d[1]}</title><path d="${d[2]}" stroke="${d[0]}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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
const ICO_LINK = `<svg class="ico" viewBox="0 0 24 24" style="width:14px;height:14px;margin:0"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>`;
const ICO_FOLDER = `<svg class="ico" viewBox="0 0 24 24" style="width:14px;height:14px;margin:0"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`;
function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type: type + ";charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function badge(text, cls) { return `<span class="badge b-${cls}">${esc(text)}</span>`; }
function phase(id) { return PHASES.find((p) => p.id === id); }
function phaseColor(id) { return phase(id)?.color || "#8b93a1"; }

// ───────────── state ─────────────
function emptyState() {
  return {
    v: 1, updatedAt: null,
    settings: { me: "", sign: "", ackDays: 2, approvalDays: 3, quietDays: 5, verifyDays: 2, theme: "light", hoPrefix: "HO", fontScale: "1" },
    ui: { tab: "dash", pid: "all", hoFilter: "open", noteId: null, taskFilter: "open", calMonth: "", calSel: "", calKinds: { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 0 }, dataFilter: "open", dataOrg: "", board: "ho", boardGroup: "none", boardQ: "", tlZoom: "day", tlAnchor: "", tlHideDone: 1, tlMissing: 1, tlKinds: { wbs: 1, task: 1, ho: 1, data: 1, doc: 1 } },
    seq: { ho: 0, tc: 0, req: 0, risk: 0 },
    projects: [], tasks: [], events: [], recurring: [], datas: [], tcs: [], reqs: [], risks: [], docs: [], handoffs: [], screens: [], wbs: [], funcs: [], notes: [],
  };
}
function normalize(d) {
  const e = emptyState();
  const s = Object.assign(e, d || {});
  s.settings = Object.assign(emptyState().settings, d?.settings || {});
  delete s.settings.mail; delete s.mails;
  s.ui = Object.assign(emptyState().ui, d?.ui || {});
  s.seq = Object.assign({ ho: 0, tc: 0, req: 0, risk: 0 }, d?.seq || {});
  ["projects", "tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs", "notes"].forEach((k) => { if (!Array.isArray(s[k])) s[k] = []; });
  s.datas.forEach((x) => { x.log = x.log || []; });
  s.screens.forEach((x) => { x.history = x.history || []; if (x.hoId && x.lastSentVer === undefined) x.lastSentVer = x.version || ""; });
  ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "notes"].forEach((k) => s[k].forEach((x) => { if (x.createdAt === undefined) x.createdAt = ""; }));
  s.ui.calKinds = Object.assign(emptyState().ui.calKinds, d?.ui?.calKinds || {});
  s.ui.tlKinds = Object.assign(emptyState().ui.tlKinds, d?.ui?.tlKinds || {});
  s.projects.forEach((p, i) => { if (!p.color) p.color = PROJ_COLORS[i % PROJ_COLORS.length]; if (p.idPrefix === "IEM") { p.idPrefix = "KAN"; p._reid = 1; } });
  s.handoffs.forEach((h) => { h.events = h.events || []; h.docIds = h.docIds || []; h.screenIds = h.screenIds || []; });
  s.screens.forEach((x) => { if (/^https?:\/\//i.test(x.path || "") && !x.url) { x.url = x.path; x.path = ""; } });
  // 데이터 협의는 업무(구분 '데이터')로 합침: 칸은 그대로, 진행 기록은 업무 기록으로
  if ((s.datas || []).length) {
    const ST = { "수신 완료": "완료", "보류": "대기" };
    s.datas.forEach((d) => {
      const fields = { kind: "data", org: d.org || "", contact: d.contact || "", method: d.method || "", cycle: d.cycle || "", dueDate: d.dueDate || "", lastReceivedAt: d.lastReceivedAt || "", usage: d.usage || "", spec: d.spec || "", reqId: d.reqId || "" };
      const logs = (d.log || []).map((e) => ({ id: e.id || uid("l"), at: e.at, ts: e.ts || "", type: "comment", text: `[${e.type || "기록"}] ${e.text || ""}`.trim() }));
      const memo = [d.memo, d.spec ? "데이터 명세: " + d.spec : "", d.usage ? "활용처: " + d.usage : ""].filter(Boolean).join("\n");
      let t = d.taskId && s.tasks.find((x) => x.id === d.taskId);
      if (t) { Object.assign(t, fields); t.log = [...logs, ...(t.log || [])]; }
      else s.tasks.push(Object.assign({ id: uid("t"), projectId: d.projectId, title: d.name, status: ST[d.status] || "진행중", priority: "mid", stage: "협의", start: d.requestedAt || "", due: "", owner: "", via: "", memo,
        log: [...logs, { id: uid("l"), at: today(), ts: new Date().toISOString(), type: "comment", text: `데이터 협의에서 옮김 (상태: ${d.status || "-"})` }], createdAt: d.createdAt || new Date().toISOString() }, fields));
    });
    s.datas = [];
  }
  s.tasks.forEach((t) => {
    if (t.kind !== "data") return;
    delete t.kind;   // 데이터 협의 구분 없앰: 협의 단계의 일반 업무로
    const L = [["org", "제공 기관"], ["contact", "기관 담당자"], ["method", "제공 방식"], ["cycle", "수집 주기"], ["dueDate", "수신 예정일"], ["lastReceivedAt", "최근 수신일"]];
    const lines = L.filter(([k]) => t[k] && t[k] !== "미정").map(([k, l]) => `${l}: ${t[k]}`);
    if (lines.length && !(t.memo || "").includes(lines[0])) t.memo = lines.join("\n") + (t.memo ? "\n" + t.memo : "");
    L.forEach(([k]) => delete t[k]); delete t.usage; delete t.spec;
  });
  (s.risks || []).forEach((r) => {
    if (!r.level) r.level = { H: "상", M: "중", L: "하" }[r.impact] || "중";
    if (r.devImpact && r.devImpact !== "영향 없음" && !(r.plan || "").startsWith(`[${r.devImpact}]`)) r.plan = `[${r.devImpact}] ` + (r.plan || "");
    delete r.devImpact; delete r.impact; delete r.prob; r.type = "이슈";
  });
  (s.risks || []).forEach((r) => { if (r.status === "대응중" || r.status === "모니터링") r.status = "진행"; else if (r.status === "종료") r.status = "완료"; });   // 이슈 상태: 오픈·진행·완료
  s.tasks.forEach((t) => {   // 업무 상태: 진행중·대기·완료 (예정 → 진행중, 참고 → 완료)
    if (t.status === "예정") t.status = "진행중";
    else if (t.status === "참고") { t.status = "완료"; t.completedAt = t.completedAt || ""; (t.log = t.log || []).push({ id: uid("l"), at: today(), ts: new Date().toISOString(), type: "status", text: "참고 → 완료 (상태 정리)" }); }
  });
  // 요구사항은 업무로 합침 (구분 '요구사항'): 상태 → 단계, 출처 → 링크, 접수일 → 시작일, 상세 → 메모
  if ((s.reqs || []).length) {
    s.reqs.forEach((r) => {
      const tid = "t" + r.id; if (s.tasks.some((t) => t.id === tid)) return;
      const h = (s.handoffs || []).find((x) => (x.reqIds || []).includes(r.id));
      const t = { id: tid, kind: "req", projectId: r.projectId, title: r.title, priority: r.priority || "mid",
        status: r.status === "보류" ? "대기" : r.status === "제외" ? "완료" : "진행중", stage: r.status === "확정" ? "기획" : "협의",
        wbsId: r.wbsId || "", screenIds: r.screenIds || [], link: r.source || "", start: r.receivedAt || "", due: "", owner: "", memo: r.desc || "",
        log: [...(r.log || []), { id: uid("l"), at: today(), ts: new Date().toISOString(), type: "comment", text: `요구사항에서 옮김 · 상태 ${r.status || "-"}` }],
        createdAt: r.createdAt || "", confirmedAt: r.confirmedAt || "" };
      if (r.status === "제외") t.completedAt = today();
      if (h) { t.hoId = h.id; h.taskId = tid; }
      s.tasks.push(t);
    });
    (s.tcs || []).forEach((c) => { if (c.reqId && s.reqs.some((r) => r.id === c.reqId)) c.reqId = "t" + c.reqId; });
    s.reqs = [];
  }
  // 같은 내용 4쌍: 데이터 협의에서 온 업무를 요구사항 업무 한 줄로 합침 (기록·메모 옮김), 합친 뒤 번호 다시
  if (!s.settings.dupMerge1) {
    const P = [["tqrnujnzn9xks", "남동 물류센터 발전 데이터", "trqmvac3u4hk0rj"], ["ta4zgkyb3d6dm", "풍력 발전 데이터 (소형풍력)", "trqmvac3u4meqa9"],
      ["t4k0vnxqghoh5", "공공 태양광 발전 데이터 (보고서용)", "trqmvac3u4k5cn5"], ["t08vegl68st0h", "재난 대응 매뉴얼 (내부 규정)", "trqmvac3u4lxc3b"]];
    let n = 0;
    P.forEach(([sid, stitle, tid]) => {
      const dst = s.tasks.find((t) => t.id === tid), src = s.tasks.find((t) => t.id === sid) || (dst && s.tasks.find((t) => t.title === stitle && t.kind !== "req" && t.projectId === dst.projectId));
      if (!src || !dst || src === dst) return;
      dst.memo = [dst.memo, `[데이터 협의에서 합침 — ${src.title}]\n${src.memo || ""}`.trim()].filter(Boolean).join("\n\n");
      dst.log = [...(dst.log || []), ...(src.log || []), { id: uid("l"), at: today(), ts: new Date().toISOString(), type: "comment", text: `「${src.title}」(데이터 협의) 기록·메모를 이 업무로 합침` }];
      if (!dst.wbsId && src.wbsId) dst.wbsId = src.wbsId;
      (s.risks || []).forEach((r) => { if (r.taskId === src.id) r.taskId = dst.id; });
      s.tasks = s.tasks.filter((t) => t !== src); n++;
    });
    s.settings.dupMerge1 = true;
    if (n) s.tasks.forEach((t) => { if (/-T\d+$/.test(t.code || "")) t.code = ""; });
  }
  // 업무 번호는 한 번, 만든 순서대로 다시 매김 (예전 번호가 섞이고 띄엄띄엄이던 것 정리)
  if (!s.settings.codesV2) { s.tasks.forEach((t) => { t.code = ""; }); s.handoffs.forEach((h) => (h.code = h.code && /^HO-/i.test(h.code) ? h.code : h.code)); s.settings.codesV2 = true; }
  (s.screens || []).forEach((sc) => ["fdLink", "tcLink"].forEach((k) => { if (!sc[k]) return;
    (s.wbs || []).filter((w) => (w.screenIds || []).includes(sc.id) && !w[k]).forEach((w) => (w[k] = sc[k])); delete sc[k]; }));
  (s.projects || []).forEach((p) => { delete p.fdCols; delete p.tcCols; });
  // 인천 수정·요청사항 관리대장(10.13 기준) 12건에 업무를 맞춤: 없으면 만들고, 분류·요청일·관련 WBS는 빈 칸만 채움 (완료 업무는 그대로)
  //  + 인천 개발 담당은 강태중 상무로
  if (!s.settings.icLedger1013) {
    const ic = (s.projects || []).find((p) => /인천/.test(p.name || ""));
    if (ic) {
      const L = [{"no": 1, "t": "대시보드 우측 하단 '가동 현황' 명칭 변경(구 고장코드 표기)", "cat": "화면 표기", "plan": "해당 영역 네이밍 변경", "st": "반영 예정", "memo": "화면 위치: 통합관제 \n\n오른쪽 아래 가동현황으로 되어있는데, 텍스트를 '구 고장코드' 로 텍스트 변경", "req": "", "wid": "KAN-101"}, {"no": 2, "t": "사이트·O&M 업체별 알림 매핑 → 담당 설비의 이상 알림만 해당 담당자·업체에 발송", "cat": "알림", "plan": "담당자별 설비 지정 권한 설정 기능 반영", "st": "반영 예정", "memo": "아래와 동일", "req": "2026-10-13", "wid": "KAN-603"}, {"no": 3, "t": "민간·공공 담당자 알림 수신 구분", "cat": "알림", "plan": "권한 분리 설정으로 반영", "st": "반영 예정", "memo": "화면 위치: 이상감지 > 알림 담당자\n담당자가 모든 알림을 받게 되어있어서 업체를 선청해서 알림을 받을수 있게 하고 싶어함\n\n기획서 전달 완료 (10.13)", "req": "2026-10-13", "wid": "KAN-603"}, {"no": 4, "t": "가독성 개선 → 수용·효율화 현황 글씨 크기 확대, 절감률 항목 간격 조정, 적산 영역 여백 활용, 색감 개선", "cat": "UI/UX", "plan": "의견 취합 후 화면 일괄 업데이트", "st": "반영 예정", "memo": "라이트 버전으로 변경", "req": "2026-10-13", "wid": ""}, {"no": 5, "t": "태양광·효율화장비 현장·설비 사진 표출", "cat": "UI/UX", "plan": "초기 1회 사진 등록 방식, 사용자 관리에서 표현", "st": "반영 예정", "memo": "화면 위치: 관리 > 수용가\n\n기획서 전달 완료 (10.13)", "req": "2026-10-13", "wid": ""}, {"no": 6, "t": "남동 물류센터 발전 데이터 미수신('26.8.26. 오전~)", "cat": "데이터", "plan": "KT 확인 요청 완료", "st": "조치 중", "memo": "RTU 현장의 문제로 파악완료\n대응 예정", "req": "", "wid": ""}, {"no": 7, "t": "장비 가동 시간 별도 집계", "cat": "기능", "plan": "현재 미수집 항목, 요청 확정 시 내부 개발 반영", "st": "필요 시", "memo": "클라우드 관련되어서 작업해야하는것\nNHN 내용인것으로 알고 있음", "req": "", "wid": ""}, {"no": 8, "t": "플랫폼 접속 IP 제한", "cat": "보안", "plan": "요청 시 지정 IP에서만 접속 가능하도록 적용", "st": "필요 시", "memo": "현재 관리자만 로그인이 되어있는데 해당 부분은 가입하고 등록할수 있을수 있으니 인천 산단을 통해서 전달 받은후에 업데이트 진행 예정", "req": "", "wid": ""}, {"no": 9, "t": "보고서 형식·내용 개선", "cat": "보고서", "plan": "세부 의견 수신 후 협의·반영", "st": "자료 의견 대기", "memo": "화면 위치: 통합관제 > 현황 보고서 (버튼)\n현재 보고서 내용 개선 및 변경 완료\n(10.01 개발 완료)\n\n참고사항: \n1. 태양광 공공: KT에서 데이터를 받아서 달마다 업데이트 해야함, 인천쪽에서 자동으로 업데이트 할수 있게 요구했음 \n(KT에서는 내부적으로 API를 제공할수 없다고 했었고 방안을 모색해달라고 9월초쯤 요청했었음)\n\n2. 민간, 에너지 효율화는 현재 자동으로 들어와야하는 값임\n", "req": "", "wid": "KAN-101"}, {"no": 10, "t": "재난 대응 매뉴얼 내부 규정 제공(현재 일반 절차 기준 반영)", "cat": "협조 요청", "plan": "규정 수신 시 대응 매뉴얼 교체 반영", "st": "필요 시", "memo": "화면 위치: DiSOP > 재난 상황판\n\n현재 대응 매뉴얼이 임시로 되어있으며 해당 재난 대응 매뉴얼은 인천이 가지고 있는 매뉴얼이 있어 받게되면 반영해야함", "req": "", "wid": "KAN-502"}, {"no": 11, "t": "풍력(유호스트) 데이터 연계", "cat": "데이터", "plan": "자료 수신 시 화면 기획·개발 반영", "st": "협의 중", "memo": "화면 위치: 풍력 발전 전체\n\n현재 데이터가 인천에서 데이터가 들어오고 있는것으로 알고 있으며, 어떤 데이터를 어떻게 보내줄지 정확한 정보가 없기 때문에 확정되면 기획을 통해서 개발 진행해야함", "req": "", "wid": "KAN-400"}, {"no": 12, "t": "태양광 현황판 추가 요청", "cat": "화면 표기", "plan": "-", "st": "반영 예정", "memo": "화면 위치: 통합관지 > 현황판 추가\n\n모든 기업의 현황을 알고 싶어하여서 해당 내용을 화면에 작업 완료\n\n기획서 전달 완료 (10.13)", "req": "2026-10-13", "wid": "KAN-100"}];
      const norm = (x) => String(x || "").replace(/\s+/g, "");
      const ST = { "반영 예정": ["진행중", "기획"], "조치 중": ["진행중", "기획"], "협의 중": ["진행중", "협의"], "자료 의견 대기": ["대기", "협의"], "자료·의견 대기": ["대기", "협의"], "필요 시": ["대기", "협의"] };
      L.forEach((r) => {
        let t = s.tasks.find((x) => x.projectId === ic.id && norm(x.title) === norm(r.t));
        if (!t) {
          const [st, stage] = ST[r.st] || ["진행중", "협의"];
          t = { id: "t" + Date.now().toString(36) + r.no + Math.random().toString(36).slice(2, 6), kind: "req", projectId: ic.id, title: r.t, priority: "mid", status: st, stage, start: r.req, due: "", owner: "",
            memo: `[구분] ${r.cat}\n[처리방안] ${r.plan || "-"}\n[관리대장 상태] ${r.st}${r.memo ? "\n\n[비고]\n" + r.memo : ""}`, log: [{ at: "2026-10-20", ts: new Date().toISOString(), type: "note", text: `관리대장 ${r.no}번에서 만듦` }], createdAt: new Date().toISOString() };
          s.tasks.push(t);
        }
        if (t.status === "완료") return;
        if (!t.start && r.req) t.start = r.req;
        const w = r.wid && s.wbs.find((x) => x.projectId === ic.id && x.wid === r.wid);
        if (w && !t.wbsId) t.wbsId = w.id;
      });
      const OLD = /이승렬\s*과장/;
      if (OLD.test(ic.devLead || "")) ic.devLead = "강태중 상무";
      s.handoffs.forEach((h) => { if (h.projectId === ic.id && OLD.test(h.to || "")) h.to = "강태중 상무"; });
      s.screens.forEach((x) => { if (x.projectId === ic.id && (!x.dev || OLD.test(x.dev))) x.dev = "강태중 상무"; });
    }
    s.settings.icLedger1013 = true;
  }
  // 인천 10.20: 관리대장 2·3번은 같은 일 → 한 업무로 / 가독성 개선·사진 표출은 10.13 기획서 전달, 10.20 개발 착수
  if (!s.settings.icLedger1020) {
    const ic = (s.projects || []).find((p) => /인천/.test(p.name || ""));
    if (ic) {
      const norm = (x) => String(x || "").replace(/\s+/g, "");
      const find = (t) => s.tasks.find((x) => x.projectId === ic.id && norm(x.title).startsWith(norm(t)));
      const now = new Date().toISOString();
      const a = find("사이트·O&M업체별알림매핑"), b = find("민간·공공담당자알림수신구분");
      if (a && b && a.id !== b.id) {
        a.memo = [a.memo, `[관리대장 3번 함께 — ${b.title}]\n${b.memo || ""}`.trim()].filter(Boolean).join("\n\n");
        a.log = [...(a.log || []), ...(b.log || []), { at: "2026-10-20", ts: now, type: "note", text: `「${b.title}」은 같은 일이라 이 업무로 합침` }];
        s.risks.forEach((r) => { if (r.taskId === b.id) r.taskId = a.id; });
        s.handoffs.forEach((h) => { if (h.taskId === b.id) h.taskId = a.id; });
        s.tasks = s.tasks.filter((x) => x.id !== b.id);
      }
      const startDev = (t) => {
        if (!t) return;
        let h = s.handoffs.find((x) => x.id === t.hoId || x.taskId === t.id);
        if (!h) {
          h = { id: "h" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), code: t.code || "", projectId: ic.id, title: t.title, priority: t.priority || "mid", to: "강태중 상무", toEmail: "", cc: "",
            sentAt: "2026-10-13", dueDate: "", docIds: [], screenIds: [], link: "", memo: "", status: "sent", taskId: t.id,
            events: [{ id: "e" + Math.random().toString(36).slice(2, 10), at: "2026-10-13", ts: now, type: "sent", text: "기획서 전달 (관리대장 10.13 기준)" }] };
          s.handoffs.push(h); t.hoId = h.id;
        }
        if (!(h.events || []).some((e) => e.type === "ack")) h.events.push({ id: "e" + Math.random().toString(36).slice(2, 10), at: "2026-10-20", ts: now, type: "ack", text: "개발 착수" });
        if (["sent", "plan"].includes(h.status)) h.status = "ack";
        if (t.stage !== "개발") t.stage = "개발";
      };
      startDev(find("가독성개선"));
      startDev(find("태양광·효율화장비현장·설비사진표출"));
    }
    s.settings.icLedger1020 = true;
  }
  s.tasks.forEach((t) => {
    delete t.oldCode; delete t.epic;
    (t.log || []).forEach((e) => { if (e.text && e.text.includes("이전 번호")) e.text = e.text.replace(/\s*·\s*이전 번호 [^·]*/g, ""); });
  });
  // 개발 전달 하나에 업무가 둘 이상 붙어 있으면(같은 일) 하나로: 전달이 가리키는 업무(없으면 요구사항 업무)를 남기고 나머지는 메모·기록을 옮긴 뒤 지움
  if (!s.settings.hoDedupe1) {
    s.handoffs.forEach((h) => {
      const ts = s.tasks.filter((t) => t.hoId === h.id); if (ts.length < 2) return;
      const keep = ts.find((t) => t.id === h.taskId) || ts.find((t) => t.kind === "req") || ts[0];
      ts.filter((t) => t !== keep).forEach((t) => {
        if (t.memo && !(keep.memo || "").includes(t.memo)) keep.memo = [keep.memo, `[같은 일 — ${t.title}]\n${t.memo}`].filter(Boolean).join("\n\n");
        keep.log = [...(keep.log || []), ...(t.log || [])];
        s.risks.forEach((r) => { if (r.taskId === t.id) r.taskId = keep.id; });
        s.tasks = s.tasks.filter((x) => x.id !== t.id);
      });
      h.taskId = keep.id;
    });
    s.settings.hoDedupe1 = true;
  }
  if (!s.settings.saveDir && !s.settings.saveDir1) s.settings.saveDir = "C:\\Users\\RMS\\Desktop\\java\\planner-desk";
  s.settings.saveDir1 = true;
  // 울산 기획안 일정(10.20): 메뉴마다 기획안 전달 업무 (화면설계서·프로세스 정의서 함께). '완료'로 받은 건 전달됐는지 확인 필요로
  if (!s.settings.ulPlan1020) {
    const ul = (s.projects || []).find((p) => /울산/.test(p.name || ""));
    if (ul) {
      if (!ul.pm) ul.pm = "노선규 상무, 성준원 과장";
      const L = [["통합관제", "KAN-100", "", 1], ["컨설팅", "KAN-212", "", 1], ["RE100(전력거래)", "KAN-201", "", 1, "v1.0"],
        ["데이터 마켓플레이스", "KAN-315", "2026-10-21"], ["카본", "KAN-308", "2026-10-28"], ["온실가스", "KAN-301", "2026-11-04"], ["관리", "KAN-400", "2026-11-11"]];
      const now = new Date().toISOString();
      L.forEach(([nm, wid, due, done, ver], i) => {
        const title = `기획안 전달 — ${nm} (화면설계서·프로세스 정의서)`;
        if (s.tasks.some((t) => t.projectId === ul.id && t.title === title)) return;
        const w = s.wbs.find((x) => x.projectId === ul.id && x.wid === wid);
        s.tasks.push({ id: "t" + Date.now().toString(36) + i + Math.random().toString(36).slice(2, 6), projectId: ul.id, title, priority: "mid", status: "진행중", stage: "기획",
          wbsId: w ? w.id : "", start: "", due, owner: "", link: "",
          memo: done ? `기획안 일정표에 '완료'${ver ? ` (${ver})` : ""}로 되어 있음 — 화면설계서·프로세스 정의서까지 전달됐는지 확인 필요` : `기획안 일정 ~${due.slice(5).replace("-", "/")} · 화면설계서·프로세스 정의서 같이 전달`,
          log: [{ at: "2026-10-20", ts: now, type: "comment", text: done ? "기획안 일정표: 완료 → 전달 확인 필요" : `기획안 일정표: ~${due.slice(5).replace("-", "/")}` }], createdAt: now, updatedAt: now });
      });
    }
    s.settings.ulPlan1020 = true;
  }
  // 울산 외부 개발: 예지보전 = 아이티공간, 온실가스 인벤토리(하위 화면까지) = 띵스파이어
  if (!s.settings.ulOwners1020b) {
    const ul = (s.projects || []).find((p) => /울산/.test(p.name || ""));
    if (ul) {
      const set = (wid, who, withKids) => { const w = s.wbs.find((x) => x.projectId === ul.id && x.wid === wid); if (!w) return;
        s.wbs.filter((x) => x.projectId === ul.id && x.code && (x.id === w.id || (withKids && x.code.startsWith(w.code + ".")))).forEach((x) => (x.owner = who)); };
      set("KAN-108", "아이티공간", true);
      set("KAN-301", "띵스파이어", true);
      if (!(ul.years || []).length) ul.years = [2024, 2025, 2026].map((y) => ({ start: `${y}-01-01`, end: `${y}-12-31` }));   // 1·2·3차년도 (1년 단위)
      if (!ul.start) ul.start = "2024-01-01";
      if (!/아이티공간|띵스파이어/.test(ul.devLead || "")) ul.devLead = [ul.devLead, "아이티공간(예지보전) · 띵스파이어(온실가스)"].filter(Boolean).join(" · ");
    }
    s.settings.ulOwners1020b = true;
  }
  if (!s.settings.fdCols1) {
    const u = (s.projects || []).find((p) => /울산/.test(p.name || ""));
    if (u) {
      u.fdFile = "C:\\Users\\RMS\\Desktop\\RMS.work\\울산 에너지 자급자족\\001. 프로젝트 관리\\01. 수행계획\\2609_기능 WBS 관리\\기능 상세\\RMS_울산에자자 플랫폼_기능정의서_v0.2_배효원.xlsx";
    }
    s.settings.fdCols1 = true;
  }
  (s.projects || []).forEach((p) => { if (!p.tcFile && (p.tcFiles || []).length) p.tcFile = p.tcFiles[0].path || ""; delete p.tcFiles; });
  // 기본 개념은 메모로 합침
  s.projects.forEach((p) => { if (p.concept) { p.memo = p.concept + (p.memo ? "\n\n" + p.memo : ""); delete p.concept; } });
  s.reqs.forEach((r) => { const m = String(r.code || "").match(/^(.+-\d{3})-R(\d{2})$/); if (m) r.code = `${m[1]}-${m[2]}`; });
  (s.funcs || []).forEach((f) => { if (f.status !== undefined) { if (["완료", "개발완료", "테스트 통과"].includes(f.status)) f._pass = true; delete f.status; } f.review = f.review || "검토 전"; });
  s.docs.forEach((x) => { x.history = x.history || []; if (DOC_OLD[x.status]) x.status = DOC_OLD[x.status]; });
  return s;
}
function load() {}
let lastJson = null, undoStack = [], lastPushAt = 0, lastCount = 0, suppressUndo = false;
function snapshot() { const copy = Object.assign({}, S); delete copy._embeddedOlder; return JSON.stringify(copy); }
function itemCount() { return ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs", "notes", "projects"].reduce((a, k) => a + S[k].length, 0); }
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
  syncEvents(); syncFuncTCs(); syncCodes(); syncScreens();
  S.updatedAt = new Date().toISOString();
  ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "notes"].forEach((k) => S[k].forEach((x) => { if (x.createdAt === undefined) x.createdAt = S.updatedAt; }));
  writeLocal(true);
}
function commit() { persist(); render(); }

// ───────────── file save / load ─────────────
function buildHtml() {
  const copy = Object.assign({}, S); delete copy._embeddedOlder;
  copy.fileSavedAt = new Date().toISOString();
  const json = JSON.stringify(copy).replace(/</g, "\\u003c");
  return PRISTINE.replace(EMBED_RE, () => "var EMBEDDED_DATA = " + json + "; /*EMBEDDED_DATA" + "_PLACEHOLDER*/");
}
// 저장 위치(FileSystemFileHandle)를 IndexedDB에 기억 — 새로 열어도 [저장]이 같은 파일에 쓴다
function idb(mode, fn) {
  return new Promise((res) => {
    try {
      const rq = indexedDB.open("planner-desk", 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("kv");
      rq.onsuccess = () => { const tx = rq.result.transaction("kv", mode); const r = fn(tx.objectStore("kv")); tx.oncomplete = () => res(r && r.result); tx.onerror = () => res(null); };
      rq.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
const HANDLE_KEY = "fileHandle:" + STORE_KEY;
function rememberHandle(h) { if (h) idb("readwrite", (st) => st.put(h, HANDLE_KEY)); }
function restoreHandle() {}
let savedHandle = null;
// 파일로 저장한 시각 (브라우저 데이터만 있는 기간을 알리기 위해)
function markFileSaved() { S.fileSavedAt = new Date().toISOString(); writeLocal(); render(); }
async function writeToHandle(silent) {
  if (!fileHandle) return false;
  try {
    const w = await fileHandle.createWritable(); await w.write(buildHtml()); await w.close();
    dirty = false; lastFileSave = new Date(); markFileSaved(); updateSaveInd();
    if (!silent) toast("저장 완료 → " + fileHandle.name);
    return true;
  } catch (e) { fileHandle = null; updateSaveInd(); toast("파일 쓰기 실패 — 다시 저장 위치를 지정해줘"); return false; }
}
function saveFile() { toast("서버에 자동 저장돼요"); }
function updateSaveInd() {}
// 왼쪽 메뉴바 접기 (접은 상태는 기억)
function toggleSide() { S.ui.sideFold = S.ui.sideFold ? 0 : 1; persistUI(); render(); }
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
        if (!confirm(`Planner Desk 백업을 불러올까?\n프로젝트 ${d.projects?.length || 0}개 · 업무 ${d.tasks?.length || 0}건 · 산출물 ${d.docs?.length || 0}건\n서버의 현재 데이터는 덮어씌워져.`)) return;
        desk.replaceAll(d); boot(); render(); toast("불러오기 완료"); return;
      }
      m = txt.match(/var EMBEDDED_BACKUP_DATA = ([\s\S]+?); \/\*EMBEDDED_BACKUP_PLACEHOLDER\*\//);
      if (m && m[1].trim() !== "null") { importLegacy(JSON.parse(m[1])); return; }
      const d = JSON.parse(txt);
      if (d.tasks && !d.handoffs) { importLegacy(d); return; }
      if (!confirm("JSON 데이터를 불러올까? 서버의 현재 데이터는 덮어씌워져.")) return;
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
  if (!confirm(`기존 사업관리 대시보드 백업을 '추가'로 가져올까?\n프로젝트 ${ps.length}개 · 업무 ${ts.length}개 · 일정 ${(d.events || []).length}개 · 정기 ${(d.recurring || []).length}개 · 메모 ${ns.length}개\n현재 데이터는 유지돼.`)) return;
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
// 프로젝트 표시: 프로젝트 색 네모 안에 이름 첫 글자 (종류 아이콘과 같은 크기·모양)
function projInitial(name) { const c = String(name || "").trim().charAt(0); return c ? c.toUpperCase() : "·"; }
function projTag(id) { return `<span class="ptag"><i style="background:${projColor(id)}">${esc(projInitial(projName(id)))}</i>${esc(projName(id))}</span>`; }
function activeProjects() { return S.projects.filter((p) => !p.archived); }
function inScope(x) { return S.ui.pid === "all" ? !proj(x.projectId)?.archived : x.projectId === S.ui.pid; }
function ackDaysOf(pid) { const p = proj(pid); return Number(p?.ackDays) || Number(S.settings.ackDays) || 2; }
function hoStLabel(s) { return (HO_ST.find((x) => x[0] === s) || [s, s])[1]; }
function evLabel(t) { return (EV_TYPES.find((x) => x[0] === t) || [t, t])[1]; }
function lastEvent(h, types) { return [...h.events].filter((e) => !types || types.includes(e.type)).sort((a, b) => (a.at + (a.ts || "")).localeCompare(b.at + (b.ts || ""))).pop(); }
function isOpenHO(h) { return h.status !== "verified" && h.status !== "hold"; }

// 이 WBS 작업의 산출물: 직접 고른 것(docIds) 또는 작업명 기준 기본 목록. 없는 문서는 doc: null
function wbsDocs(w) {
  const pd = S.docs.filter((d) => d.projectId === w.projectId);
  if (Array.isArray(w.docIds)) return w.docIds.map((id) => pd.find((d) => d.id === id)).filter(Boolean).map((d) => ({ name: d.name, doc: d }));
  const key = Object.keys(ACT_DOCS).find((k) => k.replace(/\s/g, "") === String(w.title || "").replace(/\s/g, ""));
  return (key ? ACT_DOCS[key] : []).map((name) => ({ name, doc: pd.find((d) => d.name.replace(/\s/g, "") === name.replace(/\s/g, "")) || null }));
}
// 이 산출물이 나오는 WBS 작업
function docSource(d) { return S.wbs.filter((w) => w.projectId === d.projectId && wbsDocs(w).some((x) => x.doc?.id === d.id)); }
function wbsDocChips(w) {
  return wbsDocs(w).map((x) => x.doc
    ? `<span class="chip-ref" style="cursor:pointer" onclick="editDoc('${x.doc.id}')" title="${esc(x.doc.status)}">${esc(x.name)} ${badge(x.doc.status, DOC_CLS[x.doc.status] || "")}</span>`
    : `<span class="chip-ref" style="cursor:pointer;border-style:dashed;color:var(--warn)" onclick="wbsMakeDoc('${w.id}','${esc(x.name)}')" title="산출물 목록에 없음 — 눌러서 만들기">+ ${esc(x.name)}</span>`).join("") || '<span class="muted small">-</span>';
}
function wbsMakeDoc(wid, name) {
  const w = S.wbs.find((x) => x.id === wid);
  const d = { id: uid("d"), projectId: w.projectId, phase: w.phase || "", name, status: "미착수", version: "v0.1", owner: w.owner || "", plan: w.end || "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: 99 };
  S.docs.push(d); if (Array.isArray(w.docIds)) w.docIds.push(d.id);
  commit(); toast(`산출물 '${name}' 추가 — 계획일은 작업 종료일로 잡았어`);
}
function applyTemplate(p) {
  PHASES.forEach((ph) => {
    ph.docs.forEach((name, i) => S.docs.push({ id: uid("d"), projectId: p.id, phase: ph.id, name, status: "미착수", version: "v0.1", owner: "", plan: "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: i }));
    ph.acts.forEach((title) => S.wbs.push({ id: uid("w"), projectId: p.id, phase: ph.id, title, owner: "", start: "", end: "", progress: 0, memo: "" }));
  });
}

// 확인 필요 항목(노티 미수신, 승인 회신 없음, 일정 지연 등)
function computeAlerts(pid) {
  const out = [], t = today(), st = S.settings;
  const scope = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  S.handoffs.filter(scope).forEach((h) => {
    if (!isOpenHO(h)) return;
    const lastResp = lastEvent(h, RESP_EV);
    const ackLimit = ackDaysOf(h.projectId);
    if (h.status === "plan") {
      const cf = lastEvent(h, ["confirm"]);
      const bd = cf ? bizDays(cf.at) : 0;
      if (cf && bd >= 1) out.push({ level: "mine", kind: "전달 대기", ref: ["ho", h.id], pid: h.projectId, days: bd, title: `[${h.code}] ${h.title}`, desc: `${shortD(cf.at)} 컨펌 받음 → 개발팀에 메일로 전달 필요 (${bd}일 경과)` });
    }
    if (h.status === "sent" && h.sentAt) {
      const bd = bizDays(h.sentAt);
      // 전달이 곧 개발 시작이라 접수 노티는 따로 챙기지 않음
      if (false && bd > ackLimit) out.push({ level: "danger", kind: "접수 노티 없음", ref: ["ho", h.id], pid: h.projectId, days: bd, title: `[${h.code}] ${h.title}`, desc: `${h.to || "수신자"}에게 ${shortD(h.sentAt)} 전달 후 영업일 ${bd}일째 회신 없음 (기준 ${ackLimit}일)` });
    }
    if (["sent", "ack", "dev"].includes(h.status) && h.dueDate && h.dueDate < t) {
      out.push({ level: "danger", kind: "개발 기한 지남", ref: ["ho", h.id], pid: h.projectId, due: h.dueDate, dueL: "완료 예정", days: calDays(h.dueDate), title: `[${h.code}] ${h.title}`, desc: `완료 예정 ${shortD(h.dueDate)} 경과 (${dday(h.dueDate)}) · 현재 ${hoStLabel(h.status)}` });
    } else if (["ack", "dev"].includes(h.status)) {
      const base = lastResp?.at || h.sentAt;
      const bd = bizDays(base);
      if (bd > Number(st.quietDays)) out.push({ level: "warn", kind: "진행 공유 없음", ref: ["ho", h.id], pid: h.projectId, days: bd, title: `[${h.code}] ${h.title}`, desc: `마지막 응답 ${shortD(base)} 이후 영업일 ${bd}일 무소식` });
    }
    if (h.status === "done") {
      const de = lastEvent(h, ["done"]);
      const bd = bizDays(de?.at || t);
      if (bd >= Number(st.verifyDays)) out.push({ level: "mine", kind: "테스트 대기", ref: ["ho", h.id], pid: h.projectId, days: bd, title: `[${h.code}] ${h.title}`, desc: `개발 완료 ${shortD(de?.at)} → 테스트 필요 (${bd}일 경과)` });
    }
  });
  S.docs.filter(scope).forEach((d) => {
    if (d.status === "검토중" && d.requestedAt) {
      const bd = bizDays(d.requestedAt);
      if (bd > Number(st.approvalDays)) out.push({ level: "danger", kind: "승인 회신 없음", ref: ["doc", d.id], pid: d.projectId, days: bd, title: d.name, desc: `${shortD(d.requestedAt)} 검토요청 후 영업일 ${bd}일 · 승인자 ${d.approver || "미지정"}` });
    }
    if (d.plan && d.plan < t && !["완료", "해당없음", "검토중"].includes(d.status)) {
      out.push({ level: "warn", kind: "산출물 일정 지연", ref: ["doc", d.id], pid: d.projectId, due: d.plan, dueL: "계획", days: calDays(d.plan), title: `${d.phase} ${d.name}`, desc: `계획 ${shortD(d.plan)} (${dday(d.plan)}) · ${d.status}` });
    }
  });
  S.wbs.filter(scope).forEach((w) => {
    if ((wbsLeafProg(w).progress >= 100 || (w.end && w.end < t)) && wbsDocs(w).some((x) => !x.doc || !["완료", "해당없음"].includes(x.doc.status))) {
      const miss = wbsDocs(w).filter((x) => !x.doc || !["완료", "해당없음"].includes(x.doc.status));
      out.push({ level: "warn", kind: "산출물 미완료", ref: ["wbs", w.id], pid: w.projectId, days: w.end ? calDays(w.end) : 0, title: w.title, desc: miss.map((x) => `${x.name} ${x.doc ? x.doc.status : "없음"}`).join(" · ") });
    }
    if (w.end && w.end < t && wbsLeafProg(w).progress < 100) out.push({ level: "warn", kind: "WBS 지연", ref: ["wbs", w.id], pid: w.projectId, due: w.end, dueL: "종료", days: calDays(w.end), title: w.title, desc: `종료 ${shortD(w.end)} (${dday(w.end)}) · 진척 ${wbsLeafProg(w).progress}%` });
  });
  S.tasks.filter(scope).forEach((x) => {
    if (isOpenTask(x) && x.due && x.due < t) out.push({ level: "warn", kind: "마감 지연", ref: ["task", x.id], pid: x.projectId, due: x.due, dueL: "마감", days: calDays(x.due), title: x.title, desc: `마감 ${shortD(x.due)} (${dday(x.due)}) · ${x.status}${x.owner ? " · " + x.owner : ""}` });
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
    const ho = c.hoId && S.handoffs.find((h) => h.id === c.hoId);
    if (c.result === "Fail" && !ho) out.push({ level: "mine", kind: "결함 미전달", ref: ["tc", c.id], pid: c.projectId, days: c.testedAt ? calDays(c.testedAt) : 0, title: `${c.code} ${c.scenario}`, desc: `Fail ${c.testedAt ? shortD(c.testedAt) : ""} · 개발에 결함을 전달하지 않음` });
    if (["Fail", "Block"].includes(c.result) && ho && ["done", "verified"].includes(ho.status)) out.push({ level: "mine", kind: "재테스트 필요", ref: ["tc", c.id], pid: c.projectId, days: 0, title: `${c.code} ${c.scenario}`, desc: `결함 [${ho.code}] ${hoStLabel(ho.status)} → 다시 테스트해서 결과 갱신` });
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
  if (S.ui.tab === "board") S.ui.tab = "tasks";   // 보드 메뉴 없앰 (업무 단계 보드로)
  const v = { funcs: renderFuncs, dash: renderDash, board: renderBoard, timeline: renderTimeline, cal: renderCal, tasks: renderTasks, data: renderData, ho: renderTasks, docs: renderDocs, reqs: renderReqs, risks: renderRisks, screens: renderScreens, wbs: renderWBS, tc: renderTC, notes: renderNotes }[S.ui.tab] || renderDash;
  const _react = window.__reactTabs?.has(S.ui.tab);
  $("view").innerHTML = _react ? "" : v();
  if (!_react && S.ui.tab === "wbs") wbsFreeze();
  if (!_react && S.ui.tab === "notes") bindNoteEditor();
  desk.touch();
}
function renderBanner() { const el = $("bannerArea"); if (el) el.innerHTML = ""; }
function useEmbedded() {}
function renderSide() {
  const all = computeAlerts(null);
  const cntOf = (pid) => all.filter((a) => a.pid === pid && a.level === "danger").length;
  const item = (id, name, color, n) => `<div class="proj ${S.ui.pid === id ? "active" : ""}" title="${esc(name)}" onclick="selProject('${id}')">
      <span class="dot" style="${color ? "background:" + color : ""}"></span><span class="nm">${esc(name)}</span>${n ? `<span class="cnt">${n}</span>` : ""}</div>`;
  let h = `<h3 class="side-h"><span class="side-h-t">프로젝트</span><button class="ico-btn side-fold-btn" onclick="toggleSide()" title="${S.ui.sideFold ? "메뉴 펴기" : "메뉴 접기"}"><svg class="ico" viewBox="0 0 24 24" style="width:16px;height:16px;margin:0"><path d="${S.ui.sideFold ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"}"/></svg></button></h3><div class="proj-list">` + item("all", "전체 보기 (PMO)", "", all.filter((a) => a.level === "danger").length);
  activeProjects().forEach((p) => {
    h += item(p.id, p.name, p.color, cntOf(p.id));
  });
  h += `<button class="btn sm add" onclick="editProject()">＋ 프로젝트 추가</button></div>`;
  const arch = S.projects.filter((p) => p.archived);
  if (arch.length) {
    h += `<div class="archived"><h3>보관됨</h3>` + arch.map((p) => `<div class="proj" onclick="editProject('${p.id}')"><span class="dot"></span><span class="nm">${esc(p.name)}</span></div>`).join("") + `</div>`;
  }
  $("side").innerHTML = h + `<div id="sideNav" class="side-nav"></div>`;
}
const NAV_SHORT = { dash: "대시", cal: "일정", timeline: "타임", tasks: "업무", risks: "이슈", docs: "산출", wbs: "WBS", funcs: "기능", screens: "화면", tc: "테스트", notes: "메모" };
// WBS와 타임라인은 같은 계획 → 메뉴는 "타임라인" 하나, 캘린더 다음 (지라의 타임라인 자리). WBS 표는 그 화면 안에서 본다
const NAV_GROUPS = [["한눈에", ["dash", "cal", "timeline"]], ["관리", ["tasks", "risks", "docs"]], ["설계", ["funcs", "screens", "tc"]], ["기록", ["notes"]]];
const NAV_ALERT = { risks: ["risk"], reqs: ["req"], screens: ["screen"], tasks: ["task", "recur", "ho", "req"], data: ["data"], docs: ["doc"], wbs: ["wbs"], tc: ["tc"] };
function renderTabs() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const alerts = computeAlerts(pid);
  const label = Object.fromEntries(TABS);
  const count = (k) => {
    // 업무 옆 숫자 = 지금 챙길 것만: 마감 지난 업무·정기 업무, 기한 지난 개발, 개발 끝나서 내가 확인할 것(테스트 대기)
    const a = alerts.filter((x) => (NAV_ALERT[k] || []).includes(x.ref[0]) && (k !== "tasks" || ["마감 지연", "정기 업무 지남", "개발 기한 지남", "테스트 대기"].includes(x.kind)));
    return [a.length, a.some((x) => x.level === "danger")];
  };
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const has = { tasks: S.tasks, data: S.datas, ho: S.handoffs, risks: S.risks, docs: S.docs, reqs: reqTasks(), screens: S.screens, wbs: S.wbs, funcs: S.funcs, notes: S.notes };
  const empty = (k) => has[k] && !has[k].some(sc) && S.ui.tab !== k;
  const navItem = (k, none) => { const [n, red] = count(k); return `<div class="navi ${S.ui.tab === k ? "active" : ""} ${none ? "none" : ""} ${["funcs", "screens", "tc"].includes(k) ? "sub" : ""}" title="${none ? "아직 항목 없음" : ""}" onclick="selTab('${k}')" data-tip="${label[k]}"><span class="nm">${label[k]}</span><span class="nm-s">${NAV_SHORT[k] || label[k]}</span>${k === "tasks" ? taskNavCnt(n) : n ? `<span class="cnt ${red ? "" : "gray"}">${n}</span>` : ""}</div>`; };
  // 업무: 회색 = 진행 중인 일 수, 빨강 = 지금 챙길 것 (마감 지남·개발 기한 지남·테스트 대기)
  const taskNavCnt = (n) => { const open = workItems(pid).filter((w) => w.open).length;
    return `${open ? `<span class="cnt gray" title="진행 중">${open}</span>` : ""}${n ? `<span class="cnt" title="챙길 것 (마감 지남·확인 필요)">${n}</span>` : ""}`; };
  // 메뉴는 항상 전부, 원래 순서대로. 항목이 없는 메뉴는 흐리게만 표시
  const nav = NAV_GROUPS.map(([g, keys]) => keys.map((k) => navItem(k, empty(k))).join("")).join(`<div class="nav-sep"></div>`);   // 묶음 이름 대신 구분선
  $("sideNav").innerHTML = nav;
  $("tabs").innerHTML = `<span class="crumb" onclick="selProject('all')">프로젝트</span><span class="sep">/</span>${pid ? `<span class="crumb" onclick="selTab('dash')">${esc(projName(pid))}</span><span class="sep">/</span>` : `<span class="crumb" onclick="selTab('dash')">전체 보기</span><span class="sep">/</span>`}<b>${label[S.ui.tab] || ""}</b>`;
}
function selProject(id) { S.ui.pid = id; persistUI(); render(); }
function selTab(k) {
  if (k === "wbs") { k = "timeline"; S.ui.tlKinds.wbs = 1; }   // WBS 화면은 타임라인(WBS) 하나로 합침
  S.ui.tab = k === "ho" || k === "data" || k === "board" ? "tasks" : k; persistUI(); render();
}
// 업무 화면을 한 유형만 골라서 열기 (예: 개발 전달만)
function goWork(kind) { S.ui.workKinds = { req: 0, task: 0, ho: 0, data: 0, risk: 0, [kind]: 1 }; S.ui.taskFilter = "open"; selTab("tasks"); }
// 로고 = 홈: 전체 보기 대시보드, 맨 위로
function goHome() { closeModal(); S.ui.pid = "all"; S.ui.tab = "dash"; persistUI(); render(); window.scrollTo(0, 0); }
function persistUI() { writeLocal(); }
function pageHead(title, meta, actions = "") {
  return `<div class="page-head"><div><h2>${title}</h2>${meta ? `<div class="meta">${meta}</div>` : ""}</div><div class="actions">${actions}</div></div>`;
}
function needProject(what) {
  const rows = activeProjects().map((p) => `<div class="proj" onclick="selProject('${p.id}')"><span class="dot" style="background:${p.color}"></span><span class="nm">${esc(p.name)}</span></div>`).join("");
  return `<div class="card"><div class="card-h"><h3>${what}은(는) 프로젝트별로 관리해</h3><span class="sub">왼쪽에서 프로젝트를 고르거나 아래에서 선택</span></div><div class="card-b">${rows || `<div class="empty">프로젝트가 없어. ＋ 프로젝트 추가부터.</div>`}</div></div>`;
}

// ───────────── 대시보드 ─────────────
function renderDash() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const alerts = computeAlerts(pid);
  const hos = S.handoffs.filter(inScope);
  const docs = S.docs.filter(inScope);
  const noNoti = alerts.filter((a) => a.kind === "개발 기한 지남").length;
  const openHo = hos.filter(isOpenHO).length;
  const reqDocs = docs.filter((d) => d.status === "검토중").length;
  const mine = alerts.filter((a) => a.kind === "테스트 대기").length;
  const openTasks = S.tasks.filter((x) => inScope(x) && isOpenTask(x)).length;
  let h = "";
  if (pid) {
    const p = proj(pid);
    const span = p.start || p.end ? `${p.start || "?"} ~ ${p.end || "?"}${p.end ? ` · 종료 ${dday(p.end)}` : ""}` : "기간 미입력";
    h += pageHead(esc(p.name), `${esc(p.client || "고객사 미입력")} · ${span}${p.pm ? " · PM " + esc(p.pm) : ""}${p.devLead ? " · 개발업체 " + esc(p.devLead) : ""}`,
      `<button class="btn" onclick="editProject('${pid}')">프로젝트 정보</button><button class="btn primary" onclick="editTask()">＋ 업무 추가</button>`);
  } else {
    h += pageHead("전체 프로젝트 현황", `진행 프로젝트 ${activeProjects().length}개`, `<button class="btn primary" onclick="editProject()">＋ 프로젝트</button>`);
  }
  // 시스템 접속: 링크는 바로 열고, 아이디·비밀번호는 복사 (비밀번호는 가려서)
  if (pid && (proj(pid).links || []).length) {
    const p = proj(pid);
    h += `<div class="card access"><div class="card-h"><h3>시스템 접속</h3><span class="sub">${p.links.length}개</span><div class="actions"><button class="btn sm" onclick="editProject('${pid}')">편집</button></div></div>` +
      p.links.map((l, i) => `<div class="acc-row"><b class="acc-n">${esc(l.name || "시스템")}</b>
        ${l.url ? `<a class="acc-url" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.url)}</a>` : ""}
        ${l.user ? `<span class="acc-k">아이디</span><span class="mono">${esc(l.user)}</span><button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(l.user))},'아이디 복사됨')">복사</button>` : ""}
        ${l.pass ? `<span class="acc-k">비밀번호</span><span class="mono" id="accp${i}">••••••</span><button class="btn sm ghost" onclick="const e=$('accp${i}');e.textContent=e.textContent==='••••••'?${esc(JSON.stringify(l.pass))}:'••••••'">보기</button><button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(l.pass))},'비밀번호 복사됨')">복사</button>` : ""}
        ${l.memo ? `<span class="small muted">${esc(l.memo)}</span>` : ""}</div>`).join("") + `</div>`;
  }
  // 사업 기본 개념: 매번 잊는 구조·출처·연락처를 프로젝트 첫 화면에
  if (pid) {
    const p = proj(pid), open = !(S.ui.conceptFold || {})[pid];
    h += `<div class="card concept"><div class="card-h"><button class="tl-fold" onclick="S.ui.conceptFold=S.ui.conceptFold||{};S.ui.conceptFold['${pid}']=${open ? 1 : 0};persistUI();render()" title="${open ? "접기" : "펼치기"}"><svg class="ico" viewBox="0 0 24 24" style="width:14px;height:14px;margin:0"><path d="${open ? "m6 9 6 6 6-6" : "m9 18 6-6-6-6"}"/></svg></button><h3>메모</h3><div class="actions"><button class="btn sm" onclick="editProject('${pid}')">편집</button></div></div>` +
      (open ? (p.memo ? `<div class="concept-b">${conceptHtml(p.memo)}</div>` : `<div class="empty">메모 없음 · [편집]</div>`) : "") + `</div>`;
  }
  h += todayCard(pid, alerts);
  if (pid) {
    h += projDash(pid);
    h += `<div style="margin-top:14px">${missingCard(pid)}</div>`;
    return h;
  }
  const kpis = [
    [noNoti, "danger", "goWork('ho')", "개발 기한 지남", "완료 예정일이 지난 개발"],
    [openHo, "", "goWork('ho')", "진행 중 개발 전달", "검수완료 전 건"],
    [reqDocs, "warn", "selTab('docs')", "승인 대기 산출물", "검토요청 상태"],
    [mine, "ok", "goWork('ho')", "테스트 대기", "개발이 끝나 테스트할 건"],
    [openTasks, "", "S.ui.taskFilter='open';selTab('tasks')", "진행 중 업무", "완료 전 업무"],
  ];
  const shown = kpis.filter((k) => k[0]), zero = kpis.filter((k) => !k[0]);
  if (shown.length) h += `<div class="kpis" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">` + shown.map(([v, c, on, l, hh]) => `<div class="kpi ${c}" onclick="${on}"><div class="l">${l}</div><div class="v">${v}</div><div class="h">${hh}</div></div>`).join("") + `</div>`;
  if (zero.length) h += `<div class="small muted" style="margin:-6px 0 12px">없음: ${zero.map((k) => k[3]).join(" · ")}</div>`;
  const wk = weekSummary(pid);
  h += `<div class="week">
    <div class="wk"><span class="wk-i">${typeIcon("task")}</span><div><b>${wk.done}건 완료</b><div class="small muted">지난 7일간</div></div></div>
    <div class="wk"><span class="wk-i">${typeIcon("wbs")}</span><div><b>${wk.upd}건 업데이트</b><div class="small muted">지난 7일간</div></div></div>
    <div class="wk"><span class="wk-i">${typeIcon("doc")}</span><div><b>${wk.made}건 생성</b><div class="small muted">지난 7일간</div></div></div>
    <div class="wk" style="cursor:pointer" onclick="selTab('cal')"><span class="wk-i">${typeIcon("event")}</span><div><b>${wk.due}건 마감 예정</b><div class="small muted">다음 7일 이내</div></div></div></div>`;

  if (pid && !proj(pid).notLead) {
    const cur = currentPhase(pid);
    h += `<div class="card"><div class="card-h"><h3>수행방법론 진척</h3><span class="sub">단계별 산출물 승인 현황</span><div class="actions"><button class="btn sm" onclick="selTab('docs')">산출물 관리</button></div></div><div class="card-b"><div class="phases">` +
      PHASES.map((ph) => {
        const s = docStats(pid, ph.id); const pct = s.total ? Math.round((s.ok / s.total) * 100) : 0;
        return `<div class="ph ${cur === ph.id ? "cur" : ""}" style="background:${ph.color}"><div class="t">P.${ph.id.slice(1)}</div><div class="n">${ph.name}</div>
          <div class="p">승인 ${s.ok}/${s.total}${s.req ? ` · 검토 ${s.req}` : ""}</div><div class="bar"><i style="width:${pct}%"></i></div></div>`;
      }).join("") + `</div></div></div>`;
  } else {
    h += `<div class="card"><div class="card-h"><h3>프로젝트별 현황</h3></div><div class="tbl-wrap"><table class="t"><thead><tr>
      <th>프로젝트</th><th>현재 단계</th><th>산출물 승인</th><th class="nowrap">진행 업무</th><th class="nowrap">데이터 협의</th><th class="nowrap">진행 전달</th><th class="nowrap">노티 미수신</th><th>지연</th><th>종료</th></tr></thead><tbody>` +
      (activeProjects().map((p) => {
        const a = computeAlerts(p.id); const s = docStats(p.id); const ph = currentPhase(p.id);
        const pct = s.total ? Math.round((s.ok / s.total) * 100) : 0;
        return `<tr><td class="link" onclick="selProject('${p.id}')">${projTag(p.id)}</td>
          <td>${ph ? `<span class="badge" style="background:${phaseColor(ph)};color:#fff">${ph} ${phase(ph).name}</span>` : `<span class="muted">-</span>`}</td>
          <td class="nowrap">${s.ok}/${s.total} <span class="muted">(${pct}%)</span></td>
          <td class="num">${S.tasks.filter((x) => x.projectId === p.id && isOpenTask(x)).length}</td>
          <td class="nowrap">${(() => { const ds = S.datas.filter((x) => x.projectId === p.id && x.status !== "보류"); return ds.length ? `${ds.filter((x) => x.status === "수신 완료").length}/${ds.length} <span class="muted small">수신</span>` : '<span class="muted">-</span>'; })()}</td>
          <td class="num">${S.handoffs.filter((x) => x.projectId === p.id && isOpenHO(x)).length}</td>
          <td class="num">${(() => { const n = a.filter((x) => x.level === "danger").length; return n ? badge(n, "red") : "0"; })()}</td>
          <td class="num">${a.filter((x) => x.level === "warn").length}</td>
          <td class="nowrap">${p.end ? `${p.end} <span class="muted">${dday(p.end)}</span>` : "-"}</td></tr>`;
      }).join("") || `<tr><td colspan="9" class="empty">프로젝트 없음</td></tr>`) + `</tbody></table></div></div>`;
  }

  h += `<div class="grid2" style="margin-top:14px">
    <div class="card"><div class="card-h"><h3>확인 필요</h3><span class="sub">${alerts.length}건 · 노티가 안 온 건 / 내가 처리할 건</span></div>
      ${alerts.length ? alerts.slice(0, 30).map(alertRow).join("") : `<div class="empty">지금은 확인할 게 없어</div>`}</div>
    <div><div class="card"><div class="card-h"><h3>다가오는 일정</h3><span class="sub">오늘부터 14일</span><div class="actions"><button class="btn sm" onclick="selTab('cal')">캘린더</button></div></div>${upcomingList(pid, 14)}</div>
    <div class="card"><div class="card-h"><h3>상태 개요</h3><span class="sub">업무 상태 · 항목 유형</span><div class="actions"><button class="btn sm" onclick="selTab('tasks')">모든 업무 보기</button></div></div><div class="card-b">${statusOverview(pid)}</div></div>
    <div class="card"><div class="card-h"><h3>최근 활동</h3></div><div class="card-b">${recentActivity(pid)}</div></div></div>
  </div>`;
  h += `<div style="margin-top:14px">${missingCard(pid)}</div>`;
  return h;
}
// 프로젝트 한 곳의 현황: 업무 단계 · 열린 이슈 · 메뉴별 화면 진척 · 산출물 (모두 각 메뉴의 데이터 그대로)
function projDash(pid) {
  // 프로젝트 한 곳: 상태 개요 · 메뉴별 화면 (날짜 없는 항목은 아래에서)
  const T = wbsTree(pid), isGrp = (w) => (T.kids[w.code] || []).length || T.level(w) === 1;
  const leafOf = (w) => (isGrp(w) ? (T.kids[w.code] || []).flatMap(leafOf) : [w]);
  const scOf = (w) => S.screens.find((x) => x.id === (w.screenIds || [])[0]);
  const all = T.roots.flatMap(leafOf), avg = (l) => (l.length ? Math.round(l.reduce((a, w) => a + wbsLeafProg(w).progress, 0) / l.length) : 0);
  let h = `<div class="card"><div class="card-h"><h3>상태 개요</h3></div><div class="card-b">${statusOverview3(pid)}</div></div>`;
  // 메뉴(1뎁스)별 화면: 진척 · 화면설계 확정 · 기능정의서 · 테스트 케이스
  const cnt = (l, f) => { const n = l.filter(f).length; return `<span class="${n === l.length && l.length ? "ok-t" : ""}">${n}/${l.length}</span>`; };
  h += `<div class="card" style="margin-top:14px"><div class="card-h"><h3>메뉴별 화면</h3><span class="sub">${all.length}개 화면</span><div class="actions"><button class="btn sm" onclick="selTab('wbs')">WBS</button></div></div>
    <div class="tbl-wrap"><table class="t"><thead><tr><th style="width:1%">ID</th><th>메뉴</th><th style="width:30%">진척</th><th class="nowrap" style="width:1%">화면설계 확정</th><th class="nowrap" style="width:1%">기능정의서</th><th class="nowrap" style="width:1%">테스트 케이스</th></tr></thead><tbody>` +
    (T.roots.map((w) => { const l = leafOf(w), pc = avg(l);
      const late = l.filter((x) => x.end && x.end < today() && wbsLeafProg(x).progress < 100).length;
      return `<tr><td class="mono small nowrap">${esc(w.wid || "")}</td><td><b>${esc(w.title)}</b> <span class="small muted">${l.length}</span>${late ? ` <span class="badge b-red">지연 ${late}</span>` : ""}</td>
        <td><div style="display:flex;align-items:center;gap:8px"><span class="ov-bar"><i style="width:${pc}%"></i></span><span class="small" style="width:36px;text-align:right">${pc}%</span></div></td>
        <td class="nowrap small" style="text-align:center">${cnt(l, (x) => scOf(x)?.status === "확정")}</td>
        <td class="nowrap small" style="text-align:center;cursor:pointer" onclick="selTab('funcs')">${cnt(l, (x) => x.fdDone)}</td>
        <td class="nowrap small" style="text-align:center;cursor:pointer" onclick="selTab('tc')">${cnt(l, (x) => x.tcDone)}</td></tr>`; }).join("")
      || `<tr><td colspan="6" class="empty">메뉴별 WBS가 아직 없어</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
function weekSummary(pid) {
  const t = today(), from = addDays(t, -6), to7 = addDays(t, 7);
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const inW = (d) => d && d.slice(0, 10) >= from && d.slice(0, 10) <= t;
  let done = 0, upd = 0, made = 0;
  S.tasks.filter(sc).forEach((x) => { if (x.status === "완료" && inW(x.updatedAt)) done++; if (inW(x.updatedAt)) upd++; });
  S.handoffs.filter(sc).forEach((h) => { if (h.events.some((e) => e.type === "verified" && inW(e.at))) done++; if (h.events.some((e) => inW(e.at))) upd++; });
  S.docs.filter(sc).forEach((d) => { if (d.history.some((e) => inW(e.at) && /→ 승인/.test(e.text))) done++; if (d.history.some((e) => inW(e.at))) upd++; });
  S.datas.filter(sc).forEach((d) => { if (d.status === "수신 완료" && d.log.some((e) => inW(e.at))) done++; if (d.log.some((e) => inW(e.at))) upd++; });
  S.tcs.filter(sc).forEach((c) => { if (c.result === "Pass" && inW(c.testedAt)) done++; if (inW(c.testedAt)) upd++; });
  ["tasks", "events", "datas", "tcs", "docs", "handoffs", "screens", "notes"].forEach((k) => S[k].filter(sc).forEach((x) => { if (inW(x.createdAt)) made++; }));
  const due = calItems(addDays(t, 1), to7, pid, { event: 0, task: 1, data: 1, ho: 1, doc: 1, recur: 0, wbs: 0 }).filter((i) => !i.done && !i.mid).length;
  return { done, upd, made, due };
}
// 상태 개요 도넛 (업무 상태 분포)
function donut(parts, center, sub) {
  const total = parts.reduce((a, p) => a + p[1], 0), R = 52, C = 2 * Math.PI * R;
  let off = 0;
  const arcs = total ? parts.filter((p) => p[1]).map(([, v, color]) => { const len = (v / total) * C; const a = `<circle r="${R}" cx="70" cy="70" fill="none" stroke="${color}" stroke-width="18" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += len; return a; }).join("") : `<circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--line)" stroke-width="18"/>`;
  return `<div class="donut"><svg viewBox="0 0 140 140" width="140" height="140">${arcs}<text x="70" y="68" text-anchor="middle" class="dn-v">${center}</text><text x="70" y="88" text-anchor="middle" class="dn-l">${sub}</text></svg>
    <div class="dn-legend">${parts.map(([l, v, c]) => `<div><i style="background:${c}"></i>${esc(l)} <b>${v}</b></div>`).join("")}</div></div>`;
}
function statusOverview3(pid) {
  const of = (list, sts) => sts.map(([l, c, f]) => [l, list.filter(f).length, c]);
  const ts = S.tasks.filter((x) => x.projectId === pid), rs = S.risks.filter((x) => x.projectId === pid), ds = S.docs.filter((x) => x.projectId === pid && x.status !== "해당없음");
  // 가운데는 아직 안 끝난 수, 제목 옆에 전체 수
  const box = (title, tab, parts, n) => { const left = parts.filter(([l]) => l !== "완료").reduce((x, p) => x + p[1], 0);
    return `<div class="ov3" style="cursor:pointer" onclick="selTab('${tab}')"><div class="ov3-h">${title} <span class="muted" style="font-weight:500">전체 ${n}</span></div>${donut(parts, left, "남음")}</div>`; };
  return `<div class="ov3-wrap">` +
    box("업무", "tasks", of(ts, [["진행중", "#1d7afc", (x) => x.status === "진행중" && !isFutureTask(x)], ["대기", "#f18d13", (x) => x.status === "대기"], ["예정", "#8590a2", isFutureTask], ["완료", "#22a06b", (x) => x.status === "완료"]]), ts.length) +
    box("이슈 · 리스크", "risks", of(rs, [["오픈", "#e2483d", (x) => (x.status || "오픈") === "오픈"], ["진행", "#1d7afc", (x) => x.status === "진행"], ["완료", "#22a06b", (x) => x.status === "완료"]]), rs.length) +
    box("산출물", "docs", of(ds, DOC_ST.filter((k) => k !== "해당없음").map((k) => [k, { 미착수: "#8590a2", 작성중: "#1d7afc", 검토중: "#f18d13", 완료: "#22a06b" }[k] || "#8590a2", (x) => x.status === k])), ds.length) +
    `</div>`;
}
function statusOverview(pid) {
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const ts = S.tasks.filter(sc);
  const parts = [["진행중", ts.filter((x) => x.status === "진행중" && !isFutureTask(x)).length, "#1d7afc"], ["대기", ts.filter((x) => x.status === "대기").length, "#f18d13"],
    ["예정", ts.filter(isFutureTask).length, "#8590a2"], ["완료", ts.filter((x) => x.status === "완료").length, "#22a06b"]];
  const types = [["task", "업무", ts.length], ["ho", "개발 전달", S.handoffs.filter(sc).length], ["doc", "산출물", S.docs.filter((d) => sc(d) && d.status !== "해당없음").length],
    ["bug", "이슈", S.risks.filter(sc).length], ["wbs", "화면", S.screens.filter(sc).length]];
  const max = Math.max(1, ...types.map((x) => x[2]));
  return `<div class="ov">${donut(parts, ts.length, pid ? "업무" : "전체 업무")}
    <div class="ov-types"><div class="small muted" style="margin-bottom:6px">항목 유형</div>${types.map(([k, l, n]) => `<div class="ov-row">${typeIcon(k)}<span class="tlabel" style="width:78px">${l}</span><span class="ov-bar"><i style="width:${(n / max) * 100}%"></i></span><b>${n}</b></div>`).join("")}</div></div>`;
}
// 아침에 열면 바로 보는 칸: 지난 것 / 오늘 / 이번 주
function todayCard(pid, alerts) {
  const t = today();
  const overdue = alerts.filter((a) => ["마감 지연", "정기 업무 지남", "데이터 미수신", "개발 기한 지남", "승인 회신 없음", "테스트 대기", "결함 미전달", "재테스트 필요", "이슈·리스크 기한 지남", "WBS 지연", "산출물 일정 지연"].includes(a.kind));
  const todays = calItems(t, t, pid, { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 1 }).filter((i) => !i.done);
  const week = calItems(addDays(t, 1), addDays(t, 7), pid, { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 0 }).filter((i) => !i.done);
  const m = missingDates(pid), miss = m.task.length + m.wbs.length + m.doc.length;
  const al = (a) => { const [type, id] = a.ref; const open = { ho: `openHO('${id}')`, doc: `editDoc('${id}')`, wbs: `editWBS('${id}')`, task: `editTask('${id}')`, recur: `editRecur('${id}')`, data: `openData('${id}')`, tc: `editTC('${id}')`, screen: `selProject('${a.pid}');editScreen('${id}')`, req: `editReq('${id}')`, risk: `editRisk('${id}')` }[type];
    return `<div class="td-i" onclick="${open}"><span class="td-k ${a.level}">${a.due ? "지연" : esc(a.kind)}</span>${a.due ? `<span class="td-due">${shortD(a.due).replace(/\(.\)$/, "")} ${a.dueL} · ${a.days}일</span>` : ""}<span class="nm">${esc(a.title)}</span></div>`; };
  const it = (i, d) => `<div class="td-i" onclick="${i.click}">${typeIcon(i.icon || i.kind)}<span class="nm">${d ? `<b>${shortD(i.date)}</b> ` : ""}${esc(i.title)}</span></div>`;
  const col = (title, n, body, empty) => `<div class="td-col"><div class="td-h">${title} <span class="cnt ${n ? "" : "gray"}">${n}</span></div>${body || `<div class="small muted" style="padding:6px 0">${empty}</div>`}</div>`;
  return `<div class="card td"><div class="card-h"><h3>오늘 할 일</h3><span class="sub">${t} (${wd(t)})</span>
      ${miss ? `<div class="actions"><button class="btn sm" onclick="document.getElementById('missingCard')?.scrollIntoView({behavior:'smooth'})">날짜 없는 항목 ${miss}건</button></div>` : ""}</div>
    <div class="td-grid">${col("지난 것 · 확인 필요", overdue.length, overdue.slice(0, 8).map(al).join("") + (overdue.length > 8 ? `<div class="small muted">외 ${overdue.length - 8}건</div>` : ""), "밀린 일 없음")}
      ${col("오늘", todays.length, todays.map((i) => it(i, false)).join(""), "오늘 잡힌 일정 없음")}
      ${col("이번 주", week.length, week.slice(0, 8).map((i) => it(i, true)).join("") + (week.length > 8 ? `<div class="small muted">외 ${week.length - 8}건</div>` : ""), "다음 7일 일정 없음")}</div></div>`;
}
function missingDates(pid) {
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  return {
    task: S.tasks.filter((x) => sc(x) && isOpenTask(x) && !x.due),
    wbs: S.wbs.filter((x) => sc(x) && x.code && x.code.includes(".") && !S.wbs.some((y) => y.projectId === x.projectId && y.code && y.code.startsWith(x.code + ".")) && wbsLeafProg(x).progress < 100 && (!x.start || !x.end)),
    doc: S.docs.filter((x) => sc(x) && !["완료", "해당없음"].includes(x.status) && !x.plan),
  };
}
// 날짜 없는 항목: 여기서 넣지 않고, 눌러서 그 메뉴로 가서 넣음
function missingCard(pid) {
  const m = missingDates(pid), total = m.task.length + m.wbs.length + m.doc.length;
  if (!total) return "";
  const go = (x, tab) => `selProject('${x.projectId}');selTab('${tab}')`;
  const row = (kind, x, title, on) => `<div class="mrow row-click" style="cursor:pointer" onclick="${on}">${typeIcon(kind)}<span class="nm" title="${esc(title)}">${esc(title)}</span>${pid ? "" : `<span class="small muted" style="max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${projTag(x.projectId)}</span>`}</div>`;
  const sec = (l, list, f, tab, tl) => list.length ? `<div class="sec-t" style="display:flex;align-items:center">${l} ${list.length}<span style="flex:1"></span><button class="btn sm ghost" onclick="${pid ? `selTab('${tab}')` : go(list[0], tab)}">${tl} →</button></div>${list.slice(0, 5).map(f).join("")}${list.length > 5 ? `<div class="small muted" style="padding:2px 0 6px">외 ${list.length - 5}건</div>` : ""}` : "";
  return `<div class="card" id="missingCard"><div class="card-h"><h3>날짜 없는 항목</h3><span class="sub">${total}건</span></div><div class="card-b">` +
    sec("마감일 없는 업무", m.task, (x) => row("task", x, x.title, `${go(x, "tasks")};editTask('${x.id}')`), "tasks", "업무") +
    sec("일정 없는 WBS", m.wbs, (x) => row("wbs", x, `${x.wid ? x.wid + " " : ""}${x.title}`, go(x, "wbs")), "wbs", "WBS") +
    sec("계획일 없는 산출물", m.doc, (x) => row("doc", x, `${x.phase} ${x.name}`, go(x, "docs")), "docs", "산출물") +
    `</div></div>`;
}
function alertRow(a) {
  const [type, id] = a.ref;
  const open = { risk: `editRisk('${id}')`, req: `editReq('${id}')`, screen: `selProject('${a.pid}');editScreen('${id}')`, tc: `editTC('${id}')`, data: `openData('${id}')`, ho: `openHO('${id}')`, doc: `editDoc('${id}')`, wbs: `editWBS('${id}')`, task: `editTask('${id}')`, recur: `editRecur('${id}')` }[type];
  let acts = "";
  if (type === "ho" && a.level !== "mine") acts = `<button class="btn sm" onclick="copyNudge('${id}')" title="독촉 문구 복사">문구</button><button class="btn sm" onclick="mailNudge('${id}')" title="메일 작성창 열기">메일</button><button class="btn sm" onclick="openHO('${id}','ack')">회신 기록</button>`;
  if (type === "ho" && a.level === "mine") acts = `<button class="btn sm" onclick="quickEvent('${id}','verified')">검수 완료</button><button class="btn sm" onclick="openHO('${id}','reject')">반려</button>`;
  if (type === "task") acts = `<button class="btn sm" onclick="setTask('${id}','status','완료')">완료</button>`;
  if (type === "doc" && a.kind === "승인 회신 없음") acts = `<button class="btn sm" onclick="setDocStatus('${id}','승인')">승인 받음</button>`;
  return `<div class="alert ${a.level}"><span class="ic"></span><div class="body">
    <div class="k">${a.kind}${S.ui.pid === "all" ? ` · <span class="muted">${esc(projName(a.pid))}</span>` : ""}</div>
    <div class="tt" onclick="${open}">${esc(a.title)}</div><div class="d">${esc(a.desc)}</div></div><div class="acts">${acts}</div></div>`;
}
function recentActivity(pid) {
  const items = [];
  S.handoffs.filter((h) => !pid || h.projectId === pid).forEach((h) => h.events.forEach((e) => items.push({ at: e.at, ts: e.ts || "", html: `<b>[${esc(h.code)}]</b> ${evLabel(e.type)}${e.text ? " — " + esc(e.text.split("\n")[0].slice(0, 60)) : ""}`, cls: RESP_EV.includes(e.type) ? "resp" : MINE_EV.includes(e.type) ? "mine" : "", click: `openHO('${h.id}')` })));
  S.docs.filter((d) => !pid || d.projectId === pid).forEach((d) => d.history.forEach((e) => items.push({ at: e.at, ts: e.ts || "", html: `<b>${esc(d.name)}</b> ${esc(e.text)}`, cls: e.text.includes("승인") ? "resp" : "", click: `editDoc('${d.id}')` })));
  S.tasks.filter((t) => !pid || t.projectId === pid).forEach((t) => (t.log || []).forEach((e) => items.push({ at: e.at, ts: e.ts || "", html: `<b>${esc(t.title)}</b> ${e.type === "status" ? esc(e.text) : "— " + esc(e.text.split("\n")[0].slice(0, 60))}`, cls: e.type === "status" ? "mine" : "resp", click: `editTask('${t.id}')` })));
  const auto = /요구사항에서 옮김|데이터 협의에서 옮김|이 업무로 합침|\(상태 정리\)|\(사업 쪽 관리 항목\)/;
  const real = items.filter((i) => !auto.test(i.html)).sort((a, b) => (b.at + b.ts).localeCompare(a.at + a.ts));
  if (!real.length) return `<div class="empty">아직 기록이 없어</div>`;
  items.length = 0; items.push(...real);
  return `<ul class="tl">` + items.slice(0, 14).map((i) => `<li class="${i.cls}"><div class="h">${shortD(i.at)}${pid ? "" : ""}</div><div class="x" style="cursor:pointer" onclick="${i.click}">${i.html}</div></li>`).join("") + `</ul>`;
}

// ───────────── 보드 (Jira 보드 구조, 기획 흐름 기준) ─────────────
// 카드를 끌어다 놓거나 "다음 →"으로 넘기면 상태가 바뀌고 기록이 남는다.
const BOARDS = {
  // icon: 카드 왼쪽 아래 유형 아이콘, pri: 우선순위
  ho: { icon: hoKind, pri: (x) => x.priority, l: "개발 전달", cols: [["dev", "개발중"], ["done", "테스트"], ["verified", "완료"], ["hold", "보류"]], list: () => S.handoffs,
    st: (x) => hoSimple(x.status), key: (x) => x.code, who: (x) => x.to, due: (x) => x.dueDate, done: ["verified"], open: (x) => `openHO('${x.id}')` },
  tasks: { icon: () => "task", pri: (x) => x.priority, l: "업무", cols: [["진행중", "진행중"], ["대기", "대기 (회신 대기)"], ["완료", "완료"]], list: () => S.tasks.filter((t) => !(t.hoId && S.handoffs.some((h) => h.id === t.hoId))),
    st: (x) => x.status, key: () => "", who: (x) => x.owner, due: (x) => x.due, done: ["완료"], open: (x) => `editTask('${x.id}')` },
  docs: { icon: () => "doc", l: "산출물", cols: DOC_ST.filter((k) => k !== "해당없음").map((k) => [k, k]), list: () => S.docs,
    st: (x) => x.status, key: (x) => `${x.phase} · ${x.version || ""}`, who: (x) => x.owner, due: (x) => x.plan, done: ["완료"], open: (x) => `editDoc('${x.id}')` },
  tc: { icon: (x) => (x.result === "Fail" ? "bug" : "tc"), l: "테스트", cols: TC_RES.map((k) => [k, k]), list: () => S.tcs,
    st: (x) => x.result, key: (x) => x.code, who: (x) => x.tester, due: (x) => x.testedAt, done: ["Pass"], open: (x) => `editTC('${x.id}')` },
  data: { icon: () => "data", l: "데이터 협의", cols: DATA_ST.map((k) => [k, k]), list: () => S.datas,
    st: (x) => x.status, key: (x) => x.org || "기관 미정", who: (x) => x.contact, due: (x) => x.dueDate, done: ["수신 완료"], open: (x) => `openData('${x.id}')` },
};
function boardTitle(b, x) { return b === "docs" ? x.name : b === "tc" ? x.scenario : x.title || x.name; }
function avatar(name) {
  const n = String(name || "").replace(/\(.*?\)|<.*?>/g, "").trim();
  if (!n) return "";
  let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<span class="av" style="background:${PROJ_COLORS[h % PROJ_COLORS.length]}" title="${esc(n)}">${esc(n.slice(0, n.match(/^[가-힣]/) ? 2 : 2).toUpperCase())}</span>`;
}
function renderBoard() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const tabs = (cur) => `<div class="seg"><button class="${cur === "flow" ? "on" : ""}" onclick="S.ui.board='flow';persistUI();render()">업무 흐름</button>${Object.entries(BOARDS).map(([k, v]) => `<button class="${k === cur ? "on" : ""}" onclick="S.ui.board='${k}';persistUI();render()">${v.l}</button>`).join("")}</div>`;
  if (!S.ui.board || S.ui.board === "flow") {
    // 업무 흐름: 업무 화면의 단계 보드와 같은 것 (협의 → 기획 → 개발 → 테스트 → 완료)
    const q = (S.ui.boardQ || "").toLowerCase();
    const list = workItems(pid).filter((w) => !q || (w.title + (w.who || "")).toLowerCase().includes(q)).sort((a, b) => (!a.open) - (!b.open) || (a.due || "9999").localeCompare(b.due || "9999"));
    return pageHead("보드", `${pid ? esc(projName(pid)) + " · " : "전체 프로젝트 · "}협의 → 기획 → 개발 → 테스트 → 완료`, `<button class="btn primary" onclick="editTask()">+ 업무 추가</button>`) +
      `<div class="board-bar">${tabs("flow")}<input class="search" placeholder="카드 검색" value="${esc(S.ui.boardQ || "")}" oninput="S.ui.boardQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>` + flowBoard(list, pid);
  }
  const bk = BOARDS[S.ui.board] ? S.ui.board : "ho", B = BOARDS[bk];
  const q = (S.ui.boardQ || "").toLowerCase(), t = today();
  const alerts = computeAlerts(pid);
  const alertOf = (id) => alerts.find((a) => a.ref[1] === id && a.level === "danger");
  let items = B.list().filter(inScope);
  if (q) items = items.filter((x) => (boardTitle(bk, x) + " " + (B.key(x) || "") + " " + (B.who(x) || "")).toLowerCase().includes(q));
  let h = pageHead("보드", `${pid ? esc(projName(pid)) + " · " : "전체 프로젝트 · "}카드를 끌어다 놓거나 "다음 →"으로 다음 단계로 넘겨`,
    `<button class="btn primary" onclick="boardAdd('${B.cols[0][0]}')">+ 만들기</button>`);
  h += `<div class="board-bar">${tabs(bk)}
    <input class="search" placeholder="카드 검색" value="${esc(S.ui.boardQ || "")}" oninput="S.ui.boardQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)">
    <span class="small muted" style="margin-left:auto">그룹</span><div class="seg">${[["none", "없음"], ...(pid ? [] : [["project", "프로젝트"]]), ...(bk === "tasks" ? [["epic", "분류"]] : [])].map(([k, l]) => `<button class="${(S.ui.boardGroup || "none") === k ? "on" : ""}" onclick="S.ui.boardGroup='${k}';persistUI();render()">${l}</button>`).join("")}</div></div>`;
  const grp = S.ui.boardGroup === "project" && pid ? "none" : S.ui.boardGroup === "epic" && bk !== "tasks" ? "none" : S.ui.boardGroup || "none";
  const lanes = grp === "project" ? activeProjects().map((p) => [projTag(p.id), items.filter((x) => x.projectId === p.id)])
    : grp === "epic" ? [...epicsOf(pid).map((e) => [epicTag(e), items.filter((x) => x.epic === e)]), ["<span class=\"muted\">분류 없음</span>", items.filter((x) => !x.epic)]].filter(([, l]) => l.length)
    : [[null, items]];
  lanes.forEach(([lp, list]) => {
    if (lp) h += `<div class="lane-h">${lp} <span class="muted small">${list.length}</span></div>`;
    h += `<div class="board">` + B.cols.map(([ck, cl], ci) => {
      const isDoneCol = B.done.includes(ck);
      const all = list.filter((x) => B.st(x) === ck).sort((a, b) => isDoneCol ? (B.due(b) || "").localeCompare(B.due(a) || "") : (B.due(a) || "9999").localeCompare(B.due(b) || "9999"));
      const cards = isDoneCol && !S.ui.boardAllDone ? all.slice(0, 8) : all;
      const firstDone = B.cols.findIndex(([k]) => B.done.includes(k));
      const next = ci < firstDone ? B.cols[ci + 1] : null;
      return `<div class="col" data-col="${esc(ck)}" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="boardDrop(event,'${esc(ck)}')">
        <div class="col-h">${esc(cl)} <span class="n">${all.length}</span></div>` +
        cards.map((x) => {
          const due = B.due(x), isDone = B.done.includes(B.st(x));
          const dcls = !due || isDone ? "" : due < t ? "late" : calDays(t, due) <= 3 ? "soon" : "";
          const al = alertOf(x.id);
          return `<div class="kcard" draggable="true" data-id="${x.id}" ondragstart="event.dataTransfer.setData('text/plain','${x.id}');this.classList.add('dragging')" ondragend="this.classList.remove('dragging')">
            <div class="tt" onclick="${B.open(x)}">${esc(boardTitle(bk, x))}</div>${bk === "tasks" && x.epic ? `<div style="margin-top:6px">${epicTag(x.epic)}</div>` : ""}
            ${al ? `<div class="warnline">${esc(al.kind)}</div>` : ""}
            <div class="meta">${typeIcon(B.icon(x))}<span class="key">${esc(B.key(x) || "")}</span>${B.pri ? priIcon(B.pri(x)) : ""}${due ? `<span class="due ${dcls}">${shortD(due)}${isDone ? "" : " " + dday(due)}</span>` : ""}
              ${bk === "tc" && ck === "미수행" ? `<button class="next" onclick="boardMove('${x.id}','Pass')">Pass</button><button class="next" style="color:var(--danger)" onclick="boardMove('${x.id}','Fail')">Fail</button>` : next ? `<button class="next" onclick="boardMove('${x.id}','${esc(next[0])}')" title="${esc(next[1])}(으)로 넘기기">다음 →</button>` : ""}${avatar(B.who(x))}${B.who(x) ? `<span class="kwho">${esc(String(B.who(x)).replace(/<.*?>/g, "").trim())}</span>` : ""}</div></div>`;
        }).join("") +
        (all.length > cards.length ? `<button class="add" onclick="S.ui.boardAllDone=1;render()">최근 ${cards.length}개만 표시 · ${all.length - cards.length}개 더 보기</button>` : isDoneCol && S.ui.boardAllDone && all.length > 8 ? `<button class="add" onclick="S.ui.boardAllDone=0;render()">접기</button>` : "") +
        `<button class="add" onclick="boardAdd('${esc(ck)}')">+ 만들기</button></div>`;
    }).join("") + `</div>`;
  });
  return h;
}
function boardDrop(ev, col) {
  ev.preventDefault(); ev.currentTarget.classList.remove("over");
  const id = ev.dataTransfer.getData("text/plain"); if (id) boardMove(id, col);
}
function boardMove(id, col) {
  const bk = S.ui.board in BOARDS ? S.ui.board : "ho";
  if (bk === "ho") {
    const h = S.handoffs.find((x) => x.id === id); if (!h || h.status === col) return;
    if (col === "sent") { h.sentAt = h.sentAt || today(); pushEvent(h, { type: "sent", at: today(), text: (h.events.some((e) => e.type === "sent") ? "재전달" : "기획 전달") + (h.to ? ` → ${h.to}` : "") }); h.status = "sent"; }
    else if (col === "plan" || col === "hold") noteStatus(h, col, "보드에서 이동");
    else pushEvent(h, { type: { ack: "ack", dev: "progress", done: "done", verified: "verified" }[col], at: today(), text: "보드에서 이동" });
    commit(); toast(`[${h.code}] ${hoStLabel(col)}`);
  } else if (bk === "tasks") setTask(id, "status", col);
  else if (bk === "docs") setDocStatus(id, col);
  else if (bk === "data") setData(id, "status", col);
  else if (bk === "tc") setTC(id, "result", col);
}
function boardAdd(col) {
  const bk = S.ui.board in BOARDS ? S.ui.board : "ho";
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const pid = S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id;
  if (bk === "ho") {
    editHO(null, { projectId: pid });
  } else if (bk === "tasks") editTask(null, { status: col, projectId: pid });
  else if (bk === "docs") editDoc(null, "P1", col);
  else if (bk === "data") editData(null, { status: col, projectId: pid });
  else if (bk === "tc") editTC(null, { projectId: pid });
}

// ───────────── 만들기 (Jira '+ 만들기'처럼 어디서든) ─────────────
const QUICK = [
  ["task", "업무·일정", "할 일·회의·출장", () => editTask()],
  ["risk", "이슈·리스크", "리스크·이슈·결정", () => editRisk()],
  ["req", "요구사항", "REQ 등록", () => editReq()],
  ["note", "메모·회의록", "양식 고르기", () => { selTab("notes"); newNote(); }],
  ["proj", "프로젝트", "새 사업 등록", () => editProject()],
];
function quickCreate() { if (window.__reactModals?.quickCreate) return window.__reactModals.quickCreate(...arguments);
  if (!activeProjects().length) { editProject(); return; }
  const icon = { ms: "event", risk: "bug", req: "doc", note: "doc" };
  openModal("만들기", `<div class="small muted" style="margin-bottom:8px">${S.ui.pid !== "all" ? esc(projName(S.ui.pid)) + "에" : "첫 프로젝트에 (창에서 바꿀 수 있어)"} 만들어. 단축키: 화면 어디서든 <b>C</b></div>` +
    QUICK.map(([k, l, d], i) => `<div class="mrow" style="cursor:pointer" onclick="closeModal();QUICK[${i}][3]()">${typeIcon(icon[k] || k)}<span class="nm"><b>${l}</b></span><span class="small muted">${d}</span><span class="small muted mono">${i + 1}</span></div>`).join(""),
    [{ l: "취소", fn: closeModal }]);
  quickOpen = true;
}
let quickOpen = false;

// ───────────── 바탕화면 알림 ─────────────
// 앱이 열려 있는 동안 30분마다 '빨간 경고'를 확인해서, 오늘 아직 알리지 않은 것만 윈도우 알림으로 띄운다.
const NOTIFY_KINDS = ["개발 기한 지남", "데이터 미수신", "승인 회신 없음", "이슈·리스크 기한 지남", "마감 지연"];
function enableNotify() {
  if (!("Notification" in window)) { toast("이 브라우저는 바탕화면 알림을 지원하지 않아"); return; }
  Notification.requestPermission().then((p) => { toast(p === "granted" ? "바탕화면 알림 켜짐" : "알림 권한이 거부됐어 — 브라우저 사이트 설정에서 허용해줘"); if (p === "granted") checkNotify(true); });
}
function notifiedLog() { try { return JSON.parse(localStorage.getItem(STORE_KEY + ":notified")) || { date: "", keys: [] }; } catch (e) { return { date: "", keys: [] }; } }
function pendingNotifications() {
  const t = today(), nf = notifiedLog(), sent = nf.date === t ? nf.keys : [];
  return computeAlerts(null).filter((a) => NOTIFY_KINDS.includes(a.kind) && !sent.includes(a.kind + ":" + a.ref[1]));
}
function checkNotify(force) {
  if (S.settings.desktopNotify !== "on" || !("Notification" in window) || Notification.permission !== "granted") return [];
  const list = pendingNotifications(); if (!list.length) return [];
  const t = today();
  const nf = notifiedLog(); if (nf.date !== t) { nf.date = t; nf.keys = []; }
  nf.keys.push(...list.map((a) => a.kind + ":" + a.ref[1]));
  try { localStorage.setItem(STORE_KEY + ":notified", JSON.stringify(nf)); } catch (e) {}
  const head = list.slice(0, 3).map((a) => `${a.kind}: ${a.title}`).join("\n");
  try {
    const n = new Notification(`Planner Desk · 확인 필요 ${list.length}건`, { body: head + (list.length > 3 ? `\n외 ${list.length - 3}건` : ""), tag: "planner-desk" });
    n.onclick = () => { window.focus(); S.ui.tab = "dash"; persistUI(); render(); n.close(); };
  } catch (e) {}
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
  S.tasks.filter(live).forEach((x) => hit(x.title, x.owner, x.memo, x.epic) && add("업무", "task", x, x.title, `${x.status}${x.due ? " · 마감 " + shortD(x.due) : ""}`, () => editTask(x.id)));
  S.handoffs.filter(live).forEach((x) => hit(x.code, x.title, x.to, x.memo) && add("개발 전달", hoKind(x), x, `[${x.code}] ${x.title}`, hoStLabel(x.status), () => openHO(x.id)));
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
let gSel = 0, gList = [];
function gSearch(q) {
  const box = $("gres"); gList = gSearchItems(q).slice(0, 40); gSel = 0;
  if (!q.trim()) { box.classList.remove("open"); return; }
  const mark = (t) => { const i = t.toLowerCase().indexOf(q.trim().toLowerCase()); return i < 0 ? esc(t) : esc(t.slice(0, i)) + "<mark>" + esc(t.slice(i, i + q.trim().length)) + "</mark>" + esc(t.slice(i + q.trim().length)); };
  let html = "", last = "";
  gList.forEach((r, i) => {
    if (r.group !== last) { html += `<div class="gh">${r.group}</div>`; last = r.group; }
    html += `<div class="gi ${i === gSel ? "on" : ""}" data-i="${i}" onmousedown="gOpen(${i})">${typeIcon(r.kind)}<span class="nm">${mark(r.title)}</span><span class="sub">${esc(r.sub || "")}</span><span class="sub">${projTag(r.pid)}</span></div>`;
  });
  box.innerHTML = html || `<div class="empty">"${esc(q)}" 결과 없음</div>`;
  box.classList.add("open");
}
function gKey(e) {
  const items = [...document.querySelectorAll("#gres .gi")];
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); if (!items.length) return;
    gSel = (gSel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items.forEach((el, i) => el.classList.toggle("on", i === gSel)); items[gSel].scrollIntoView({ block: "nearest" });
  } else if (e.key === "Enter" && gList[gSel]) { e.preventDefault(); gOpen(gSel); }
  else if (e.key === "Escape") { $("gres").classList.remove("open"); e.target.blur(); }
}
function gOpen(i) {
  const r = gList[i]; if (!r) return;
  $("gres").classList.remove("open"); $("gq").blur();
  r.open();
}

// ───────────── 타임라인 (Jira 타임라인 구조) ─────────────
// 막대 = 시작~종료. 날짜 없는 항목은 그 자리에서 바로 날짜를 입력한다.
const TL_KIND = {
  wbs: { l: "WBS", list: () => S.wbs, title: (x) => (x.code ? x.code + " " : "") + x.title, s: "start", e: "end", who: (x) => x.owner, st: (x) => `${wbsLeafProg(x).progress}%`, done: (x) => wbsLeafProg(x).progress >= 100, open: (x) => `editWBS('${x.id}')` },
  task: { l: "업무", list: () => S.tasks, title: (x) => x.title, s: "start", e: "due", who: (x) => x.owner, st: (x) => x.status, done: (x) => !isOpenTask(x), open: (x) => `editTask('${x.id}')` },
  ho: { noStartFill: true, l: "개발 전달", list: () => S.handoffs, title: (x) => `[${x.code}] ${x.title}`, s: "sentAt", e: "dueDate", who: (x) => x.to, st: (x) => hoStLabel(x.status), done: (x) => ["verified"].includes(x.status), open: (x) => `openHO('${x.id}')`, icon: hoKind },
  data: { l: "데이터 협의", list: () => S.datas, title: (x) => `${x.org ? x.org + " · " : ""}${x.name}`, s: "requestedAt", e: "dueDate", who: (x) => x.contact, st: (x) => x.status, done: (x) => x.status === "수신 완료", open: (x) => `openData('${x.id}')` },
  doc: { l: "산출물 계획", list: () => S.docs, title: (x) => x.name, s: null, e: "plan", who: (x) => x.owner, st: (x) => x.status, done: (x) => ["완료", "해당없음"].includes(x.status), open: (x) => `editDoc('${x.id}')` },
};
const TL_ZOOM = { day: { l: "일", days: 21, px: 64 }, week: { l: "주", days: 42, px: 30 }, month: { l: "월", days: 120, px: 9 }, year: { l: "년" }, all: { l: "전체" } };
const TL_COL = { wbs: "wbs", task: "tasks", ho: "handoffs", data: "datas", doc: "docs" };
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
// 프로젝트·단계 접기/펴기 (접은 상태는 기억)
function tlFoldBtn(r) {
  return `<button class="tl-fold" onclick="tlFold('${r.fk}')" title="${r.folded ? "펼치기" : "접기"}"><svg class="ico" viewBox="0 0 24 24" style="width:14px;height:14px;margin:0"><path d="${r.folded ? "m9 18 6-6-6-6" : "m6 9 6 6 6-6"}"/></svg></button>`;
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
            if (!fold[fk]) ch.forEach((c) => walk(c, lv + 1));
          } else {
            rows.push({ kind: k, x: w, K, indent: lv + 1 });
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
      } else items.sort((a, b) => (a[K.e] || "9").localeCompare(b[K.e] || "9")).forEach((x) => rows.push({ kind: k, x, K }));
    });
    const fk = `p:${p.id}`;
    if (rows.length || pid) out.push({ grp: true, p, n: rows.filter((r) => !r.epic).length, fk, folded: !!fold[fk] }, ...(fold[fk] ? [] : rows));
  });
  return out;
}
function renderTimeline() {
  if (!TL_ZOOM[S.ui.tlZoom]) S.ui.tlZoom = "year";   // 예전 '분기' 보기 → 연도
  const set = projSet("tlProjs"), pid = set.length ? set : null, t = today();
  const rows = tlRows(pid);
  const { z, r0, r1 } = tlRange(rows), W = z.days * z.px;
  const x = (d) => calDays(r0, d) * z.px;
  let h = pageHead("타임라인", `${pid ? pid.map((i) => esc(projName(i))).join(", ") : "전체 프로젝트"} · 막대를 끌어 일정 이동, 오른쪽 끝을 끌어 기간 조정 · 날짜 없는 항목은 그 자리에서 입력`,
    `<button class="btn primary" onclick="tlAdd()">+ 추가</button>`);
  const anc = parseD(S.ui.tlAnchor || t), per = tlPeriod(rows);
  // 정부사업은 연차별 점검: 프로젝트 하나를 볼 때 차년도 기간으로
  const tlTitle = S.ui.tlZoom === "all" ? (per.start && per.end ? `${per.start.replace(/-/g, ".")} ~ ${per.end.replace(/-/g, ".")}` : "전체 기간")
    : S.ui.tlZoom === "year" ? tlYearSpan(pid).title : `${anc.getFullYear()}년 ${anc.getMonth() + 1}월`;
  const tog = (on, js, label, icon = "") => `<button class="chip kchip ${on ? "active" : ""}" onclick="${js};persistUI();render()" title="${on ? "누르면 끄기" : "누르면 켜기"}">${icon}${label}</button>`;
  h += `<div class="cal-bar"><button class="btn sm icon-btn" onclick="tlShift(-1)" title="이전" aria-label="이전">${ICO_PREV}</button><b class="cal-title">${tlTitle}</b><button class="btn sm icon-btn" onclick="tlShift(1)" title="다음" aria-label="다음">${ICO_NEXT}</button>
    <button class="btn sm ghost" onclick="S.ui.tlAnchor='';render()">오늘</button>
    <span class="f-right" style="align-items:center">
      <input class="search" placeholder="타임라인 검색" value="${esc(S.ui.tlQ || "")}" oninput="S.ui.tlQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)">
      <div class="seg">${Object.entries(TL_ZOOM).map(([k, v]) => `<button class="${S.ui.tlZoom === k ? "on" : ""}" onclick="S.ui.tlZoom='${k}';persistUI();render()">${v.l}</button>`).join("")}</div></span></div>`;
  h += `<div class="filters">${projChips("tlProjs")}<span class="f-sep"></span>${Object.entries(TL_KIND).map(([k, K]) => tog(S.ui.tlKinds[k], `S.ui.tlKinds.${k}=S.ui.tlKinds.${k}?0:1`, K.l, typeIcon(k))).join("")}
    <span class="f-right">${tog(S.ui.tlHideDone, "S.ui.tlHideDone=S.ui.tlHideDone?0:1", "완료 숨기기")}${tog(S.ui.tlMissing, "S.ui.tlMissing=S.ui.tlMissing?0:1", "날짜 없는 항목")}</span></div>`;
  // 머리줄 칸
  const cells = [];
  if (S.ui.tlZoom === "week" || S.ui.tlZoom === "day") for (let i = 0; i < z.days; i++) {
    const d = addDays(r0, i), dt = parseD(d), hn = holidayName(d);
    const lb = S.ui.tlZoom === "day" ? `${dt.getMonth() + 1}/${dt.getDate()} ${"일월화수목금토"[dt.getDay()]}${hn ? " " + hn : ""}` : `${dt.getDate() === 1 || i === 0 ? dt.getMonth() + 1 + "/" : ""}${dt.getDate()}`;
    cells.push([x(d), z.px, lb, hn ? "hol" : dt.getDay() === 0 || dt.getDay() === 6 ? "we" : "", hn]);
  }
  else if (S.ui.tlZoom === "month") for (let d = r0; d <= r1; d = addDays(d, 7)) cells.push([x(d), 7 * z.px, shortD(d).replace(/\(.*\)/, ""), false]);
  else for (let d = r0; d <= r1; ) { const dt = parseD(d), n = fmtD(new Date(dt.getFullYear(), dt.getMonth() + 1, 1)); cells.push([x(d), calDays(d, n) * z.px, `${dt.getMonth() + 1}월`, false]); d = n; }
  // 위 줄: 연·월 (어느 달을 보고 있는지 항상 보이게)
  const months = [];
  for (let d = r0; d <= r1; ) { const dt = parseD(d), n = fmtD(new Date(dt.getFullYear(), dt.getMonth() + 1, 1)); months.push([x(d), Math.min(calDays(d, n), calDays(d, r1) + 1) * z.px, `${dt.getFullYear()}년 ${dt.getMonth() + 1}월`]); d = n; }
  const monRow = months.map(([l, w, lb]) => `<div class="tl-cell mon" style="left:${l}px;width:${w}px">${w > 60 ? lb : w > 26 ? lb.replace(/^\d+년 /, "") : ""}</div>`).join("");
  const grid = cells.map(([l, w, lb, we, hn]) => `<div class="tl-cell ${we || ""}" style="left:${l}px;width:${w}px"${hn ? ` title="${esc(hn)}"` : ""}>${lb}</div>`).join("");
  const gridBody = cells.map(([l, w, , we]) => `<div class="tl-cell ${we || ""}" style="left:${l}px;width:${w}px"></div>`).join("");
  const todayLine = t >= r0 && t <= r1 ? `<div class="tl-today" style="left:${x(t) + z.px / 2}px"></div>` : "";
  let L = `<div class="tl-h mon"></div><div class="tl-h" style="padding:0 10px">항목<span style="margin-left:auto">상태 · 담당</span></div>`, R = `<div class="tl-h mon" style="width:${W}px">${monRow}</div><div class="tl-h" style="width:${W}px">${grid}</div>`;
  rows.forEach((r) => {
    if (r.grp) {
      L += `<div class="tl-r grp">${tlFoldBtn(r)}${projTag(r.p.id)} <span class="muted small">${r.n}</span>${r.p.start && r.p.end ? ` <span class="small muted" style="font-weight:400;cursor:pointer" onclick="editProject('${r.p.id}')" title="사업 기간 바꾸기">${shortD(r.p.start)} ~ ${shortD(r.p.end)}</span>` : ` <span class="small" style="font-weight:600;color:var(--warn);cursor:pointer" onclick="editProject('${r.p.id}')" title="프로젝트 정보에서 시작·종료일 입력">사업 기간 입력</span>`}<button class="tl-add" title="이 프로젝트에 추가" onclick="tlAdd('${r.p.id}')">+</button></div>`;
      R += `<div class="tl-r grp" style="width:${W}px">${r.p.start && r.p.end ? tlSpan(r.p.start, r.p.end, x, z, r0, r1, "#8590a2", "", "epic", "") : ""}${todayLine}</div>`;
      return;
    }
    if (r.epic) {
      L += `<div class="tl-r epic" style="padding-left:${8 + (r.lvl || 0) * 16}px">${tlFoldBtn(r)}<span style="width:10px;height:10px;border-radius:2px;background:${r.color};flex:none"></span><span class="nm"${r.wid ? ` onclick="editWBS('${r.wid}')" style="cursor:pointer"` : ""}>${esc(r.title)}</span><span class="who">${esc(r.st)}</span>${r.wid ? "" : `<button class="tl-add" title="이 단계에 WBS 작업 추가" onclick="editWBS(null,'${r.phase}','${r.pid}')">+</button>`}</div>`;
      R += `<div class="tl-r" style="width:${W}px">${gridBody}${r.s ? tlSpan(r.s, r.e, x, z, r0, r1, r.color, "", "epic", "") : ""}${todayLine}</div>`;
      return;
    }
    const { x: it, K, kind } = r, s0 = K.s ? it[K.s] : "", e0 = it[K.e], done = K.done(it);
    const icon = typeIcon(K.icon ? K.icon(it) : kind), color = TYPE_ICON[K.icon ? K.icon(it) : kind][0];
    L += `<div class="tl-r" style="padding-left:${typeof r.indent === "number" ? 14 + r.indent * 16 : r.indent ? 30 : 10}px">${icon}<span class="nm" onclick="${K.open(it)}" title="${esc(K.title(it))}">${esc(K.title(it))}</span><span class="who">${esc(K.st(it))}${K.who(it) ? " · " + esc(K.who(it)) : ""}</span><button class="tl-del" title="삭제" onclick="tlDel('${kind}','${it.id}')">×</button></div>`;
    let bar = "";
    if (!e0) bar = `<div class="tl-fill"><span>${s0 ? "마감 없음" : "날짜 없음"}</span>${K.s && !s0 && !K.noStartFill ? `<input type="date" title="시작" onchange="tlSet('${kind}','${it.id}','${K.s}',this.value)">` : ""}<input type="date" title="${K.s ? (kind === "ho" ? "완료 예정" : "종료·마감") : "계획일"}" onchange="tlSet('${kind}','${it.id}','${K.e}',this.value)"></div>`;
    else if (!K.s || !s0) bar = tlMilestone(e0, x, r0, r1, color, K.open(it), K.title(it), done, `data-k="${kind}" data-id="${it.id}" data-e="${K.e}"`);
    else bar = tlSpan(s0, e0, x, z, r0, r1, color, K.open(it), done ? "done" : !done && e0 < t ? "late" : "", K.title(it), `data-k="${kind}" data-id="${it.id}" data-s="${K.s}" data-e="${K.e}"`);
    R += `<div class="tl-r" style="width:${W}px">${gridBody}${bar}${todayLine}</div>`;
  });
  if (rows.length <= (pid ? pid.length : 0)) L += `<div class="empty">표시할 항목이 없어</div>`;
  h += `<div class="tlw"><div class="tl-left">${L}</div><div class="tl-right" id="tlRight" data-px="${z.px}">${R}</div></div>`;
  return h;
}
function tlSpan(s0, e0, x, z, r0, r1, color, click, cls, title, data = "") {
  if (e0 < s0) [s0, e0] = [e0, s0];
  if (e0 < r0 || s0 > r1) return "";
  const a = s0 < r0 ? r0 : s0, b = e0 > r1 ? r1 : e0;
  const w = Math.max(z.px, (calDays(a, b) + 1) * z.px);
  return `<div class="tl-bar ${cls} ${data ? "drag" : ""}" ${data} style="left:${x(a)}px;width:${w}px;background:${color}" ${click ? `onclick="if(!window._tlDragged){${click}}"` : ""} title="${esc(title)} ${s0} ~ ${e0}">${w > 70 && title ? esc(title) : ""}${data ? `<i class="tl-grip"></i>` : ""}</div>`;
}
function tlMilestone(d, x, r0, r1, color, click, title, done, data = "") {
  if (!d || d < r0 || d > r1) return "";
  return `<div class="tl-ms ${data ? "drag" : ""}" ${data} style="left:${x(d)}px;background:${color};${done ? "opacity:.45" : ""}" onclick="if(!window._tlDragged){${click}}" title="${esc(title)} ${d}"></div>`;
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
// 타임라인에서 바로 추가 · 삭제
function tlAdd(pid) { if (window.__reactModals?.tlAdd) return window.__reactModals.tlAdd(...arguments);
  pid = pid || (S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id);
  if (!pid) { toast("프로젝트를 먼저 만들어줘"); return; }
  const go = (fn) => `closeModal();S.ui.pid='${pid}';${fn}`;
  const opt = (fn, l, d) => `<button class="btn" style="display:block;width:100%;text-align:left;margin-bottom:8px;padding:10px 12px" onclick="${go(fn)}"><b>${l}</b><div class="small muted">${d}</div></button>`;
  openModal(`타임라인에 추가 · ${esc(projName(pid))}`,
    opt("editWBS(null,'')", "WBS 작업", "단계별 작업 · 시작~종료 막대") +
    opt("editTask(null,{start:today(),due:addDays(today(),7)})", "업무", "시작일~마감 막대") +
    opt("editData()", "데이터 협의", "요청일~수신 예정일") +
    opt(`editProject('${pid}')`, "사업 기간", "프로젝트 줄의 전체 기간 막대 (시작·종료일)"), [{ l: "취소", fn: closeModal }]);
}
function tlDel(kind, id) {
  const K = TL_KIND[kind], it = K.list().find((x) => x.id === id); if (!it) return;
  if (!confirm(`'${K.title(it)}' (${K.l})을 삭제할까?`)) return;
  S[TL_COL[kind]] = S[TL_COL[kind]].filter((x) => x.id !== id);
  commit(); toast("삭제했어", true);
}
function tlSet(kind, id, field, val) {
  const it = TL_KIND[kind].list().find((x) => x.id === id); if (!it) return;
  if (badPeriod(it, field, val)) return;
  it[field] = val; if ("updatedAt" in it || kind === "task") it.updatedAt = new Date().toISOString();
  commit(); toast("날짜 저장");
}

// ───────────── 캘린더 ─────────────
// 기간 안의 표시 항목: 일정 · 업무 마감 · 개발 완료예정 · 산출물 계획 · 정기 업무 · WBS
const calSpan = (t) => !!(t.start && t.due && t.start < t.due && calDays(t.start, t.due) <= 14);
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
  // 업무 = 일정: 짧은 기간(2주 이내)은 시작~마감 매일, 긴 업무는 마감일에만, 마감이 없으면 시작일에
  if (kinds.task) S.tasks.filter(sc).forEach((t) => {
    const ex = (d) => ({ done: t.status === "완료", mid: d !== (t.due || t.start) });
    if (calSpan(t)) { for (let d = t.start > from ? t.start : from; d <= t.due && d <= to; d = addDays(d, 1)) add(d, "task", t.title, t, `editTask('${t.id}')`, ex(d)); }
    else if (inR(t.due || t.start)) add(t.due || t.start, "task", t.title, t, `editTask('${t.id}')`, ex(t.due || t.start));
  });
  if (kinds.ho) S.handoffs.filter(sc).forEach((h) => { if (inR(h.dueDate) && h.status !== "hold" && !(kinds.task && taskOfHO(h)?.due)) add(h.dueDate, "ho", `[${h.code}] ${h.title}`, h, `openHO('${h.id}')`, { done: ["done", "verified"].includes(h.status), icon: hoKind(h) }); });
  if (kinds.doc) S.docs.filter(sc).forEach((d) => { if (inR(d.plan) && d.status !== "해당없음") add(d.plan, "doc", d.name, d, `editDoc('${d.id}')`, { done: d.status === "완료" }); });
  if (kinds.recur) S.recurring.filter(sc).forEach((r) => recurDates(r, from, to).forEach((d) => add(d, "recur", r.title, r, `editRecur('${r.id}')`)));
  if (kinds.wbs) S.wbs.filter(sc).forEach((w) => {
    if (inR(w.start)) add(w.start, "wbs", "시작 " + w.title, w, `editWBS('${w.id}')`, { edge: "start" });
    if (inR(w.end) && w.end !== w.start) add(w.end, "wbs", "종료 " + w.title, w, `editWBS('${w.id}')`, { edge: "end", done: wbsLeafProg(w).progress >= 100 });
  });
  // 지연: 날짜가 지났는데 아직 안 끝난 마감성 항목 (일정·WBS 시작은 제외)
  const t = today();
  out.forEach((i) => (i.late = !i.done && i.date < t && i.kind !== "event" && i.kind !== "recur" && i.edge !== "start" && !i.mid));
  const order = { event: 0, recur: 1, task: 2, data: 3, ho: 4, doc: 5, wbs: 6 };
  return out.sort((a, b) => a.date.localeCompare(b.date) || b.late - a.late || order[a.kind] - order[b.kind]);
}
// 캘린더에서 볼 프로젝트: 사이드바에서 하나 골랐으면 그것, 전체 보기면 칩으로 고른 것들(없으면 전부)
// 캘린더·타임라인 공통 (key = calProjs / tlProjs)
function projSet(key) {
  if (S.ui.pid !== "all") return [S.ui.pid];
  return (S.ui[key] || []).filter((id) => proj(id) && !proj(id).archived);
}
function toggleProjSet(key, id) {
  let set = projSet(key);
  if (id === "all") set = [];
  else set = set.includes(id) ? set.filter((x) => x !== id) : [...set, id];
  if (set.length === activeProjects().length) set = [];
  S.ui.pid = "all"; S.ui[key] = set; persistUI(); render();
}
function projChips(key) {
  const set = projSet(key);
  return `<button class="chip ${set.length ? "" : "active"}" onclick="toggleProjSet('${key}','all')">전체</button>${activeProjects().map((p) => `<button class="chip ${set.includes(p.id) ? "active" : ""}" onclick="toggleProjSet('${key}','${p.id}')" title="${set.includes(p.id) ? "누르면 빼기" : "누르면 같이 보기"}">${projTag(p.id)}</button>`).join("")}`;
}
function calProjSet() { return projSet("calProjs"); }
const ICO_PREV = '<svg class="ico" viewBox="0 0 24 24"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>', ICO_NEXT = '<svg class="ico" viewBox="0 0 24 24"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>';
function renderCal() {
  const set = calProjSet(), pid = set.length ? set : null;
  const ym = S.ui.calMonth || today().slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const rows = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const start = fmtD(new Date(y, m - 1, 1 - first.getDay()));
  const byDay = {};
  calItems(start, addDays(start, rows * 7 - 1), pid).forEach((i) => (byDay[i.date] = byDay[i.date] || []).push(i));
  const t = today(), sel = S.ui.calSel || t;
  let h = pageHead("캘린더", "",
    `<button class="btn primary" onclick="editEvent(null,'${sel}')">+ 일정 추가</button>`);
  h += `<div class="cal-bar"><button class="btn sm icon-btn" onclick="calMove(-1)" title="이전 달" aria-label="이전 달">${ICO_PREV}</button><b class="cal-title">${y}년 ${m}월</b><button class="btn sm icon-btn" onclick="calMove(1)" title="다음 달" aria-label="다음 달">${ICO_NEXT}</button>
    <button class="btn sm ghost" onclick="S.ui.calMonth='';S.ui.calSel='';render()">오늘</button></div>`;
  // Jira 빠른 필터처럼: 칩은 항상 보이고 여러 개 켜고 끌 수 있음. [전체]는 모두
  h += `<div class="filters">${projChips("calProjs")}
    <span class="f-right">${CAL_KINDS.map(([k, l]) => `<button class="chip kchip ${S.ui.calKinds[k] ? "active" : ""}" onclick="S.ui.calKinds.${k}=S.ui.calKinds.${k}?0:1;persistUI();render()" title="${S.ui.calKinds[k] ? "누르면 숨기기" : "누르면 보이기"}">${typeIcon(k)}${l}</button>`).join("")}</span></div>`;
  h += `<div class="cal">` + [..."일월화수목금토"].map((d, i) => `<div class="dow ${i === 0 ? "sun" : i === 6 ? "sat" : ""}">${d}</div>`).join("");
  for (let i = 0; i < rows * 7; i++) {
    const d = addDays(start, i), dt = parseD(d), list = byDay[d] || [];
    h += `<div class="day ${dt.getMonth() !== m - 1 ? "out" : ""} ${d === t ? "today" : ""} ${d === sel ? "sel" : ""}" onclick="calPick('${d}')" ondragover="event.preventDefault();this.classList.add('drop')" ondragleave="this.classList.remove('drop')" ondrop="calDrop(event,'${d}')">
      <div class="num ${dt.getDay() === 0 || holidayName(d) ? "sun" : dt.getDay() === 6 ? "sat" : ""}">${dt.getDate()}</div>${holidayName(d) ? `<span class="hol">${esc(holidayName(d))}</span>` : ""}${list.length ? `<div class="dn">${list.length}</div>` : ""}` +
      list.slice(0, 4).map(calPill).join("") + (list.length > 4 ? `<div class="more">+${list.length - 4}건 더</div>` : "") + `</div>`;
  }
  h += `</div>`;
  // 좁은 화면: 칸에는 건수만, 이 달 일정은 목록으로
  const monthItems = calItems(`${ym}-01`, fmtD(new Date(y, m, 0)), pid);
  h += `<div class="card cal-agenda"><div class="card-h"><h3>${m}월 일정</h3><span class="sub">${monthItems.length}건</span></div>${itemList(monthItems, true)}</div>`;
  const selItems = calItems(sel, sel, pid);
  h += `<div class="grid2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>${sel} (${wd(sel)})</h3><span class="sub">${selItems.length}건</span>
      <div class="actions"><button class="btn sm" onclick="editEvent(null,'${sel}')">+ 일정</button><button class="btn sm" onclick="editTask(null,{due:'${sel}'})">+ 업무</button></div></div>${itemList(selItems, false)}</div>
    <div class="card"><div class="card-h"><h3>다가오는 14일</h3></div>${upcomingList(pid, 14)}</div></div>`;
  return h;
}
function calPill(i) {
  const tag = CAL_TAG[i.kind];
  const drag = i.kind === "recur" ? "" : ` draggable="true" ondragstart="calDrag(event,'${i.kind}|${i.id}|${i.date}|${i.edge || ""}')"`;
  return `<div class="pill ${i.done ? "done" : ""} ${i.late ? "late" : ""}"${drag} title="${esc(projName(i.pid))} · ${esc((tag ? tag + " · " : "") + i.title)}${i.late ? ` · ${calDays(i.date)}일 지남` : ""}${drag ? " · 끌어서 날짜 변경" : ""}" onclick="event.stopPropagation();${i.click}">${typeIcon(i.icon || i.kind)}${esc(i.title)}</div>`;
}
function itemList(items, showDate) {
  if (!items.length) return `<div class="empty">일정 없음</div>`;
  return items.map((i) => `<div class="alert" style="cursor:pointer" onclick="${i.click}"><span class="ic" style="background:${projColor(i.pid)}"></span><div class="body">
    <div class="d">${showDate ? `<b>${shortD(i.date)}</b> · ` : ""}${esc(CAL_TAG[i.kind] || i.sub || "일정")} · ${esc(projName(i.pid))}${i.late ? `<span class="late-tag">${calDays(i.date)}일 지남</span>` : ""}</div>
    <div class="tt" style="${i.done ? "text-decoration:line-through;color:var(--faint)" : ""}">${typeIcon(i.icon || i.kind)}<span class="tlabel">${esc(i.title)}</span></div></div>${i.late ? calIssueBtn(i) : ""}</div>`).join("");
}
function upcomingList(pid, n) {
  const t = today();
  return itemList(calItems(t, addDays(t, n), pid, { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 0 }).filter((i) => !i.done).slice(0, 25), true);
}
function calMove(k) {
  const [y, m] = (S.ui.calMonth || today().slice(0, 7)).split("-").map(Number);
  const d = new Date(y, m - 1 + k, 1);
  S.ui.calMonth = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; S.ui.calSel = ""; persistUI(); render();
}
function calPick(d) { S.ui.calSel = d; render(); }
// 캘린더 항목 원본 목록
const CAL_SRC = { event: () => S.events, task: () => S.tasks, data: () => S.datas, ho: () => S.handoffs, doc: () => S.docs, recur: () => S.recurring, wbs: () => S.wbs };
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
    // 기간으로 보이는 업무는 통째로, 아니면 마감일(없으면 시작일)만 옮김
    if (calSpan(x)) { const n = calDays(from, to); x.start = addDays(x.start, n); x.due = addDays(x.due, n); }
    else if (x.due) { x.due = to; if (x.start && x.start > to) x.start = to; }
    else x.start = to;
  } else x[{ data: "dueDate", ho: "dueDate", doc: "plan" }[kind]] = to;
  if ("updatedAt" in x || kind === "task") x.updatedAt = new Date().toISOString();
  S.ui.calSel = to; commit(); toast(`${shortD(to)}(으)로 옮겼어`);
}
// 밀린 항목 → 이슈 등록 (이미 등록했으면 그 이슈로)
function calIssueBtn(i) {
  const r = S.risks.find((x) => x.srcRef === `${i.kind}:${i.id}`);
  return r ? `<button class="btn sm ghost" onclick="event.stopPropagation();editRisk('${r.id}')" title="이 항목으로 등록한 이슈">${esc(r.code)}</button>`
    : `<button class="btn sm" onclick="event.stopPropagation();calToIssue('${i.kind}','${i.id}','${i.date}')">이슈로</button>`;
}
function calToIssue(kind, id, date) {
  const x = CAL_SRC[kind]().find((o) => o.id === id); if (!x) return;
  const name = kind === "ho" ? `[${x.code}] ${x.title}` : x.title || x.name, label = CAL_TAG[kind] || "일정";
  editRisk(null, { type: "이슈", impact: "M", prob: "H", projectId: x.projectId, srcRef: `${kind}:${id}`,
    title: `${label} 지연: ${name}`, desc: `${shortD(date)} 예정이던 ${label} 항목이 ${calDays(date)}일 지났어` });
}
function editEvent(id, date) { if (window.__reactModals?.editEvent) return window.__reactModals.editEvent(...arguments);
  const e = id ? S.events.find((x) => x.id === id) : { start: date || today(), type: "회의", projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id };
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  openForm(id ? "일정" : "일정 추가", [
    { k: "title", l: "일정", t: "text", full: true, req: true, ph: "예: 상황실 플랫폼 시연" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "type", l: "구분", t: "select", opts: EVENT_TYPES },
    { k: "start", l: "시작일", t: "date", req: true },
    { k: "end", l: "종료일", t: "date" },
    { k: "location", l: "장소", t: "text", full: true },
    { k: "memo", l: "메모 (시간·참석자·준비사항)", t: "textarea", side: true },
  ], e, (v) => {
    if (id) Object.assign(e, v); else S.events.push(Object.assign({ id: uid("ev") }, v));
    S.ui.calSel = v.start; commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("일정을 삭제할까?")) { S.events = S.events.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}

// ───────────── 데이터 협의 (컨소시엄 데이터 수급) ─────────────
function renderData() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid, t = today();
  const f = S.ui.dataFilter || "open", org = S.ui.dataOrg || "", q = (S.ui.dataQ || "").toLowerCase();
  let list = S.datas.filter(inScope);
  const orgs = [...new Set(list.map((x) => x.org).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
  const cnt = { open: list.filter((x) => !["수신 완료", "보류"].includes(x.status)).length, all: list.length };
  DATA_ST.forEach((st) => (cnt[st] = list.filter((x) => x.status === st).length));
  list = list.filter((x) => (f === "all" ? true : f === "open" ? !["수신 완료", "보류"].includes(x.status) : x.status === f));
  if (org) list = list.filter((x) => x.org === org);
  if (q) list = list.filter((x) => (x.name + (x.org || "") + (x.contact || "") + (x.memo || "")).toLowerCase().includes(q));
  list.sort((a, b) => (a.org || "").localeCompare(b.org || "", "ko") || DATA_ST.indexOf(a.status) - DATA_ST.indexOf(b.status) || (a.dueDate || "9").localeCompare(b.dueDate || "9"));
  const chip = (k, l) => `<button class="chip ${f === k ? "active" : ""}" onclick="S.ui.dataFilter='${k}';render()">${l} ${cnt[k]}</button>`;
  let h = pageHead("데이터 협의", `${pid ? esc(projName(pid)) + " · " : ""}컨소시엄 기관별로 받을 데이터, 진행 기록, 수신 예정과 실제 수신을 관리`,
    `<button class="btn primary" onclick="editData()">+ 데이터 항목</button>`);
  h += `<div class="filters">${chip("open", "진행 전체")}${DATA_ST.map((st) => chip(st, st)).join("")}${chip("all", "전체")}
    <input class="search" placeholder="데이터·기관·담당자 검색" value="${esc(S.ui.dataQ || "")}" oninput="S.ui.dataQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  if (orgs.length) h += `<div class="filters"><span class="small muted">제공 기관</span><button class="chip ${!org ? "active" : ""}" onclick="S.ui.dataOrg='';render()">전체</button>${orgs.map((o) => `<button class="chip ${org === o ? "active" : ""}" onclick="S.ui.dataOrg=${esc(JSON.stringify(o))};render()">${esc(o)}</button>`).join("")}</div>`;
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr>${pid ? "" : "<th>프로젝트</th>"}<th>제공 기관</th><th>데이터 항목</th><th>방식 · 주기</th><th>상태</th><th>수신 예정</th><th>최근 수신</th><th>최근 협의</th></tr></thead><tbody>` +
    (list.map((x) => {
      const late = ["합의", "수신 중"].includes(x.status) && x.dueDate && x.dueDate < t && !(x.lastReceivedAt && x.lastReceivedAt >= x.dueDate);
      const last = [...x.log].sort((a, b) => (a.at + (a.ts || "")).localeCompare(b.at + (b.ts || ""))).pop();
      return `<tr class="row-click" onclick="rowClick(event,()=>openData('${x.id}'))" style="${x.status === "보류" ? "opacity:.55" : ""}">${pid ? "" : `<td class="nowrap">${projTag(x.projectId)}</td>`}
        <td class="nowrap"><b>${esc(x.org || "-")}</b>${x.contact ? `<div class="small muted">${esc(x.contact)}</div>` : ""}</td>
        <td><span class="link" onclick="openData('${x.id}')">${typeIcon("data")}<span class="tlabel">${esc(x.name)}</span></span>${x.usage ? `<div class="small muted clamp1">활용: ${esc(x.usage)}</div>` : ""}</td>
        <td class="nowrap small">${esc(x.method || "-")}<div class="muted">${esc(x.cycle || "")}</div></td>
        <td><select class="inline" onchange="setData('${x.id}','status',this.value)">${DATA_ST.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
        <td class="nowrap" style="${late ? "color:var(--danger);font-weight:700" : ""}">${x.dueDate ? `${shortD(x.dueDate)}${x.status !== "수신 완료" ? ` <span class="small ${late ? "" : "muted"}">${dday(x.dueDate)}</span>` : ""}` : '<span class="muted">-</span>'}</td>
        <td class="nowrap">${x.lastReceivedAt ? shortD(x.lastReceivedAt) : '<span class="muted">-</span>'}</td>
        <td class="small">${last ? `<span class="muted">${shortD(last.at)} ${esc(last.type || "")}</span><div class="clamp1">${esc(last.text || "")}</div>` : '<span class="muted">기록 없음</span>'}</td></tr>`;
    }).join("") || `<tr><td colspan="8" class="empty">데이터 항목이 없어. [+ 데이터 항목]으로 추가해.</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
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
function editData(id, preset) { if (window.__reactModals?.editData) return window.__reactModals.editData(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const x = id ? S.datas.find((d) => d.id === id) : Object.assign({ status: "협의 전", method: "미정", cycle: "미정", requestedAt: today(), projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id, org: S.ui.dataOrg || "" }, preset || {});
  openForm(id ? "데이터 항목 편집" : "데이터 항목 추가", dataFields(x), x, (v) => {
    if (id) Object.assign(x, v);
    else { const n = Object.assign({ id: uid("da"), log: [] }, v); S.datas.push(n); setTimeout(() => openData(n.id), 0); }
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("데이터 항목을 삭제할까?")) { S.datas = S.datas.filter((d) => d.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}
function openData(id) { if (window.__reactModals?.openData) return window.__reactModals.openData(...arguments);
  const x = S.datas.find((d) => d.id === id); if (!x) return;
  const notes = S.notes.filter((n) => n.projectId === x.projectId).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const logs = [...x.log].sort((a, b) => (b.at + (b.ts || "")).localeCompare(a.at + (a.ts || "")));
  const al = computeAlerts(x.projectId).filter((a) => a.ref[1] === x.id);
  const body = `${al.map((a) => `<div class="banner" style="${a.level === "danger" ? "background:var(--dangerw);color:var(--danger);border-color:var(--danger)" : ""}"><b>${a.kind}</b> ${esc(a.desc)}</div>`).join("")}
    <div class="info">
      <div class="l">상태</div><div>${badge(x.status, DATA_CLS[x.status] || "gray")} <select class="inline" onchange="setData('${x.id}','status',this.value);openData('${x.id}')">${DATA_ST.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select></div>
      <div class="l">프로젝트</div><div>${projTag(x.projectId)}</div>
      <div class="l">제공 기관</div><div><b>${esc(x.org || "-")}</b> ${x.contact ? `<span class="muted">· ${esc(x.contact)}</span>` : ""}</div>
      <div class="l">방식 · 주기</div><div>${esc(x.method || "-")} · ${esc(x.cycle || "-")}</div>
      <div class="l">요청 → 합의</div><div>${x.requestedAt || "-"} → ${x.agreedAt || "미합의"}</div>
      <div class="l">수신</div><div>예정 ${x.dueDate ? `${x.dueDate} <b>${x.status !== "수신 완료" ? dday(x.dueDate) : ""}</b>` : "미정"} · 최근 수신 ${x.lastReceivedAt || "없음"}</div>
      ${x.usage ? `<div class="l">활용처</div><div>${esc(x.usage)}</div>` : ""}
      ${x.spec ? `<div class="l">데이터 명세</div><div style="white-space:pre-wrap">${esc(x.spec)}</div>` : ""}
    </div>
    <div class="sec-t">진행 기록 (${logs.length})</div>
    <div class="evform">
      <select id="dlType">${DATA_LOG.map((k) => `<option>${k}</option>`).join("")}</select>
      <input type="date" id="dlAt" value="${today()}">
      <textarea id="dlText" placeholder="예: 3차 컨소시엄 회의 — 15분 단위 CSV로 매일 09시 제공 합의"></textarea>
      <button class="btn primary" onclick="addDataLog('${x.id}')">기록</button>
    </div>
    ${notes.length ? `<div class="evform" style="grid-template-columns:1fr auto;margin-top:-6px"><select id="dlNote"><option value="">회의록 연결 (선택)</option>${notes.map((n) => `<option value="${n.id}">${esc(n.date || "")} · ${esc(n.title || "(제목 없음)")}</option>`).join("")}</select><span class="small muted" style="align-self:center">기록에 회의록을 붙여둘 수 있어</span></div>` : ""}
    <ul class="tl">${logs.map((e) => {
      const n = e.noteId && S.notes.find((z) => z.id === e.noteId);
      return `<li class="${e.type === "수신" ? "resp" : e.type === "회의" ? "mine" : ""}"><div class="h"><b>${esc(e.type || "기록")}</b> · ${e.at} (${wd(e.at)})
        <button class="ico-btn del" onclick="delDataLog('${x.id}','${e.id}')" title="삭제" aria-label="삭제">${ICO_DEL}</button></div>
        ${e.text ? `<div class="x">${esc(e.text)}</div>` : ""}${n ? `<div class="small"><a href="#" onclick="closeModal();S.ui.noteId='${n.id}';selTab('notes');return false">회의록: ${esc(n.title || n.date)}</a></div>` : ""}</li>`;
    }).join("") || `<li><div class="x muted">아직 진행 기록이 없어</div></li>`}</ul>`;
  openModal(`${x.org ? x.org + " · " : ""}${x.name}`, memoSplit(body, "datas", x, "메모 / 이슈"), [
    { l: "편집", cls: "left", fn: () => editData(x.id) },
    ...(x.taskId && S.tasks.some((t) => t.id === x.taskId) ? [] : [{ l: `${flowSteps()[1]} →`, cls: "left", fn: () => { closeModal(); dataToPlan(x.id); } }]),
    { l: "수신 확인", fn: () => { x.lastReceivedAt = today(); if (["합의", "협의 중", "협의 전"].includes(x.status)) x.status = "수신 중"; x.log.push({ id: uid("l"), at: today(), ts: new Date().toISOString(), type: "수신", text: "데이터 수신 확인" }); commit(); openData(x.id); } },
    { l: "닫기", cls: "primary", fn: closeModal },
  ], true);
}
function addDataLog(id) {
  const x = S.datas.find((d) => d.id === id);
  const type = $("dlType").value, at = $("dlAt").value || today(), text = $("dlText").value.trim(), noteId = $("dlNote")?.value || "";
  if (!text && !noteId) { toast("내용을 적어줘"); return; }
  x.log.push({ id: uid("l"), at, ts: new Date().toISOString(), type, text, noteId });
  if (type === "수신" && (!x.lastReceivedAt || at > x.lastReceivedAt)) x.lastReceivedAt = at;
  if (x.status === "협의 전" && ["회의", "메일", "전화", "공문"].includes(type)) x.status = "협의 중";
  commit(); openData(id); toast("진행 기록 추가");
}
function delDataLog(id, lid) { const x = S.datas.find((d) => d.id === id); if (!confirm("이 기록을 지울까?")) return; x.log = x.log.filter((l) => l.id !== lid); commit(); openData(id); }
function bulkData() { if (window.__reactModals?.bulkData) return window.__reactModals.bulkData(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const pid = S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id;
  openModal("데이터 항목 붙여넣기", `<p class="small muted" style="margin-bottom:8px">엑셀에서 열 순서대로 복사 (탭 구분): <b>제공 기관 · 데이터 항목 · 담당자 · 제공 방식 · 주기 · 수신 예정일</b>. 뒤쪽 열은 생략 가능. 프로젝트: <b>${esc(projName(pid))}</b></p>
    <textarea id="bulkText" style="min-height:220px" class="mono" placeholder="참여기관 A\t태양광 발전량\t홍길동 대리\tAPI\t15분\t2026-11-01"></textarea>`, [
    { l: "취소", fn: closeModal },
    { l: "추가", cls: "primary", fn: () => {
      let n = 0;
      $("bulkText").value.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim())).filter((r) => r[1]).forEach(([org, name, contact, method, cycle, due]) => {
        S.datas.push({ id: uid("da"), projectId: pid, org: org || "", name, contact: contact || "", method: method || "미정", cycle: cycle || "미정", status: "협의 전", requestedAt: today(), dueDate: normDate(due), log: [] });
        n++;
      });
      commit(); closeModal(); toast(`${n}개 추가`);
    } },
  ]);
}

// ───────────── 업무 · 정기 업무 ─────────────
// ── 일의 흐름: 협의 → 기획 → 개발 → 완료 (한 줄이 단계를 따라 넘어감) ──
// 데이터 협의 →(기획으로) 기획 업무 →(개발로 전달) 개발 전달. 넘어간 앞 단계 기록은 연결로 남고, 목록에는 지금 단계 한 줄만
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
// 개발 쪽 단계: 개발 이후 '완료' 전 단계는 개발 전달에 step 이름으로 기억 (예전 '완료노티'는 개발 다음 단계)
function hoFlow(h) {
  const st = flowSteps(), dev = st.indexOf("개발");
  if (h.status === "verified") return st.length - 1;
  if (h.step && st.indexOf(h.step) > dev) return st.indexOf(h.step);
  if (h.status === "done") return Math.min(dev + 1, st.length - 1);
  if (h.status === "plan") return st.indexOf("기획");
  return dev;
}
// 다음 단계로 (업무 줄·업무 창·보드 공통)
function flowAdvance(kind, id) {
  const st = flowSteps();
  if (kind === "ho") {
    const h = S.handoffs.find((x) => x.id === id); if (!h) return;
    const nxt = st[hoFlow(h) + 1];
    if (!nxt || nxt === "완료") { h.step = ""; noteStatus(h, "verified", "다음 단계로"); }
    else { h.step = nxt; noteStatus(h, "done", `${nxt}(으)로`); }
    commit(); toast(nxt ? `${nxt}(으)로` : "완료"); return;
  }
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  if (t.hoId && S.handoffs.some((h) => h.id === t.hoId)) { flowAdvance("ho", t.hoId); return; }
  const nxt = st[Math.max(0, st.indexOf(t.stage)) + 1];
  if (nxt === "개발") { flowToDev(id); return; }
  if (!nxt || nxt === "완료") { setTask(id, "status", "완료"); return; }
  t.stage = nxt; t.updatedAt = new Date().toISOString(); logTask(t, "comment", `${nxt}(으)로`); commit(); toast(`${nxt}(으)로`);
}
function flowNextName(kind, x) {
  const st = flowSteps();
  if (kind === "ho") return st[hoFlow(x) + 1] || "";
  if (x.hoId && S.handoffs.some((h) => h.id === x.hoId)) return st[hoFlow(S.handoffs.find((h) => h.id === x.hoId)) + 1] || "";
  return st[Math.max(0, st.indexOf(x.stage)) + 1] || "완료";
}
function flowNextBtn(kind, x) {
  const n = flowNextName(kind, x); if (!n) return "";
  return `<button class="next" onclick="flowAdvance('${kind}','${x.id}')">${n === "개발" ? "개발로 전달" : n} →</button>`;
}
// 개발 단계 상태는 단순하게: 전달·접수확인도 개발중으로 봄
const HO_SIMPLE = [["dev", "개발중"], ["done", "테스트"], ["verified", "완료"], ["hold", "보류"]];
const hoSimple = (st) => (["done", "verified", "hold"].includes(st) ? st : "dev");
// 개발 전달에 연결된 화면의 테스트 케이스 현황
function hoTcChip(h) {
  const tcs = S.tcs.filter((c) => (h.screenIds || []).includes(c.screenId)); if (!tcs.length) return "";
  const n = (r) => tcs.filter((c) => c.result === r).length;
  return ` <span class="chip-ref" title="연결 화면의 테스트 케이스">TC Pass ${n("Pass")}/${tcs.length}${n("Fail") ? ` · Fail ${n("Fail")}` : ""}</span>`;
}
const taskOfHO = (h) => S.tasks.find((t) => t.hoId === h.id) || (h.taskId && S.tasks.find((t) => t.id === h.taskId)) || null;
const dataOfTask = (t) => (t && S.datas.find((d) => d.taskId === t.id)) || null;
function flowPipe(i) {
  return `<span class="pipe">${flowSteps().map((l, k) => `<i class="${k < i ? "past" : k === i ? "on" : ""}">${l}</i>`).join("")}</span>`;
}
function flowOrigin(h) {
  const t = taskOfHO(h), d = dataOfTask(t), rq = reqChips(h.reqIds);
  if (!t && !d) return rq ? `<div class="l">요구사항</div><div>${rq}</div>` : "";
  return `<div class="l">흐름</div><div>${d ? `<span class="link" onclick="openData('${d.id}')">협의: ${esc(d.name)}</span> → ` : ""}${t ? `<span class="link" onclick="editTask('${t.id}')">기획: ${esc(t.title)}</span>${(t.log || []).length ? ` <span class="muted small">기록 ${t.log.length}</span>` : ""} → ` : ""}<b>개발</b></div>`;
}
// 업무 창의 다음 단계 버튼: 지금 단계에 맞게 (저장한 뒤 실행)
function flowNextLabel(t) { const n = flowNextName("task", t); return n ? `${n === "개발" ? "개발로 전달" : n} →` : "완료됨"; }
function flowNext(id) { flowAdvance("task", id); }
// 개발 이후 단계 이름으로 개발 전달 상태 맞추기
function setHOStep(h, name) {
  const cur = h.status === "hold" ? "보류" : flowSteps()[hoFlow(h)]; if (cur === name) return;
  if (name !== "보류" && flowIdx(name) >= 0 && flowIdx(name) < flowIdx("개발")) { hoBack(h, name); return; }
  if (name === "보류") { noteStatus(h, "hold", "단계 변경"); return; }
  if (name === "완료") { h.step = ""; noteStatus(h, "verified", "단계 변경"); return; }
  if (name === "개발") { h.step = ""; noteStatus(h, "dev", "단계 변경"); return; }
  h.step = name; noteStatus(h, "done", `${name}(으)로`);
}
// 개발 → 기획·협의로 되돌리기: 개발 전달을 거두고, 원래 업무(없으면 새 업무)를 그 단계로. 요구사항에서 온 건 요구사항으로
function hoBack(h, name) {
  const t = taskOfHO(h), at = new Date().toISOString();
  const drop = () => { S.handoffs = S.handoffs.filter((x) => x.id !== h.id); S.tasks.forEach((x) => { if (x.hoId === h.id) x.hoId = ""; }); };
  if (t) {
    drop(); t.stage = name; if (t.status === "완료") t.status = "진행중"; t.updatedAt = at;
    logTask(t, "comment", `개발 → ${name}(으)로 되돌림 (${h.code || "전달"} 거둠)`); toast(`${name}(으)로`); return ["task", t.id];
  }
  const rq = (h.reqIds || []).map((id) => S.reqs.find((r) => r.id === id)).filter(Boolean);
  if (rq.length) {
    drop(); if (name === flowSteps()[0]) rq.forEach((r) => (r.status = "검토중"));
    toast(`${name}(으)로`); return ["req", rq[0].id];
  }
  const n = { id: uid("t"), code: h.code || "", projectId: h.projectId, title: h.title, priority: h.priority || "mid", stage: name, status: "진행중",
    start: h.sentAt || today(), due: h.dueDate || "", owner: "", link: h.link || "", memo: h.memo || "", updatedAt: at };
  drop(); S.tasks.push(n); logTask(n, "comment", `개발 → ${name}(으)로 되돌림 (${h.code || "전달"} 거둠)`); toast(`${name}(으)로`); return ["task", n.id];
}
// 요구사항(기획) → 개발: 기획서를 메일로 보냈으면 같은 일이 개발 단계로 (전달 코드만 자동)
function reqToDev(id) {
  const r = S.reqs.find((x) => x.id === id); if (!r) return;
  const h = { id: uid("h"), code: r.code, projectId: r.projectId, reqIds: [r.id], title: r.title, priority: r.priority || "mid", to: "", toEmail: "", cc: "",
    sentAt: today(), dueDate: "", docIds: [], screenIds: r.screenIds || [], link: "", memo: r.desc || "", status: "sent", events: [] };
  h.events.push({ id: uid("e"), at: today(), ts: new Date().toISOString(), type: "sent", text: `기획 전달 — ${r.code}` });
  S.handoffs.push(h); if (r.status !== "확정") { r.status = "확정"; r.confirmedAt = r.confirmedAt || today(); }
  commit(); toast(`개발 단계로 넘어갔어 — ${h.code}`);
}
// 업무 추가 창에서 구분을 요구사항·이슈로 고른 경우
// 요구사항 번호는 WBS ID에서: KAN-101 → KAN-101-01, -02 …
function wbsReqCode(w) {
  const base = (w.wid || `WBS-${w.code}`) + "-";
  const n = S.reqs.filter((r) => r.projectId === w.projectId && String(r.code || "").startsWith(base)).map((r) => Number(String(r.code).slice(base.length)) || 0);
  return `${base}${String((n.length ? Math.max(...n) : 0) + 1).padStart(2, "0")}`;
}
// 같은 WBS로 이슈·리스크에도 등록
function workAddIssue(v, memo) {
  const r = { id: uid("ri"), code: nextRiskCode(), projectId: v.projectId, wbsId: v.wbsId || "", title: v.title, type: "이슈", status: "오픈", level: v.priority === "high" ? "상" : v.priority === "low" ? "하" : "중",
    owner: v.owner || "", due: v.due || "", raisedAt: v.start || today(), desc: memo || v.memo || "", plan: "", log: [], createdAt: new Date().toISOString() };
  S.risks.push(r); return r;
}
function workAddAs(kind, v) {
  const memo = [v.memo, $("tlText")?.value.trim() ? `${$("tlAt")?.value || today()} ${$("tlText").value.trim()}` : ""].filter(Boolean).join("\n");
  if (kind === "req") {
    const w = S.wbs.find((x) => x.id === v.wbsId);
    if (!w) { toast("요구사항은 관련 WBS를 골라줘 — 번호가 WBS에서 붙어"); return false; }
    const code = wbsReqCode(w);
    S.reqs.push({ id: uid("rq"), code, projectId: v.projectId, wbsId: w.id, title: v.title, kind: "기능", status: v.stage === "협의" ? "검토중" : "확정", priority: v.priority || "mid",
      source: [v.via, v.link].filter(Boolean).join(" · "), receivedAt: v.start || today(), desc: memo, screenIds: [...(w.screenIds || [])], createdAt: new Date().toISOString() });
    if (v._issue) workAddIssue(v, memo);
    toast(`요구사항 ${code}${v._issue ? " · 이슈도" : ""} 추가했어`);
  } else {
    S.risks.push({ id: uid("ri"), code: nextRiskCode(), projectId: v.projectId, title: v.title, type: "이슈", status: "오픈", impact: v.priority === "high" ? "H" : v.priority === "low" ? "L" : "M", prob: "M",
      owner: v.owner || "", due: v.due || "", raisedAt: v.start || today(), desc: memo, plan: "", createdAt: new Date().toISOString() });
    toast("이슈로 추가했어");
  }
}
// 업무 없이 만들어진 개발 전달 → 업무를 하나 만들어 연결하고 같은 업무 창으로 연다
function adoptHO(hid) {
  const h = S.handoffs.find((x) => x.id === hid); if (!h) return;
  const ex = taskOfHO(h); if (ex) { editTask(ex.id); return; }
  const t = { id: uid("t"), projectId: h.projectId, title: h.title, status: "진행중", priority: h.priority || "mid", stage: "기획", start: h.sentAt || today(), due: "", owner: "",
    link: h.link || "", memo: h.memo || "", hoId: h.id, updatedAt: new Date().toISOString(),
    log: (h.events || []).map((e) => ({ id: uid("l"), at: e.at, ts: e.ts || "", type: "comment", text: `${evLabel(e.type)}${e.text ? " — " + e.text : ""}` })) };
  h.taskId = t.id; S.tasks.push(t); persist(); editTask(t.id);
}
// 협의(업무) → 기획: 같은 줄에서 단계만 바뀜
function flowToPlan(id) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  t.stage = "기획"; t.updatedAt = new Date().toISOString(); logTask(t, "comment", "협의 결정 → 기획으로"); commit(); toast("기획 단계로");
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
// 기획 → 개발: 따로 등록 창 없이 같은 일을 개발 단계로 넘김. 노티(접수·완료)와 메일 매칭을 위해 전달 코드(HO-xxx)만 자동으로 붙인다
// 수신자는 방금 진행 기록의 '누구에게', 내용·링크는 업무에서 가져옴
function flowToDev(id) {
  const t = S.tasks.find((x) => x.id === id); if (!t) return;
  if (t.hoId && S.handoffs.some((h) => h.id === t.hoId)) { openHO(t.hoId); return; }
  const last = [...(t.log || [])].reverse().find((e) => e.to || e.link) || {};
  if (!t.code) t.code = nextTaskCode(t.projectId);
  const h = { id: uid("h"), code: t.code, projectId: t.projectId, taskId: t.id, title: t.title, priority: t.priority || "mid", to: last.to || "", toEmail: "", cc: "",
    sentAt: today(), dueDate: "", docIds: [], screenIds: [], link: last.link || t.link || "", memo: t.memo || "", status: "sent", events: [] };
  h.events.push({ id: uid("e"), at: today(), ts: new Date().toISOString(), type: "sent", text: "기획 전달" + (h.to ? ` → ${h.to}` : "") });
  S.handoffs.push(h); t.hoId = h.id; t.updatedAt = new Date().toISOString(); logTask(t, "comment", `개발로 전달 — ${h.code}`);
  commit(); toast(`개발 단계로 넘어갔어 — ${h.code}`);
}
// 데이터가 있어야 기획·개발을 할 수 있음 → 연결된 데이터 협의가 아직 수신 전이면 '데이터 대기'
function dataWait(t) {
  const d = dataOfTask(t); if (!d) return null;
  return ["수신 중", "수신 완료"].includes(d.status) ? null : d;
}
function reqChips(ids) {
  return (ids || []).map((id) => S.reqs.find((r) => r.id === id)).filter(Boolean).map((r) => ` <span class="chip-ref" style="cursor:pointer" onclick="event.stopPropagation();editReq('${r.id}')" title="${esc(r.title)}">${esc(r.code)}</span>`).join("");
}
// 업무 화면 = 내가 챙기는 일 전부: 업무 · 개발 전달 · 데이터 협의 · 이슈를 한 목록에서 (넘어가도 같은 줄에서 단계만 바뀜)
const WORK_KINDS = [["req", "요구사항"], ["task", "업무"], ["ho", "개발 전달"]];
function workItems(pid) {
  const sc = (x) => (pid ? x.projectId === pid : !proj(x.projectId)?.archived);
  const out = [];
  const absorbedTask = new Set(S.handoffs.map((h) => taskOfHO(h)?.id).filter(Boolean));
  const absorbedData = new Set(S.tasks.map((t) => dataOfTask(t)?.id).filter(Boolean));
  const absorbedReq = new Set([...S.handoffs.flatMap((h) => h.reqIds || []), ...S.datas.map((d) => d.reqId).filter(Boolean)]);
  S.reqs.filter((x) => sc(x) && !absorbedReq.has(x.id) && !["보류", "제외"].includes(x.status)).forEach((x) => out.push({ kind: "req", x, title: x.title, code: x.code,
    flow: x.status === "확정" ? flowIdx("기획") : 0, open: true, st: x.status, pri: x.priority, start: x.receivedAt, due: "", who: "",
    next: x.status === "확정" ? `<button class="next" onclick="reqToDev('${x.id}')">개발로 전달 →</button>` : `<button class="next" onclick="setReq('${x.id}','status','확정')">기획 →</button>`,
    stage: "", stSel: `<select class="inline" onchange="setReq('${x.id}','status',this.value)">${REQ_ST.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select>`,
    priSel: "", click: `editReq('${x.id}')`, text: (x.desc || "") + (x.source || "") }));
  S.tasks.filter((x) => sc(x) && !absorbedTask.has(x.id)).forEach((x) => out.push({ kind: "task", x, title: x.title, code: x.code, flow: x.stage ? (x.status === "완료" ? flowLast() : Math.max(0, flowIdx(x.stage))) : -1,
    next: x.stage ? flowNextBtn("task", x) : "", st: x.status, open: isOpenTask(x), pri: x.priority, start: x.start, due: x.due, who: x.owner,
    stage: "", stSel: `${isFutureTask(x) ? `<span class="chip-ref" title="시작 전">예정 ${shortD(x.start)}</span>` : ""}<select class="inline" onchange="setTask('${x.id}','status',this.value)">${TASK_ST.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select>`,
    priSel: "",
    click: `editTask('${x.id}')`, text: (x.memo || "") + (x.epic || "") }));
  S.handoffs.filter(sc).forEach((x) => out.push({ kind: "ho", x, title: x.title, code: x.code, flow: hoFlow(x), next: isOpenHO(x) ? flowNextBtn("ho", x) : "", st: hoStLabel(x.status), open: isOpenHO(x), pri: x.priority, start: x.sentAt, due: x.dueDate || taskOfHO(x)?.due || "", who: x.to || taskOfHO(x)?.owner || "",
    stage: "", stSel: "",
    priSel: "", click: taskOfHO(x) ? `editTask('${taskOfHO(x).id}')` : `adoptHO('${x.id}')`, text: x.memo || "" }));
  out.filter((w) => w.kind === "ho").forEach((w) => { const x = w.x, cur = x.status === "hold" ? "보류" : flowSteps()[hoFlow(x)]; w.st = cur;
    w.stSel = `<select class="inline" onchange="setHOStep(S.handoffs.find((h)=>h.id==='${x.id}'),this.value);commit()">${[...flowSteps(), "보류"].map((n) => `<option ${n === cur ? "selected" : ""}>${n}</option>`).join("")}</select>`; });
  S.datas.filter((x) => sc(x) && !absorbedData.has(x.id)).forEach((x) => out.push({ kind: "data", x, title: `${x.org ? x.org + " · " : ""}${x.name}`, flow: 0,
    next: `<button class="next" onclick="dataToPlan('${x.id}')">${flowSteps()[1]} →</button>`, st: x.status, open: !["수신 완료", "보류"].includes(x.status), pri: "", start: x.requestedAt, due: x.dueDate, who: x.contact,
    stage: "", stSel: `<select class="inline" onchange="setData('${x.id}','status',this.value)">${DATA_ST.map((s) => `<option ${s === x.status ? "selected" : ""}>${s}</option>`).join("")}</select>`,
    priSel: "", click: `openData('${x.id}')`, text: (x.memo || "") + (x.spec || "") }));
  // 이슈·리스크는 별도 메뉴 (업무 목록에 섞지 않음)
  return out;
}
// 보드에서 카드를 다른 단계 칸에 놓기: 앞으로는 사이 단계를 차례로 거쳐 한 번에 (협의→완료도), 뒤로도 어디든 (개발 → 기획이면 전달을 거두고 업무로)
function flowMove(kind, id, target) {
  const FL = flowSteps(), dev = FL.indexOf("개발");
  if (kind === "recur") return [kind, id];
  if (target === -2) { toast("정기 업무 칸에는 정기 업무만 있어"); return [kind, id]; }
  const locate = (k, i) => {   // 넘어가면서 다른 줄(데이터→업무→개발 전달)로 바뀐 걸 따라감
    if (k === "data") { const d = S.datas.find((x) => x.id === i); if (d?.taskId && S.tasks.some((t) => t.id === d.taskId)) return locate("task", d.taskId); }
    if (k === "task") { const t = S.tasks.find((x) => x.id === i); if (t?.hoId && S.handoffs.some((h) => h.id === t.hoId)) return locate("ho", t.hoId); }
    if (k === "req") { const h = S.handoffs.find((x) => (x.reqIds || []).includes(i)); if (h) return locate("ho", h.id); const d = S.datas.find((x) => x.reqId === i); if (d) return locate("data", d.id); }
    return [k, i];
  };
  const flowOf = (k, i) => {
    if (k === "ho") return hoFlow(S.handoffs.find((x) => x.id === i));
    if (k === "task") { const t = S.tasks.find((x) => x.id === i); if (!t.stage) return -1; return t.status === "완료" ? FL.length - 1 : Math.max(0, FL.indexOf(t.stage)); }
    if (k === "req") return S.reqs.find((x) => x.id === i).status === "확정" ? FL.indexOf("기획") : 0;
    return 0;
  };
  { const [k0, i0] = locate(kind, id); const t0 = k0 === "task" && S.tasks.find((x) => x.id === i0);   // 완료 칸에서 꺼내면 다시 진행중
    if (t0 && t0.status === "완료" && target !== FL.length - 1) { t0.status = "진행중"; t0.updatedAt = new Date().toISOString(); logTask(t0, "status", "완료 → 진행중"); if (target === -1 && !t0.stage) { commit(); return [k0, i0]; } } }
  for (let n = 0; n < 10; n++) {
    [kind, id] = locate(kind, id);
    const cur = flowOf(kind, id); if (cur === target) return [kind, id];
    if (target === -1) {   // 일반 업무로: 단계만 뺌 (업무만)
      if (kind !== "task") { toast("일반 업무로는 업무만 옮길 수 있어"); return [kind, id]; }
      const t = S.tasks.find((x) => x.id === id); t.stage = ""; if (t.status === "완료") t.status = "진행중";
      t.updatedAt = new Date().toISOString(); commit(); toast("일반 업무로"); return [kind, id];
    }
    if (kind === "task" && cur === -1 && target === FL.length - 1) { setTask(id, "status", "완료"); return [kind, id]; }   // 일반 업무를 완료로: 단계 없이 완료만
    if (kind === "task" && cur === -1) {   // 일반 업무 → 협의부터 단계에 올림
      const t = S.tasks.find((x) => x.id === id); t.stage = FL[0]; t.updatedAt = new Date().toISOString(); logTask(t, "comment", `${FL[0]}(으)로`);
      if (target === 0) { commit(); toast(`${FL[0]}(으)로`); return [kind, id]; }
      continue;
    }
    if (kind === "ho") {
      if (target >= 0 && target < dev) { const r = hoBack(S.handoffs.find((x) => x.id === id), FL[target]); commit(); return r; }
      setHOStep(S.handoffs.find((x) => x.id === id), FL[target]); commit(); toast(`${FL[target]}(으)로`); return [kind, id];
    }
    if (cur > target) {   // 뒤로
      if (kind !== "task") { toast("앞 단계로는 창에서 바꿔줘"); return; }
      const t = S.tasks.find((x) => x.id === id); t.stage = FL[target]; if (t.status === "완료") t.status = "진행중";
      t.updatedAt = new Date().toISOString(); logTask(t, "comment", `${FL[target]}(으)로`); commit(); toast(`${FL[target]}(으)로`); return [kind, id];
    }
    if (kind === "data") dataToPlan(id, true);
    else if (kind === "req") { const r = S.reqs.find((x) => x.id === id); if (r.status !== "확정" && target <= FL.indexOf("기획")) setReq(id, "status", "확정"); else reqToDev(id); }
    else flowAdvance(kind, id);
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
// 단계 보드: 협의 · 기획 · 개발 · 완료 칸 (단계 없는 일반 업무·이슈는 맨 오른쪽 '업무')
function flowBoard(list, pid) {
  const FL = flowSteps(), cols = [[-2, "정기 업무"], [-1, "일반 업무"], ...FL.map((l, i) => [i, l])], t = today();
  return `<div class="board flow-board" style="grid-template-columns:repeat(${cols.length}, minmax(118px, 1fr))">` + cols.map(([i, l]) => {
    const last = FL.length - 1, colOf = (w) => (workDone(w) ? last : w.flow);
    let items = i === -2 ? [] : boardSort(list.filter((w) => (i === -1 ? w.flow < 0 && w.open : colOf(w) === i)));
    // 정기 업무 칸: 목록 아래 정기 업무 표와 같은 항목 (다음 예정일 순)
    const recs = i === -2 ? S.recurring.filter((r) => (pid ? r.projectId === pid : !proj(r.projectId)?.archived)).sort((a, b) => (recurNext(a) || "9").localeCompare(recurNext(b) || "9")) : [];
    if (i === FL.length - 1) {   // 완료: 최근에 끝난 순으로 12개
      items = items.slice().sort((a, b) => workDoneAt(b).localeCompare(workDoneAt(a))).slice(0, 12);
    }
    return `<div class="col" ondragover="event.preventDefault();this.classList.add('drop-to')" ondragleave="this.classList.remove('drop-to')" ondrop="event.preventDefault();this.classList.remove('drop-to');const d=event.dataTransfer.getData('text/plain').split(':');if(d.length===2)flowMove(d[0],d[1],${i})"><div class="col-h"><b>${l}</b> <span class="muted small">${items.length + recs.length}</span></div>` + items.map((w) => {
      const x = w.x, late = w.open && w.due && w.due < t, icon = stageIcon(w);
      return `<div class="kcard ${i === FL.length - 1 ? "is-done" : ""}" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${w.kind}:${x.id}');this.classList.add('dragging')" ondragend="this.classList.remove('dragging')" ondragover="event.preventDefault();event.stopPropagation();this.classList.add('drop-before')" ondragleave="this.classList.remove('drop-before')" ondrop="event.preventDefault();event.stopPropagation();this.classList.remove('drop-before');this.closest('.col').classList.remove('drop-to');const d=event.dataTransfer.getData('text/plain').split(':');if(d.length===2&&!(d[0]==='${w.kind}'&&d[1]==='${x.id}'))flowDropBefore(d[0],d[1],${i},'${w.kind}','${x.id}')" onclick="${w.click}">${pid ? "" : `<div class="small">${projTag(x.projectId)}</div>`}<div class="tt">${typeIcon(icon)} ${codeTag(w.code)} ${esc(w.title)}</div>
        <div class="small muted">${esc(w.st || "")}${w.who ? " · <b>" + esc(w.who) + "</b>" : ""}${w.due ? ` · <span style="${late ? "color:var(--danger);font-weight:700" : ""}">${shortD(w.due)}</span>` : w.open ? ` · <span class="no-due">마감 없음</span>` : ""}</div>
        ${w.next && w.open ? `<div style="margin-top:6px" onclick="event.stopPropagation()">${w.next}</div>` : ""}</div>`;
    }).join("") + recs.map((r) => {
      const nx = recurNext(r);
      return `<div class="kcard" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','recur:${r.id}');this.classList.add('dragging')" ondragend="this.classList.remove('dragging')" onclick="editRecur('${r.id}')">${pid ? "" : `<div class="small">${projTag(r.projectId)}</div>`}<div class="tt">${typeIcon("recur")} ${esc(r.title)}</div>
        <div class="small muted">${recurLabel(r)}${nx ? ` · ${shortD(nx)}` : ""}</div></div>`;
    }).join("") + (i === -2 ? `<button class="add" onclick="editTask(null,{kind:'recur'})">+ 추가</button>` : "") + (i === -1 || (i >= 0 && i < FL.indexOf("개발") + 1) ? `<button class="add" onclick="editTask(null,{stage:'${i === -1 ? "" : FL[i]}'})">+ 추가</button>` : "") + `</div>`;
  }).join("") + `</div>`;
}
function renderTasks() {
  const view = S.ui.workView || "list";
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  // 목록은 진행 중인 일만 (끝난 일은 단계 보드 완료 칸)
  const f = "open", q = (S.ui.taskQ || "").toLowerCase(), t = today();
  const kinds = { req: 1, task: 1, ho: 1, data: 1 };
  const alerts = computeAlerts(pid);
  const wk = (w) => (w.kind === "task" && w.x.kind === "req" ? "req" : w.kind);
  let all = workItems(pid).filter((w) => kinds[wk(w)] !== 0);
  const tasksOnly = all.filter((w) => w.kind === "task");
  const cnt = { open: all.filter((w) => w.open).length, done: all.filter((w) => !w.open).length, all: all.length };
  TASK_ST.forEach((st) => (cnt[st] = tasksOnly.filter((w) => w.x.status === st).length));
  // 진행 전체 / 끝난 것 / 전체 는 모든 유형에, 진행중·대기·예정은 업무 상태 기준
  let list = all.filter((w) => (f === "all" ? true : f === "open" ? w.open : f === "done" ? !w.open : w.kind === "task" && w.x.status === f));
  if (q) list = list.filter((w) => ((w.code || "") + w.title + (w.who || "") + w.text).toLowerCase().includes(q));
  const pr = { high: 0, mid: 1, low: 2 };
  list.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || (pr[a.pri] ?? 1) - (pr[b.pri] ?? 1));
  // 끝난 일: 보드 완료 칸과 같게 아래에 최근 순 12개 (검색하면 전부)
  let doneL = all.filter(workDone);
  if (q) doneL = doneL.filter((w) => ((w.code || "") + w.title + (w.who || "") + w.text).toLowerCase().includes(q));
  doneL = doneL.sort((a, b) => workDoneAt(b).localeCompare(workDoneAt(a)));
  list = list.concat(q ? doneL : doneL.slice(0, 12));
  const chip = (k, l) => `<button class="chip ${f === k ? "active" : ""}" onclick="S.ui.taskFilter='${k}';render()">${l} ${cnt[k]}</button>`;
  let h = pageHead("업무 관리", `${pid ? esc(projName(pid)) : "전체 프로젝트"}`, `${(() => { const n = S.tasks.filter((t) => inScope(t) && memoDated(t.memo).length).length; return n ? `<button class="btn" onclick="splitAllMemos()" title="메모의 '6월 9일 기준 …' 줄을 날짜별 진행 기록으로">메모 → 진행 기록 (${n}건)</button>` : ""; })()}${S.reqs.some(inScope) ? `<button class="btn" onclick="selTab('reqs')">요구사항 추적표</button>` : ""}<button class="btn primary" onclick="editTask()">+ 업무 추가</button>`);
  h += `<div class="filters"><div class="seg">${[["list", "목록"], ["flow", "단계 보드"]].map(([k, l]) => `<button class="${view === k ? "on" : ""}" onclick="S.ui.workView='${k}';persistUI();render()">${l}</button>`).join("")}</div>
    <input class="search" placeholder="업무 검색" value="${esc(S.ui.taskQ || "")}" oninput="S.ui.taskQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  if (view === "flow") {   // 보드는 위 상태 필터와 상관없이 완료까지 보여줌 (분류·검색만)
    let bl = all;
    if (q) bl = bl.filter((w) => (w.title + (w.who || "") + w.text).toLowerCase().includes(q));
    h += flowBoard(bl, pid);
  }
  else h += `<div class="card"><div class="tbl-wrap"><table class="t tcards"><thead><tr>${pid ? "" : "<th>프로젝트</th>"}<th>업무</th><th>상태</th><th>우선</th><th>시작일</th><th>마감</th><th>담당</th></tr></thead><tbody>` +
    (list.map((w) => {
      const x = w.x, late = w.open && w.due && w.due < t;
      const tk = w.kind === "task" ? x : w.kind === "ho" ? taskOfHO(x) : null, dw = tk && w.open ? dataWait(tk) : null;
      const warn = (w.kind === "ho" ? alerts.filter((a) => a.ref[1] === x.id).map((a) => `<span class="late-tag">${esc(a.kind)}</span>`).join("") : "") +
        (dw ? `<span class="late-tag" style="cursor:pointer" onclick="openData('${dw.id}')" title="${esc(dw.org || "")} · ${esc(dw.status)}">데이터 대기</span>` : "");
      const icon = stageIcon(w);
      return `<tr class="row-click ${workDone(w) ? "is-done" : ""}" onclick="rowClick(event,()=>{${w.click}})" style="${!w.open ? "opacity:.55" : ""}">${pid ? "" : `<td class="nowrap">${projTag(x.projectId)}</td>`}
        <td class="tc-title"><div class="link" onclick="${w.click}">${typeIcon(icon)}${codeTag(w.code)}${w.x.kind === "req" ? '<span class="chip-ref">요구사항</span>' : ""}<span class="tlabel">${x.extKey ? `<span class="mono small muted">${esc(x.extKey)}</span> ` : ""}${esc(w.title)}</span></div>${w.flow >= 0 ? " " + flowPipe(w.flow) : ""}${w.stage ? ` <span class="chip-ref">${esc(w.stage)}</span>` : ""}${w.kind === "task" ? taskViaHtml(x) : ""}${w.kind === "ho" ? reqChips(x.reqIds) + hoTcChip(x) : w.kind === "data" ? reqChips(x.reqId ? [x.reqId] : []) : ""}${warn}${w.kind === "task" && x.wbsId ? (() => { const wb = S.wbs.find((z) => z.id === x.wbsId); return wb ? ` <span class="chip-ref" style="cursor:pointer" onclick="editWBS('${wb.id}')" title="관련 WBS">${esc(wb.code)} ${esc(wb.title)}</span>` : ""; })() : ""}</td>
        <td>${w.stSel}</td>
        <td class="nowrap small tc-opt">${w.pri ? priIcon(w.pri) : ""}${w.priSel || (w.pri ? ({ high: "높음", mid: "보통", low: "낮음" }[w.pri] || "") : "")}</td>
        <td class="nowrap tc-opt">${w.start ? `${shortD(w.start)}${w.open ? ` <span class="muted small">${calDays(w.start)}일째</span>` : ""}` : '<span class="muted">-</span>'}</td>
        <td class="nowrap" style="${late ? "color:var(--danger);font-weight:700" : ""}">${w.due ? `${shortD(w.due)} <span class="small ${late ? "" : "muted"}">${w.open ? dday(w.due) : ""}</span>` : '<span class="muted">-</span>'}</td>
        <td class="small">${esc(w.who || "")}</td></tr>`;
    }).join("") || `<tr><td colspan="7" class="empty">해당하는 일이 없어</td></tr>`) + `</tbody></table></div></div>`;
  const recs = S.recurring.filter(inScope).sort((a, b) => (recurNext(a) || "9").localeCompare(recurNext(b) || "9"));
  if (view === "flow") return h;   // 정기 업무 표는 목록 보기에서만
  h += `<div class="card"><div class="card-h"><h3>정기 업무</h3><span class="sub">${recs.length}건</span><div class="actions"><button class="btn sm" onclick="editTask(null,{kind:'recur'})">+ 정기 업무</button></div></div>
    <div class="tbl-wrap"><table class="t tcards"><thead><tr>${pid ? "" : "<th>프로젝트</th>"}<th>정기 업무</th><th>주기</th><th>다음 예정</th><th>수신</th></tr></thead><tbody>` +
    (recs.map((r) => `<tr>${pid ? "" : `<td class="nowrap">${projTag(r.projectId)}</td>`}
      <td class="tc-title"><span class="link" onclick="editRecur('${r.id}')">${esc(r.title)}</span>${r.path ? ` <button class="btn sm ghost" title="${esc(r.path)}" onclick="copyText(${esc(JSON.stringify(r.path))},'경로 복사됨')">경로</button>` : ""}</td>
      <td class="nowrap">${recurLabel(r)}</td>
      <td class="nowrap">${(() => { const nx = recurNext(r); return nx ? `${shortD(nx)} <span class="small muted">${dday(nx)}</span>` : "-"; })()}</td>
      <td class="small">${esc(r.recipient || "")}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">정기 업무 없음 (주간보고 등)</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
function markDone(x, prevStatus) { if (x.status === "완료" && prevStatus !== "완료") { x.completedAt = today(); riskTaskDone(x); } if (x.status !== "완료") x.completedAt = ""; }
// ── CSV 가져오기 (Jira 내보내기 CSV 포함): 머리줄 이름으로 열을 자동으로 맞춘다 ──
function parseCsv(text) {
  const rows = []; let row = [], cell = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const CSV_COLS = {
  title: /^(summary|요약|제목|업무|title)$/i, key: /^(issue key|이슈 키|키|key)$/i, status: /^(status|상태)$/i,
  owner: /^(assignee|담당자|담당)$/i, due: /^(due date|due|기한|마감|마감일)$/i, start: /^(created|생성됨|생성일|start date|시작일|인지일)$/i,
  epic: /^(parent summary|상위 요약|epic name|epic link summary|에픽|분류|parent)$/i, priority: /^(priority|우선순위)$/i, memo: /^(description|설명|메모)$/i,
};
function csvToTasks(text) {
  const rows = parseCsv(text); if (rows.length < 2) return { items: [], cols: {} };
  const head = rows[0].map((h) => h.trim()), cols = {};
  Object.entries(CSV_COLS).forEach(([k, re]) => { const i = head.findIndex((h) => re.test(h)); if (i >= 0) cols[k] = i; });
  const pe = [/^(parent summary|상위 요약)$/i, /^(epic link summary|epic name)$/i, /^(에픽|분류)$/i].map((re) => head.findIndex((h) => re.test(h))).find((i) => i >= 0);
  if (pe !== undefined) cols.epic = pe;
  const st = (v) => { v = String(v || "").toLowerCase(); return /done|완료|closed|resolved/.test(v) ? "완료" : /progress|진행/.test(v) ? "진행중" : /review|검토|대기|blocked|hold/.test(v) ? "대기" : "진행중"; };
  const pr = (v) => /highest|high|높|긴급|critical/i.test(v || "") ? "high" : /low|낮/i.test(v || "") ? "low" : "mid";
  const items = rows.slice(1).map((r) => {
    const g = (k) => (cols[k] !== undefined ? String(r[cols[k]] || "").trim() : "");
    return { title: g("title"), key: g("key"), status: st(g("status")), owner: g("owner"), due: normDate(g("due")), start: normDate(g("start")), epic: /^\d+$/.test(g("epic")) ? "" : g("epic"), priority: pr(g("priority")), memo: g("memo").slice(0, 2000) };
  }).filter((x) => x.title);
  return { items, cols };
}
// UTF-8로 읽어 깨지면(엑셀 '쉼표로 분리' CSV = CP949) EUC-KR로 다시 읽는다
function decodeText(buf) {
  const u = new TextDecoder("utf-8").decode(buf);
  if ((u.match(/\ufffd/g) || []).length > 2) { try { return new TextDecoder("euc-kr").decode(buf); } catch (e) {} }
  return u;
}
function pickTaskCsv() {
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".csv,text/csv";
  inp.onchange = () => inp.files[0] && inp.files[0].arrayBuffer().then((buf) => importTaskCsv(decodeText(buf)));
  inp.click();
}
function importTaskCsv(text) { if (window.__reactModals?.importTaskCsv) return window.__reactModals.importTaskCsv(...arguments);
  const { items, cols } = csvToTasks(text);
  const has = (k) => cols[k] !== undefined;
  if (!items.length) { toast("업무를 못 찾았어 — 첫 줄에 Summary/요약 같은 열 이름이 있어야 해"); return; }
  const pid = S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id;
  const found = Object.keys(cols).map((k) => ({ title: "제목", key: "키", status: "상태", owner: "담당", due: "기한", start: "시작", epic: "분류(에픽)", priority: "우선순위", memo: "설명" }[k])).join(" · ");
  const upd = items.filter((x) => x.key && S.tasks.some((t) => t.extKey === x.key)).length;
  openModal("CSV 업무 가져오기", `<div class="info">
      <div class="l">대상 프로젝트</div><div><select id="csvPid" class="inline">${activeProjects().map((p) => `<option value="${p.id}" ${p.id === pid ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
      <div class="l">인식한 열</div><div>${found}</div>
      <div class="l">업무</div><div>${items.length}건 (새로 ${items.length - upd} · 같은 키 갱신 ${upd})</div></div>
    <div class="sec-t">미리보기</div>${items.slice(0, 8).map((x) => `<div class="mrow">${typeIcon("task")}<span class="nm">${x.key ? `<span class="mono small muted">${esc(x.key)}</span> ` : ""}${esc(x.title)}</span>${x.epic ? epicTag(x.epic) : ""}${badge(x.status, TASK_CLS[x.status])}</div>`).join("")}${items.length > 8 ? `<div class="small muted">외 ${items.length - 8}건</div>` : ""}`, [
    { l: "취소", fn: closeModal },
    { l: "가져오기", cls: "primary", fn: () => {
      const target = $("csvPid").value; let add = 0, up = 0;
      items.forEach((x) => {
        const ex = x.key && S.tasks.find((t) => t.extKey === x.key);
        const v = { title: x.title, status: x.status, owner: x.owner, due: x.due, epic: x.epic, priority: x.priority, updatedAt: new Date().toISOString() };
        if (ex) {
          const prev = ex.status, upd = { title: x.title, updatedAt: v.updatedAt };
          ["status", "owner", "due", "epic", "priority"].forEach((k) => { if (has(k) && x[k]) upd[k] = x[k]; });   // 없는 열·빈 칸은 기존 값 유지
          Object.assign(ex, upd); markDone(ex, prev); up++;
        }
        else { const n = Object.assign({ id: uid("t"), projectId: target, start: x.start || today(), memo: x.memo, extKey: x.key }, v); markDone(n, ""); S.tasks.push(n); add++; }
      });
      commit(); closeModal(); toast(`가져오기: 새로 ${add} · 갱신 ${up}`, true);
    } },
  ], true);
}
function logTask(x, type, text, at, extra) { x.log = x.log || []; x.log.push(Object.assign({ id: uid("l"), at: at || today(), ts: new Date().toISOString(), type, text }, extra || {})); }
// 진행 기록 입력칸의 '누구에게'·'링크'
function tlExtra() { const to = $("tlTo")?.value.trim(), link = $("tlLink")?.value.trim(); return Object.assign({}, to ? { to } : {}, link ? { link } : {}); }
function setTask(id, k, v) { const x = S.tasks.find((t) => t.id === id); const prev = x.status; x[k] = v; x.updatedAt = new Date().toISOString(); if (k === "status") { markDone(x, prev); if (prev !== v) logTask(x, "status", `${prev} → ${v}`); } commit(); if (k === "status" && v === "완료") toast("완료 처리"); }
function editTask(id, preset) { if (window.__reactModals?.editTask) return window.__reactModals.editTask(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const x = id ? S.tasks.find((t) => t.id === id) : Object.assign({ status: "진행중", priority: "mid", start: today(), projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id }, preset || {});
  const fromNote = x.noteId && S.notes.find((n) => n.id === x.noteId);
  const devHO = id && x.hoId ? S.handoffs.find((h) => h.id === x.hoId) : null;
  openForm(id ? "업무" : "업무 추가", [
    ...(id && x.code ? [{ k: "_code", l: "번호", t: "ro", v: x.code }] : []),
    { k: "kind", l: "구분", t: "select", opts: [["task", "업무"], ["req", "요구사항"], ...(id ? [] : [["recur", "정기 업무"]])], v: x.kind || "task" },
    ...(id ? [] : [{ k: "_issue", l: "이슈로도 등록", t: "check" }]),
    { k: "title", l: "업무", t: "text", full: true, req: true, ph: "예: 협력사 자료 회신 확인" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "status", l: "상태", t: "select", opts: TASK_ST },
    ...(devHO ? [{ k: "_hoSt", l: `단계 · ${devHO.code}`, t: "select", opts: [...flowSteps().map((n) => [n, n]), ["보류", "보류"]] }] : []),
    ...(devHO ? [] : [{ k: "stage", l: "단계", t: "select", opts: [...flowSteps().slice(0, flowIdx("개발") + 1).map((n) => [n, n]), ["", "업무"]] }]),
    { k: "priority", l: "우선순위", t: "select", opts: PRI },
    { k: "wbsId", l: "관련 WBS (메뉴·페이지)", t: "select", opts: [["", "-"], ...wbsSelectOpts(x.projectId)] },
    { k: "owner", l: "담당", t: "text", ph: "예: 홍길동 과장" },
    { k: "start", l: "시작일", t: "date" },
    { k: "due", l: "마감일", t: "date", hint: "캘린더에 표시됨" },
    { k: "link", l: "링크 (메일·문서·폴더)", t: "text", full: true, ph: "메일 제목·주소, https://..., \\\\server\\폴더 — 붙여넣기", hint: "어디서 온 일인지 근거. 목록에서 눌러 열거나 복사" },
    // 구분이 정기 업무일 때만
    ...(id ? [] : [{ k: "freq", l: "주기", t: "select", opts: [["weekly", "매주"], ["monthly", "매월"]], show: ["kind", "recur"] },
      { k: "wday", l: "요일", t: "select", opts: [..."일월화수목금토"].map((d, i) => [String(i), d + "요일"]), v: "3", show: ["kind", "recur", "freq", "weekly"] },
      { k: "mday", l: "매월 며칠", t: "number", v: 1, show: ["kind", "recur", "freq", "monthly"] },
      { k: "nextDue", l: "다음 예정일", t: "date", show: ["kind", "recur"] },
      { k: "recipient", l: "수신 / 보고 대상", t: "text", show: ["kind", "recur"] }]),
    { k: "memo", l: "받은 내용 / 메모", t: "textarea", side: true, ph: "받았을 때의 요청 내용, 배경, 참고사항" },
  ].map((f) => (!id && ["_issue", "status", "stage", "priority", "wbsId", "owner", "start", "due"].includes(f.k) ? Object.assign({}, f, { show: ["kind", "!recur"] }) : f)), devHO ? Object.assign({}, x, { _hoSt: devHO.status === "hold" ? "보류" : flowSteps()[hoFlow(devHO)] }) : x, (v) => {
    const hs = v._hoSt; delete v._hoSt;
    if (devHO && hs) setHOStep(devHO, hs);
    // 구분이 요구사항·이슈면 그쪽으로 저장 (업무 화면에서는 같은 한 줄로 보임)
    const kind = v.kind; delete v.kind;
    v.kind = kind === "req" ? "req" : undefined;   // 구분: 업무 / 요구사항 (같은 업무, 표시만 다름)
    if (!id && kind === "recur") {   // 정기 업무로 저장 (정기 업무 창과 같은 값)
      const r = { id: uid("r"), title: v.title, projectId: v.projectId, freq: v.freq || "weekly", recipient: v.recipient || "", path: v.link || "", memo: v.memo || "", history: [], lastDone: "" };
      r.day = r.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : Number(v.wday) || 0;
      r.nextDue = v.nextDue || recurFirst(r); S.recurring.push(r); commit(); toast("정기 업무 추가했어"); return;
    }
    ["freq", "wday", "mday", "nextDue", "recipient"].forEach((k) => delete v[k]);
    // 이슈로도 등록: 이슈를 만들고 이 업무와 연결 (이슈에서 업무 단계·완료가 보이고, 업무에는 출처 이슈)
    const issueR = !id && v._issue ? workAddIssue(v) : null;
    if (issueR) { v.riskId = issueR.id; logTask(issueR, "comment", "업무 추가하면서 이슈로 등록"); }
    delete v._issue;
    v.updatedAt = new Date().toISOString();
    if (id) {
      const prev = x.status, chg = [["owner", "담당"], ["due", "마감"], ["link", "링크"], ["stage", "단계"]].filter(([k]) => k in v && (x[k] || "") !== (v[k] || "")).map(([k, l]) => `${l}: ${x[k] || "없음"} → ${v[k] || "없음"}`);
      if (chg.length) logTask(x, "status", chg.join(" · "));
      Object.assign(x, v); markDone(x, prev); if (prev !== x.status) logTask(x, "status", `${prev} → ${x.status}`); const pend = $("tlText")?.value.trim(); if (pend) logTask(x, "comment", pend, $("tlAt")?.value || today(), tlExtra()); } else { const n = Object.assign({ id: uid("t") }, v); markDone(n, ""); const pend = $("tlText")?.value.trim(); if (pend) logTask(n, "comment", pend, $("tlAt")?.value || today(), tlExtra()); S.tasks.push(n); }
    if (issueR) issueR.taskId = (S.tasks.find((t) => t.riskId === issueR.id) || {}).id || "";
    commit();
  }, (window._modalBack ? [{ l: "← WBS로", cls: "left", fn: closeModal }] : []).concat(id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("업무를 삭제할까?")) { S.tasks = S.tasks.filter((t) => t.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : []),
  // 진행 기록: 입력은 왼쪽(업무 정보 아래), 쌓인 기록은 오른쪽 (길어져도 따로 스크롤)
  {
    main: (x.riskId && S.risks.some((r) => r.id === x.riskId) ? (() => { const r = S.risks.find((z) => z.id === x.riskId); return `<div class="small" style="margin-top:12px">출처 이슈: <a href="#" onclick="closeModal();editRisk('${r.id}');return false">${esc(r.code)} ${esc(r.title)}</a> ${devImpactBadge(r)}</div>`; })() : "") + (fromNote ? `<div class="small" style="margin-top:12px">출처 회의록: <a href="#" onclick="closeModal();S.ui.pid='${fromNote.projectId}';S.ui.noteId='${fromNote.id}';selTab('notes');return false">${esc(fromNote.title || fromNote.date)}</a></div>` : "") + `<div class="sec-t log-h">진행 기록${id ? `<button class="btn sm" onclick="toggleLogPane()" title="오른쪽 기록 접기/펴기">${S.ui.logFold ? "기록 펴기" : "기록 접기"}</button><button class="btn sm" onclick="addTaskLog('${x.id}')" title="적은 내용을 기록에 추가">+ 추가</button><button class="btn primary sm" onclick="formSaveThen(() => flowNext('${x.id}'))" title="저장하고 다음 단계로">${flowNextLabel(x)}</button>` : ""}</div>
      <div class="evform tlform"><input type="date" id="tlAt" value="${today()}"><input type="text" id="tlTo" placeholder="누구에게"><input type="text" id="tlLink" placeholder="메일 제목·링크"><textarea id="tlText" placeholder="예: 자료 요청 메일 보냄, 금요일 회신 예정"></textarea></div>` +
      (id && memoDated(x.memo).length ? `<div class="small muted" style="margin:-6px 0 8px">메모에 날짜별 진행사항이 ${memoDated(x.memo).length}줄 있어. <a href="#" onclick="formSaveThen(() => splitMemoToLog('${x.id}'));return false">진행 기록으로 옮기기</a></div>` : ""),
    side: `<div class="sec-t">기록</div>` + (id ? `<ul class="tl" id="taskLog">${taskLogHtml(x)}</ul>` : `<div class="muted small">저장하면 여기에 쌓여</div>`),
  }, "side");
}
function taskLogHtml(x) {
  const l = [...(x.log || [])].sort((a, b) => (b.at + (b.ts || "")).localeCompare(a.at + (a.ts || "")));
  const lk = (u) => /^https?:\/\//i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>` : `<span class="link" onclick="copyText(${esc(JSON.stringify(u))},'복사됨')" title="눌러서 복사">${esc(u)}</span>`;
  return l.map((e) => `<li class="${e.type === "status" ? "mine" : "resp"}" data-lid="${e.id}"><div class="h"><b>${e.type === "status" ? "변경" : "기록"}</b> · ${e.at} (${wd(e.at)})${e.to ? ` · → <b>${esc(e.to)}</b>` : ""}
    <span class="log-act"><button class="ico-btn" onclick="editTaskLog('${x.id}','${e.id}')" title="수정" aria-label="수정">${ICO_EDIT}</button><button class="ico-btn del" onclick="delTaskLog('${x.id}','${e.id}')" title="삭제" aria-label="삭제">${ICO_DEL}</button></span></div><div class="x">${esc(e.text)}</div>${e.link ? `<div class="small">${lk(e.link)}</div>` : ""}</li>`).join("") || `<li><div class="x muted">아직 기록이 없어</div></li>`;
}
const ICO_EDIT = '<svg class="ico" viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICO_DEL = '<svg class="ico" viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>';
// 기록 수정: 그 자리에서 날짜·내용을 고침
// 기록은 업무·요구사항 공통 (id로 둘 중에서 찾음)
const logObj = (id) => S.tasks.find((t) => t.id === id) || S.reqs.find((r) => r.id === id) || S.risks.find((r) => r.id === id);
function editTaskLog(id, lid) {
  const x = logObj(id), e = (x?.log || []).find((z) => z.id === lid); if (!e) return;
  const li = document.querySelector(`#taskLog li[data-lid="${lid}"]`); if (!li) return;
  li.innerHTML = `<div class="log-edit"><input type="date" value="${e.at}" class="le-at"><textarea class="le-tx">${esc(e.text)}</textarea>
    <div><button class="btn sm primary" onclick="saveTaskLog('${id}','${lid}')">저장</button> <button class="btn sm" onclick="$('taskLog').innerHTML=taskLogHtml(logObj('${id}'))">취소</button></div></div>`;
  li.querySelector(".le-tx").focus();
}
function saveTaskLog(id, lid) {
  const x = logObj(id), e = (x?.log || []).find((z) => z.id === lid), li = document.querySelector(`#taskLog li[data-lid="${lid}"]`);
  if (!e || !li) return;
  const tx = li.querySelector(".le-tx").value.trim(); if (!tx) { toast("내용을 적어줘"); return; }
  e.text = tx; e.at = li.querySelector(".le-at").value || e.at; x.updatedAt = new Date().toISOString(); persist();
  $("taskLog").innerHTML = taskLogHtml(x); toast("수정했어");
}
function addTaskLog(id) {
  const x = logObj(id), text = $("tlText").value.trim(); if (!text) { toast("내용을 적어줘"); return; }
  logTask(x, "comment", text, $("tlAt").value || today(), tlExtra()); x.updatedAt = new Date().toISOString(); persist();
  $("tlText").value = ""; $("tlLink").value = ""; $("taskLog").innerHTML = taskLogHtml(x); toast("기록했어");
}
function delTaskLog(id, lid) { const x = logObj(id); x.log = (x.log || []).filter((e) => e.id !== lid); persist(); $("taskLog").innerHTML = taskLogHtml(x); }
// 예전 메모의 "9월 18일 기준 …" 줄을 날짜가 있는 진행 기록으로
// 예전 메모의 날짜 줄 → 진행 기록. "6월 9일 기준 …", "6월 9일에 …", "5/19 …" 로 시작하는 줄,
// 그 아래 줄은 빈 줄이나 다음 날짜 줄 전까지 같은 기록으로 붙인다(날짜만 있는 줄은 머리줄).
// "7월 9일까지/~/부터/중/경 …"은 마감·기간이라 옮기지 않고 skipped 로 돌려준다.
function memoScan(memo) {
  const rows = [], skipped = []; let cur = null;
  const close = () => {
    if (cur && cur.header && !cur.text) rows.pop();
    else if (cur) cur.plan = /(예정|필요|요청)(\([^)]*\))?\s*\.?$/m.test(cur.text);
    cur = null;
  };
  String(memo || "").split(/\r?\n/).forEach((raw, i) => {
    const l = raw.trim();
    if (!l) { close(); return; }
    const m = l.match(/^(\d{1,2})\s*월\s*(\d{1,2})\s*(?:일|(?=\s*기준))(.*)$/) || l.match(/^(\d{1,2})\/(\d{1,2})(?=\s|$)(.*)$/);
    if (m) {
      close();
      const rest0 = m[3].replace(/^\s*\([월화수목금토일]\)/, "");
      if (/^\s*(까지|~|부터|중|경|～)/.test(rest0)) { skipped.push(l); return; }
      const rest = rest0.replace(/^\s*(?:기준\s*)?(?:으로|에)?\s*[,:]?\s*/, "").trim();
      const y = new Date().getFullYear(), mo = Number(m[1]), d = Number(m[2]);
      if (mo < 1 || mo > 12 || d < 1 || d > 31) return;
      cur = { idx: [i], lines: [raw], at: `${mo > new Date().getMonth() + 2 ? y - 1 : y}-${pad(mo)}-${pad(d)}`, text: rest, header: !rest };
      rows.push(cur);
    } else if (cur) {
      cur.idx.push(i); cur.lines.push(raw); cur.text += (cur.text ? "\n" : "") + l;
    } else cur = null;
  });
  close();
  return { rows, skipped };
}
function memoDated(memo) { return memoScan(memo).rows; }
function removeLines(memo, rows) {
  const drop = new Set(rows.flatMap((r) => r.idx));
  return String(memo || "").split(/\r?\n/).filter((l, i) => !drop.has(i)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
function memoPick(mode) {
  document.querySelectorAll(".mchk").forEach((c) => (c.checked = mode === "all" ? true : mode === "none" ? false : c.dataset.plan !== "1" && c.checked));
}
// 일괄 변환은 미리보기에서 줄마다 고른 뒤 실행
function splitAllMemos() { if (window.__reactModals?.splitAllMemos) return window.__reactModals.splitAllMemos(...arguments);
  const list = S.tasks.filter((t) => inScope(t) && memoDated(t.memo).length);
  if (!list.length) { toast("옮길 날짜 줄이 없어"); return; }
  const total = list.reduce((a, t) => a + memoDated(t.memo).length, 0);
  const skipped = list.concat(S.tasks.filter((t) => inScope(t) && !list.includes(t))).flatMap((t) => memoScan(t.memo).skipped.map((l) => [t.title, l]));
  openModal("메모 → 진행 기록 미리보기", `<div class="small muted" style="margin-bottom:8px">업무 ${list.length}건 · ${total}건. 체크한 것만 옮겨. '계획' 표시는 예정·필요·요청으로 끝나는 줄이야. (Ctrl+Z로 되돌릴 수 있어)</div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"><button class="chip" onclick="memoPick('all')">전체 선택</button><button class="chip" onclick="memoPick('none')">전체 해제</button><button class="chip" onclick="memoPick('plan')">계획 줄 해제</button></div>` +
    list.map((t) => { const rows = memoDated(t.memo); return `<details open><summary class="sec-t" style="cursor:pointer">${esc(t.title)} <span class="chip-ref">${esc(projName(t.projectId))}</span> <span class="small muted">${rows.length}건</span></summary>` + rows.map((r, i) => `<label class="mrow" style="cursor:pointer;align-items:flex-start"><input type="checkbox" class="mchk" data-t="${t.id}" data-i="${i}" data-plan="${r.plan ? 1 : 0}" checked style="width:auto;margin-top:3px">
      <span class="small mono" style="flex:none">${shortD(r.at)}</span>${r.plan ? `<span class="chip-ref" style="flex:none">계획</span>` : ""}<span class="nm" style="white-space:pre-wrap">${esc(r.text)}</span></label>`).join("") + `</details>`; }).join("") +
    (skipped.length ? `<details style="margin-top:10px"><summary class="small muted" style="cursor:pointer">마감 표현이라 안 옮김 ${skipped.length}줄</summary>${skipped.map(([tt, l]) => `<div class="small muted" style="padding:2px 0">${esc(tt)} · ${esc(l)}</div>`).join("")}</details>` : ""), [
    { l: "취소", fn: closeModal },
    { l: "체크한 것 옮기기", cls: "primary", fn: () => {
      let n = 0;
      list.forEach((x) => {
        const rows = memoDated(x.memo), pick = rows.filter((r, i) => document.querySelector(`.mchk[data-t="${x.id}"][data-i="${i}"]`)?.checked);
        if (!pick.length) return;
        pick.forEach((r) => logTask(x, "comment", r.text, r.at)); x.memo = removeLines(x.memo, pick); n += pick.length;
      });
      commit(); closeModal(); toast(`${n}건을 진행 기록으로 옮겼어`, true);
    } },
  ], true);
}
function splitMemoToLog(id) {
  const x = S.tasks.find((t) => t.id === id), rows = memoDated(x.memo);
  if (!rows.length) return;
  rows.forEach((r) => logTask(x, "comment", r.text, r.at));
  x.memo = removeLines(x.memo, rows);
  commit(); closeModal(); editTask(id); toast(`${rows.length}건을 진행 기록으로 옮겼어`, true);
}
// 열린 폼을 먼저 저장하고 다음 동작 (폼에서 고친 값이 날아가지 않게)
function formSaveThen(fn) {
  const btn = [...document.querySelectorAll("#modalFoot button")].find((b) => b.textContent === "저장");
  if (btn) btn.click();
  if (!$("modalBg").classList.contains("open") || !btn) fn();
}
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
function editRecur(id) { if (window.__reactModals?.editRecur) return window.__reactModals.editRecur(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const r = id ? S.recurring.find((x) => x.id === id) : { freq: "weekly", day: 3, projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id };
  const view = Object.assign({}, r, { wday: r.freq === "weekly" ? String(r.day) : "3", mday: r.freq === "monthly" ? r.day : 1 });
  openForm(id ? "정기 업무" : "정기 업무 추가", [
    { k: "title", l: "정기 업무", t: "text", full: true, req: true, ph: "예: 주간업무 보고" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "freq", l: "주기", t: "select", opts: [["weekly", "매주"], ["monthly", "매월"]] },
    { k: "wday", l: "요일", t: "select", opts: [..."일월화수목금토"].map((d, i) => [String(i), d + "요일"]), show: ["freq", "weekly"] },
    { k: "mday", l: "매월 며칠", t: "number", show: ["freq", "monthly"] },
    { k: "nextDue", l: "다음 예정일", t: "date", hint: "비우면 주기로 자동 계산" },
    { k: "recipient", l: "수신 / 보고 대상", t: "text" },
    { k: "path", l: "파일 경로", t: "text", full: true },
    { k: "memo", l: "메모", t: "textarea", side: true },
  ], view, (v) => {
    v.day = v.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : Number(v.wday) || 0;
    delete v.wday; delete v.mday;
    if (!v.nextDue) v.nextDue = recurFirst(v);
    if (id) Object.assign(r, v); else S.recurring.push(Object.assign({ id: uid("r"), history: [], lastDone: "" }, v));
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("정기 업무를 삭제할까?")) { S.recurring = S.recurring.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}

// ───────────── 개발 전달 · 노티 ─────────────
function renderHO() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const alerts = computeAlerts(pid);
  const alertIds = new Set(alerts.filter((a) => a.ref[0] === "ho" && a.level === "danger").map((a) => a.ref[1]));
  const f = S.ui.hoFilter || "open";
  const q = (S.ui.hoQ || "").toLowerCase();
  let list = S.handoffs.filter(inScope);
  const counts = { open: list.filter(isOpenHO).length, alert: list.filter((h) => alertIds.has(h.id)).length, done: list.filter((h) => h.status === "done").length, verified: list.filter((h) => h.status === "verified").length, all: list.length };
  list = list.filter((h) => f === "all" ? true : f === "open" ? isOpenHO(h) : f === "alert" ? alertIds.has(h.id) : h.status === f);
  if (q) list = list.filter((h) => (h.code + h.title + (h.to || "") + (h.memo || "")).toLowerCase().includes(q));
  list.sort((a, b) => (alertIds.has(b.id) - alertIds.has(a.id)) || (b.sentAt || "").localeCompare(a.sentAt || ""));
  const chip = (k, l) => `<button class="chip ${f === k ? "active" : ""}" onclick="S.ui.hoFilter='${k}';render()">${l} ${counts[k]}</button>`;
  let h = pageHead("개발 전달 · 노티 관리", `기획을 언제 개발에 넘겼고, 언제 회신·완료 노티를 받았는지. 접수 회신 기준 영업일 ${S.settings.ackDays}일 (프로젝트별 변경 가능)`,
    `<button class="btn primary" onclick="editTask()">＋ 업무 추가</button>`);
  h += `<div class="filters">${chip("open", "진행중")}${chip("alert", "노티 미수신")}${chip("done", "검수 대기")}${chip("verified", "검수완료")}${chip("all", "전체")}
    <input class="search" placeholder="코드·제목·수신자 검색" value="${esc(S.ui.hoQ || "")}" oninput="S.ui.hoQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr>
    <th>코드</th><th>기획 전달 건</th>${pid ? "" : "<th>프로젝트</th>"}<th>수신(개발)</th><th>전달일</th><th>완료 예정</th><th>상태</th><th>마지막 응답</th><th></th></tr></thead><tbody>`;
  h += list.map((x) => {
    const lr = lastEvent(x, RESP_EV);
    const refs = x.docIds.map((id) => S.docs.find((d) => d.id === id)).filter(Boolean).map((d) => `<span class="chip-ref">문서 ${esc(d.name)}</span>`).join("") +
      x.screenIds.map((id) => S.screens.find((s) => s.id === id)).filter(Boolean).map((s) => `<span class="chip-ref">화면 ${esc(s.code)}</span>`).join("");
    const al = alerts.filter((a) => a.ref[1] === x.id);
    const resp = lr ? `${shortD(lr.at)} <span class="muted small">${evLabel(lr.type)}</span>` : x.status === "sent" ? `<span style="color:var(--danger);font-weight:600">응답 없음</span> <span class="muted small">영업일 ${bizDays(x.sentAt)}일</span>` : "-";
    const due = x.dueDate ? `${shortD(x.dueDate)} <span class="${x.dueDate < today() && isOpenHO(x) && x.status !== "done" ? "" : "muted"} small" style="${x.dueDate < today() && isOpenHO(x) && x.status !== "done" ? "color:var(--danger);font-weight:700" : ""}">${dday(x.dueDate)}</span>` : `<span class="muted">-</span>`;
    return `<tr>
      <td class="mono nowrap">${typeIcon(hoKind(x))} ${esc(x.code)}</td>
      <td><div class="link" onclick="openHO('${x.id}')">${esc(x.title)}</div>${refs}${al.length ? `<div>${al.map((a) => badge(a.kind, a.level === "danger" ? "red" : a.level === "mine" ? "blue" : "amber")).join(" ")}</div>` : ""}</td>
      ${pid ? "" : `<td class="small nowrap">${esc(projName(x.projectId))}</td>`}
      <td class="nowrap">${esc(x.to || "-")}</td>
      <td class="nowrap">${shortD(x.sentAt)}</td>
      <td class="nowrap">${due}</td>
      <td>${badge(hoStLabel(x.status), HO_CLS[x.status])}</td>
      <td class="nowrap">${resp}</td>
      <td class="nowrap"><button class="btn sm" onclick="openHO('${x.id}')">기록</button></td></tr>`;
  }).join("") || `<tr><td colspan="9" class="empty">해당하는 전달 건이 없어</td></tr>`;
  h += `</tbody></table></div></div>`;
  return h;
}
// 업무 번호: 프로젝트 ID 키 + T + 세 자리 (KAN-T001). 개발로 넘어가도 이 번호를 그대로 씀
function nextTaskCode(pid) {
  const key = wbsIdPrefix(pid), re = new RegExp(`^${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-T(\\d+)$`);
  const n = [...S.tasks, ...S.handoffs].filter((x) => x.projectId === pid).map((x) => Number((String(x.code || "").match(re) || [])[1]) || 0);
  return `${key}-T${String((n.length ? Math.max(...n) : 0) + 1).padStart(3, "0")}`;
}
// 개발 전달 번호는 따로 안 만들고, 출처(업무·요구사항) 번호를 씀. 출처 없이 바로 만든 전달만 새 업무 번호
function nextHOCode(pid) { return nextTaskCode(pid || (S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id)); }
// 화면은 WBS를 따라감: 메뉴 아래 끝 줄은 화면이 저절로 생기고, 화면ID = WBS ID, 화면명 = WBS 작업명
function syncScreens() {
  S.wbs.forEach((w) => {
    if (!w.code || !w.code.includes(".") || (w.screenIds || []).length) return;
    if (S.wbs.some((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + "."))) return;
    const sc = { id: uid("s"), projectId: w.projectId, code: w.wid || "", name: w.title || "", status: "작성중", owner: S.settings.me || "", history: [] };
    S.screens.push(sc); w.screenIds = [sc.id];
  });
  S.wbs.forEach((w) => {
    const ids = w.screenIds || []; if (ids.length !== 1) return;
    const sc = S.screens.find((x) => x.id === ids[0]); if (!sc) return;
    if (w.wid && sc.code !== w.wid) sc.code = w.wid;
    if (w.title && sc.name !== w.title) sc.name = w.title;
  });
}
function syncCodes() {
  const born = (t) => t.createdAt || (t.log || []).map((e) => e.ts || e.at || "").filter(Boolean).sort()[0] || t.start || t.completedAt || "";
  S.tasks.filter((t) => !t.code).sort((a, b) => born(a).localeCompare(born(b))).forEach((t) => (t.code = nextTaskCode(t.projectId)));
  S.handoffs.forEach((h) => {
    const t = taskOfHO(h);
    const want = t ? t.code : /^HO-\d+$/i.test(h.code || "") || !h.code || /^[A-Z]+-\d{3}-\d{2}$/.test(h.code) ? nextTaskCode(h.projectId) : h.code;
    if (h.code !== want) h.code = want;
    if (t && t.title && h.title !== t.title) h.title = t.title;   // 개발 전달 제목 = 업무 이름 (업무에서 바꾸면 따라감)
    if (t && t.due && h.dueDate !== t.due) h.dueDate = t.due;   // 업무 마감 = 개발 완료 예정일
    if (t && t.owner && h.to !== t.owner) h.to = t.owner;   // 업무 담당 = 개발 전달 받는 사람
  });
}
const codeTag = (c) => (c ? `<span class="code-tag">${esc(c)}</span>` : "");
function hoFields(x) {
  const pid = x.projectId || (S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id);
  const docOpts = S.docs.filter((d) => d.projectId === pid).map((d) => [d.id, `${d.phase} · ${d.name}`]);
  const scOpts = S.screens.filter((s) => s.projectId === pid).map((s) => [s.id, `${s.code} ${s.name}`]);
  return [
    { k: "title", l: "기획 전달 건 (제목)", t: "text", full: true, req: true, ph: "예: 회원가입 화면설계서 v1.2 개발 전달" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]), v: pid },
    { k: "priority", l: "우선순위", t: "select", opts: [["high", "높음"], ["mid", "보통"], ["low", "낮음"]], v: x.priority || "mid" },
    { k: "to", l: "수신 (개발 담당자)", t: "text", ph: "예: 김개발 선임" },
    { k: "toEmail", l: "수신 메일", t: "text", ph: "dev@company.com — 회신 자동 매칭에 사용" },
    { k: "cc", l: "참조", t: "text", full: true, ph: "PM, PL 등 (메일 작성 시 CC)" },
    { k: "sentAt", l: "전달일", t: "date", v: x.sentAt || today() },
    { k: "dueDate", l: "완료 예정일", t: "date" },
    { k: "docIds", l: "연결 산출물", t: "multi", opts: docOpts, hint: "Ctrl+클릭으로 여러 개" },
    { k: "screenIds", l: "연결 화면", t: "multi", opts: scOpts, hint: "화면 목록에 등록된 화면" },
    { k: "link", l: "문서 경로 / 링크", t: "text", full: true, ph: "\\\\server\\기획\\화면설계서_v1.2.pptx 또는 URL" },
    { k: "memo", l: "전달 내용 / 요청사항", t: "textarea", side: true },
  ];
}
function editHO(id, preset) { if (window.__reactModals?.editHO) return window.__reactModals.editHO(...arguments);
  const x = id ? S.handoffs.find((h) => h.id === id) : Object.assign({ docIds: [], screenIds: [] }, preset || {});
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  openForm(id ? `전달 건 편집 · ${x.code}` : "개발 전달 등록", hoFields(x), x, (v) => {
    if (id) { Object.assign(x, v); relinkScreens(); }
    else {
      const tk0 = x.taskId && S.tasks.find((t) => t.id === x.taskId);
      const h = Object.assign({ id: uid("h"), code: tk0?.code || nextHOCode(v.projectId), status: "sent", events: [] }, x.taskId ? { taskId: x.taskId } : {}, v);
      if (x.taskId) { const tk = S.tasks.find((t) => t.id === x.taskId); if (tk) { tk.hoId = h.id; tk.updatedAt = new Date().toISOString(); logTask(tk, "comment", `개발로 전달 — ${h.code}`); } }
      h.events.push({ id: uid("e"), at: h.sentAt || today(), ts: new Date().toISOString(), type: "sent", text: "기획 전달" + (h.to ? ` → ${h.to}` : "") });
      S.handoffs.push(h);
      h.screenIds.forEach((sid) => { const s = S.screens.find((z) => z.id === sid); if (s) { s.hoId = h.id; s.lastSentVer = s.version || ""; s.lastSentAt = new Date().toISOString(); } });
      setTimeout(() => openHO(h.id), 0);
    }
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("이 전달 건을 삭제할까?")) { S.handoffs = S.handoffs.filter((h) => h.id !== id); relinkScreens(); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}
function openHO(id, presetType) { if (window.__reactModals?.openHO) return window.__reactModals.openHO(...arguments);
  const x = S.handoffs.find((h) => h.id === id); if (!x) return;
  const refs = x.docIds.map((i) => S.docs.find((d) => d.id === i)).filter(Boolean).map((d) => `<span class="chip-ref" style="cursor:pointer" onclick="editDoc('${d.id}')">문서 ${esc(d.name)} ${esc(d.version || "")}</span>`).join("") +
    x.screenIds.map((i) => S.screens.find((s) => s.id === i)).filter(Boolean).map((s) => `<span class="chip-ref">화면 ${esc(s.code)} ${esc(s.name)}</span>`).join("");
  const lr = lastEvent(x, RESP_EV);
  const al = computeAlerts(x.projectId).filter((a) => a.ref[1] === x.id);
  const defType = presetType || { sent: "ack", ack: "progress", dev: "done", done: "verified" }[x.status] || "note";
  const evs = [...x.events].sort((a, b) => (b.at + (b.ts || "")).localeCompare(a.at + (a.ts || "")));
  const body = `
    ${al.map((a) => `<div class="banner" style="${a.level === "mine" ? "background:var(--accentw);color:var(--accent);border-color:var(--accent)" : a.level === "danger" ? "background:var(--dangerw);color:var(--danger);border-color:var(--danger)" : ""}"><b>${a.kind}</b> ${esc(a.desc)}</div>`).join("")}
    <div class="info">
      <div class="l">상태</div><div>${badge(hoStLabel(x.status), HO_CLS[x.status])} <select class="inline" onchange="setHOStatus('${x.id}',this.value,true)">${HO_SIMPLE.map(([k, l]) => `<option value="${k}" ${hoSimple(x.status) === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="l">프로젝트</div><div>${esc(projName(x.projectId))}</div>
      ${flowOrigin(x)}
      <div class="l">수신</div><div>${esc(x.to || "-")} ${x.toEmail ? `<span class="muted">&lt;${esc(x.toEmail)}&gt;</span>` : ""}${x.cc ? `<div class="small muted">CC ${esc(x.cc)}</div>` : ""}</div>
      <div class="l">전달 / 완료예정</div><div>${x.sentAt || "-"} → ${x.dueDate ? `${x.dueDate} <b>${dday(x.dueDate)}</b>` : "미정"}</div>
      <div class="l">마지막 응답</div><div>${lr ? `${lr.at} · ${evLabel(lr.type)} (${calDays(lr.at)}일 전)` : `<span style="color:var(--danger)">아직 없음</span> · 전달 후 영업일 ${bizDays(x.sentAt)}일`}</div>
      ${refs ? `<div class="l">연결</div><div>${refs}</div>` : ""}
      ${x.link ? `<div class="l">문서</div><div class="mono small" style="word-break:break-all">${esc(x.link)} <button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(x.link))})">복사</button></div>` : ""}
    </div>
    <div class="quick">
      ${[["question", "질의 받음"], ["answer", "답변함"], ["progress", "진행 공유 받음"], ["done", "개발 완료 → 테스트"], ["verified", "테스트 완료"], ["reject", "반려/재작업"], ["nudge", "독촉함"], ["note", "메모"]]
        .map(([k, l]) => `<button class="btn sm" onclick="document.getElementById('evType').value='${k}';document.getElementById('evText').focus()">${l}</button>`).join("")}
    </div>
    <div class="evform">
      <select id="evType">${EV_TYPES.map(([k, l]) => `<option value="${k}" ${defType === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <input type="date" id="evAt" value="${today()}">
      <textarea id="evText" placeholder="내용 (예: 10/20 완료 예정이라고 함)"></textarea>
      <button class="btn primary" onclick="addEvent('${x.id}')">기록</button>
    </div>
    <div class="sec-t">진행 기록</div>
    <ul class="tl">${evs.map((e) => `<li class="${RESP_EV.includes(e.type) ? "resp" : e.type === "reject" ? "bad" : "mine"}">
      <div class="h"><b>${evLabel(e.type)}</b> · ${e.at} (${wd(e.at)})
      <button class="ico-btn del" onclick="delEvent('${x.id}','${e.id}')" title="삭제" aria-label="삭제">${ICO_DEL}</button></div>
      ${e.text ? `<div class="x">${esc(e.text)}</div>` : ""}</li>`).join("")}</ul>`;
  openModal(`[${x.code}] ${x.title}`, memoSplit(body, "handoffs", x, "전달 내용 / 요청사항"), [
    { l: "편집", cls: "left", fn: () => editHO(x.id) },
    { l: "독촉 문구 복사", fn: () => copyNudge(x.id) },
    { l: "독촉 메일", fn: () => mailNudge(x.id) },
    { l: "전달 메일 작성", fn: () => mailSend(x.id) },
    { l: "닫기", cls: "primary", fn: closeModal },
  ], true);
  if (presetType) setTimeout(() => $("evText")?.focus(), 30);
}
function addEvent(hid) {
  const x = S.handoffs.find((h) => h.id === hid);
  const type = $("evType").value, at = $("evAt").value || today(), text = $("evText").value.trim();
  pushEvent(x, { type, at, text });
  commit(); openHO(hid); toast(`${evLabel(type)} 기록됨`);
}
function pushEvent(x, e) {
  x.events.push(Object.assign({ id: uid("e"), ts: new Date().toISOString() }, e));
  if (EV_TO_ST[e.type]) x.status = EV_TO_ST[e.type];
  else if (e.type === "question" && ["plan", "sent"].includes(x.status)) x.status = "ack";
  if (e.type === "sent" && !x.sentAt) x.sentAt = e.at;
  if (e.type === "sent") (x.screenIds || []).forEach((sid) => { const sc = S.screens.find((z) => z.id === sid); if (sc) { sc.hoId = x.id; sc.lastSentVer = sc.version || ""; sc.lastSentAt = new Date().toISOString(); } });
  if (e.type === "verified" && hoKind(x) !== "bug") x.screenIds.forEach((sid) => { const s = S.screens.find((z) => z.id === sid); if (s && s.status !== "변경중") s.status = "확정"; });
  // 재테스트를 먼저 Pass 해둔 결함은 완료 노티가 오면 바로 검수 완료
  if (e.type === "done" && hoKind(x) === "bug") {
    const linked = S.tcs.filter((c) => c.hoId === x.id);
    if (linked.length && linked.every((c) => c.result === "Pass")) pushEvent(x, { type: "verified", at: e.at, text: `재테스트 Pass (${linked.map((c) => c.code).join(", ")})` });
  }
}
function quickEvent(hid, type) { const x = S.handoffs.find((h) => h.id === hid); pushEvent(x, { type, at: today(), text: "" }); commit(); toast(`${evLabel(type)} 처리`); }
// 남은 기록으로 상태를 다시 계산. 직접 바꾼 상태(toStatus 기록)도 순서대로 반영한다.
function recomputeHOStatus(x) {
  if (x.status === "hold" && !x.events.some((e) => e.toStatus)) return;
  let st = "plan";
  const key = (e) => e.ts || e.at + "T00:00";   // 화면 상태와 같은 '입력 순서'로 다시 계산
  [...x.events].sort((a, b) => key(a).localeCompare(key(b))).forEach((e) => {
    if (e.toStatus) st = e.toStatus;
    else if (e.type === "sent") st = "sent";
    else if (EV_TO_ST[e.type]) st = EV_TO_ST[e.type];
    else if (e.type === "question" && ["plan", "sent"].includes(st)) st = "ack";
  });
  x.status = st;
}
function noteStatus(x, st, why) {
  if (st === "verified") riskTaskDone(taskOfHO(x));
  x.events.push({ id: uid("e"), at: today(), ts: new Date().toISOString(), type: "note", toStatus: st, text: `${why} → ${hoStLabel(st)}` });
  x.status = st;
}
function delEvent(hid, eid) { const x = S.handoffs.find((h) => h.id === hid); if (!confirm("이 기록을 지울까?")) return; x.events = x.events.filter((e) => e.id !== eid); recomputeHOStatus(x); commit(); openHO(hid); }
function setHOStatus(hid, st, reopen) {
  const x = S.handoffs.find((h) => h.id === hid);
  if (st === "sent" && !x.sentAt) x.sentAt = today();
  noteStatus(x, st, "상태 직접 변경"); commit(); if (reopen) openHO(hid);
}
function me() { return S.settings.me || "기획 담당"; }
function nudgeText(x) {
  const reason = ["sent", "ack"].includes(x.status) && !(x.dueDate && x.dueDate < today()) ? `진행 상황 확인차 연락드립니다.`
    : x.dueDate && x.dueDate < today() ? `완료 예정일(${x.dueDate})이 지나 진행 상황 확인차 연락드립니다.`
    : `진행 상황 확인차 연락드립니다.`;
  return `[${x.code}] ${x.title} — 진행 확인 요청

${x.to || "담당자"}님, 안녕하세요. ${me()}입니다.
${x.sentAt}에 전달드린 「${x.title}」 건 관련하여 ${reason}
현재 진행 상황과 완료 예정 일정 공유 부탁드립니다.
회신 시 메일 제목의 [${x.code}]는 그대로 유지해 주세요.

감사합니다.
${S.settings.sign || me()}`;
}
function sendText(x) {
  const docs = x.docIds.map((i) => S.docs.find((d) => d.id === i)).filter(Boolean).map((d) => `- ${d.name} ${d.version || ""}`.trim());
  const scs = x.screenIds.map((i) => S.screens.find((s) => s.id === i)).filter(Boolean).map((s) => `- ${s.code} ${s.name}`);
  return `${x.to || "담당자"}님, 안녕하세요. ${me()}입니다.

「${x.title}」 기획 전달드립니다.
${docs.length ? "\n[산출물]\n" + docs.join("\n") + "\n" : ""}${scs.length ? "\n[대상 화면]\n" + scs.join("\n") + "\n" : ""}${x.link ? "\n[문서 위치] " + x.link + "\n" : ""}${x.memo ? "\n[요청사항]\n" + x.memo + "\n" : ""}
${x.dueDate ? `완료 예정일은 ${x.dueDate}(${wd(x.dueDate)})로 생각하고 있습니다.\n` : ""}확인하시면 접수 회신 부탁드리고, 완료 시에도 회신 부탁드립니다.
(회신 시 메일 제목의 [${x.code}] 유지 부탁드립니다.)

감사합니다.
${S.settings.sign || me()}`;
}
function mailto(x, subject, body) {
  const q = [`subject=${encodeURIComponent(subject)}`, `body=${encodeURIComponent(body)}`];
  if (x.cc) q.push(`cc=${encodeURIComponent(x.cc)}`);
  location.href = `mailto:${encodeURIComponent(x.toEmail || "")}?${q.join("&")}`;
}
function copyNudge(hid) {
  const x = S.handoffs.find((h) => h.id === hid);
  copyText(nudgeText(x), "독촉 문구 복사됨 — 보낸 뒤 '독촉함' 기록 추천");
}
function mailNudge(hid) {
  const x = S.handoffs.find((h) => h.id === hid);
  const t = nudgeText(x); const [subj, ...rest] = t.split("\n");
  mailto(x, subj, rest.join("\n").trim());
  pushEvent(x, { type: "nudge", at: today(), text: "독촉 메일 작성" }); commit();
}
function mailSend(hid) { const x = S.handoffs.find((h) => h.id === hid); mailto(x, `[${x.code}] ${x.title}`, sendText(x)); }

// ───────────── 산출물 ─────────────
const DOC_COLS = `<colgroup><col style="width:260px"><col style="width:118px"><col style="width:64px"><col style="width:90px"><col style="width:82px"><col style="width:100px"><col style="width:100px"><col style="width:180px"><col style="width:80px"></colgroup><thead><tr><th>산출물</th><th>상태</th><th>버전</th><th>담당</th><th>계획일</th><th>공유(검토요청)</th><th>승인</th><th>파일 위치</th><th></th></tr></thead>`;
// WBS 기준 표의 산출물 한 줄
function docRow(d, pid, indent) {
  const late = d.plan && d.plan < today() && !["완료", "해당없음", "검토중"].includes(d.status);
  return `<tr class="row-click" onclick="rowClick(event,()=>editDoc('${d.id}'))" style="${d.status === "해당없음" ? "opacity:.5" : ""}"><td style="padding-left:${indent}px"><span class="link" onclick="editDoc('${d.id}')">${typeIcon("doc")}<span class="tlabel">${esc(d.name)}</span></span></td>
    <td><select class="inline" onchange="setDocStatus('${d.id}',this.value)">${DOC_ST.map((x) => `<option ${x === d.status ? "selected" : ""}>${x}</option>`).join("")}</select></td>
    <td class="mono nowrap">${esc(d.version || "")}</td><td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${d.id}','owner','docs')">${esc(d.owner || "")}</td>
    <td class="nowrap" style="${late ? "color:var(--danger);font-weight:600" : ""}">${d.plan ? shortD(d.plan) : '<span class="muted">-</span>'}</td>
    <td class="nowrap">${d.requestedAt ? shortD(d.requestedAt) : '<span class="muted">-</span>'}</td>
    <td class="nowrap">${d.approvedAt ? shortD(d.approvedAt) : '<span class="muted">-</span>'}</td>
    <td class="doc-path">${docPathHtml(d)}</td>
    <td class="nowrap"><button class="btn sm ghost" onclick="reviseDoc('${d.id}',this)" title="개정(버전업)">개정</button></td></tr>`;
}
function setDocDate(id, k, v) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  d[k] = v; d.history = d.history || []; d.history.push({ at: today(), ts: new Date().toISOString(), text: `${k === "plan" ? "계획일" : "공유(검토요청)일"} ${v || "지움"}` });
  commit();
}
function renderDocs() {
  if (S.ui.pid === "all") return renderDocsMatrix();
  const pid = S.ui.pid, s = docStats(pid);
  let h = pageHead("산출물 관리", `수행방법론 단계별 산출물 · 작성 → 공유(검토요청) → 승인 · 전체 승인 ${s.ok}/${s.total} (${s.total ? Math.round((s.ok / s.total) * 100) : 0}%)`,
    `${S.docs.some((d) => d.projectId === pid) ? "" : `<button class="btn primary" onclick="applyTemplate(proj('${pid}'));commit()">방법론 템플릿 적용</button>`}`);
  const cur = currentPhase(pid);
  // 해당없음은 예외: 목록엔 있지만 기본은 숨김
  const naN = S.docs.filter((d) => d.projectId === pid && d.status === "해당없음").length;
  if (naN) h += `<div class="filters"><button class="chip ${S.ui.showNA ? "active" : ""}" onclick="S.ui.showNA=S.ui.showNA?0:1;persistUI();render()">해당없음 ${naN}개 ${S.ui.showNA ? "숨기기" : "보기"}</button></div>`;
  PHASES.forEach((ph) => {
    const ds = S.docs.filter((d) => d.projectId === pid && d.phase === ph.id && (S.ui.showNA || d.status !== "해당없음")).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    if (!ds.length && proj(pid).notLead) return;
    const st = docStats(pid, ph.id);
    h += `<div class="mx"><div class="mx-ph" style="background:${ph.color}">
      <div class="id">P.${ph.id.slice(1)}${cur === ph.id ? " · 현재 단계" : ""}</div><div class="nm">${ph.name}</div>
      <ul>${ph.acts.map((a) => `<li>${esc(a)}</li>`).join("")}</ul><div class="prog">승인 ${st.ok}/${st.total}</div></div>
      <div class="mx-body"><div class="tbl-wrap"><table class="t doc-t"><colgroup><col style="width:260px"><col style="width:118px"><col style="width:64px"><col style="width:90px"><col style="width:124px"><col style="width:170px"><col style="width:100px"><col style="width:180px"><col style="width:80px"></colgroup><thead><tr><th>산출물</th><th>상태</th><th>버전</th><th>담당</th><th>계획일</th><th>공유(검토요청)</th><th>승인</th><th>파일 위치</th><th></th></tr></thead><tbody>` +
      (ds.map((d) => {
        const late = d.plan && d.plan < today() && !["완료", "해당없음", "검토중"].includes(d.status);
        const waiting = d.status === "검토중" && d.requestedAt ? bizDays(d.requestedAt) : null;
        const hoCnt = S.handoffs.filter((x) => x.docIds.includes(d.id)).length;
        return `<tr class="row-click" onclick="rowClick(event,()=>editDoc('${d.id}'))" style="${d.status === "해당없음" ? "opacity:.5" : ""}">
          <td><span class="link" onclick="editDoc('${d.id}')">${typeIcon("doc")}<span class="tlabel">${esc(d.name)}</span></span>${/테스트 (결과|계획)서|단위테스트/.test(d.name) ? tcChip(d.projectId, /단위/.test(d.name) ? "단위" : "통합", /결과서/.test(d.name)) : ""}${/요구사항 정의서/.test(d.name) ? reqChip(d.projectId) : ""}${hoCnt ? ` <span class="chip-ref" title="개발 전달 건">전달 ${hoCnt}</span>` : ""}</td>
          <td><select class="inline" onchange="setDocStatus('${d.id}',this.value)">${DOC_ST.map((x) => `<option ${x === d.status ? "selected" : ""}>${x}</option>`).join("")}</select></td>
          <td class="mono nowrap">${esc(d.version || "")}</td>
          <td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${d.id}','owner','docs')">${esc(d.owner || "")}</td>
          <td class="nowrap"><input type="date" class="inline wdate" style="${late ? "color:var(--danger);font-weight:600" : ""}" value="${d.plan || ""}" onchange="setDocDate('${d.id}','plan',this.value)"></td>
          <td class="nowrap"><input type="date" class="inline wdate" value="${d.requestedAt || ""}" onchange="setDocDate('${d.id}','requestedAt',this.value)">${waiting !== null ? ` <span class="small" style="color:${waiting > S.settings.approvalDays ? "var(--danger)" : "var(--faint)"}">${waiting}일째</span>` : ""}</td>
          <td class="nowrap">${d.approvedAt ? `${shortD(d.approvedAt)} <span class="muted small">${esc(d.approver || "")}</span>` : d.approver ? `<span class="muted small">${esc(d.approver)}</span>` : '<span class="muted">-</span>'}</td>
          <td class="doc-path">${docPathHtml(d)}</td>
          <td class="nowrap"><button class="btn sm ghost" onclick="reviseDoc('${d.id}',this)" title="개정(버전업)">개정</button></td></tr>`;
      }).join("") || `<tr><td colspan="9" class="empty">산출물 없음</td></tr>`) +
      `</tbody></table></div><div class="foot"><button class="btn sm ghost" onclick="editDoc(null,'${ph.id}')">＋ 산출물 추가</button></div></div></div>`;
  });
  h += `<p class="muted small" style="margin-top:8px">※ 프로젝트 산출물은 일정과 범위에 따라 고객사와 협의 후 변경 가능 — 불필요한 산출물은 '해당없음'으로 테일러링.</p>`;
  return h;
}
function renderDocsMatrix() {
  let h = pageHead("산출물 현황 (전체)", "프로젝트 × 단계별 승인 현황 · 셀을 누르면 해당 프로젝트로 이동");
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr><th>프로젝트</th>${PHASES.map((p) => `<th style="box-shadow:inset 0 -3px 0 ${p.color}">P.${p.id.slice(1)} ${p.name}</th>`).join("")}<th>합계</th></tr></thead><tbody>` +
    (activeProjects().map((p) => {
      const tot = docStats(p.id);
      return `<tr><td class="link" onclick="S.ui.pid='${p.id}';render()">${esc(p.name)}</td>` + PHASES.map((ph) => {
        const s = docStats(p.id, ph.id);
        if (!s.total) return `<td class="muted">-</td>`;
        const cls = s.ok === s.total ? "green" : s.req ? "violet" : s.ok || s.wip ? "blue" : "gray";
        return `<td style="cursor:pointer" onclick="S.ui.pid='${p.id}';render()">${badge(`${s.ok}/${s.total}`, cls)}${s.req ? ` <span class="small muted">검토 ${s.req}</span>` : ""}</td>`;
      }).join("") + `<td class="nowrap"><b>${tot.ok}/${tot.total}</b></td></tr>`;
    }).join("") || `<tr><td colspan="8" class="empty">프로젝트 없음</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
// 산출물 파일은 올리지 않고 위치(경로·링크)만 관리: 링크면 열기, 폴더 경로면 복사
function docPathHtml(d) {
  if (!d.path) return `<span class="muted small link" onclick="editDoc('${d.id}')">위치 입력</span>`;
  const isUrl = /^https?:\/\//i.test(d.path), name = d.path.split(/[\\/]/).filter(Boolean).pop() || d.path;
  return `${isUrl ? `<a href="${esc(d.path)}" target="_blank" rel="noopener" title="${esc(d.path)}">${esc(name)}</a>` : `<span title="${esc(d.path)}">${esc(name)}</span>`}<button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(d.path))},'경로 복사됨')" title="${esc(d.path)}">복사</button>`;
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
function reviseDoc(id, btn) {
  const d = S.docs.find((x) => x.id === id); if (!d) return;
  const td = btn.parentElement; td.innerHTML = `<input class="dbl-inp" style="min-width:200px" placeholder="개정 내용">`;
  const inp = td.firstChild; inp.focus(); let done = false;
  const fin = (save) => { if (done) return; done = true; const why = inp.value.trim(); if (save && why) applyRevise(d, why); else render(); };
  inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fin(true); } if (e.key === "Escape") fin(false); };
  inp.onblur = () => fin(true);
}
function applyRevise(d, why) {
  const m = String(d.version || "v0.0").match(/(\d+)\.(\d+)/);
  const nv = m ? `v${m[1]}.${Number(m[2]) + 1}` : "v0.1";
  d.history.push({ at: today(), ts: new Date().toISOString(), text: `개정 ${d.version || ""} → ${nv}${why ? " · " + why : ""}` });
  d.version = nv; d.status = "작성중"; d.requestedAt = ""; d.approvedAt = "";
  commit(); toast(`${d.name} ${nv}`);
}
function editDoc(id, phaseId, status) { if (window.__reactModals?.editDoc) return window.__reactModals.editDoc(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const pid = S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id;
  const d = id ? S.docs.find((x) => x.id === id) : { phase: phaseId || "P1", status: status || "미착수", version: "v0.1", projectId: pid, history: [] };
  const fields = [
    { k: "name", l: "산출물명", t: "text", full: true, req: true },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "phase", l: "단계", t: "select", opts: PHASES.map((p) => [p.id, `${p.id} ${p.name}`]) },
    { k: "status", l: "상태", t: "select", opts: DOC_ST },
    { k: "version", l: "버전", t: "text" },
    { k: "owner", l: "작성 담당", t: "text" },
    { k: "plan", l: "계획(완료 목표)일", t: "date" },
    { k: "requestedAt", l: "공유(검토요청)일", t: "date" },
    { k: "approver", l: "승인자", t: "text", ph: "고객사 PM 등" },
    { k: "approvedAt", l: "승인일", t: "date" },
    { k: "path", l: "파일 위치 (경로 / 링크)", t: "text", full: true, ph: "\\\\server\\기획\\화면설계서_v1.2.pptx 또는 https://...", hint: "파일은 올리지 않고 위치만 기록 — 버전이 바뀌면 [개정]으로 버전 올리고 위치도 새 파일로" },
    { k: "memo", l: "메모", t: "textarea", side: true },
  ];
  const hist = id && d.history.length ? `<div class="sec-t">진행 기록</div><ul class="tl">${[...d.history].reverse().map((e) => `<li><div class="h">${e.at}</div><div class="x">${esc(e.text)}</div></li>`).join("")}</ul>` : "";
  openForm(id ? `산출물 · ${d.name}` : "산출물 추가", fields, d, (v) => {
    if (v.status === "검토중" && !v.requestedAt) v.requestedAt = today();
    if (v.status === "완료" && !v.approvedAt) v.approvedAt = today();
    if (id && d.status === "완료" && ["작성중", "미착수"].includes(v.status) && v.approvedAt === d.approvedAt) { v.approvedAt = ""; v.requestedAt = ""; }
    if (id) { if (v.status !== d.status) d.history.push({ at: today(), ts: new Date().toISOString(), text: `${d.status} → ${v.status}` }); Object.assign(d, v); }
    else S.docs.push(Object.assign({ id: uid("d"), history: [{ at: today(), ts: new Date().toISOString(), text: `추가 (${v.status})` }], order: 99 }, v));
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("산출물을 삭제할까?")) { S.docs = S.docs.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : [], hist);
}
function exportDocsCsv() {
  const pid = S.ui.pid;
  const rows = [["단계", "산출물", "상태", "버전", "담당", "계획일", "검토요청일", "승인자", "승인일", "경로", "메모"]];
  S.docs.filter((d) => d.projectId === pid).forEach((d) => rows.push([d.phase, d.name, d.status, d.version, d.owner, d.plan, d.requestedAt, d.approver, d.approvedAt, d.path, d.memo]));
  download(fileName("csv", projName(pid), "산출물"), "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv");
}

// ───────────── 이슈 · 리스크 대장 (RAID: 리스크·이슈·결정·가정) ─────────────
function riskScore(r) { return { 상: 3, 중: 2, 하: 1 }[r.level] || 2; }
function riskLevel(r) { const l = r.level || "중"; return [l, { 상: "red", 중: "amber", 하: "gray" }[l]]; }
function nextRiskCode() { S.seq.risk = (S.seq.risk || 0) + 1; return `RI-${String(S.seq.risk).padStart(3, "0")}`; }
function renderRisks() {
  const pid = S.ui.pid === "all" ? null : S.ui.pid, t = today();
  // 목록: 진행 중(중요도·기한 순) + 아래에 최근 완료 12개, 검색하면 완료까지 전부
  const q = (S.ui.riskQ || "").toLowerCase(), hit = (r) => !q || (r.code + r.title + (r.desc || "") + (r.plan || "") + (r.owner || "")).toLowerCase().includes(q);
  const mine = S.risks.filter(inScope).filter(hit);
  const openL = mine.filter((r) => r.status !== "완료").sort((a, b) => riskScore(b) - riskScore(a) || (a.due || "9").localeCompare(b.due || "9"));
  const doneL = mine.filter((r) => r.status === "완료").sort((a, b) => (b.closedAt || b.updatedAt || "").localeCompare(a.closedAt || a.updatedAt || ""));
  const list = openL.concat(q ? doneL : doneL.slice(0, 12));
  let h = pageHead("이슈 · 리스크", `${pid ? esc(projName(pid)) : "전체"}`, `<button class="btn primary" onclick="editRisk()">+ 이슈 추가</button>`);
  const view = S.ui.riskView || "list";
  h += `<div class="filters"><div class="seg">${[["list", "목록"], ["board", "상태 보드"]].map(([k, l]) => `<button class="${view === k ? "on" : ""}" onclick="S.ui.riskView='${k}';persistUI();render()">${l}</button>`).join("")}</div>
      <input class="search" placeholder="이슈 검색" value="${esc(S.ui.riskQ || "")}" oninput="S.ui.riskQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  if (view === "board") return h + riskBoard(mine, pid);
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr>${pid ? "" : "<th>프로젝트</th>"}<th>이슈</th><th>중요도</th><th>대응 방안</th><th>담당</th><th>기한</th><th>상태</th></tr></thead><tbody>` +
    (list.map((r) => {
      const [lv, lc] = riskLevel(r), late = r.status !== "완료" && r.due && r.due < t;
      return `<tr class="row-click ${r.status === "완료" ? "is-done" : ""}" onclick="rowClick(event,()=>editRisk('${r.id}'))" style="${r.status === "완료" ? "opacity:.55" : ""}">${pid ? "" : `<td class="nowrap">${projTag(r.projectId)}</td>`}
        <td>${typeIcon("bug")}${codeTag(r.code)}<span class="link" onclick="editRisk('${r.id}')">${esc(r.title)}</span> ${devImpactBadge(r)} ${riskTaskChip(r)}${r.desc ? `<div class="small muted clamp1">${esc(r.desc)}</div>` : ""}</td>
        <td class="nowrap">${badge(lv, lc)}</td>
        <td class="small">${r.plan ? `<span class="clamp1">${esc(r.plan)}</span>` : '<span class="muted">-</span>'}</td>
        <td class="small nowrap dbl-edit" ondblclick="dblEdit(this,'${r.id}','owner','risks')">${esc(r.owner || "")}</td>
        <td class="nowrap" style="${late ? "color:var(--danger);font-weight:700" : ""}">${r.due ? `${shortD(r.due)}${r.status !== "완료" ? ` <span class="small ${late ? "" : "muted"}">${dday(r.due)}</span>` : ""}` : '<span class="muted">-</span>'}</td>
        <td><select class="inline" onchange="setRisk('${r.id}','status',this.value)">${RISK_ST.map((x) => `<option ${x === r.status ? "selected" : ""}>${x}</option>`).join("")}</select></td></tr>`;
    }).join("") || `<tr><td colspan="7" class="empty">등록된 이슈가 없어</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
function setRisk(id, k, v) { const r = S.risks.find((x) => x.id === id); if (k === "status" && r.status !== v) logTask(r, "status", `${r.status} → ${v}`); r[k] = v; if (k === "status" && v === "완료") r.closedAt = today(); commit(); }
function editRisk(id, preset) { if (window.__reactModals?.editRisk) return window.__reactModals.editRisk(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const r = id ? S.risks.find((x) => x.id === id) : Object.assign({ type: "이슈", status: "오픈", level: "중", raisedAt: today(), projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id }, preset || {});
  openForm(id ? "이슈" : "이슈 등록", [
    ...(id ? [{ k: "_code", l: "번호", t: "ro", v: r.code }] : []),
    { k: "title", l: "제목", t: "text", full: true, req: true },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "status", l: "상태", t: "select", opts: RISK_ST },
    { k: "level", l: "중요도", t: "select", opts: RISK_LV },
    { k: "wbsId", l: "관련 WBS (메뉴·페이지)", t: "select", opts: [["", "-"], ...wbsSelectOpts(r.projectId)] },
    { k: "owner", l: "담당", t: "text" },
    { k: "due", l: "대응 기한", t: "date" },
    { k: "raisedAt", l: "등록일", t: "date" },
    ...(id && riskTask(r) ? [{ k: "_task", l: "연결 업무", t: "html", full: true, html: `${riskTaskChip(r)} <span class="small">${esc(riskTask(r).title)}</span>` }] : []),
    { k: "desc", l: "내용 / 원인", t: "textarea", side: true },
    { k: "plan", l: "대응 방안", t: "textarea", side: true },
  ], r, (v) => {
    if (v.status === "완료" && r.status !== "완료") v.closedAt = today();
    if (id && r.status !== v.status) logTask(r, "status", `${r.status} → ${v.status}`);
    if (id && (r.level || "중") !== v.level) logTask(r, "status", `중요도: ${r.level || "중"} → ${v.level}`);
    const pend = $("tlText")?.value.trim();
    let o = r;
    if (id) Object.assign(r, v); else { o = Object.assign({ id: uid("ri"), code: nextRiskCode(), log: [] }, r.srcRef ? { srcRef: r.srcRef } : {}, v); S.risks.push(o); }
    if (pend) logTask(o, "comment", pend, $("tlAt")?.value || today(), tlExtra());
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("삭제할까?")) { S.risks = S.risks.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } },
    ...(riskTask(r) ? [] : [{ l: "업무로 넘기기 →", cls: "left", fn: () => formSaveThen(() => riskToTask(id)) }])] : [],
  {
    main: `<div class="sec-t log-h">진행 기록${id ? `<button class="btn sm" onclick="toggleLogPane()">${S.ui.logFold ? "기록 펴기" : "기록 접기"}</button><button class="btn sm" onclick="addTaskLog('${r.id}')">+ 추가</button>` : ""}</div>
      <div class="evform tlform"><input type="date" id="tlAt" value="${today()}"><input type="text" id="tlTo" placeholder="누구에게"><input type="text" id="tlLink" placeholder="메일 제목·링크"><textarea id="tlText"></textarea></div>`,
    side: `<div class="sec-t">기록</div>` + (id ? `<ul class="tl" id="taskLog">${taskLogHtml(r)}</ul>` : `<div class="muted small">저장하면 여기에 쌓여</div>`),
  }, "side");
}
function riskBoard(list, pid) {
  const t = today();
  return `<div class="board flow-board" style="grid-template-columns:repeat(${RISK_ST.length}, minmax(150px, 1fr))">` + RISK_ST.map((st) => {
    let items = list.filter((r) => r.status === st).sort((a, b) => riskScore(b) - riskScore(a) || (a.due || "9").localeCompare(b.due || "9"));
    if (st === "완료") items = items.sort((a, b) => (b.closedAt || "").localeCompare(a.closedAt || "")).slice(0, 12);
    return `<div class="col" ondragover="event.preventDefault();this.classList.add('drop-to')" ondragleave="this.classList.remove('drop-to')" ondrop="event.preventDefault();this.classList.remove('drop-to');const d=event.dataTransfer.getData('text/plain');if(d.startsWith('risk:'))setRisk(d.slice(5),'status','${st}')">
      <div class="col-h"><b>${st}</b> <span class="muted small">${items.length}</span></div>` + items.map((r) => {
        const [lv, lc] = riskLevel(r), late = st !== "완료" && r.due && r.due < t;
        return `<div class="kcard ${st === "완료" ? "is-done" : ""}" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','risk:${r.id}');this.classList.add('dragging')" ondragend="this.classList.remove('dragging')" onclick="editRisk('${r.id}')">${pid ? "" : `<div class="small">${projTag(r.projectId)}</div>`}
          <div class="tt">${typeIcon("bug")} ${codeTag(r.code)} ${esc(r.title)}</div>
          <div class="small muted">${badge(lv, lc)}${r.owner ? " · <b>" + esc(r.owner) + "</b>" : ""}${r.due ? ` · <span style="${late ? "color:var(--danger);font-weight:700" : ""}">${shortD(r.due)}</span>` : ""}</div>${riskTaskChip(r) ? `<div style="margin-top:4px">${riskTaskChip(r)}</div>` : ""}</div>`;
      }).join("") + (st === "오픈" ? `<button class="add" onclick="editRisk()">+ 추가</button>` : "") + `</div>`;
  }).join("") + `</div>`;
}
// 이슈 → 업무: 같은 내용으로 협의 단계 업무를 만들고 서로 연결 (이슈에서 업무 단계·완료가 보임)
function riskTask(r) { return r.taskId && S.tasks.find((t) => t.id === r.taskId); }
function riskTaskState(r) {
  const t = riskTask(r); if (!t) return null;
  const h = t.hoId && S.handoffs.find((x) => x.id === t.hoId);
  const done = t.status === "완료" || (h && h.status === "verified");
  const stage = done ? "완료" : h ? flowSteps()[hoFlow(h)] : t.stage || "일반 업무";
  return { t, done, stage };
}
function riskTaskChip(r) {
  const st = riskTaskState(r); if (!st) return "";
  return `<span class="chip-ref" style="cursor:pointer;${st.done ? "color:var(--ok);border-color:var(--ok)" : ""}" onclick="event.stopPropagation();closeModal();editTask('${st.t.id}')">업무 · ${esc(st.stage)}</span>`;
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

// ───────────── 요구사항 · 추적표 (요구사항 → 화면 → 테스트) ─────────────
function syncReqSeq() { S.seq.req = Math.max(S.seq.req || 0, ...S.reqs.map((r) => Number((String(r.code).match(/(\d+)\s*$/) || [])[1]) || 0)); }
function nextReqCode() { syncReqSeq(); S.seq.req += 1; return `REQ-${String(S.seq.req).padStart(3, "0")}`; }
function reqTrace(r) {
  const screens = (r.screenIds || []).map((id) => S.screens.find((x) => x.id === id)).filter(Boolean);
  const tcs = S.tcs.filter((c) => c.reqId === r.id || (!c.reqId && screens.some((sc) => sc.id === c.screenId)));
  return { screens, tcs, pass: tcs.filter((c) => c.result === "Pass").length, fail: tcs.filter((c) => c.result === "Fail").length };
}
const reqTasks = (pid) => S.tasks.filter((t) => t.kind === "req" && (!pid || t.projectId === pid));
function reqScreens(t) { const w = t.wbsId && S.wbs.find((x) => x.id === t.wbsId); return [...new Set([...(t.screenIds || []), ...((w && w.screenIds) || [])])]; }
function reqChip(pid) {
  const l = reqTasks(pid); if (!l.length) return "";
  const mapped = l.filter((r) => reqScreens(r).length).length;
  return ` <span class="chip-ref" style="cursor:pointer" onclick="selTab('reqs')" title="요구사항 현황">요구사항 ${l.length} · 화면 반영 ${mapped}</span>`;
}
// 요구사항 추적표: 구분이 요구사항인 업무 → 화면 → 테스트
function renderReqs() {
  if (S.ui.pid === "all") return pageHead("요구사항 추적표", "") + needProject("요구사항");
  const pid = S.ui.pid, q = (S.ui.reqQ || "").toLowerCase();
  let list = reqTasks(pid).map((t) => Object.assign({}, t, { screenIds: reqScreens(t) }));
  if (q) list = list.filter((r) => ((r.code || "") + r.title + (r.memo || "") + (r.link || "")).toLowerCase().includes(q));
  list.sort((a, b) => String(a.code).localeCompare(String(b.code), "ko", { numeric: true }));
  const stName = (t) => { const w = workItems(pid).find((x) => x.kind === "task" ? x.x.id === t.id : x.kind === "ho" && x.x.id === t.hoId); return w ? (workDone(w) ? "완료" : w.flow < 0 ? "일반" : flowSteps()[w.flow]) : t.stage || "-"; };
  let h = pageHead("요구사항 추적표", esc(projName(pid)), `<button class="btn" onclick="selTab('tasks')">← 업무</button><button class="btn" onclick="exportReqCsv()">CSV</button><button class="btn primary" onclick="editTask(null,{kind:'req'})">+ 요구사항</button>`);
  h += `<div class="filters"><input class="search" placeholder="요구사항 검색" value="${esc(S.ui.reqQ || "")}" oninput="S.ui.reqQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr><th>요구사항</th><th>단계</th><th>관련 WBS</th><th>반영 화면</th><th>테스트</th></tr></thead><tbody>` +
    (list.map((r) => {
      const tr = reqTrace(r), w = r.wbsId && S.wbs.find((x) => x.id === r.wbsId);
      return `<tr class="row-click" onclick="rowClick(event,()=>editTask('${r.id}'))"><td>${codeTag(r.code)}<span class="link" onclick="editTask('${r.id}')">${esc(r.title)}</span></td>
        <td class="small nowrap">${esc(stName(r))}</td>
        <td class="small nowrap">${w ? `${esc(w.wid || w.code)} ${esc(w.title)}` : '<span class="muted">-</span>'}</td>
        <td>${tr.screens.map((sc) => `<span class="chip-ref">${esc(sc.code)}</span>`).join("") || '<span class="muted">-</span>'}</td>
        <td class="nowrap small">${tr.tcs.length ? `${tr.pass}/${tr.tcs.length} Pass${tr.fail ? ` <span style="color:var(--danger);font-weight:700">Fail ${tr.fail}</span>` : ""}` : '<span class="muted">-</span>'}</td></tr>`;
    }).join("") || `<tr><td colspan="5" class="empty">요구사항이 없어</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
// 예전 요구사항(S.reqs)의 값 하나 고치기 (업무 목록의 상태 고르기·"기획 →" 버튼)
function setReq(id, k, v) { const r = S.reqs.find((x) => x.id === id); if (!r) return; r[k] = v; r.updatedAt = new Date().toISOString(); commit(); }
function editReq(id) { if (id && S.tasks.some((t) => t.id === id)) editTask(id); else editTask(null, { kind: "req" }); }
function bulkReqs() { if (window.__reactModals?.bulkReqs) return window.__reactModals.bulkReqs(...arguments);
  const pid = S.ui.pid;
  openModal("요구사항 붙여넣기", `<p class="small muted" style="margin-bottom:8px">요구사항 정의서 엑셀에서 열 순서대로 복사 (탭 구분): <b>REQ ID · 요구사항 · 구분 · 출처 · 반영 화면ID(쉼표로 여러 개)</b>. REQ ID를 비우면 자동 번호. 같은 REQ ID는 갱신.</p>
    <textarea id="bulkText" style="min-height:220px" class="mono"></textarea>`, [
    { l: "취소", fn: closeModal },
    { l: "추가", cls: "primary", fn: () => {
      let add = 0, upd = 0; const missing = new Set();
      $("bulkText").value.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim())).filter((r) => r[1]).forEach(([code, title, kind, source, scr]) => {
        const codes = String(scr || "").split(/[,\s]+/).filter(Boolean);
        const screenIds = codes.map((c) => { const f = S.screens.find((x) => x.projectId === pid && x.code === c); if (!f) missing.add(c); return f?.id; }).filter(Boolean);
        const ex = code && S.reqs.find((r) => r.projectId === pid && r.code === code);
        if (ex) { Object.assign(ex, { title, kind: REQ_KIND.includes(kind) ? kind : ex.kind, source: source || ex.source, screenIds: [...new Set([...(ex.screenIds || []), ...screenIds])] }); upd++; }
        else { S.reqs.push({ id: uid("rq"), projectId: pid, code: code || nextReqCode(), title, kind: REQ_KIND.includes(kind) ? kind : "기능", source: source || "", status: "접수", priority: "mid", receivedAt: today(), screenIds }); add++; }
      });
      syncReqSeq(); commit(); closeModal();
      toast(`추가 ${add} · 갱신 ${upd}${missing.size ? ` · 화면 목록에 없는 화면ID: ${[...missing].slice(0, 5).join(", ")}` : ""}`);
    } },
  ]);
}
function exportReqCsv() {
  const rows = [["번호", "요구사항", "단계", "출처", "반영 화면", "테스트 케이스", "Pass", "Fail"]];
  reqTasks(S.ui.pid).forEach((r0) => { const r = Object.assign({}, r0, { screenIds: reqScreens(r0) }), t = reqTrace(r); rows.push([r.code, r.title, r.stage || "", r.link || "", t.screens.map((x) => x.code).join(" "), t.tcs.map((c) => c.code).join(" "), t.pass, t.fail]); });
  download(fileName("csv", projName(S.ui.pid), "요구사항추적표"), "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv");
}

// ───────────── 화면 목록 (화면설계서) ─────────────
function renderScreens() {
  if (S.ui.pid === "all") return pageHead("화면 목록", "") + needProject("화면 목록");
  const pid = S.ui.pid;
  const q = (S.ui.scQ || "").toLowerCase();
  let list = S.screens.filter((s) => s.projectId === pid);
  const total = list.length;
  if (q) list = list.filter((s) => (s.code + s.name + (s.menu || "")).toLowerCase().includes(q));
  list.sort((a, b) => String(a.code).localeCompare(String(b.code), "ko", { numeric: true }));
  const by = (st) => S.screens.filter((s) => s.projectId === pid && s.status === st).length;
  const sent = S.screens.filter((s) => s.projectId === pid && s.hoId).length;
  let h = pageHead("화면 목록 (화면설계서)", `총 ${total}개 · 확정 ${by("확정")} · 검토중 ${by("검토중")} · 작성중 ${by("작성중")} · 변경중 ${by("변경중")} · 개발 전달 ${sent}`,
    "");
  const dir = proj(pid).screenDir || "";
  h += `<div class="card" style="margin-bottom:12px;padding:10px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b class="small">화면설계서 위치</b>
    <span class="mono small dbl-edit" style="flex:1;min-width:200px;word-break:break-all" onclick="dblEdit(this,'${pid}','screenDir','projects')">${dir ? esc(dir) : '<span class="muted">경로</span>'}</span>
    ${dir ? `<button class="btn sm ghost" onclick="openPath(${esc(JSON.stringify(dir))})">${ICO_FOLDER} 열기</button><button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(dir))},'경로 복사됨 — 탐색기 주소창에 붙여넣기')">복사</button>` : ""}</div>`;
  h += `<div class="filters"><input class="search" placeholder="화면ID·화면명 검색" value="${esc(S.ui.scQ || "")}" oninput="S.ui.scQ=this.value;clearTimeout(window._q);window._q=setTimeout(()=>{render();const s=document.querySelector('.search');s.focus();s.setSelectionRange(s.value.length,s.value.length)},250)"></div>`;
  // WBS 트리 순서대로: 메뉴·그룹은 머리 줄, 화면은 그 아래 들여써서 (메뉴 경로 칸 대신)
  const row = (s, lv) => {
    const ho = s.hoId && S.handoffs.find((x) => x.id === s.hoId);
    return `<tr class="${SCREEN_ROW[s.status] || ""} row-click" onclick="rowClick(event,()=>editScreen('${s.id}'))">
        <td class="mono nowrap">${esc(s.code)}</td>
        <td style="padding-left:${8 + lv * 16}px"><span class="link" onclick="editScreen('${s.id}')">${esc(s.name)}</span>${s.url ? ` <a class="ico-btn" href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(s.url)}">${ICO_LINK}</a>` : ""}${s.path ? ` <button class="ico-btn" onclick="openPath(${esc(JSON.stringify(s.path))})" title="${esc(s.path)}">${ICO_FOLDER}</button>` : ""}</td>
        <td class="nowrap"><i class="sc-dot"></i><select class="inline" onchange="setScreen('${s.id}','status',this.value)">${SCREEN_ST.map((x) => `<option ${x === s.status ? "selected" : ""}>${x}</option>`).join("")}</select></td>
        <td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${s.id}','owner')">${esc(s.owner || "")}</td>
        <td class="nowrap">${ho ? `<span class="link mono small" onclick="openHO('${ho.id}')">${esc(ho.code)}</span> ${badge(hoStLabel(ho.status), HO_CLS[ho.status])}` : `<button class="btn sm ghost" onclick="editHO(null,{screenIds:['${s.id}'],projectId:'${pid}',title:${esc(JSON.stringify(`${s.code} ${s.name} 화면 개발 전달`))}})">전달 등록</button>`}</td>
        <td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${s.id}','dev')">${esc(s.dev || (ho && ho.to) || "")}</td>
        <td class="small dbl-edit" ondblclick="dblEdit(this,'${s.id}','memo')">${esc(s.memo || "")}</td></tr>`;
  };
  const T = wbsTree(pid), inList = new Set(list.map((x) => x.id)), shown = new Set();
  const scOf = (w) => (w.screenIds || []).map((id) => list.find((x) => x.id === id)).filter(Boolean);
  const has = (w) => scOf(w).length || (T.kids[w.code] || []).some(has);
  let body = "";
  const walk = (w) => {
    if (q && !has(w)) return;   // WBS가 기준: 검색할 때만 화면 없는 줄을 숨김
    const lv = T.level(w) - 1, ch = T.kids[w.code] || [], scs = scOf(w);
    if (ch.length || lv === 0) body += `<tr class="sc-grp"><td class="mono small nowrap">${esc(w.wid || "")}</td><td colspan="6" style="padding-left:${8 + lv * 16}px">${esc(w.title)}</td></tr>`;
    else if (!scs.length) body += `<tr><td class="mono nowrap">${esc(w.wid || "")}</td><td colspan="6" style="padding-left:${8 + lv * 16}px">${esc(w.title)}</td></tr>`;
    scs.forEach((x) => { if (!shown.has(x.id)) { shown.add(x.id); body += row(x, lv); } });
    ch.forEach(walk);
  };
  T.roots.forEach(walk);
  const rest = list.filter((x) => !shown.has(x.id));
  if (rest.length) body += (shown.size ? `<tr class="sc-grp"><td></td><td colspan="6">WBS 미연결</td></tr>` : "") + rest.map((x) => row(x, shown.size ? 1 : 0)).join("");
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr><th style="width:1%">화면ID</th><th>화면명</th><th>설계 상태</th><th>기획</th><th>개발 전달</th><th>개발 담당</th><th>비고</th></tr></thead><tbody>` +
    (body || `<tr><td colspan="7" class="empty">화면이 없어. [＋ 화면 추가]로 추가해.</td></tr>`) + `</tbody></table></div></div>`;
  return h;
}
// 화면마다 '가장 최근에 전달된 전달 건'을 다시 찾는다. 전달 건이 없으면 연결과 전달 버전을 지운다.
function relinkScreens() {
  S.screens.forEach((sc) => {
    let best = null, bestTs = "";
    S.handoffs.forEach((h) => {
      if (!(h.screenIds || []).includes(sc.id)) return;
      const ev = h.events.filter((e) => e.type === "sent").map((e) => e.ts || e.at).sort().pop();
      if (ev && ev > bestTs) { best = h; bestTs = ev; }
    });
    if (!best) { delete sc.hoId; delete sc.lastSentVer; delete sc.lastSentAt; return; }
    if (sc.hoId !== best.id) { sc.hoId = best.id; if (sc.lastSentVer === undefined) { sc.lastSentVer = sc.version || ""; sc.lastSentAt = bestTs; } }
  });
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
function editScreen(id) { if (window.__reactModals?.editScreen) return window.__reactModals.editScreen(...arguments);
  const pid = S.ui.pid;
  const s = id ? S.screens.find((x) => x.id === id) : { status: "작성중", owner: S.settings.me };
  const w = id ? S.wbs.find((x) => (x.screenIds || []).includes(id)) : null;
  const parents = wbsSelectOpts(pid).filter(([wid]) => { const x = S.wbs.find((y) => y.id === wid); return x && x.code.split(".").length < WBS_MAX_DEPTH; });
  openForm(id ? "화면" : "화면 추가", [
    ...(id ? [{ k: "_code", l: "화면ID", t: "ro", v: s.code }] : [{ k: "_parent", l: "위치 (어느 메뉴 아래)", t: "select", req: true, opts: [["", "-"], ...parents] }]),
    { k: "name", l: "화면명", t: "text", req: true, full: !id },
    { k: "status", l: "설계 상태", t: "select", opts: SCREEN_ST },
    { k: "owner", l: "기획 담당", t: "text" },
    { k: "dev", l: "개발 담당", t: "text" },
    { k: "url", l: "화면 URL", t: "text", full: true },
    { k: "path", l: "화면설계서 위치 (이 화면만 따로 있을 때)", t: "text", full: true },
    { k: "memo", l: "비고", t: "textarea", side: true },
  ], s, (v) => {
    if (id) {
      Object.assign(s, v);
      if (w && v.name) w.title = v.name;   // 화면명 = WBS 작업명
    } else {
      const par = S.wbs.find((x) => x.id === v._parent); delete v._parent;
      if (!par) { toast("위치를 골라줘"); return false; }
      const sc = Object.assign({ id: uid("s"), projectId: pid, history: [] }, v);
      const nw = { id: uid("w"), projectId: pid, code: wbsNextChild(pid, par.code), title: v.name, phase: "", start: "", end: "", progress: 0, owner: "", memo: "", screenIds: [sc.id] };
      S.wbs.push(nw); wbsAutoIds(pid); sc.code = nw.wid || ""; S.screens.push(sc);
    }
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("화면을 삭제할까?")) { S.screens = S.screens.filter((x) => x.id !== id); S.wbs.forEach((x) => { if (x.screenIds) x.screenIds = x.screenIds.filter((y) => y !== id); }); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}
function bulkScreens() { if (window.__reactModals?.bulkScreens) return window.__reactModals.bulkScreens(...arguments);
  openModal("화면 목록 붙여넣기", `<p class="small muted" style="margin-bottom:8px">엑셀에서 열 순서대로 복사해 붙여넣기 (탭 구분): <b>화면ID · 화면명 · 메뉴경로 · 기획담당 · 개발담당</b> — 뒤쪽 열은 생략 가능. 같은 화면ID는 갱신.</p>
    <textarea id="bulkText" style="min-height:240px" class="mono" placeholder="SCR-001\t로그인\t공통 > 로그인\nSCR-002\t회원가입\t회원 > 가입"></textarea>`, [
    { l: "취소", fn: closeModal },
    { l: "추가", cls: "primary", fn: () => {
      const pid = S.ui.pid; let add = 0, upd = 0;
      $("bulkText").value.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim())).filter((r) => r[0] && r[1]).forEach(([code, name, menu, owner, dev]) => {
        const ex = S.screens.find((s) => s.projectId === pid && s.code === code);
        if (ex) { Object.assign(ex, { name, menu: menu || ex.menu, owner: owner || ex.owner, dev: dev || ex.dev }); upd++; }
        else { S.screens.push({ id: uid("s"), projectId: pid, code, name, menu: menu || "", owner: owner || S.settings.me, dev: dev || "", status: "작성중", version: "v0.1" }); add++; }
      });
      commit(); closeModal(); toast(`추가 ${add} · 갱신 ${upd}`);
    } },
  ]);
}

// ───────────── WBS ─────────────
// ── WBS 번호 트리 (메뉴별 WBS): code "1.2.1" → 상위 "1.2". 상위 항목의 기간·진척은 하위에서 자동 계산 ──
const wbsCodeKey = (c) => String(c || "").split(".").map((n) => String(Number(n) || 0).padStart(4, "0")).join(".");
const wbsParentCode = (c) => String(c || "").split(".").slice(0, -1).join(".");
// 기능정의서 = 정의 + 개발 검토(협의). 만든 뒤 확인은 단위테스트(기능마다 자동 생성)에서
const FUNC_REVIEW = ["검토 전", "가능", "조건부", "불가"];
const funcTC = (f) => S.tcs.find((c) => c.funcId === f.id);
const funcPass = (f) => funcTC(f)?.result === "Pass";
function wbsFuncs(w) { return (S.funcs || []).filter((f) => f.wbsId === w.id && f.review !== "불가").sort((a, b) => String(a.code).localeCompare(String(b.code))); }
// 화면(WBS) 진척: 단위테스트 Pass 건수 ÷ 배치된 기능 건수 (불가 기능 제외). 메뉴별 WBS는 직접 넣지 않음 (기능이 없으면 0). 예전 수행 단계 작업만 직접 넣은 값
// 화면(WBS) 진척 = 화면 상태: 기획 25 · 개발 50 · 테스트 75 · 완료 100 (예전 수행 단계 작업만 직접 넣은 값)
const SCR_ST = ["기획", "개발", "테스트", "완료"];
const SCR_PCT = { 기획: 25, 개발: 50, 테스트: 75, 완료: 100 };
function wbsLeafProg(w) {
  if (!w.code) return { progress: Number(w.progress) || 0, n: 0, auto: false };
  return { progress: SCR_PCT[w.scrSt] || 0, n: 0, auto: true };
}
const scrStSel = (w) => `<select class="inline scr-st ${w.scrSt ? "s-" + w.scrSt : ""}" onchange="setWBS('${w.id}','scrSt',this.value)"><option value="">-</option>${SCR_ST.map((x) => `<option ${x === w.scrSt ? "selected" : ""}>${x}</option>`).join("")}</select>`;
function nextFuncCode(w) {
  const base = (w.wid || `WBS-${w.code}`) + "-F";
  const n = (S.funcs || []).filter((f) => String(f.code || "").startsWith(base)).map((f) => Number(String(f.code).slice(base.length)) || 0);
  return base + String((n.length ? Math.max(...n) : 0) + 1).padStart(3, "0");   // 기능은 많아서 3자리 (F001)
}
function setFunc(id, k, v) { const f = S.funcs.find((x) => x.id === id); if (!f) return; f[k] = v; f.updatedAt = new Date().toISOString(); commit(); }
function delFunc(id) { const f = S.funcs.find((x) => x.id === id); if (!f || !confirm(`「${f.name}」 기능을 지울까?`)) return; S.funcs = S.funcs.filter((x) => x.id !== id); commit(); toast("삭제했어", true); }
function toggleFuncs(wid) { S.ui.funcOpen = Object.assign({}, S.ui.funcOpen); if (S.ui.funcOpen[wid]) delete S.ui.funcOpen[wid]; else S.ui.funcOpen[wid] = 1; persistUI(); render(); }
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
function wbsScreenChips(w) {
  return (w.screenIds || []).map((id) => S.screens.find((s) => s.id === id)).filter(Boolean)
    .map((s) => `<span class="chip-ref" style="cursor:pointer" onclick="editScreen('${s.id}')" title="${esc(s.menu || "")}">${esc(s.code)} ${esc(s.name)}</span>`).join(" ");
}
function wbsFoldKey(pid, code) { return `${pid}:${code}`; }
function openFuncs(wid) { S.ui.funcWbs = wid; selTab("funcs"); }
function editFunc(id, wid) { if (window.__reactModals?.editFunc) return window.__reactModals.editFunc(...arguments);
  let f = id ? S.funcs.find((x) => x.id === id) : null;
  const pid = id ? f.projectId : S.ui.pid;
  const w0 = S.wbs.find((x) => x.id === (id ? f.wbsId : wid));
  if (!f) { const scs = w0 ? (w0.screenIds || []).map((i) => S.screens.find((z) => z.id === i)).filter(Boolean) : []; f = { review: "검토 전", wbsId: w0?.id || "", owner: scs.find((z) => z.dev)?.dev || (w0 && wbsFuncs(w0).slice(-1)[0]?.owner) || "" }; }
  const T = wbsTree(pid), leafOpts = wbsSelectOpts(pid).filter(([wid2]) => { const w = S.wbs.find((x) => x.id === wid2); return w && !(T.kids[w.code] || []).length; });
  openForm(id ? "기능" : "기능 추가", [
    ...(id && f.code ? [{ k: "_code", l: "번호", t: "ro", v: f.code }] : []),
    { k: "name", l: "기능명", t: "text", full: true, req: true },
    { k: "wbsId", l: "화면 배치", t: "select", opts: [["", "미배치"], ...leafOpts] },
    { k: "owner", l: "담당자", t: "text" },
    { k: "review", l: "개발 검토", t: "select", opts: FUNC_REVIEW },
    { k: "reviewNote", l: "개발 의견", t: "text" },
    { k: "desc", l: "기능 정의", t: "textarea", full: true },
    { k: "data", l: "데이터 (API)", t: "textarea", full: true },
  ], f, (v) => {
    const o = id ? f : Object.assign({ id: uid("fn"), projectId: pid, code: "", createdAt: new Date().toISOString() });
    const moved = o.wbsId !== v.wbsId;
    Object.assign(o, v, { updatedAt: new Date().toISOString() });
    // 배치하면 그 화면 번호로 (KAN-101-F001), 풀면 번호 없음
    if (moved || (o.wbsId && !o.code)) { const w = S.wbs.find((x) => x.id === o.wbsId); o.code = ""; if (w) o.code = nextFuncCode(w); }
    if (!id) S.funcs.push(o);
    if (o.wbsId) S.ui.funcWbs = o.wbsId;
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm(`「${f.name}」 기능을 지울까?`)) { S.funcs = S.funcs.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } }] : []);
}
// [+ 기능]: 표 맨 아래 빈 줄을 만들고 기능명 칸에 바로 입력 (비운 채 나가면 그 줄은 지움)
function addFuncRow(wid) {
  const w = wid && S.wbs.find((x) => x.id === wid), pid = S.ui.pid;
  const scs = w ? (w.screenIds || []).map((i) => S.screens.find((z) => z.id === i)).filter(Boolean) : [];
  const f = { id: uid("fn"), projectId: pid, wbsId: w ? w.id : "", code: w ? nextFuncCode(w) : "", name: "", desc: "", data: "", review: "검토 전",
    owner: scs.find((z) => z.dev)?.dev || (w && wbsFuncs(w).slice(-1)[0]?.owner) || "", createdAt: new Date().toISOString() };
  S.funcs.push(f); window._newFunc = f.id; render();
  const td = document.querySelector(`tr[data-fid="${f.id}"] td[data-k="name"]`); if (td) dblEdit(td, f.id, "name", "funcs");
}
// 테스트 결과: 기능마다 하나 (번호 = 기능 번호)
function setFuncResult(fid, v) {
  let c = S.tcs.find((x) => x.funcId === fid); if (!c) { syncFuncTCs(); c = S.tcs.find((x) => x.funcId === fid); }
  if (c) setTC(c.id, "result", v);
}
// 목록에서 바로 화면 배치
function placeFunc(id, wid) {
  const f = S.funcs.find((x) => x.id === id); if (!f) return;
  f.wbsId = wid; f.code = ""; const w = S.wbs.find((x) => x.id === wid); if (w) f.code = nextFuncCode(w);
  f.updatedAt = new Date().toISOString(); commit();
}
// 문서 화면 (기능정의서 · 테스트 케이스): 맨 위 엑셀 위치, 아래 그 문서의 항목 구성 (내용은 엑셀에서 씀)
const docLinkCell = (o, k, coll) => { const v = o[k] || "", web = /^https?:/i.test(v), nm = v.replace(/[\\/?#]+$/, "").split(/[\\/]/).pop();
  return `<td class="dbl-edit sc-doc" ondblclick="dblEdit(this,'${o.id}','${k}','${coll}')">${v ? `<span class="link small mono" onclick="openPath(${esc(JSON.stringify(v))})" title="${esc(nm)}">${web ? ICO_LINK : ICO_FOLDER} ${esc(v)}</span>` : ""}</td>`; };
function renderDocMap(title, fileKey, doneKey, linkKey) {
  if (S.ui.pid === "all") return pageHead(title, "") + needProject(title);
  const pid = S.ui.pid, p = proj(pid), path = p[fileKey] || "", T = wbsTree(pid);
  const grp = (w) => (T.kids[w.code] || []).length || T.level(w) === 1;   // 1뎁스(맨 위 메뉴)는 하위가 없어도 메뉴 줄
  const leaves = T.coded.filter((w) => !grp(w)), leafOf = (w) => (grp(w) ? (T.kids[w.code] || []).flatMap(leafOf) : [w]);
  let h = pageHead(title, `${esc(projName(pid))} · 완료 ${leaves.filter((w) => w[doneKey]).length} / ${leaves.length}`);
  h += `<div class="card" style="margin-bottom:12px;padding:10px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b class="small">위치</b>
    <span class="mono small dbl-edit" style="flex:1;min-width:200px;word-break:break-all" onclick="dblEdit(this,'${pid}','${fileKey}','projects')">${path ? esc(path) : '<span class="muted">경로</span>'}</span>
    ${path ? `<button class="btn sm ghost" onclick="openPath(${esc(JSON.stringify(path))})">${ICO_FOLDER} 열기</button><button class="btn sm ghost" onclick="copyText(${esc(JSON.stringify(path))},'경로 복사됨 — 탐색기 주소창에 붙여넣기')">복사</button>` : ""}</div>`;
  let body = "";
  const walk = (w) => {
    const ch = T.kids[w.code] || [], lv = T.level(w) - 1, g = grp(w), lf = g ? leafOf(w) : null;
    body += `<tr class="${g ? "sc-grp" : w[doneKey] ? "sc-done" : ""}"><td class="mono small nowrap">${esc(w.wid || "")}</td><td style="padding-left:${8 + lv * 16}px">${esc(w.title)}</td>
      <td class="nowrap" style="text-align:center">${g ? (lf.length ? `<span class="small muted">${lf.filter((x) => x[doneKey]).length}/${lf.length}</span>` : "") : `<input type="checkbox" ${w[doneKey] ? "checked" : ""} onchange="setWBS('${w.id}','${doneKey}',this.checked)">`}</td>${docLinkCell(w, linkKey, "wbs")}</tr>`;
    ch.forEach(walk);
  };
  T.roots.forEach(walk);
  h += `<div class="card"><div class="tbl-wrap"><table class="t"><thead><tr><th style="width:1%">ID</th><th style="width:30%">WBS</th><th style="width:1%">완료</th><th>위치</th></tr></thead><tbody>${body || `<tr><td colspan="4" class="empty">메뉴별 WBS가 아직 없어</td></tr>`}</tbody></table></div></div>`;
  return h;
}
function renderFuncs() { return renderDocMap("기능정의서", "fdFile", "fdDone", "fdLink"); }
function renderWBS() {
  if (S.ui.pid === "all") return pageHead("WBS", "") + needProject("WBS");
  const pid = S.ui.pid, p = proj(pid);
  const ws = S.wbs.filter((w) => w.projectId === pid);
  const T = wbsTree(pid), fold = S.ui.wbsFold || {};
  // 진척·지연은 실제 작업(하위 없는 항목) 기준
  const leaves = ws.filter((w) => !w.code || !(T.kids[w.code] || []).length);
  const ds = leaves.flatMap((w) => [w.start, w.end]).concat([p.start, p.end]).filter(Boolean).sort();
  const r0 = ds[0], r1 = ds[ds.length - 1];
  const span = r0 && r1 ? Math.max(1, calDays(r0, r1) + 1) : 0;
  const pos = (s) => ((calDays(r0, s)) / span) * 100;
  const tops = T.roots.map((w) => T.roll.get(w.id)), nAll = tops.reduce((a, r) => a + (r.n || 0), 0);
  const avg = nAll ? Math.round(tops.reduce((a, r) => a + (r.n || 0) * r.progress, 0) / nAll) : leaves.length ? Math.round(leaves.reduce((a, w) => a + wbsLeafProg(w).progress, 0) / leaves.length) : 0;
  const late = leaves.filter((w) => w.end && w.end < today() && wbsLeafProg(w).progress < 100).length;
  const missDocs = ws.filter((w) => !w.code).flatMap((w) => wbsDocs(w).filter((x) => !x.doc)).length;
  // 전체 일정(프로젝트 기간·차년도): 제목 옆, 누르면 프로젝트 정보에서 바로 수정
  const dot = (d) => (d || "?").replace(/-/g, ".");
  const yi = (p.years || []).findIndex((y) => y.start <= today() && today() <= y.end);
  const period = `<span class="proj-period" onclick="editProject('${pid}')">전체 일정 ${p.start || p.end ? `${dot(p.start)} ~ ${dot(p.end)}` : "없음"}${yi >= 0 ? ` · <span class="on">${yi + 1}차년도</span>` : ""}</span>`;
  let h = pageHead(`WBS ${period}`, `작업 ${leaves.length}개 · 평균 진척 ${avg}% · 지연 ${late}${missDocs ? ` · 산출물 목록에 없는 문서 ${missDocs}개 (점선, 눌러서 추가)` : ""}${r0 ? ` · ${r0} ~ ${r1}` : ""}`,
    `<button class="btn primary" onclick="editWBS()">＋ 작업 추가</button>`);
  // 간트 배율: 전체는 칸 폭에 맞춤, 월·주·일은 하루당 폭을 늘려 옆으로 넘겨 봄
  const scale = S.ui.wbsScale || "day", ppd = { month: 4, week: 14, day: 30 }[scale] || 0;
  const gW = ppd && span ? `style="width:${span * ppd}px;min-width:0"` : "";
  // 날짜 눈금 (XLGantt처럼 두 줄): 위 = 큰 단위, 아래 = 작은 단위, 주는 일요일 시작
  const isoWeek = (d) => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 864e5 + 1) / 7); };
  const ruler = (() => {
    if (!r0) return "";
    const top = [], bot = [], ticks = [], qOnly = span > 750;   // 전체: 2년 넘으면 분기만 글자, 눈금은 매월
    let d = parseD(r0); const end = parseD(r1), md = (x) => `${String(x.getMonth() + 1).padStart(2, "0")}/${String(x.getDate()).padStart(2, "0")}`;
    const r0d = parseD(r0), wk0 = new Date(r0d.getFullYear(), r0d.getMonth(), r0d.getDate() - r0d.getDay());   // 프로젝트 1주차 = 시작일이 든 주
    while (d <= end) {
      const iso = fmtD(d), dd = d.getDate(), dow = d.getDay();
      const pw = Math.floor((d - wk0) / (7 * 864e5)) + 1, newYear = d.getMonth() === 0 && dd <= 7;
      if (scale === "all" && dd === 1) {
        ticks.push(iso);
        if (d.getMonth() === 0) top.push([iso, String(d.getFullYear())]);
        if (!qOnly || d.getMonth() % 3 === 0) bot.push([iso, `${d.getMonth() + 1}월`]);
      }
      if (scale === "month") {
        if (dd === 1 && (d.getMonth() === 0 || iso.slice(0, 7) === r0.slice(0, 7))) top.push([iso, String(d.getFullYear())]);
        if (dd === 1) bot.push([iso, `${d.getMonth() + 1}월`]);
      }
      if (scale === "week" && dow === 0) {
        ticks.push(iso);
        if ((pw - 1) % 4 === 0) { top.push([iso, `W${pw}`]); bot.push([iso, `${newYear ? d.getFullYear() : md(d)} · W${isoWeek(d)}`]); }
      }
      if (scale === "day") {
        if (dow === 0) top.push([iso, `${newYear && dd <= 7 ? d.getFullYear() + " " : ""}${md(d)} · W${isoWeek(d)}`]);
        bot.push([iso, String(dd), dow === 0 || dow === 6]);
      }
      d = new Date(d.getFullYear(), d.getMonth(), dd + 1);
    }
    const sp = (arr, cls) => arr.map(([iso, l, off]) => `<span class="${cls}${off ? " off" : ""}" style="left:${pos(iso)}%">${l}</span>`).join("");
    return `<div class="g-ruler" ${gW}>${sp(top, "g-top")}${sp(bot, "g-bot")}${ticks.map((iso) => `<i style="left:${pos(iso)}%"></i>`).join("")}</div>`;
  })();
  const scaleBtns = `<span class="seg">${[["all", "전체"], ["month", "월"], ["week", "주"], ["day", "일"]].map(([k, l]) => `<button class="${scale === k ? "on" : ""}" onclick="S.ui.wbsScale='${k}';window._wbsScroll=null;persistUI();render()">${l}</button>`).join("")}</span>`;
  const tl = r0 && today() >= r0 && today() <= r1 ? `<div class="todayline" style="left:${pos(today())}%"></div>` : "";
  const barOf = (s, e, prog, color, isLate) => r0 && s && e ? `<div class="bar" style="left:${pos(s)}%;width:${Math.max(0.8, ((calDays(s, e) + 1) / span) * 100)}%;background:${isLate ? "var(--danger)" : color}"><i style="width:${Math.min(100, prog || 0)}%"></i></div>` : "";
  const head = (first) => `<thead><tr>${first}<th style="min-width:170px">작업</th><th>산출물 · 화면</th><th style="width:80px">담당</th><th style="width:120px">시작</th><th style="width:120px">종료</th><th style="width:56px">진척</th><th style="min-width:240px">${ruler || "일정"}</th></tr></thead>`;
  const leafCells = (w, isLate, r) => `
        <td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${w.id}','owner','wbs')">${esc(w.owner || "")}</td>
        <td class="nowrap"><input type="date" class="inline wdate" value="${w.start || ""}" max="${w.end || ""}" onchange="setWBS('${w.id}','start',this.value)"></td>
        <td class="nowrap"><input type="date" class="inline wdate" style="${isLate ? "color:var(--danger);font-weight:600" : ""}" value="${w.end || ""}" min="${w.start || ""}" onchange="setWBS('${w.id}','end',this.value)"></td>
        <td class="nowrap">${r && r.auto ? `<b title="기능 FP 기준 자동">${r.progress}%</b>` : `<input class="progress" type="number" min="0" max="100" step="10" value="${Number(w.progress) || 0}" onchange="setWBS('${w.id}','progress',Math.max(0,Math.min(100,Number(this.value)||0)))">%`}</td>`;

  // 1) 메뉴별 WBS (번호 트리)
  if (T.coded.length) {
    const cols = wbsCols(pid);
    h += `<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>메뉴별 WBS</h3><span class="sub">${T.coded.length}개</span><div class="actions">${scaleBtns}</div></div><div class="tbl-wrap"><table class="t wbs-tree"><thead><tr><th style="width:56px">WBS</th><th style="width:80px">ID</th><th style="min-width:220px">작업</th><th style="width:90px">상태</th>${cols.map((c) => `<th class="cf-h nowrap" data-cid="${c.id}" draggable="true" ondblclick="wbsRenameCol('${c.id}',this)" ondragstart="event.stopPropagation();event.dataTransfer.setData('text/plain','col:${c.id}')" ondragover="event.preventDefault()" ondrop="event.preventDefault();event.stopPropagation();const d=event.dataTransfer.getData('text/plain');if(d.startsWith('col:'))wbsMoveCol(d.slice(4),'${c.id}')">${esc(c.name)}<button class="ico-btn del" onclick="wbsDelCol('${c.id}')" title="컬럼 삭제">×</button></th>`).join("")}${cols.length < WBS_MAX_COLS ? `<th class="cf-add" onclick="wbsAddCol()" title="컬럼 추가">＋</th>` : "<th></th>"}<th style="width:80px">담당</th><th style="width:120px">시작</th><th style="width:120px">종료</th><th style="width:56px">진척</th><th style="min-width:240px">${ruler || "일정"}</th></tr></thead><tbody>`;
    const cfCells = (w) => cols.map((c) => `<td class="small dbl-edit" ondblclick="dblEdit(this,'${w.id}','cf.${c.id}','wbs')">${esc((w.cf || {})[c.id] || "")}</td>`).join("") + "<td></td>";
    const fpCell = (w, r, leaf) => `<td class="nowrap small">${leaf ? scrStSel(w) : ""}</td>`;
    const walk = (w) => {
      const r = T.roll.get(w.id), lv = T.level(w), ch = T.kids[w.code] || [], fk = wbsFoldKey(pid, w.code), folded = !!fold[fk];
      const isLate = r.end && r.end < today() && r.progress < 100;
      const color = lv === 1 ? "#2f5d8a" : lv === 2 ? "#3a97b0" : "#4688ec";
      const fb = ch.length ? `<button class="tl-fold" onclick="wbsFold('${fk}')" title="${folded ? "펼치기" : "접기"}"><svg class="ico" viewBox="0 0 24 24" style="width:16px;height:16px;margin:0"><path d="${folded ? "m9 18 6-6-6-6" : "m6 9 6 6 6-6"}"/></svg></button>` : `<span style="display:inline-block;width:24px"></span>`;
      h += `<tr class="${ch.length ? "wbs-grp" : ""} ${lv === 1 ? "wbs-menu" : ""} ${!ch.length && lv > 1 ? (r.progress >= 100 ? "wbs-done" : isLate ? "wbs-late" : "") : ""} row-click" onclick="rowClick(event,()=>editWBS('${w.id}'))" draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${w.id}');this.classList.add('dragging')" ondragend="this.classList.remove('dragging')" ondragover="event.preventDefault();this.classList.add('drop-to')" ondragleave="this.classList.remove('drop-to')" ondrop="event.preventDefault();this.classList.remove('drop-to');wbsDropBefore(event.dataTransfer.getData('text/plain'),'${w.id}')"><td class="mono small nowrap">${esc(w.code)}</td><td class="mono small nowrap">${esc(w.wid || "")}</td>
        <td style="padding-left:${8 + (lv - 1) * 16}px">${fb}<span class="link" onclick="editWBS('${w.id}')">${esc(w.title)}</span>${w.note ? ` <span class="chip-ref">${esc(w.note)}</span>` : ""}${(() => { const n = wbsTasksOf(w).length; return n ? ` <button class="wbs-tk-btn" onclick="editWBS('${w.id}')">업무 ${n}</button>` : ""; })()}<span class="wbs-act"><button class="ico-btn" onclick="wbsAddChild('${w.id}')" title="하위 추가">+</button><button class="ico-btn" onclick="wbsOutdent('${w.id}')" title="한 단계 올리기">←</button><button class="ico-btn" onclick="wbsIndent('${w.id}')" title="한 단계 내리기">→</button></span></td>
` +
        fpCell(w, r, !ch.length) + cfCells(w) + (ch.length ? `<td class="nowrap dbl-edit" ondblclick="dblEdit(this,'${w.id}','owner','wbs')">${esc(w.owner || "")}</td><td class="nowrap small">${r.start || ""}</td><td class="nowrap small" style="${isLate ? "color:var(--danger);font-weight:600" : ""}">${r.end || ""}</td><td class="nowrap small"><b>${r.progress}%</b></td>` : leafCells(w, isLate, r)) +
        `<td><div class="gantt" ${gW}>${barOf(r.start, r.end, r.progress, color, isLate)}${tl}</div></td></tr>`;
      if (!folded) ch.forEach(walk);
    };
    T.roots.forEach(walk);
    h += `</tbody></table></div></div>`;
  }

  // 2) 수행 단계 (방법론) — 번호 없는 작업
  const plain = ws.filter((w) => !w.code);
  if (!T.coded.length) h += `<div class="card"><div class="empty">메뉴별 WBS가 아직 없어</div></div>`;
  if (false) {   // 방법론 단계 표는 쓰지 않음 (WBS = 메뉴·화면)
    const groups = [...PHASES.map((ph) => [ph.id, `P.${ph.id.slice(1)} ${ph.name}`, ph.color]), ["", "일반 업무 / 미분류", "#8b93a1"]];
    h += `<div class="card">${T.coded.length ? `<div class="card-h"><h3>수행 단계</h3><span class="sub">방법론 틀 · 단계별 작업과 산출물</span></div>` : ""}<div class="tbl-wrap"><table class="t">${head("")}<tbody>`;
    groups.forEach(([gid, gname, color]) => {
      const rows = plain.filter((w) => (w.phase || "") === gid).sort((a, b) => (a.start || "9").localeCompare(b.start || "9"));
      if (!rows.length && !gid) return;
      h += `<tr><td colspan="7" style="background:var(--sub);font-weight:700;box-shadow:inset 4px 0 0 ${color}">${gname} <span class="muted small">${rows.length}</span> <button class="btn sm ghost" onclick="editWBS(null,'${gid}')">＋</button></td></tr>`;
      rows.forEach((w) => {
        const isLate = w.end && w.end < today() && Number(w.progress) < 100;
        h += `<tr><td><span class="link" onclick="editWBS('${w.id}')">${esc(w.title)}</span>${w.legacyStatus ? ` <span class="chip-ref">${esc(w.legacyStatus)}</span>` : ""}${w.memo ? ` <span class="muted small" title="${esc(w.memo)}">메모</span>` : ""}</td>
        <td>${wbsDocChips(w)} ${wbsScreenChips(w)}</td>${leafCells(w, isLate)}
        <td><div class="gantt" ${gW}>${barOf(w.start, w.end, Number(w.progress) || 0, color, isLate)}${tl}</div></td></tr>`;
      });
    });
    h += `</tbody></table></div></div>`;
  }
  return h;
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
function wbsAddChild(id) {
  const w = S.wbs.find((x) => x.id === id); if (!w) return;
  if (w.code.split(".").length >= WBS_MAX_DEPTH) { toast(`WBS는 ${WBS_MAX_DEPTH}단계까지만`); return; }
  editWBS(null, "", w.projectId, w.code);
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
function wbsAddCol() {
  const p = proj(S.ui.pid), c = { id: uid("c"), name: "새 컬럼" };
  if (wbsCols(p.id).length >= WBS_MAX_COLS) { toast(`컬럼은 ${WBS_MAX_COLS}개까지`); return; }
  p.wbsCols = [...wbsCols(p.id), c]; commit();
  const th = document.querySelector(`th[data-cid="${c.id}"]`); if (th) wbsRenameCol(c.id, th);
}
function wbsRenameCol(cid, th) {
  const p = proj(S.ui.pid), c = wbsCols(p.id).find((x) => x.id === cid); if (!c) return;
  th = th || document.querySelector(`th[data-cid="${cid}"]`); if (!th || th.querySelector("input")) return;
  th.draggable = false; th.innerHTML = `<input class="dbl-inp" style="min-width:90px" value="${esc(c.name)}">`;
  const inp = th.firstChild; wbsFreeze(); inp.focus(); inp.select(); let done = false;
  const fin = (save) => { if (done) return; done = true; if (save && inp.value.trim() && inp.value.trim() !== c.name) { c.name = inp.value.trim(); commit(); } else render(); };
  inp.onkeydown = (e) => { if (e.key === "Enter") fin(true); if (e.key === "Escape") fin(false); };
  inp.onblur = () => fin(true);
}
function wbsMoveCol(fromId, toId) {
  const p = proj(S.ui.pid), cs = wbsCols(p.id).slice(), a = cs.findIndex((x) => x.id === fromId), b = cs.findIndex((x) => x.id === toId);
  if (a < 0 || b < 0 || a === b) return;
  const [m] = cs.splice(a, 1); cs.splice(b, 0, m); p.wbsCols = cs; commit();
}
function wbsDelCol(cid) {
  const p = proj(S.ui.pid), c = wbsCols(p.id).find((x) => x.id === cid); if (!c || !confirm(`「${c.name}」 컬럼을 지울까? (적은 값도 같이)`)) return;
  p.wbsCols = wbsCols(p.id).filter((x) => x.id !== cid);
  S.wbs.forEach((w) => { if (w.cf) delete w.cf[cid]; }); commit(); toast("삭제했어", true);
}
function wbsFreeze() {
  const t = document.querySelector("table.wbs-tree"); if (!t || !t.tHead) return;
  // 옆으로 넘긴 위치 유지, 처음엔 오늘이 보이게
  const wrap = t.closest(".tbl-wrap"), tl = t.querySelector(".todayline");
  if (wrap) {
    if (window._wbsScroll != null) wrap.scrollLeft = window._wbsScroll;
    else if (tl && (S.ui.wbsScale || "day") !== "all") {
      const frozen = [...t.tHead.rows[0].cells].slice(0, -1).reduce((n, c) => n + c.offsetWidth, 0);
      const want = frozen + (wrap.clientWidth - frozen) / 3;   // 고정 칸 오른쪽, 보이는 간트의 1/3 지점에 오늘
      wrap.scrollLeft += tl.getBoundingClientRect().left - wrap.getBoundingClientRect().left - want;
    }
    wrap.onscroll = () => (window._wbsScroll = wrap.scrollLeft);
  }
  // 날짜(간트) 앞 칸은 전부 고정: WBS·ID·작업·기능·추가 컬럼·담당·기간·진척
  t.querySelectorAll(".frz").forEach((c) => { c.classList.remove("frz", "frz-end"); c.style.left = ""; });   // 다시 잴 때는 처음부터
  const n = t.tHead.rows[0].cells.length - 1, hs = [...t.tHead.rows[0].cells].slice(0, n), lefts = [];
  // 실제(소수점) 폭으로 위치를 잡아야 고정 칸 사이에 틈이 안 생김
  const L0 = hs[0].getBoundingClientRect().left; hs.forEach((h) => lefts.push(Math.floor(h.getBoundingClientRect().left - L0)));   // 내림 → 옆 칸과 살짝 겹쳐 틈(뒤 눈금 비침) 없음
  [...t.rows].forEach((r) => [...r.cells].slice(0, n).forEach((c, i) => { c.classList.add("frz"); c.style.left = lefts[i] + "px"; if (i === n - 1) c.classList.add("frz-end"); }));
}
// WBS에 걸린 업무 (업무의 '관련 WBS', 개발 전달은 연결된 업무 기준) — 메뉴 줄은 하위까지 모아서
function wbsTasksOf(w) {
  if (!wbsTasksOf._c || wbsTasksOf._c.at !== w.projectId) {
    const byW = {};
    workItems(w.projectId).forEach((it) => { const wid = it.kind === "ho" ? taskOfHO(it.x)?.wbsId : it.x.wbsId; if (wid) (byW[wid] = byW[wid] || []).push(it); });
    wbsTasksOf._c = { at: w.projectId, byW, T: wbsTree(w.projectId) };
  }
  const { byW, T } = wbsTasksOf._c;
  const all = (x) => [...(byW[x.id] || []), ...(x.code ? (T.kids[x.code] || []).flatMap(all) : [])];
  return all(w);
}
// WBS 작업 창의 관련 업무: 일반 · 협의 · 기획 · 개발 · 테스트 · 완료 칸
function wbsTaskBoard(w) {
  const list = wbsTasksOf(w), FL = flowSteps();
  if (!list.length) return `<span class="muted small">-</span>`;
  const cols = [["일반", (it) => it.flow < 0 && !workDone(it)], ...FL.map((n, i) => [n, (it) => (workDone(it) ? i === FL.length - 1 : it.flow === i)])].filter(([n, f]) => n !== "일반" || list.some(f));
  return `<div class="wbs-tk-in" style="grid-template-columns:repeat(${cols.length},minmax(160px,1fr))">` +
    cols.map(([n, f]) => { const its = list.filter(f);
      return `<div class="wbs-tk-col"><div class="wbs-tk-h">${n} <span class="muted">${its.length}</span></div>${its.map((it) => `<div class="wbs-tk-i ${workDone(it) ? "is-done" : ""}" onclick="closeModal();window._modalBack=()=>editWBS('${w.id}');${it.click}">${codeTag(it.code)} ${esc(it.title)}</div>`).join("")}</div>`; }).join("") + `</div>`;
}
function wbsFold(k) { S.ui.wbsFold = S.ui.wbsFold || {}; if (S.ui.wbsFold[k]) delete S.ui.wbsFold[k]; else S.ui.wbsFold[k] = 1; persistUI(); render(); }
// 시작 ≤ 종료: 어긋나면 저장하지 않고 원래 값으로 (start-end, start-due 짝)
function badPeriod(x, k, v) {
  const endK = "end" in x || k === "end" ? "end" : "due";
  const s0 = k === "start" ? v : x.start, e0 = k === "end" || k === "due" ? v : x[endK];
  if (["start", "end", "due"].includes(k) && s0 && e0 && s0 > e0) { toast("시작일이 종료일보다 늦을 수 없어"); render(); return true; }
  return false;
}
function setWBS(id, k, v) { const w = S.wbs.find((x) => x.id === id); if (badPeriod(w, k, v)) return; w[k] = v; commit(); }
const WBS_MAX_DEPTH = 4;
function editWBS(id, phaseId, pid, parentCode) { if (window.__reactModals?.editWBS) return window.__reactModals.editWBS(...arguments);
  const w = id ? S.wbs.find((x) => x.id === id) : { phase: phaseId ?? "", progress: 0, projectId: pid || (S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id) };
  const hasKids = !!(w.code && S.wbs.some((x) => x.projectId === w.projectId && x.code && wbsParentCode(x.code) === w.code));
  const menuWbs = !id || !!w.code;
  let roCode = w.code || "", roWid = w.wid || "";
  if (!id) {
    const tmp = { id: "__new", projectId: w.projectId, code: wbsNextChild(w.projectId, parentCode || "") };
    S.wbs.push(tmp); roCode = tmp.code; roWid = wbsIdMap(w.projectId)[tmp.id] || ""; S.wbs.pop();
  }
  openForm(id ? "WBS 작업" : parentCode ? "하위 작업 추가" : "WBS 작업 추가", [
    ...(roCode ? [{ k: "_code", l: "WBS 번호", t: "ro", v: roCode }, { k: "_wid", l: "ID", t: "ro", v: roWid }] : []),
    { k: "title", l: "작업 (메뉴·화면·업무)", t: "text", full: true, req: true },
    // 메뉴별 WBS: 진척은 기능 기준 자동, 화면은 이미 연결된 것을 보여주기만 (눌러서 열기)
    // 담당 | 진척, 화면, 시작 | 종료 한 줄
    { k: "owner", l: "담당", t: "text", full: !(menuWbs && id) },
    ...(menuWbs && id ? [{ k: "_prog", l: "진척", t: "ro", v: (() => { const r = wbsTree(w.projectId).roll.get(w.id) || {}; return `${r.progress || 0}%`; })() },
      { k: "_screens", l: "화면", t: "html", full: true, html: wbsScreenChips(w) }] : []),
    // 수행 단계·비고·산출물은 예전 수행 단계 작업에만 (메뉴별 WBS는 메뉴·화면이라 필요 없음)
    ...(menuWbs ? [] : [{ k: "phase", l: "수행 단계", t: "select", opts: [["", "일반 업무 / 미분류"], ...PHASES.map((p) => [p.id, `${p.id} ${p.name}`])] },
      { k: "note", l: "비고 (차년도 등)", t: "text" }]),
    { k: ["start", "end"], l: "기간", t: "period" },
    // 직접 추가한 컬럼은 기본 칸과 섞지 않고 아래에 따로
    ...(menuWbs && wbsCols(w.projectId).length ? [{ k: "_cfsec", l: "", t: "sec" }] : []),
    ...(menuWbs ? wbsCols(w.projectId).map((c) => ({ k: "cf." + c.id, l: c.name, t: "text", v: (w.cf || {})[c.id] || "" })) : []),
    ...(menuWbs || hasKids ? [] : [{ k: "progress", l: "진척률(%)", t: "number" }]),
    ...(menuWbs ? [] : [{ k: "docIds", l: "이 작업의 산출물", t: "multi", opts: S.docs.filter((d) => d.projectId === w.projectId).map((d) => [d.id, `${d.phase || ""} ${d.name} (${d.status})`]) },
      { k: "newDoc", l: "산출물 새로 만들어 연결", t: "text" }]),
    ...(menuWbs || hasKids ? [] : [{ k: "screenIds", l: "연결 화면", t: "multi", full: true, opts: S.screens.filter((s) => s.projectId === w.projectId).map((s) => [s.id, `${s.code} ${s.name}${s.menu ? " · " + s.menu : ""}`]) }]),
    { k: "memo", l: "메모", t: "textarea", side: true },
  ], Object.assign({}, w, { docIds: wbsDocs(w).filter((x) => x.doc).map((x) => x.doc.id), newDoc: "" }), (v) => {
    if (v.progress !== undefined) v.progress = Math.max(0, Math.min(100, Number(v.progress) || 0));
    // 컬럼 값은 cf로 모음
    Object.keys(v).filter((k) => k.startsWith("cf.")).forEach((k) => { v.cf = Object.assign({}, w.cf, v.cf, { [k.slice(3)]: v[k] }); delete v[k]; });
    // WBS 번호는 자동: 수정은 그대로, 새로 만들면 맨 뒤 (하위 추가면 그 아래 맨 뒤)
    v.code = id ? w.code : wbsNextChild(w.projectId, parentCode || "");
    if (v.code && !/^\d+(\.\d+)*$/.test(v.code)) { toast("WBS 번호는 1.2.1 처럼 숫자와 점으로"); return false; }
    if (v.code && S.wbs.some((x) => x.id !== id && x.projectId === w.projectId && x.code === v.code)) { toast(`${v.code} 번호가 이미 있어`); return false; }
    // 산출물 새로 만들기 → 산출물 목록에 추가하고 이 작업에 연결
    String(v.newDoc || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((name) => {
      const d = { id: uid("d"), projectId: w.projectId, phase: v.phase || "", name, status: "미착수", version: "v0.1", owner: v.owner || "", plan: v.end || "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: 99 };
      S.docs.push(d); v.docIds = [...(v.docIds || []), d.id];
    });
    delete v.newDoc;
    const auto = wbsDocs(Object.assign({}, w, { docIds: undefined })).filter((x) => x.doc).map((x) => x.doc.id).sort().join();
    if (!v.code && (!id || v.docIds.slice().sort().join() === auto)) delete v.docIds;   // 수행 단계 작업은 기본과 같으면 저장 안 함 (작업명 바뀌면 따라감)
    // 번호를 바꾸면(위·아래 단계로 이동) 하위 항목도 같이 옮김. ID는 그대로
    if (id && w.code && v.code && v.code !== w.code) {
      const kids = S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + "."));
      const clash = kids.map((k) => v.code + k.code.slice(w.code.length)).find((c) => S.wbs.some((x) => x.projectId === w.projectId && x.code === c && !kids.includes(x)));
      if (clash || v.code.startsWith(w.code + ".")) { toast(clash ? `${clash} 번호가 이미 있어` : "자기 하위로는 옮길 수 없어"); return false; }
      kids.forEach((k) => (k.code = v.code + k.code.slice(w.code.length)));
    }
    let casc = 0;
    if (id) {
      const ov = { owner: w.owner || "", cf: Object.assign({}, w.cf) };
      Object.assign(w, v);
      casc += wbsCascade(w, "owner", ov.owner, w.owner || "");
      wbsCols(w.projectId).forEach((c) => (casc += wbsCascade(w, "cf." + c.id, ov.cf[c.id] || "", (w.cf || {})[c.id] || "")));
    } else S.wbs.push(Object.assign({ id: uid("w"), projectId: w.projectId }, v));
    if (casc) setTimeout(() => toast(`하위 ${casc}개도 같이 바꿨어`, true), 0);
    wbsAutoIds(w.projectId);
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => {
    const sub = w.code ? S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + ".")) : [];
    if (!confirm(sub.length ? `이 작업과 하위 작업 ${sub.length}개를 함께 삭제할까?` : "작업을 삭제할까?")) return;
    const del = new Set([id, ...sub.map((x) => x.id)]);
    const goneSc = new Set(S.wbs.filter((x) => del.has(x.id)).flatMap((x) => x.screenIds || []));
    S.wbs = S.wbs.filter((x) => !del.has(x.id));
    S.screens = S.screens.filter((x) => !goneSc.has(x.id));
    S.handoffs.forEach((h) => { if ((h.screenIds || []).some((y) => goneSc.has(y))) h.screenIds = h.screenIds.filter((y) => !goneSc.has(y)); });
    S.funcs.forEach((f) => { if (del.has(f.wbsId)) { f.wbsId = ""; f.code = ""; } });
    // 지운 자리는 뒤 번호가 당겨 채우고 ID도 다시 매김
    if (w.code) { wbsCloseGap(w.projectId, wbsParentCode(w.code)); wbsAutoIds(w.projectId); }
    commit(); closeModal(); toast("삭제했어", true);
  } }] : [], menuWbs && id && wbsTasksOf(w).length ? `<div class="sec-t">관련 업무 ${wbsTasksOf(w).length}</div>${wbsTaskBoard(w)}` : "", "below");
}
// WBS 항목에 산출물 연결 (같은 프로젝트에 같은 이름이 있으면 그것, 없으면 새로)
function wbsLinkDoc(w, name) {
  let d = S.docs.find((x) => x.projectId === w.projectId && x.name === name);
  if (!d) { d = { id: uid("d"), projectId: w.projectId, phase: w.phase || "", name, status: "미착수", version: "v0.1", owner: w.owner || "", plan: w.end || "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: 99 }; S.docs.push(d); }
  w.docIds = [...new Set([...(Array.isArray(w.docIds) ? w.docIds : []), d.id])];
  return d;
}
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
function tcChip(pid, stage, isResult) {
  const t = tcStats(pid, stage); if (!t.total) return "";
  const ready = !t.todo && !t.fail && !t.block;
  return ` <span class="chip-ref" title="${stage}테스트 케이스 결과" style="cursor:pointer" onclick="selProject('${pid}');selTab('tc')">${stage} TC Pass ${t.pass}/${t.total}${t.fail ? ` · Fail ${t.fail}` : ""}${t.todo ? ` · 미수행 ${t.todo}` : ""}</span>` +
    (isResult ? `${ready ? ` <span class="chip-ref" style="color:var(--ok)" title="모두 수행, Fail 0">검토요청 가능</span>` : ""}` : "");
}
function nextTCCode() { S.seq.tc = (S.seq.tc || 0) + 1; return `TC-${String(S.seq.tc).padStart(3, "0")}`; }
// 테스트 케이스는 엑셀로 관리: 여기는 파일 위치만 (이름 · 경로, 칸을 눌러 바로 입력)
function tcFilesOf(pid) { const p = proj(pid); p.tcFiles = p.tcFiles || []; return p.tcFiles; }
function addTcFile() {
  const f = { id: uid("tf"), name: "", path: "" }; tcFilesOf(S.ui.pid).push(f); window._newTcf = f.id; render();
  const td = document.querySelector(`tr[data-tf="${f.id}"] td[data-k="name"]`); if (td) editTcFile(td, f.id, "name");
}
function editTcFile(td, id, k) {
  if (td.querySelector("input")) return;
  const list = tcFilesOf(S.ui.pid), f = list.find((x) => x.id === id); if (!f) return;
  td.innerHTML = `<input class="dbl-inp" value="${esc(f[k] || "")}">`;
  const inp = td.firstChild; inp.focus(); inp.select(); let done = false;
  const fin = (save) => { if (done) return; done = true; const v = inp.value.trim().replace(/^"|"$/g, "");
    if (save) f[k] = v;
    if (window._newTcf === id && k === "name" && !f.name && !f.path) { window._newTcf = null; proj(S.ui.pid).tcFiles = list.filter((x) => x.id !== id); render(); return; }
    if (window._newTcf === id && k === "name") { window._newTcf = null; commit(); const t2 = document.querySelector(`tr[data-tf="${id}"] td[data-k="path"]`); if (t2 && !f.path) editTcFile(t2, id, "path"); return; }
    commit(); };
  inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fin(true); } if (e.key === "Escape") fin(false); };
  inp.onblur = () => fin(true);
}
function delTcFile(id) { const p = proj(S.ui.pid); p.tcFiles = tcFilesOf(p.id).filter((x) => x.id !== id); commit(); toast("삭제했어", true); }
function renderTC() { return renderDocMap("테스트 케이스", "tcFile", "tcDone", "tcLink"); }
function tcResultChanged(c) {
  c.testedAt = c.result === "미수행" ? "" : today(); c.tester = c.tester || S.settings.me || "";
  const ho = c.hoId && S.handoffs.find((h) => h.id === c.hoId);
  if (c.result !== "미수행") {
    // 같은 날 같은 수행자가 연달아 바꾼 것은 마지막 것만 (잘못 고른 결과 정정)
    const hs = c.history || [], last = hs[hs.length - 1];
    c.history = last && last.at === today() && last.tester === (c.tester || "") && !last.ho ? [...hs.slice(0, -1)] : hs;
    c.history = [...c.history, { at: today(), result: c.result, tester: c.tester || "", ho: ho?.code || "" }];
  }
  if (ho && c.result === "Pass" && ho.status === "done") {
    // 완료 노티 받은 결함을 재테스트해서 Pass → 이 결함에 걸린 TC가 모두 Pass면 검수 완료
    const linked = S.tcs.filter((x) => x.hoId === ho.id);
    if (linked.every((x) => x.result === "Pass")) { pushEvent(ho, { type: "verified", at: today(), text: `재테스트 Pass (${linked.map((x) => x.code).join(", ")})` }); toast(`[${ho.code}] 재테스트 Pass — 검수 완료로 기록했어`); }
    return;
  }
  if (ho && c.result === "Pass" && isOpenHO(ho)) { toast(`[${ho.code}] 아직 개발 중이야 — 개발이 끝나 테스트로 넘어오면 완료 처리돼`); return; }
  if (!ho || !["Fail", "Block"].includes(c.result)) return;
  if (ho.status === "done") {
    // 완료 노티를 받았지만 재테스트 실패 → 같은 결함 건을 반려/재작업
    pushEvent(ho, { type: "reject", at: today(), text: `재테스트 ${c.result} (${c.code})${c.actual ? "\n" + c.actual : ""}` });
    toast(`[${ho.code}] 반려/재작업으로 기록 — 개발에 다시 알려줘`);
  } else if (ho.status === "verified") {
    c.prevHoIds = [...(c.prevHoIds || []), c.hoId]; c.hoId = "";   // 검수까지 끝난 뒤 다시 실패 = 재발
    toast(`검수 완료된 결함 ${ho.code}이 다시 ${c.result} — 결함을 다시 전달해줘`);
  }
}
function setTC(id, k, v) {
  const c = S.tcs.find((x) => x.id === id);
  // 같은 칸에 다시 놓기 등 변화 없음은 무시 (완료 노티·검수 완료된 결함의 재테스트 Fail은 기록)
  if (k === "result" && c.result === v && !(["Fail", "Block"].includes(v) && ["done", "verified"].includes(S.handoffs.find((h) => h.id === c.hoId)?.status))) return;
  c[k] = v;
  if (k === "result") tcResultChanged(c);
  commit();
  if (k === "result" && v === "Fail" && !c.hoId) toast("Fail — [결함 전달]로 개발에 넘길 수 있어");
}
function editTC(id, preset) { if (window.__reactModals?.editTC) return window.__reactModals.editTC(...arguments);
  if (!activeProjects().length) { toast("프로젝트를 먼저 만들어줘"); return; }
  const c = id ? S.tcs.find((x) => x.id === id) : Object.assign({ result: "미수행", projectId: S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0].id }, preset || {});
  openForm(id ? `테스트 케이스 · ${c.code}` : "테스트 케이스 추가", [
    { k: "scenario", l: "시나리오", t: "text", full: true, req: true, ph: "예: 회원가입 필수값 미입력 시 안내" },
    { k: "projectId", l: "프로젝트", t: "select", opts: activeProjects().map((p) => [p.id, p.name]) },
    { k: "screenId", l: "화면", t: "select", opts: [["", "(화면 없음)"], ...S.screens.filter((x) => x.projectId === c.projectId).map((x) => [x.id, `${x.code} ${x.name}`])] },
    { k: "reqId", l: "요구사항", t: "select", opts: [["", "(연결 안 함)"], ...reqTasks(c.projectId).filter((x) => x.status !== "제외").map((x) => [x.id, `${x.code} ${x.title.slice(0, 30)}`])] },
    { k: "result", l: "결과", t: "select", opts: TC_RES },
    { k: "stage", l: "테스트 단계", t: "select", opts: [["통합", "통합테스트 (P5)"], ["단위", "단위테스트 (P4)"]] },
    { k: "pre", l: "사전 조건", t: "text", full: true, ph: "예: 일반 회원으로 로그인" },
    { k: "steps", l: "테스트 절차", t: "textarea", full: true, ph: "1. 메뉴 진입\n2. 이름 비우고 저장" },
    { k: "expected", l: "예상 결과", t: "textarea", full: true },
    { k: "actual", l: "실제 결과 (Fail·Block일 때)", t: "textarea", full: true },
    { k: "tester", l: "수행자", t: "text" },
    { k: "testedAt", l: "수행일", t: "date" },
  ], c, (v) => {
    const sc = S.screens.find((x) => x.id === v.screenId); if (sc && sc.projectId !== v.projectId) v.screenId = "";
    if (id) { const prev = c.result; Object.assign(c, v); if (v.result !== prev) tcResultChanged(c); }
    else { const n = Object.assign({ id: uid("tc"), code: nextTCCode() }, c, v); if (n.result !== "미수행") n.testedAt = n.testedAt || today(); S.tcs.push(n); }
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("테스트 케이스를 삭제할까?")) { S.tcs = S.tcs.filter((x) => x.id !== id); commit(); closeModal(); toast("삭제했어", true); } } },
          ...(["Fail", "Block"].includes(c.result) && !c.hoId ? [{ l: "결함 전달", cls: "left", fn: () => { closeModal(); tcDefect(c.id); } }] : [])] : []);
}
// Fail TC → 개발 전달(결함) 생성. 수신자는 화면의 개발 담당자.
function tcDefect(id) { if (window.__reactModals?.tcDefect) return window.__reactModals.tcDefect(...arguments);
  const c = S.tcs.find((x) => x.id === id), sc = S.screens.find((x) => x.id === c.screenId);
  const last = S.handoffs.filter((h) => h.projectId === c.projectId && h.to && (h.screenIds || []).includes(sc?.id)).pop();
  openForm(`결함 전달 · ${c.code}`, [
    { k: "actual", l: "실제 결과", t: "textarea", full: true, req: true, ph: "예: 이름을 비우고 저장해도 오류 안내 없이 저장됨" },
    { k: "to", l: "받는 사람 (개발 담당)", t: "text", req: true },
    { k: "toEmail", l: "메일 주소", t: "text" },
    { k: "dueDate", l: "수정 완료 예정일", t: "date" },
  ], { actual: c.actual || "", to: sc?.dev || last?.to || "", toEmail: last?.toEmail || "", dueDate: addDays(today(), 3) }, (v) => {
    c.actual = v.actual; tcDefectSend(id, v);
  });
}
function tcDefectSend(id, v) {
  const c = S.tcs.find((x) => x.id === id), sc = S.screens.find((x) => x.id === c.screenId);
  const h = { id: uid("h"), code: nextHOCode(c.projectId), projectId: c.projectId, title: `[결함] ${c.code} ${c.scenario}`, status: "sent", sentAt: today(), dueDate: v.dueDate || addDays(today(), 3),
    to: v.to || "", toEmail: v.toEmail || "", cc: "", link: "", priority: "high", docIds: [], screenIds: sc ? [sc.id] : [], events: [],
    memo: `[테스트 케이스] ${c.code}\n[사전 조건] ${c.pre || "-"}\n[절차]\n${c.steps || "-"}\n[예상 결과] ${c.expected || "-"}\n[실제 결과] ${c.actual || "-"}` };
  pushEvent(h, { type: "sent", at: today(), text: `결함 전달 (${c.code})` });
  S.handoffs.push(h); c.hoId = h.id;
  if (c.history?.length) c.history[c.history.length - 1].ho = h.code;
  commit(); openHO(h.id);
  toast(`${h.code} 결함 전달 등록 — [전달 메일 작성]으로 보내줘`);
}
function genTCs() {
  const pid = S.ui.pid, screens = S.screens.filter((x) => x.projectId === pid);
  if (!screens.length) { toast("화면 목록에 화면이 없어. 화면 목록부터 만들어줘"); return; }
  const target = screens.filter((x) => !S.tcs.some((c) => c.screenId === x.id && !c.reqId));
  if (!target.length) { toast("모든 화면에 TC가 이미 있어"); return; }
  if (!confirm(`TC가 없는 화면 ${target.length}개에 기본 시나리오 ${TC_TEMPLATES.length}개씩, 총 ${target.length * TC_TEMPLATES.length}개를 만들까?`)) return;
  target.forEach((x) => TC_TEMPLATES.forEach(([scn, steps, exp]) => S.tcs.push({
    id: uid("tc"), code: nextTCCode(), projectId: pid, screenId: x.id, scenario: `${x.name} - ${scn}`, pre: "", steps: `${x.menu ? x.menu + " 진입\n" : ""}${steps}`, expected: exp, result: "미수행" })));
  commit(); toast(`${target.length * TC_TEMPLATES.length}개 생성 — 화면에 맞게 다듬어줘`);
}
// 요구사항마다 수용 기준 TC 1개 (reqId로 연결). 이미 TC가 있는 요구사항은 건너뜀
function genReqTCs() {
  const pid = S.ui.pid;
  const target = reqTasks(pid).filter((r) => r.status !== "완료" && !S.tcs.some((c) => c.reqId === r.id)).map((r) => Object.assign({}, r, { screenIds: reqScreens(r), desc: r.memo }));
  if (!target.length) { toast(reqTasks(pid).length ? "모든 요구사항에 TC가 이미 있어" : "요구사항이 없어"); return; }
  if (!confirm(`TC가 없는 기능 요구사항 ${target.length}건에 수용 기준 TC를 1개씩 만들까?`)) return;
  target.forEach((r) => S.tcs.push({ id: uid("tc"), code: nextTCCode(), projectId: pid, reqId: r.id, screenId: (r.screenIds || [])[0] || "", scenario: `${r.code} ${r.title}`,
    pre: "", steps: "", expected: r.desc || `${r.title} — 요구사항대로 동작`, result: "미수행" }));
  commit(); toast(`${target.length}개 생성 — 절차를 채워줘`);
}
function bulkTC() { if (window.__reactModals?.bulkTC) return window.__reactModals.bulkTC(...arguments);
  const pid = S.ui.pid;
  openModal("테스트 케이스 붙여넣기", `<p class="small muted" style="margin-bottom:8px">엑셀에서 열 순서대로 복사 (탭 구분): <b>화면ID · 시나리오 · 사전 조건 · 절차 · 예상 결과</b>. 화면ID가 화면 목록에 있으면 자동 연결.</p>
    <textarea id="bulkText" style="min-height:220px" class="mono"></textarea>`, [
    { l: "취소", fn: closeModal },
    { l: "추가", cls: "primary", fn: () => {
      let n = 0;
      $("bulkText").value.split(/\r?\n/).map((l) => l.split("\t").map((c) => c.trim())).filter((r) => r[1]).forEach(([sc, scenario, pre, steps, expected]) => {
        const scr = S.screens.find((x) => x.projectId === pid && x.code === sc);
        S.tcs.push({ id: uid("tc"), code: nextTCCode(), projectId: pid, screenId: scr?.id || "", scenario, pre: pre || "", steps: steps || "", expected: expected || "", result: "미수행" });
        n++;
      });
      commit(); closeModal(); toast(`${n}개 추가`);
    } },
  ]);
}
function exportTCCsv(stage, pid = S.ui.pid) {
  const rows = [["TC ID", "REQ", "화면ID", "화면명", "시나리오", "사전 조건", "절차", "예상 결과", "최초 결과", "최종 결과", "재테스트", "실제 결과", "수행일", "수행자", "결함 전달", "결과 이력"]];
  S.tcs.filter((c) => c.projectId === pid && (!stage || (c.stage || "통합") === stage)).forEach((c) => {
    const sc = S.screens.find((x) => x.id === c.screenId), ho = S.handoffs.find((x) => x.id === c.hoId);
    const hs = c.history || [], defects = [...new Set([...(c.prevHoIds || []), c.hoId].map((i) => S.handoffs.find((x) => x.id === i)?.code).filter(Boolean))];
    rows.push([c.code, S.tasks.find((r) => r.id === c.reqId)?.code, sc?.code, sc?.name, c.scenario, c.pre, c.steps, c.expected, hs[0]?.result || c.result, c.result, Math.max(0, hs.length - 1), c.actual, c.testedAt, c.tester, defects.join(" "),
      hs.map((x) => `${x.at} ${x.result}${x.ho ? " " + x.ho : ""}`).join(" > ")]);
  });
  download(fileName("csv", projName(pid), `${stage || "통합"}테스트결과`), "﻿" + rows.map((r) => r.map((x) => `"${String(x ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv");
}

// ───────────── 메모·회의록 ─────────────
function renderNotes() {
  const list = S.notes.filter((n) => S.ui.pid === "all" ? !proj(n.projectId)?.archived : n.projectId === S.ui.pid).sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  let cur = S.notes.find((n) => n.id === S.ui.noteId && list.includes(n)) || list[0];
  let h = pageHead("메모 · 회의록", "자동 저장 · 결정사항/액션아이템은 전달 건이나 WBS로 바로 옮겨 관리", `<button class="btn primary" onclick="newNote()">＋ 새 메모</button>`);
  h += `<div class="notes-wrap"><div class="card" style="max-height:72vh;overflow-y:auto">` +
    (list.map((n) => `<div class="note-item ${cur && n.id === cur.id ? "active" : ""}" onclick="S.ui.noteId='${n.id}';render()"><div class="t">${esc(n.title || "(제목 없음)")}</div><div class="m">${n.date || ""} · ${esc(projName(n.projectId))}</div></div>`).join("") || `<div class="empty">메모 없음</div>`) +
    `</div><div class="card"><div class="card-b">` +
    (cur ? `<div class="form" style="margin-bottom:10px">
      <div class="full"><input type="text" id="noteTitle" value="${esc(cur.title)}" placeholder="제목 (예: 1015 화면설계 리뷰 회의)" style="font-size:15px;font-weight:600"></div>
      <div><select id="noteProj">${S.projects.map((p) => `<option value="${p.id}" ${p.id === cur.projectId ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></div>
      <div><input type="date" id="noteDate" value="${esc(cur.date || "")}"></div></div>
      <textarea id="noteContent" placeholder="회의 내용, 결정사항, 액션아이템…">${esc(cur.content || "")}</textarea>
      <div style="display:flex;gap:6px;margin-top:8px;align-items:center"><span class="muted small" id="noteSaved">자동 저장됨</span>
      <button class="btn sm" style="margin-left:auto" onclick="noteToTasks('${cur.id}')">업무·결정·리스크 등록</button>
      <button class="btn sm" onclick="copyText(document.getElementById('noteContent').value)">복사</button>
      <button class="btn sm danger" onclick="delNote('${cur.id}')">삭제</button></div>
      ${noteTasksHtml(cur)}` : `<div class="empty">왼쪽에서 메모를 고르거나 새로 만들어</div>`) +
    `</div></div></div>`;
  return h;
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
const NOTE_TEMPLATES = {
  blank: ["빈 메모", ""],
  meeting: ["일반 회의", "일시: {date} \n장소: \n참석: \n\n[안건]\n- \n\n[논의 내용]\n- \n\n[결정]\n- \n\n[액션]\n- 담당: 내용 (~MM/DD)\n\n[리스크]\n- "],
  client: ["고객 미팅", "일시: {date} \n고객사 참석: \n당사 참석: \n\n[고객 요청]\n- \n\n[답변·협의]\n- \n\n[결정]\n- \n\n[액션]\n- 기획: \n- 개발: \n\n[이슈]\n- "],
  data: ["데이터 협의 회의", "일시: {date} \n기관: \n참석: \n\n[협의 데이터]\n- 데이터명 / 제공 방식 / 주기 / 시작일\n\n[결정]\n- \n\n[액션]\n- 기관: 샘플 데이터 제공 (~MM/DD)\n- 기획: 데이터 명세 정리\n\n[리스크]\n- "],
  consortium: ["컨소시엄 회의", "일시: {date} \n주관: \n참석 기관: \n\n[기관별 진행 현황]\n- \n\n[결정]\n- \n\n[액션]\n- \n\n[리스크]\n- \n\n[다음 회의]\n- "],
  review: ["기획 리뷰(화면설계)", "일시: {date} \n대상 화면: \n참석: \n\n[피드백]\n- \n\n[결정]\n- \n\n[액션]\n- 기획: 화면설계서 수정 (~MM/DD)\n- 개발: 영향도 회신\n\n[이슈]\n- "],
};
function newNote(tpl) { if (window.__reactModals?.newNote) return window.__reactModals.newNote(...arguments);
  const pid = S.ui.pid !== "all" ? S.ui.pid : activeProjects()[0]?.id;
  if (!pid) { toast("프로젝트를 먼저 만들어줘"); return; }
  if (!tpl) {
    openModal("새 메모", `<div class="small muted" style="margin-bottom:8px">양식을 고르면 [결정]·[액션]·[리스크] 칸이 들어가. 다 쓰고 '업무·결정·리스크 등록'을 누르면 돼.</div>` +
      Object.entries(NOTE_TEMPLATES).map(([k, [l, body]]) => `<div class="mrow" style="cursor:pointer" onclick="closeModal();newNote('${k}')">${typeIcon(k === "blank" ? "doc" : "event")}<span class="nm"><b>${l}</b></span><span class="small muted clamp1" style="max-width:320px">${esc(body.split("\n").filter((x) => /^\[/.test(x)).join(" "))}</span></div>`).join(""),
      [{ l: "취소", fn: closeModal }]);
    return;
  }
  const [label, body] = NOTE_TEMPLATES[tpl] || NOTE_TEMPLATES.blank;
  const d = today();
  const n = { id: uid("n"), projectId: pid, title: tpl === "blank" ? "" : `${d.slice(2).replace(/-/g, "")} ${label}`, date: d, content: body.replace("{date}", `${d} (${wd(d)})`), updatedAt: new Date().toISOString() };
  S.notes.push(n); S.ui.noteId = n.id; commit(); setTimeout(() => $("noteTitle")?.focus(), 0);
}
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
function noteToTasks(nid) { if (window.__reactModals?.noteToTasks) return window.__reactModals.noteToTasks(...arguments);
  if (noteFlush) noteFlush();
  const n = S.notes.find((x) => x.id === nid);
  const explicit = noteActions(n.content).map((a) => Object.assign(a, { type: "업무" }));
  const secs = noteSections(n.content);
  const base = explicit.length || secs.length ? [...explicit, ...secs] : noteSuggestions(n.content).map((a) => Object.assign(a, { type: "업무" }));
  const acts = base.filter((a) => !S.tasks.some((t) => t.noteId === nid && t.title === a.title) && !S.risks.some((r) => r.noteId === nid && r.title === a.title));
  if (!acts.length) { toast("만들 항목이 없어 — [액션]·[결정]·[리스크] 아래에 '- 내용' 형식으로 적어줘"); return; }
  const types = ["업무", "결정", "리스크", "이슈", "건너뛰기"];
  openModal("회의록에서 등록", `<p class="small muted" style="margin-bottom:8px">「${esc(n.title || "(제목 없음)")}」에서 ${explicit.length || secs.length ? "찾은 항목이야." : "[액션] 표시가 없어서, 할 일처럼 보이는 줄을 제안했어."} 줄마다 업무·결정·리스크·이슈로 골라.</p>` +
    acts.map((a, i) => `<div class="mrow"><select class="inline actType" data-i="${i}">${types.map((t) => `<option ${t === (a.suggested ? "건너뛰기" : a.type) ? "selected" : ""}>${t}</option>`).join("")}</select>
      <span class="nm" title="${esc(a.title)}">${esc(a.title)}</span><span class="small muted">${esc(a.owner || "")}</span><span class="small muted">${a.due ? "~" + shortD(a.due) : ""}</span></div>`).join(""), [
    { l: "취소", fn: closeModal },
    { l: "등록", cls: "primary", fn: () => {
      const cnt = { 업무: 0, 결정: 0, 리스크: 0, 이슈: 0 };
      document.querySelectorAll(".actType").forEach((sel) => {
        const a = acts[Number(sel.dataset.i)], ty = sel.value;
        if (ty === "건너뛰기") return;
        if (ty === "업무") S.tasks.push({ id: uid("t"), projectId: n.projectId, title: a.title, owner: a.owner, due: a.due, start: n.date || today(), status: "진행중", priority: "mid", memo: `회의록: ${n.title || n.date}`, noteId: n.id, updatedAt: new Date().toISOString() });
        else S.risks.push({ id: uid("ri"), code: nextRiskCode(), projectId: n.projectId, type: ty, title: a.title, owner: a.owner, due: a.due, impact: "M", prob: "M", status: ty === "결정" ? "완료" : "오픈", raisedAt: n.date || today(), desc: `회의록: ${n.title || n.date}`, plan: "", noteId: n.id });
        cnt[ty]++;
      });
      commit(); closeModal(); toast(Object.entries(cnt).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(" · ") + " 등록");
    } },
  ]);
}
function noteTasksHtml(n) {
  const ts = S.tasks.filter((t) => t.noteId === n.id), rs = S.risks.filter((r) => r.noteId === n.id);
  if (!ts.length && !rs.length) return `<div class="small muted" style="margin-top:10px">적는 법: <span class="mono">[액션]</span> 아래 <span class="mono">- 담당: 내용 (~10/20)</span> · <span class="mono">[결정]</span> · <span class="mono">[리스크]</span> 아래 <span class="mono">- 내용</span></div>`;
  return (rs.length ? `<div class="sec-t">이 회의의 결정·리스크 ${rs.length}</div>` + rs.map((r) => `<div class="mrow" style="cursor:pointer" onclick="editRisk('${r.id}')">${typeIcon(r.type === "이슈" ? "bug" : r.type === "결정" ? "task" : "data")}<span class="nm">${esc(r.title)}</span>${badge(r.type, r.type === "결정" ? "green" : r.type === "이슈" ? "red" : "amber")}</div>`).join("") : "") +
    (ts.length ? `<div class="sec-t">이 회의에서 나온 업무 ${ts.length}</div>` : "") + ts.map((t) => `<div class="mrow" style="cursor:pointer" onclick="editTask('${t.id}')">${typeIcon("task")}<span class="nm" style="${t.status === "완료" ? "text-decoration:line-through;color:var(--faint)" : ""}">${esc(t.title)}</span><span class="small muted">${esc(t.owner || "")}</span>${badge(t.status, TASK_CLS[t.status] || "gray")}${t.due ? `<span class="small muted">${shortD(t.due)}</span>` : ""}</div>`).join("");
}
function delNote(id) { if (!confirm("메모를 삭제할까?")) return; S.notes = S.notes.filter((n) => n.id !== id); commit(); toast("메모를 삭제했어", true); }

// ───────────── 프로젝트 / 설정 / 보고 ─────────────
function editProject(id) { if (window.__reactModals?.editProject) return window.__reactModals.editProject(...arguments);
  const p = id ? proj(id) : { archived: false };
  const pyRows = (p.years || []).map((y) => pyRow(y.start, y.end)).join("");
  const lnRows = (p.links || []).map(lnRow).join("");
  const fields = [
    { k: "name", l: "프로젝트명", t: "text", full: true, req: true },
    { k: "client", l: "주관사", t: "text" },
    { k: "pm", l: "PM", t: "text" },
    { k: "devLead", l: "개발업체", t: "text" },
    { k: "idPrefix", l: "ID 키", t: "text", ph: "KAN" },
    { k: ["start", "end"], l: "기간", t: "period" },
    { k: "color", l: "색상", t: "select", opts: PROJ_COLORS.map((c, i) => [c, ["파랑", "빨강", "초록", "주황", "보라", "청록", "자주", "회색"][i]]), v: PROJ_COLORS[S.projects.length % PROJ_COLORS.length] },
    ...(id ? [{ k: "archived", l: "보관 (종료된 프로젝트)", t: "check" }] : []),
    { k: "_py", l: "차년도 기간", t: "raw", full: true, html: `<div id="pyList">${pyRows}</div>`,
      btn: `<span class="raw-btns"><button class="btn sm ghost" onclick="pyAdd()">＋ 추가</button><button class="btn sm ghost" onclick="pyAuto()">기간으로 채우기</button></span>` },
    { k: "memo", l: "메모", t: "textarea", side: true },
    { k: "_ln", l: "시스템 접속", t: "raw", side: true, html: `<div id="lnList">${lnRows}</div>`,
      btn: `<span class="raw-btns"><button class="btn sm ghost" onclick="$('lnList').insertAdjacentHTML('beforeend', lnRow())">＋ 추가</button></span>` },
  ];
  openForm(id ? "프로젝트 정보" : "프로젝트 추가", fields, p, (v) => {
    const ys = [...document.querySelectorAll("#pyList .py-row")].map((r) => ({ start: r.querySelector(".py-s").value, end: r.querySelector(".py-e").value })).filter((y) => y.start && y.end);
    if (ys.some((y) => y.start > y.end)) { toast("차년도 시작일이 종료일보다 늦어"); return false; }
    v.years = ys.sort((a, b) => a.start.localeCompare(b.start));
    v.links = [...document.querySelectorAll("#lnList .ln-row")].map((r) => ({ name: r.querySelector(".ln-n").value.trim(), url: r.querySelector(".ln-u").value.trim(), user: r.querySelector(".ln-id").value.trim(), pass: r.querySelector(".ln-pw").value, memo: r.querySelector(".ln-m").value.trim() })).filter((l) => l.url || l.user || l.name);
    const keyChanged = id && (p.idPrefix || "") !== (v.idPrefix || "");
    if (id) Object.assign(p, v);
    if (keyChanged) { wbsAutoIds(id); const nk = wbsIdPrefix(id); [...S.tasks, ...S.handoffs].filter((x) => x.projectId === id && /-T\d+$/.test(x.code || "")).forEach((x) => (x.code = x.code.replace(/^.*-T(\d+)$/, `${nk}-T$1`))); }
    else if (!id) {
      const np = Object.assign({ id: uid("p"), color: PROJ_COLORS[S.projects.length % PROJ_COLORS.length] }, v);
      S.projects.push(np); S.ui.pid = np.id;
    }
    commit();
  }, id ? [{ l: "삭제", cls: "danger left", fn: () => {
    if (!confirm(`「${p.name}」와 관련 데이터(업무·일정·산출물·전달·화면·WBS·메모)를 모두 삭제할까? 되돌릴 수 없어. (보관 처리를 추천)`)) return;
    ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs", "notes"].forEach((k) => (S[k] = S[k].filter((x) => x.projectId !== id)));
    S.projects = S.projects.filter((x) => x.id !== id); commit(); closeModal();
  } }] : []);
}
// 주관기관 아님: 미착수 산출물 → 해당없음, 날짜·진척 없는 WBS 템플릿 → 삭제 (작업한 흔적이 있는 건 그대로)
function applyNotLead(pid) {
  let nd = 0, nw = 0;
  S.docs.filter((d) => d.projectId === pid && d.status === "미착수" && d.phase !== "P6" && !d.path && !(d.history || []).length).forEach((d) => { d.status = "해당없음"; nd++; });
  const keep = S.wbs.filter((w) => !(w.projectId === pid && w.phase !== "P6" && !w.start && !w.end && !Number(w.progress) && !w.owner));
  nw = S.wbs.length - keep.length; S.wbs = keep;
  toast(`산출물 ${nd}개 해당없음 · WBS ${nw}개 정리`);
}
// 기본 개념 글: [제목] 줄은 소제목, "- " 줄은 항목, 들여쓴 "·" 줄은 하위 항목으로
function conceptHtml(t) {
  return String(t).split(/\r?\n/).map((l) => {
    const x = l.trim();
    if (!x) return `<div class="cc-gap"></div>`;
    const m = x.match(/^\[(.+?)\]\s*(.*)$/);
    if (m) return `<div class="cc-h">${esc(m[1])}${m[2] ? ` <span class="muted small">${esc(m[2])}</span>` : ""}</div>`;
    if (/^[-•]\s*/.test(x)) return `<div class="cc-li">${esc(x.replace(/^[-•]\s*/, ""))}</div>`;
    if (/^[·*]\s*/.test(x) || /^\s{2,}/.test(l)) return `<div class="cc-sub">${esc(x.replace(/^[·*]\s*/, ""))}</div>`;
    return `<div class="cc-p">${esc(x)}</div>`;
  }).join("");
}
// 시스템 접속 입력 줄
function lnRow(l = {}) {
  return `<div class="ln-row"><input type="text" class="ln-n" placeholder="이름" value="${esc(l.name || "")}"><input type="text" class="ln-u" placeholder="주소" value="${esc(l.url || "")}"><button class="ico-btn del" onclick="this.parentNode.remove()" title="삭제">${ICO_DEL}</button><input type="text" class="ln-id" placeholder="아이디" value="${esc(l.user || "")}"><input type="text" class="ln-pw" placeholder="비밀번호" value="${esc(l.pass || "")}"><input class="ln-m" type="hidden" value="${esc(l.memo || "")}"></div>`;
}
// 차년도 기간 입력 줄
function pyRow(st = "", en = "") {
  return `<div class="py-row"><span class="py-n"></span><input type="date" class="py-s" value="${st}"><span class="muted">~</span><input type="date" class="py-e" value="${en}"><button class="ico-btn del" onclick="this.parentNode.remove();pyRenum()" title="삭제">${ICO_DEL}</button></div>`;
}
function pyRenum() { document.querySelectorAll("#pyList .py-n").forEach((el, i) => (el.textContent = `${i + 1}차년도`)); }
function pyAdd() {
  const last = [...document.querySelectorAll("#pyList .py-e")].map((e) => e.value).filter(Boolean).pop();
  const st = last ? addDays(last, 1) : document.querySelector('#fForm [data-k="start"]')?.value || "";
  const en = st ? fmtD(new Date(parseD(st).getFullYear(), 11, 31)) : "";
  $("pyList").insertAdjacentHTML("beforeend", pyRow(st, en)); pyRenum();
}
// 사업 시작~종료를 달력 연도로 나눔 (1차: 시작일~12/31, 마지막: 1/1~종료일)
function pyAuto() {
  const st = document.querySelector('#fForm [data-k="start"]')?.value, en = document.querySelector('#fForm [data-k="end"]')?.value;
  if (!st || !en || st > en) { toast("시작일·종료일을 먼저 넣어줘"); return; }
  let h = "";
  for (let y = parseD(st).getFullYear(); y <= parseD(en).getFullYear(); y++) {
    const a = `${y}-01-01` < st ? st : `${y}-01-01`, b = `${y}-12-31` > en ? en : `${y}-12-31`;
    h += pyRow(a, b);
  }
  $("pyList").innerHTML = h; pyRenum();
}
function dataInfo() {
  const kb = Math.round(JSON.stringify(S).length / 1024);
  const n = S.tasks.length + S.handoffs.length + S.docs.length + S.datas.length + S.tcs.length + S.reqs.length + S.risks.length + S.screens.length + S.wbs.length + S.notes.length + S.events.length;
  return `<div class="note-box" style="margin-top:14px">데이터 ${n.toLocaleString()}건 · 약 ${kb.toLocaleString()}KB (브라우저 저장 한도는 보통 5MB)
    · 마지막 파일 저장 ${S.fileSavedAt ? S.fileSavedAt.slice(0, 16).replace("T", " ") : "없음"}</div>`;
}
function openSettings() { if (window.__reactModals?.openSettings) return window.__reactModals.openSettings(...arguments);
  openForm("설정", [
    { k: "me", l: "내 이름 (메일 문구에 사용)", t: "text", ph: "예: 홍길동 매니저" },
    { k: "sign", l: "메일 서명", t: "textarea", full: true, ph: "홍길동 | PMO\n010-0000-0000" },
    { k: "approvalDays", l: "산출물 승인 회신 기준 (영업일)", t: "number" },
    { k: "quietDays", l: "진행 공유 없음 기준 (영업일)", t: "number" },
    { k: "verifyDays", l: "테스트 대기 알림 (개발 완료 후 일)", t: "number" },
    { k: "reportWeek", l: "주간보고 기간", t: "select", opts: [["rolling", "오늘 기준 최근 7일"], ["mon", "월요일~일요일 (이번 주)"]] },
    { k: "saveDir", l: "저장 폴더", t: "text", full: true },
    { k: "fontScale", l: "글자 크기", t: "select", opts: [["1", "보통"], ["1.1", "크게"], ["1.2", "아주 크게"]] },
    { k: "theme", l: "화면 테마", t: "select", opts: [["light", "화이트"], ["dark", "다크"]] },
    { k: "flowText", l: "업무 흐름 단계 (협의·기획·개발·완료는 고정, 사이에 추가)", t: "text", full: true, v: flowSteps().join(" > ") },
    { k: "extraHolidays", l: "추가 휴일 (회사 휴무·임시공휴일)", t: "textarea", full: true, ph: "2026-12-31 종무식\n2027-01-02 회사 휴무", hint: "줄마다 날짜와 이름. 공휴일·대체공휴일(2023~2027)은 이미 들어 있어. 영업일 계산·캘린더·타임라인에 반영" },
    { k: "desktopNotify", l: "바탕화면 알림", t: "select", opts: [["off", "끄기"], ["on", "켜기 — 노티 미수신·기한 지남을 윈도우 알림으로"]] },
  ], S.settings, (v) => {
    ["ackDays", "approvalDays", "quietDays", "verifyDays"].forEach((k) => (v[k] = Number(v[k]) || emptyState().settings[k]));
    if (v.flowText !== undefined) {
      const st = String(v.flowText).split(/[>,·\s]+/).map((x) => x.trim()).filter(Boolean);
      if (st.filter((x) => FLOW_FIXED.includes(x)).join() !== FLOW_FIXED.join() || st[0] !== "협의" || st[st.length - 1] !== "완료" || new Set(st).size !== st.length) { toast("협의 > 기획 > 개발 > 완료 순서는 그대로 두고 사이에만 넣어줘"); return false; }
      v.flowSteps = st; delete v.flowText;
    }
    if (v.saveDir !== undefined) v.saveDir = String(v.saveDir).trim().replace(/^"|"$/g, "").replace(/\\+$/, "");
    const turnOn = v.desktopNotify === "on" && S.settings.desktopNotify !== "on";
    Object.assign(S.settings, v); commit();
    if (turnOn) enableNotify();
  },
  [{ l: "사용 안내", cls: "left", fn: () => { closeModal(); openHelp(); } },
   { l: "불러오기", cls: "left", fn: () => { closeModal(); $("importFile").click(); } },
   { l: "JSON 내보내기", cls: "left", fn: () => download(fileName("json", projShortNames(), "업무관리 데이터"), JSON.stringify(S, null, 1), "application/json") },
   { l: "오프라인 HTML 내보내기", cls: "left", fn: () => window.__exportOffline?.() }], dataInfo());
}
function openHelp() { if (window.__reactModals?.openHelp) return window.__reactModals.openHelp(...arguments);
  const row = (k, v) => `<div class="mrow"><span class="nm"><b>${k}</b></span><span class="small muted" style="text-align:right">${v}</span></div>`;
  openModal("사용 안내", `
    <div class="sec-t">하루 흐름</div>
    ${row("아침", "대시보드 '오늘 할 일' → 지난 것부터 처리")}
    ${row("기획 넘길 때", "보드 '기획중' 카드 → 다음 → / 개발 전달 등록 (메일 작성 버튼)")}
    ${row("회의 끝나고", "메모·회의록 작성 → 액션 → 업무 만들기")}
    ${row("화면 고칠 때", "화면 목록 '개정' → 변경분 전달")}
    ${row("주말 전", "상단 주간보고 → 복사")}
    <div class="sec-t">단축키</div>
    ${row("Ctrl+K", "통합 검색")}
    ${row("Esc", "창 닫기")}
    <div class="sec-t">데이터</div>
    ${row("자동 저장", "고치면 바로 서버에 저장 (다른 창에도 반영)")}
    <div class="sec-t">경고가 뜨는 경우</div>
    <div class="small muted">개발 기한 지남 · 테스트 대기 · 승인 회신 없음(${S.settings.approvalDays}일) · 데이터 미수신 · 결함 미전달 · 재테스트 필요 · 화면 미반영 요구사항 · 마감 지남. 기준일은 설정에서 바꿀 수 있어.</div>`,
    [{ l: "닫기", cls: "primary", fn: closeModal }]);
}
function toggleTheme() { S.settings.theme = S.settings.theme === "dark" ? "light" : "dark"; persist(); render(); }
// 주간보고: 금주 실적 → 이슈 → 차주 계획 (개조식). wk=0 이번 주, -1 지난 주
// 한 주의 기준 (설정 > 주간보고 기간): 최근 7일, 또는 시작 요일을 정한 7일 (월~일, 수~화 …)
const WEEK_START = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 };
const REPORT_WEEKS = [["rolling", "오늘 기준 최근 7일"], ...Object.entries(WEEK_START).map(([k, d]) => [k, `${"일월화수목금토"[d]}요일 ~ ${"일월화수목금토"[(d + 6) % 7]}요일`])];
// 날짜 t가 든 주의 마지막 날 (최근 7일 기준이면 t 그대로)
function reportWeekEnd(t) { const s = WEEK_START[S.settings.reportWeek]; return s == null ? t : addDays(t, ((s + 6) % 7 - parseD(t).getDay() + 7) % 7); }
function buildReport(pids, wk) {
  // 기간: 최근 7일(기본) 또는 월~일. 차주 계획은 오늘(지난 주 보고면 그 주 끝) 다음 날부터 다음 주 끝까지
  let t = addDays(today(), 7 * wk);
  t = reportWeekEnd(t);
  const ws = addDays(t, -6), nx = addDays(t, 7), pFrom = t > today() ? today() : t;
  const inW = (d) => d && d.slice(0, 10) >= ws && d.slice(0, 10) <= t;
  const inN = (d) => d && d > t && d <= nx;
  const body = pids.map((pid) => {
    const p = proj(pid), ds = docStats(pid), ph = currentPhase(pid), L = [];
    const tasks = S.tasks.filter((x) => x.projectId === pid), hos = S.handoffs.filter((h) => h.projectId === pid);
    const datas = S.datas.filter((x) => x.projectId === pid), tcs = tcStats(pid);
    L.push(`■ ${p.name}${ph ? ` (현재 ${ph} ${phase(ph).name})` : ""}`);
    // 1. 금주 실적
    L.push(`1. 금주 실적`);
    const tDone = tasks.filter((x) => x.status === "완료" && inW(x.completedAt || x.updatedAt));
    const tOpen = tasks.filter(isOpenTask);
    L.push(`  - 업무: 완료 ${tDone.length}건 · 현재 진행 ${tOpen.length}건`);
    tDone.forEach((x) => L.push(`    · 완료: ${x.title}`));
    // 이번 주 진행 기록이 있는 업무를 먼저, 최근 기록 한 줄과 함께
    const wkLog = (x) => (x.log || []).filter((e) => e.type === "comment" && inW(e.at)).sort((a, b) => (a.at + (a.ts || "")).localeCompare(b.at + (b.ts || "")));
    const logged = tasks.filter((x) => wkLog(x).length);
    logged.forEach((x) => { const lg = wkLog(x), e = lg[lg.length - 1]; L.push(`    · 진행: ${x.title} — ${shortD(e.at)} ${e.text.split("\n")[0].slice(0, 60)}${lg.length > 1 ? ` (이번 주 기록 ${lg.length}건)` : ""}`); });
    tOpen.filter((x) => !logged.includes(x) && (x.priority === "high" || (x.due && x.due <= nx))).slice(0, Math.max(0, 6 - logged.length)).forEach((x) => L.push(`    · 진행: ${x.title}${x.due ? ` (마감 ${shortD(x.due)})` : ""}${x.owner ? ` / ${x.owner}` : ""}`));
    S.recurring.filter((r) => r.projectId === pid && (r.history || []).some(inW)).forEach((r) => L.push(`    · 정기: ${r.title} 완료`));
    const apprW = S.docs.filter((d) => d.projectId === pid && inW(d.approvedAt)), reqW = S.docs.filter((d) => d.projectId === pid && inW(d.requestedAt));
    L.push(`  - 산출물(현재): 승인 ${ds.ok}/${ds.total}${apprW.length ? ` (금주 승인 ${apprW.length})` : ""} · 검토요청 ${ds.req} · 작성중 ${ds.wip}`);
    apprW.forEach((d) => L.push(`    · 승인: ${d.name} ${d.version || ""}`));
    reqW.forEach((d) => L.push(`    · 검토요청: ${d.name} ${d.version || ""}`));
    const sentW = hos.filter((h) => inW(h.sentAt)), doneW = hos.filter((h) => h.events.some((e) => e.type === "done" && inW(e.at))), verW = hos.filter((h) => h.events.some((e) => e.type === "verified" && inW(e.at)));
    L.push(`  - 개발: 넘김 ${sentW.length} · 개발 완료 ${doneW.length} · 테스트 완료 ${verW.length} · 현재 진행 중 ${hos.filter(isOpenHO).length}`);
    sentW.forEach((h) => L.push(`    · 전달: [${h.code}] ${h.title}${h.to ? " → " + h.to : ""}`));
    if (datas.length) {
      const logW = datas.filter((x) => x.log.some((e) => inW(e.at)));
      L.push(`  - 데이터 협의: 수신 완료 ${datas.filter((x) => x.status === "수신 완료").length}/${datas.length} · 협의 중 ${datas.filter((x) => x.status === "협의 중").length}`);
      logW.forEach((x) => { const e = [...x.log].filter((l) => inW(l.at)).pop(); L.push(`    · ${x.org || "기관"} ${x.name}: ${e.type} — ${(e.text || "").split("\n")[0].slice(0, 50)}`); });
    }
    if (tcs.total) L.push(`  - 테스트: ${tcs.total}건 중 수행 ${tcs.total - tcs.todo} · Pass ${tcs.pass} · Fail ${tcs.fail} · Block ${tcs.block}`);
    // 2. 이슈
    const al = computeAlerts(pid).filter((a) => a.ref[0] !== "risk");
    const rk = S.risks.filter((r) => r.projectId === pid && r.status !== "완료" && (r.type === "리스크" || r.type === "이슈")).sort((a, b) => riskScore(b) - riskScore(a));
    const decW = S.risks.filter((r) => r.projectId === pid && r.type === "결정" && inW(r.raisedAt));
    L.push(`2. 이슈 / 리스크: 대장 ${rk.length}건 · 확인 필요 ${al.length}건`);
    rk.slice(0, 8).forEach((r) => L.push(`  - [중요도 ${r.level || "중"}] ${r.title}${r.plan ? " → " + r.plan.split("\n")[0].slice(0, 50) : ""}${r.owner ? " / " + r.owner : ""}${r.due ? " (~" + shortD(r.due) + ")" : ""}`));
    decW.forEach((r) => L.push(`  - [결정] ${r.title}`));
    al.slice(0, 8).forEach((a) => L.push(`  - [${a.kind}] ${a.title} — ${a.desc}`));
    // 3. 차주 계획
    L.push(`3. 차주 계획 (${shortD(addDays(t, 1))} ~ ${shortD(nx)})${pFrom < t ? ` · 이번 주 남은 일정 ${shortD(addDays(pFrom, 1))}~ 포함` : ""}`);
    const plan = calUniq(calItems(addDays(pFrom, 1), nx, pid, { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 1 }).filter((i) => !i.done));
    const wbsRun = S.wbs.filter((w) => w.projectId === pid && wbsLeafProg(w).progress < 100 && w.start && w.end && w.start <= nx && w.end > t);
    if (!plan.length && !wbsRun.length) L.push(`  - (일정이 등록된 항목 없음 — 타임라인에서 날짜를 채워줘)`);
    plan.forEach((i) => L.push(`  - ${i.date <= t ? "(이번 주) " : ""}${shortD(i.date)} ${CAL_TAG[i.kind] ? "[" + CAL_TAG[i.kind] + "] " : "[" + (i.sub || "일정") + "] "}${i.title}`));
    wbsRun.filter((w) => !plan.some((i) => i.kind === "wbs" && i.title.endsWith(w.title))).forEach((w) => L.push(`  - [WBS 진행] ${w.title} ${wbsLeafProg(w).progress}% (~${shortD(w.end)})`));
    return L.join("\n");
  }).join("\n\n");
  return `주간 보고 (${ws} ~ ${t})${S.settings.me ? " · " + S.settings.me : ""}\n\n` + body;
}
// 주간보고 텍스트를 보고서 모양으로 인쇄 (브라우저 인쇄 창에서 PDF로 저장 가능)
function printReport(text) {
  const lines = text.split("\n");
  const body = lines.map((l) => {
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
    <style>body{font-family:"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif;color:#172b4d;margin:28px 36px;font-size:13px;line-height:1.6}
    h1{font-size:19px;border-bottom:2px solid #0c66e4;padding-bottom:6px;margin:0 0 14px}h2{font-size:15px;margin:18px 0 6px;color:#0c66e4}
    h3{font-size:13.5px;margin:10px 0 4px}.l2{padding-left:14px;position:relative}.l2:before{content:"-";position:absolute;left:4px}
    .l3{padding-left:30px;color:#44546f}@page{margin:16mm}</style></head><body>${body}
    <div style="margin-top:24px;font-size:11px;color:#626f86">Planner Desk · ${new Date().toLocaleString("ko-KR")}</div></body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
}
function openReport(wk = 0) { if (window.__reactModals?.openReport) return window.__reactModals.openReport(...arguments);
  const pids = S.ui.pid === "all" ? activeProjects().map((p) => p.id) : [S.ui.pid];
  const txt = buildReport(pids, wk);
  openModal("주간보고 초안", `<div class="seg" style="margin-bottom:10px">${[[0, "이번 주"], [-1, "지난 주"]].map(([k, l]) => `<button class="${k === wk ? "on" : ""}" onclick="openReport(${k})">${l}</button>`).join("")}</div>
    <div class="small muted" style="margin-bottom:6px">${S.ui.pid === "all" ? "전체 프로젝트" : esc(projName(S.ui.pid))} 기준 · 금주 실적 → 이슈 → 차주 계획. 고쳐서 복사하면 돼.</div>
    <textarea id="rep" class="mono" style="min-height:420px">${esc(txt)}</textarea>`, [
    { l: "인쇄·PDF", cls: "left", fn: () => printReport($("rep").value) },
    { l: ".txt 저장", cls: "left", fn: () => download(fileName("txt", "주간보고"), $("rep").value, "text/plain") },
    { l: "복사", cls: "primary", fn: () => copyText($("rep").value) },
  ], true);
}

// ───────────── modal / form ─────────────
// 상세 보기 창: 왼쪽 내용·진행 기록, 오른쪽 메모 (바로 고치면 저장)
function memoSplit(body, col, x, label) {
  return `<div class="form-split"><div class="fs-main">${body}</div><div class="fs-side"><div><label>${esc(label)}</label><textarea placeholder="메모" onchange="setMemo('${col}','${x.id}',this.value)">${esc(x.memo || "")}</textarea></div></div></div>`;
}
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
  if (window._modalSnap != null && modalSnap() !== window._modalSnap && !confirm("작성 중인 내용이 있어. 저장하지 않고 닫을까?")) return;
  closeModal();
}
function closeModal() { window.__closeReactModal?.(); quickOpen = false; closeModalInner(); const b = window._modalBack; window._modalBack = null; if (b) setTimeout(b, 0); }
function closeModalInner() { $("modalBg").classList.remove("open"); }
// 업무 창 오른쪽 기록 칸 접기/펴기 (기억)
function toggleLogPane() {
  S.ui.logFold = S.ui.logFold ? 0 : 1; persistUI();
  $("fForm")?.classList.toggle("folded", !!S.ui.logFold);
  const b = document.querySelector(".log-h .btn:not(.primary)"); if (b) b.textContent = S.ui.logFold ? "기록 펴기" : "기록 접기";
}
function openForm(title, fields, obj, onSave, extraBtns = [], extraHtml = "", extraPos = "below") {
  // side: true 인 칸(메모 등)은 오른쪽 세로 칸으로 따로 빼서 진행 기록 높이까지 길게 보여준다
  const cell = (f) => {
    const v = obj[f.k] !== undefined && obj[f.k] !== null && obj[f.k] !== "" ? obj[f.k] : f.v ?? "";
    let input;
    if (f.t === "textarea") input = `<textarea data-k="${f.k}" placeholder="${esc(f.ph || "")}">${esc(v)}</textarea>`;
    else if (f.t === "select") input = `<select data-k="${f.k}">${f.opts.map((o) => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}" ${String(ov) === String(v) ? "selected" : ""}>${esc(ol)}</option>`; }).join("")}</select>`;
    else if (f.t === "multi") input = f.opts.length ? `<select multiple data-k="${f.k}" data-multi="1">${f.opts.map(([ov, ol]) => `<option value="${ov}" ${(v || []).includes(ov) ? "selected" : ""}>${esc(ol)}</option>`).join("")}</select>` : `<div class="muted small">(등록된 항목 없음)</div>`;
    else if (f.t === "ro") input = `<input type="text" value="${esc(v)}" disabled class="mono">`;
    else if (f.t === "html") input = `<div class="ro-box">${f.html || '<span class="muted">-</span>'}</div>`;
    else if (f.t === "raw") return `<div class="${f.full ? "full" : ""}"><label class="raw-l">${esc(f.l)}${f.btn || ""}</label>${f.html}</div>`;
    else if (f.t === "period") return `<div class="full"><label>${esc(f.l)}</label><div class="date-pair"><input type="date" data-k="${f.k[0]}" value="${esc(obj[f.k[0]] || "")}" max="${esc(obj[f.k[1]] || "")}" onchange="this.parentNode.querySelectorAll('input')[1].min=this.value"><span class="muted">~</span><input type="date" data-k="${f.k[1]}" value="${esc(obj[f.k[1]] || "")}" min="${esc(obj[f.k[0]] || "")}" onchange="this.parentNode.querySelector('input').max=this.value"></div></div>`;
    else if (f.t === "sec") return `<div class="full form-sec">${esc(f.l)}</div>`;
    else if (f.t === "check") return `<div class="full"><label class="check"><input type="checkbox" data-k="${f.k}" data-check="1" ${v ? "checked" : ""}> ${esc(f.l)}</label></div>`;
    else input = `<input type="${f.t}" data-k="${f.k}" value="${esc(v)}" placeholder="${esc(f.ph || "")}"${f.list ? ` list="dl_${f.k}"` : ""}>${f.list ? `<datalist id="dl_${f.k}">${f.list.map((o) => `<option value="${esc(o)}">`).join("")}</datalist>` : ""}`;
    return `<div class="${f.full ? "full" : ""}"${f.show ? ` data-show-k="${f.show[0]}" data-show-v="${f.show[1]}"${f.show[2] ? ` data-show-k2="${f.show[2]}" data-show-v2="${f.show[3]}"` : ""}` : ""}><label>${esc(f.l)}${f.req ? ' <span class="req">*</span>' : ""}</label>${input}${f.hint ? `<div class="hint">${esc(f.hint)}</div>` : ""}</div>`;
  };
  const side = fields.filter((f) => f.side);
  const body = extraPos === "side"
    ? `<div class="form-split log-split three ${S.ui.logFold ? "folded" : ""}" id="fForm"><div class="fs-main"><div class="form">${fields.filter((f) => !f.side).map(cell).join("")}</div>${extraHtml.main ? `<div class="log-in">${extraHtml.main}</div>` : ""}</div><div class="fs-mid">${side.map((f) => cell(Object.assign({}, f, { full: true }))).join("")}</div><div class="fs-side log-side">${extraHtml.side || ""}</div></div>`
    : side.length
    ? `<div class="form-split" id="fForm"><div class="fs-main"><div class="form">${fields.filter((f) => !f.side).map(cell).join("")}</div></div><div class="fs-side">${side.map(cell).join("")}</div></div>${extraHtml ? `<div class="form-below">${extraHtml}</div>` : ""}`
    : `<div class="form" id="fForm">${fields.map(cell).join("")}</div>` + extraHtml;
  openModal(title, body, [...extraBtns, { l: "취소", fn: closeModal }, { l: "저장", cls: "primary", fn: () => {
    const v = {};
    fields.filter((f) => f.t === "multi").forEach((f) => (v[f.k] = []));
    document.querySelectorAll("#fForm [data-k]").forEach((el) => {
      v[el.dataset.k] = el.dataset.multi ? [...el.selectedOptions].map((o) => o.value) : el.dataset.check ? el.checked : el.value.trim();
    });
    const miss = fields.find((f) => f.req && !v[f.k]);
    if (miss) { toast(`${miss.l} 입력 필요`); return; }
    if (v.start && ((v.end && v.start > v.end) || (v.due && v.start > v.due))) { toast("시작일이 종료일보다 늦을 수 없어"); return; }
    if (onSave(v) !== false) { if ($("modalTitle").textContent === title) closeModal(); }
  } }], fields.length > 9 || side.length > 0);
  setTimeout(() => document.querySelector("#fForm [data-k]")?.focus(), 30);
  // 조건 칸: 기준 칸(예: 구분) 값이 맞을 때만 보임
  // 조건은 두 개까지 (예: 구분 = 정기 업무 이고 주기 = 매월)
  const conds = [...document.querySelectorAll("#fForm [data-show-k]")];
  const test = (k, want) => { const src = document.querySelector(`#fForm [data-k="${k}"]`); if (!src) return true; return want.startsWith("!") ? src.value !== want.slice(1) : src.value === want; };
  const syncAll = () => conds.forEach((c) => { const ok = test(c.dataset.showK, c.dataset.showV) && (!c.dataset.showK2 || test(c.dataset.showK2, c.dataset.showV2)); c.style.display = ok ? "" : "none"; });
  [...new Set(conds.flatMap((c) => [c.dataset.showK, c.dataset.showK2]).filter(Boolean))].forEach((k) => document.querySelector(`#fForm [data-k="${k}"]`)?.addEventListener("change", syncAll));
  syncAll();
  if ($("pyList")) pyRenum();
}

// ───────────── demo seed ─────────────
function seedDemo() {
  const t = today();
  const p = { id: uid("p"), name: "샘플 · 고객포털 고도화", client: "샘플 고객사", pm: "", devLead: "개발사 A", start: addDays(t, -45), end: addDays(t, 75), memo: "둘러보기용 샘플 — 프로젝트 정보에서 삭제 가능", archived: false };
  S.projects.push(p); applyTemplate(p);
  const D = (name) => S.docs.find((d) => d.projectId === p.id && d.name === name);
  const setD = (name, o) => Object.assign(D(name), o);
  setD("착수보고서", { status: "완료", version: "v1.0", approvedAt: addDays(t, -40), requestedAt: addDays(t, -43), approver: "고객 PM" });
  setD("프로젝트 수행 계획서(WBS)", { status: "완료", version: "v1.0", approvedAt: addDays(t, -38), requestedAt: addDays(t, -41), approver: "고객 PM" });
  setD("As-Is 프로세스 분석서", { status: "완료", version: "v1.0", approvedAt: addDays(t, -25), requestedAt: addDays(t, -28), approver: "고객 PM" });
  setD("요구사항 정의서", { status: "완료", version: "v1.1", approvedAt: addDays(t, -20), requestedAt: addDays(t, -23), approver: "고객 PM" });
  setD("URS", { status: "해당없음" });
  setD("To-Be 프로세스 정의서", { status: "검토중", version: "v0.9", requestedAt: addDays(t, -7), approver: "고객 PM", plan: addDays(t, -3) });
  setD("화면설계서", { status: "작성중", version: "v0.6", plan: addDays(t, 10), owner: "기획" });
  setD("프로토타이핑", { status: "작성중", version: "v0.3", plan: addDays(t, -2) });
  const wb = (title) => S.wbs.find((w) => w.projectId === p.id && w.title === title);
  const ph = [["프로젝트 계획수립", -45, -38, 100], ["현행 프로세스 분석", -37, -25, 100], ["현행 시스템 분석", -37, -25, 100], ["개발 요구 사항 수집", -30, -20, 100],
    ["아키텍처 설계", -19, 0, 80], ["To-Be 이미지 설계", -19, 5, 60], ["Fit-Gap 분석", -15, -3, 70], ["개발 설계서 작성", -10, 14, 30],
    ["개발 환경 구축", -5, 5, 40], ["어플리케이션 개발", 0, 45, 5], ["테스트 데이터 수집", 20, 40, 0], ["단위 테스트", 30, 50, 0],
    ["운영환경 구축", 45, 55, 0], ["통합 테스트", 50, 62, 0], ["FDS 작성", 55, 65, 0], ["시스템 교육 실시", 63, 68, 0], ["프로젝트 완료 보고", 70, 74, 0], ["인수인계", 70, 75, 0]];
  ph.forEach(([n, a, b, pr]) => { const w = wb(n); if (w) Object.assign(w, { start: addDays(t, a), end: addDays(t, b), progress: pr }); });
  const sc = [["SCR-CMN-001", "로그인", "공통 > 로그인", "확정"], ["SCR-MBR-001", "회원가입 약관동의", "회원 > 가입", "확정"], ["SCR-MBR-002", "회원정보 입력", "회원 > 가입", "검토중"], ["SCR-MYP-001", "마이페이지 메인", "마이페이지", "작성중"], ["SCR-ORD-001", "주문 내역", "마이페이지 > 주문", "작성중"]];
  sc.forEach(([code, name, menu, status]) => S.screens.push({ id: uid("s"), projectId: p.id, code, name, menu, status, version: status === "확정" ? "v1.0" : "v0.5", owner: "기획", dev: "" }));
  const scr = (c) => S.screens.find((s) => s.code === c);
  const mk = (o, evs) => {
    const h = Object.assign({ id: uid("h"), code: nextHOCode(p.id), projectId: p.id, status: "sent", events: [], docIds: [], screenIds: [], cc: "", link: "", memo: "", priority: "mid" }, o);
    evs.forEach(([type, d, text]) => pushEvent(h, { type, at: addDays(t, d), text }));
    h.screenIds.forEach((sid) => { const s = S.screens.find((z) => z.id === sid); if (s) s.hoId = h.id; });
    S.handoffs.push(h);
  };
  mk({ title: "로그인 화면 설계 개발 전달", to: "김개발 선임", toEmail: "dev.kim@example.com", sentAt: addDays(t, -20), dueDate: addDays(t, -6), screenIds: [scr("SCR-CMN-001").id] },
    [["sent", -20, "화면설계서 v1.0 p.3~6"], ["ack", -19, "메일로 접수 확인"], ["done", -7, "개발계 반영 완료 노티"], ["verified", -5, "기획 검수 OK"]]);
  mk({ title: "회원가입 약관동의 화면 개발 전달", to: "이개발 책임", toEmail: "dev.lee@example.com", sentAt: addDays(t, -14), dueDate: addDays(t, -2), screenIds: [scr("SCR-MBR-001").id] },
    [["sent", -14, "약관 3종 문구 포함"], ["ack", -13, "접수, 10일 소요 예상"], ["progress", -9, "API 연동 중"]]);
  mk({ title: "회원정보 입력 화면 개발 전달", to: "이개발 책임", toEmail: "dev.lee@example.com", sentAt: addDays(t, -6), dueDate: addDays(t, 8), screenIds: [scr("SCR-MBR-002").id], memo: "필수/선택 항목 정의 확인 필요" },
    [["sent", -6, ""]]);
  mk({ title: "요구사항 정의서 v1.1 공유 (개발 범위 확인)", to: "개발사 A PL", sentAt: addDays(t, -18), dueDate: addDays(t, -12), docIds: [D("요구사항 정의서").id] },
    [["sent", -18, ""], ["ack", -17, ""], ["question", -16, "REQ-012 범위 문의"], ["answer", -15, "회의로 답변"], ["done", -3, "개발 범위 확정 회신"]]);
  S.notes.push({ id: uid("n"), projectId: p.id, title: "샘플 · 화면설계 리뷰 회의", date: addDays(t, -2), content: "참석: 고객 PM, 개발 PL, 기획\n\n[결정]\n- 회원가입 2단계 → 1단계 통합 검토\n\n[액션]\n- 기획: 회원정보 입력 화면 v0.6 수정 (~금)\n- 개발: 본인인증 모듈 일정 회신", updatedAt: new Date().toISOString() });
  S.ui.pid = p.id;
}

// ───────────── boot ─────────────
document.addEventListener("mousedown", (e) => { if (!e.target.closest(".gsearch")) $("gres").classList.remove("open"); });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && (e.code === "KeyS" || e.key.toLowerCase() === "s")) { e.preventDefault(); saveFile(false); }
  if ((e.ctrlKey || e.metaKey) && (e.code === "KeyK" || e.key.toLowerCase() === "k")) { e.preventDefault(); $("gq").focus(); $("gq").select(); }
  if (e.key === "Escape" && $("modalBg").classList.contains("open")) tryCloseModal();
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && $("modalBg").classList.contains("open")) {
    const btn = [...document.querySelectorAll("#modalFoot button")].find((b) => b.classList.contains("primary"));
    if (btn) { e.preventDefault(); btn.click(); }
  }
  const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "");
  if (!inField && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const open = $("modalBg").classList.contains("open") || !!window.__reactModalOpen;
    if (!open && (e.code === "KeyC" || e.key.toLowerCase() === "c" || e.key === "ㅊ")) { e.preventDefault(); quickCreate(); return; }
    if (open && quickOpen && $("modalTitle").textContent === "만들기" && /^[1-8]$/.test(e.key)) { e.preventDefault(); closeModal(); QUICK[Number(e.key) - 1][3](); return; }
  }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.code === "KeyZ" || e.key.toLowerCase() === "z") && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || "")) { e.preventDefault(); undo(); }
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

// 서버 주소(localhost)로 앱만 열었을 때: 같은 폴더의 업무 데이터 파일을 자동으로 읽어온다 (샘플 대신 실제 데이터)
// 브라우저 데이터가 샘플뿐이거나 파일 쪽이 더 최근이면 파일 데이터로, 브라우저에서 더 최근에 고쳤으면 그대로 둔다
const DATA_FILES = ["planner-desk_울산인천.html"];
function autoLoadDataFile() {}

// 키가 바뀐 프로젝트는 WBS ID와 연결 번호를 새 키로 다시 매김
function reidPending() { const ps = S.projects.filter((p) => p._reid); if (!ps.length) return; ps.forEach((p) => { delete p._reid; wbsAutoIds(p.id); }); persist(); render(); }
     // 배치된 기능의 단위테스트, 업무 번호·개발 전달 번호 (예전 데이터)


// ── 웹판 연결 ──
S = desk.S;
// 데이터를 받은 뒤 한 번: 오프라인판 부팅 때 하던 정리
function boot() { if (syncEvents()) persist(); syncFuncTCs(); syncCodes(); syncScreens(); reidPending(); lastTick = { date: today(), n: computeAlerts(null).length }; }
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
  setTopH: { get: () => setTopH },
  EMBEDDED_DATA: { get: () => EMBEDDED_DATA, set: (v) => { EMBEDDED_DATA = v; } },
  PRISTINE: { get: () => PRISTINE },
  EMBED_RE: { get: () => EMBED_RE },
  STORE_KEY: { get: () => STORE_KEY },
  ACT_DOCS: { get: () => ACT_DOCS },
  PHASES: { get: () => PHASES },
  DOC_ST: { get: () => DOC_ST },
  DOC_CLS: { get: () => DOC_CLS },
  DOC_OLD: { get: () => DOC_OLD },
  HO_ST: { get: () => HO_ST },
  HO_CLS: { get: () => HO_CLS },
  EV_TYPES: { get: () => EV_TYPES },
  EV_TO_ST: { get: () => EV_TO_ST },
  RESP_EV: { get: () => RESP_EV },
  MINE_EV: { get: () => MINE_EV },
  SCREEN_ST: { get: () => SCREEN_ST },
  SCREEN_ROW: { get: () => SCREEN_ROW },
  SCREEN_CLS: { get: () => SCREEN_CLS },
  TABS: { get: () => TABS },
  PROJ_COLORS: { get: () => PROJ_COLORS },
  TASK_ST: { get: () => TASK_ST },
  isOpenTask: { get: () => isOpenTask },
  isFutureTask: { get: () => isFutureTask },
  TASK_VIA: { get: () => TASK_VIA },
  taskViaHtml: { get: () => taskViaHtml },
  TASK_CLS: { get: () => TASK_CLS },
  PRI: { get: () => PRI },
  EVENT_TYPES: { get: () => EVENT_TYPES },
  DATA_ST: { get: () => DATA_ST },
  DATA_CLS: { get: () => DATA_CLS },
  DATA_METHOD: { get: () => DATA_METHOD },
  DATA_CYCLE: { get: () => DATA_CYCLE },
  DATA_LOG: { get: () => DATA_LOG },
  REQ_ST: { get: () => REQ_ST },
  RISK_TYPE: { get: () => RISK_TYPE },
  RISK_ST: { get: () => RISK_ST },
  DEV_IMPACT: { get: () => DEV_IMPACT },
  RISK_LV: { get: () => RISK_LV },
  devImpactBadge: { get: () => devImpactBadge },
  LVL: { get: () => LVL },
  LVL_N: { get: () => LVL_N },
  REQ_CLS: { get: () => REQ_CLS },
  REQ_KIND: { get: () => REQ_KIND },
  TC_RES: { get: () => TC_RES },
  TC_CLS: { get: () => TC_CLS },
  TC_TEMPLATES: { get: () => TC_TEMPLATES },
  CAL_KINDS: { get: () => CAL_KINDS },
  calViewKinds: { get: () => calViewKinds },
  CAL_TAG: { get: () => CAL_TAG },
  S: { get: () => S, set: (v) => { S = v; } },
  fileHandle: { get: () => fileHandle, set: (v) => { fileHandle = v; } },
  fileTimer: { get: () => fileTimer, set: (v) => { fileTimer = v; } },
  lastFileSave: { get: () => lastFileSave, set: (v) => { lastFileSave = v; } },
  dirty: { get: () => dirty, set: (v) => { dirty = v; } },
  modalOnClose: { get: () => modalOnClose, set: (v) => { modalOnClose = v; } },
  TYPE_ICON: { get: () => TYPE_ICON },
  typeIcon: { get: () => typeIcon },
  EPIC_COLORS: { get: () => EPIC_COLORS },
  epicTag: { get: () => epicTag },
  epicsOf: { get: () => epicsOf },
  workDone: { get: () => workDone },
  workDoneAt: { get: () => workDoneAt },
  stageIcon: { get: () => stageIcon },
  hoKind: { get: () => hoKind },
  priIcon: { get: () => priIcon },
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
  badge: { get: () => badge },
  phase: { get: () => phase },
  phaseColor: { get: () => phaseColor },
  emptyState: { get: () => emptyState },
  normalize: { get: () => normalize },
  load: { get: () => load },
  lastJson: { get: () => lastJson, set: (v) => { lastJson = v; } },
  undoStack: { get: () => undoStack, set: (v) => { undoStack = v; } },
  lastPushAt: { get: () => lastPushAt, set: (v) => { lastPushAt = v; } },
  lastCount: { get: () => lastCount, set: (v) => { lastCount = v; } },
  suppressUndo: { get: () => suppressUndo, set: (v) => { suppressUndo = v; } },
  snapshot: { get: () => snapshot },
  itemCount: { get: () => itemCount },
  writeLocal: { get: () => writeLocal },
  undo: { get: () => undo },
  syncFuncTCs: { get: () => syncFuncTCs },
  persist: { get: () => persist },
  commit: { get: () => commit },
  buildHtml: { get: () => buildHtml },
  idb: { get: () => idb },
  HANDLE_KEY: { get: () => HANDLE_KEY },
  rememberHandle: { get: () => rememberHandle },
  restoreHandle: { get: () => restoreHandle },
  savedHandle: { get: () => savedHandle, set: (v) => { savedHandle = v; } },
  markFileSaved: { get: () => markFileSaved },
  writeToHandle: { get: () => writeToHandle },
  saveFile: { get: () => saveFile },
  updateSaveInd: { get: () => updateSaveInd },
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
  projTag: { get: () => projTag },
  activeProjects: { get: () => activeProjects },
  inScope: { get: () => inScope },
  ackDaysOf: { get: () => ackDaysOf },
  hoStLabel: { get: () => hoStLabel },
  evLabel: { get: () => evLabel },
  lastEvent: { get: () => lastEvent },
  isOpenHO: { get: () => isOpenHO },
  wbsDocs: { get: () => wbsDocs },
  docSource: { get: () => docSource },
  wbsDocChips: { get: () => wbsDocChips },
  wbsMakeDoc: { get: () => wbsMakeDoc },
  applyTemplate: { get: () => applyTemplate },
  computeAlerts: { get: () => computeAlerts },
  currentPhase: { get: () => currentPhase },
  docStats: { get: () => docStats },
  render: { get: () => render },
  renderBanner: { get: () => renderBanner },
  useEmbedded: { get: () => useEmbedded },
  renderSide: { get: () => renderSide },
  NAV_SHORT: { get: () => NAV_SHORT },
  NAV_GROUPS: { get: () => NAV_GROUPS },
  NAV_ALERT: { get: () => NAV_ALERT },
  renderTabs: { get: () => renderTabs },
  selProject: { get: () => selProject },
  selTab: { get: () => selTab },
  goWork: { get: () => goWork },
  goHome: { get: () => goHome },
  persistUI: { get: () => persistUI },
  pageHead: { get: () => pageHead },
  needProject: { get: () => needProject },
  renderDash: { get: () => renderDash },
  projDash: { get: () => projDash },
  weekSummary: { get: () => weekSummary },
  donut: { get: () => donut },
  statusOverview3: { get: () => statusOverview3 },
  statusOverview: { get: () => statusOverview },
  todayCard: { get: () => todayCard },
  missingDates: { get: () => missingDates },
  missingCard: { get: () => missingCard },
  alertRow: { get: () => alertRow },
  recentActivity: { get: () => recentActivity },
  BOARDS: { get: () => BOARDS },
  boardTitle: { get: () => boardTitle },
  avatar: { get: () => avatar },
  renderBoard: { get: () => renderBoard },
  boardDrop: { get: () => boardDrop },
  boardMove: { get: () => boardMove },
  boardAdd: { get: () => boardAdd },
  QUICK: { get: () => QUICK },
  quickCreate: { get: () => quickCreate },
  quickOpen: { get: () => quickOpen, set: (v) => { quickOpen = v; } },
  NOTIFY_KINDS: { get: () => NOTIFY_KINDS },
  enableNotify: { get: () => enableNotify },
  notifiedLog: { get: () => notifiedLog },
  pendingNotifications: { get: () => pendingNotifications },
  checkNotify: { get: () => checkNotify },
  gSearchItems: { get: () => gSearchItems },
  gSel: { get: () => gSel, set: (v) => { gSel = v; } },
  gList: { get: () => gList, set: (v) => { gList = v; } },
  gSearch: { get: () => gSearch },
  gKey: { get: () => gKey },
  gOpen: { get: () => gOpen },
  TL_KIND: { get: () => TL_KIND },
  TL_ZOOM: { get: () => TL_ZOOM },
  TL_COL: { get: () => TL_COL },
  tlPeriod: { get: () => tlPeriod },
  tlYearSpan: { get: () => tlYearSpan },
  tlFoldBtn: { get: () => tlFoldBtn },
  tlFold: { get: () => tlFold },
  tlPids: { get: () => tlPids },
  tlFitPx: { get: () => tlFitPx },
  tlRange: { get: () => tlRange },
  tlRows: { get: () => tlRows },
  renderTimeline: { get: () => renderTimeline },
  tlSpan: { get: () => tlSpan },
  tlMilestone: { get: () => tlMilestone },
  tlShift: { get: () => tlShift },
  tlAdd: { get: () => tlAdd },
  tlDel: { get: () => tlDel },
  tlSet: { get: () => tlSet },
  calItems: { get: () => calItems },
  projSet: { get: () => projSet },
  toggleProjSet: { get: () => toggleProjSet },
  projChips: { get: () => projChips },
  calProjSet: { get: () => calProjSet },
  ICO_PREV: { get: () => ICO_PREV },
  ICO_NEXT: { get: () => ICO_NEXT },
  renderCal: { get: () => renderCal },
  calPill: { get: () => calPill },
  itemList: { get: () => itemList },
  upcomingList: { get: () => upcomingList },
  calMove: { get: () => calMove },
  calPick: { get: () => calPick },
  CAL_SRC: { get: () => CAL_SRC },
  calDrag: { get: () => calDrag },
  calDrop: { get: () => calDrop },
  calIssueBtn: { get: () => calIssueBtn },
  calToIssue: { get: () => calToIssue },
  editEvent: { get: () => editEvent },
  renderData: { get: () => renderData },
  setData: { get: () => setData },
  dataFields: { get: () => dataFields },
  editData: { get: () => editData },
  openData: { get: () => openData },
  addDataLog: { get: () => addDataLog },
  delDataLog: { get: () => delDataLog },
  bulkData: { get: () => bulkData },
  FLOW_FIXED: { get: () => FLOW_FIXED },
  FLOW_DEFAULT: { get: () => FLOW_DEFAULT },
  flowSteps: { get: () => flowSteps },
  flowIdx: { get: () => flowIdx },
  flowLast: { get: () => flowLast },
  hoFlow: { get: () => hoFlow },
  flowAdvance: { get: () => flowAdvance },
  flowNextName: { get: () => flowNextName },
  flowNextBtn: { get: () => flowNextBtn },
  HO_SIMPLE: { get: () => HO_SIMPLE },
  hoSimple: { get: () => hoSimple },
  hoTcChip: { get: () => hoTcChip },
  taskOfHO: { get: () => taskOfHO },
  dataOfTask: { get: () => dataOfTask },
  flowPipe: { get: () => flowPipe },
  flowOrigin: { get: () => flowOrigin },
  flowNextLabel: { get: () => flowNextLabel },
  flowNext: { get: () => flowNext },
  setHOStep: { get: () => setHOStep },
  hoBack: { get: () => hoBack },
  reqToDev: { get: () => reqToDev },
  wbsReqCode: { get: () => wbsReqCode },
  workAddIssue: { get: () => workAddIssue },
  workAddAs: { get: () => workAddAs },
  adoptHO: { get: () => adoptHO },
  flowToPlan: { get: () => flowToPlan },
  dataToPlan: { get: () => dataToPlan },
  flowToDev: { get: () => flowToDev },
  dataWait: { get: () => dataWait },
  reqChips: { get: () => reqChips },
  WORK_KINDS: { get: () => WORK_KINDS },
  workItems: { get: () => workItems },
  flowMove: { get: () => flowMove },
  flowDropBefore: { get: () => flowDropBefore },
  boardSort: { get: () => boardSort },
  flowBoard: { get: () => flowBoard },
  renderTasks: { get: () => renderTasks },
  markDone: { get: () => markDone },
  parseCsv: { get: () => parseCsv },
  CSV_COLS: { get: () => CSV_COLS },
  csvToTasks: { get: () => csvToTasks },
  decodeText: { get: () => decodeText },
  pickTaskCsv: { get: () => pickTaskCsv },
  importTaskCsv: { get: () => importTaskCsv },
  logTask: { get: () => logTask },
  tlExtra: { get: () => tlExtra },
  setTask: { get: () => setTask },
  editTask: { get: () => editTask },
  taskLogHtml: { get: () => taskLogHtml },
  ICO_EDIT: { get: () => ICO_EDIT },
  ICO_DEL: { get: () => ICO_DEL },
  logObj: { get: () => logObj },
  editTaskLog: { get: () => editTaskLog },
  saveTaskLog: { get: () => saveTaskLog },
  addTaskLog: { get: () => addTaskLog },
  delTaskLog: { get: () => delTaskLog },
  memoScan: { get: () => memoScan },
  memoDated: { get: () => memoDated },
  removeLines: { get: () => removeLines },
  memoPick: { get: () => memoPick },
  splitAllMemos: { get: () => splitAllMemos },
  splitMemoToLog: { get: () => splitMemoToLog },
  formSaveThen: { get: () => formSaveThen },
  recurLabel: { get: () => recurLabel },
  recurStep: { get: () => recurStep },
  recurFirst: { get: () => recurFirst },
  recurDates: { get: () => recurDates },
  recurNext: { get: () => recurNext },
  editRecur: { get: () => editRecur },
  renderHO: { get: () => renderHO },
  nextTaskCode: { get: () => nextTaskCode },
  nextHOCode: { get: () => nextHOCode },
  syncScreens: { get: () => syncScreens },
  syncCodes: { get: () => syncCodes },
  codeTag: { get: () => codeTag },
  hoFields: { get: () => hoFields },
  editHO: { get: () => editHO },
  openHO: { get: () => openHO },
  addEvent: { get: () => addEvent },
  pushEvent: { get: () => pushEvent },
  quickEvent: { get: () => quickEvent },
  recomputeHOStatus: { get: () => recomputeHOStatus },
  noteStatus: { get: () => noteStatus },
  delEvent: { get: () => delEvent },
  setHOStatus: { get: () => setHOStatus },
  me: { get: () => me },
  nudgeText: { get: () => nudgeText },
  sendText: { get: () => sendText },
  mailto: { get: () => mailto },
  copyNudge: { get: () => copyNudge },
  mailNudge: { get: () => mailNudge },
  mailSend: { get: () => mailSend },
  DOC_COLS: { get: () => DOC_COLS },
  docRow: { get: () => docRow },
  setDocDate: { get: () => setDocDate },
  renderDocs: { get: () => renderDocs },
  renderDocsMatrix: { get: () => renderDocsMatrix },
  docPathHtml: { get: () => docPathHtml },
  setDocStatus: { get: () => setDocStatus },
  reviseDoc: { get: () => reviseDoc },
  applyRevise: { get: () => applyRevise },
  editDoc: { get: () => editDoc },
  exportDocsCsv: { get: () => exportDocsCsv },
  riskScore: { get: () => riskScore },
  riskLevel: { get: () => riskLevel },
  nextRiskCode: { get: () => nextRiskCode },
  renderRisks: { get: () => renderRisks },
  setRisk: { get: () => setRisk },
  editRisk: { get: () => editRisk },
  riskBoard: { get: () => riskBoard },
  riskTask: { get: () => riskTask },
  riskTaskState: { get: () => riskTaskState },
  riskTaskChip: { get: () => riskTaskChip },
  riskToTask: { get: () => riskToTask },
  riskTaskDone: { get: () => riskTaskDone },
  syncReqSeq: { get: () => syncReqSeq },
  nextReqCode: { get: () => nextReqCode },
  reqTrace: { get: () => reqTrace },
  reqTasks: { get: () => reqTasks },
  reqScreens: { get: () => reqScreens },
  reqChip: { get: () => reqChip },
  renderReqs: { get: () => renderReqs },
  setReq: { get: () => setReq },
  editReq: { get: () => editReq },
  bulkReqs: { get: () => bulkReqs },
  exportReqCsv: { get: () => exportReqCsv },
  renderScreens: { get: () => renderScreens },
  relinkScreens: { get: () => relinkScreens },
  rowClick: { get: () => rowClick },
  dblEdit: { get: () => dblEdit },
  setScreen: { get: () => setScreen },
  editScreen: { get: () => editScreen },
  bulkScreens: { get: () => bulkScreens },
  wbsCodeKey: { get: () => wbsCodeKey },
  wbsParentCode: { get: () => wbsParentCode },
  FUNC_REVIEW: { get: () => FUNC_REVIEW },
  funcTC: { get: () => funcTC },
  funcPass: { get: () => funcPass },
  wbsFuncs: { get: () => wbsFuncs },
  SCR_ST: { get: () => SCR_ST },
  SCR_PCT: { get: () => SCR_PCT },
  wbsLeafProg: { get: () => wbsLeafProg },
  scrStSel: { get: () => scrStSel },
  nextFuncCode: { get: () => nextFuncCode },
  setFunc: { get: () => setFunc },
  delFunc: { get: () => delFunc },
  toggleFuncs: { get: () => toggleFuncs },
  wbsTree: { get: () => wbsTree },
  wbsSelectOpts: { get: () => wbsSelectOpts },
  wbsScreenChips: { get: () => wbsScreenChips },
  wbsFoldKey: { get: () => wbsFoldKey },
  openFuncs: { get: () => openFuncs },
  editFunc: { get: () => editFunc },
  addFuncRow: { get: () => addFuncRow },
  setFuncResult: { get: () => setFuncResult },
  placeFunc: { get: () => placeFunc },
  docLinkCell: { get: () => docLinkCell },
  renderDocMap: { get: () => renderDocMap },
  renderFuncs: { get: () => renderFuncs },
  renderWBS: { get: () => renderWBS },
  wbsSiblings: { get: () => wbsSiblings },
  wbsNextChild: { get: () => wbsNextChild },
  wbsMove: { get: () => wbsMove },
  wbsCloseGap: { get: () => wbsCloseGap },
  wbsIdPrefix: { get: () => wbsIdPrefix },
  wbsIdMap: { get: () => wbsIdMap },
  wbsAutoIds: { get: () => wbsAutoIds },
  wbsDropBefore: { get: () => wbsDropBefore },
  wbsAddChild: { get: () => wbsAddChild },
  wbsOutdent: { get: () => wbsOutdent },
  wbsIndent: { get: () => wbsIndent },
  wbsCascade: { get: () => wbsCascade },
  wbsCols: { get: () => wbsCols },
  WBS_MAX_COLS: { get: () => WBS_MAX_COLS },
  wbsAddCol: { get: () => wbsAddCol },
  wbsRenameCol: { get: () => wbsRenameCol },
  wbsMoveCol: { get: () => wbsMoveCol },
  wbsDelCol: { get: () => wbsDelCol },
  wbsFreeze: { get: () => wbsFreeze },
  wbsTasksOf: { get: () => wbsTasksOf },
  wbsTaskBoard: { get: () => wbsTaskBoard },
  wbsFold: { get: () => wbsFold },
  badPeriod: { get: () => badPeriod },
  setWBS: { get: () => setWBS },
  WBS_MAX_DEPTH: { get: () => WBS_MAX_DEPTH },
  editWBS: { get: () => editWBS },
  wbsLinkDoc: { get: () => wbsLinkDoc },
  normDate: { get: () => normDate },
  tcStats: { get: () => tcStats },
  tcChip: { get: () => tcChip },
  nextTCCode: { get: () => nextTCCode },
  tcFilesOf: { get: () => tcFilesOf },
  addTcFile: { get: () => addTcFile },
  editTcFile: { get: () => editTcFile },
  delTcFile: { get: () => delTcFile },
  renderTC: { get: () => renderTC },
  tcResultChanged: { get: () => tcResultChanged },
  setTC: { get: () => setTC },
  editTC: { get: () => editTC },
  tcDefect: { get: () => tcDefect },
  tcDefectSend: { get: () => tcDefectSend },
  genTCs: { get: () => genTCs },
  genReqTCs: { get: () => genReqTCs },
  bulkTC: { get: () => bulkTC },
  exportTCCsv: { get: () => exportTCCsv },
  renderNotes: { get: () => renderNotes },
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
  noteTasksHtml: { get: () => noteTasksHtml },
  delNote: { get: () => delNote },
  editProject: { get: () => editProject },
  applyNotLead: { get: () => applyNotLead },
  conceptHtml: { get: () => conceptHtml },
  lnRow: { get: () => lnRow },
  pyRow: { get: () => pyRow },
  pyRenum: { get: () => pyRenum },
  pyAdd: { get: () => pyAdd },
  pyAuto: { get: () => pyAuto },
  dataInfo: { get: () => dataInfo },
  openSettings: { get: () => openSettings },
  openHelp: { get: () => openHelp },
  toggleTheme: { get: () => toggleTheme },
  buildReport: { get: () => buildReport },
  printReport: { get: () => printReport },
  openReport: { get: () => openReport },
  memoSplit: { get: () => memoSplit },
  setMemo: { get: () => setMemo },
  openModal: { get: () => openModal },
  modalSnap: { get: () => modalSnap },
  tryCloseModal: { get: () => tryCloseModal },
  closeModal: { get: () => closeModal },
  closeModalInner: { get: () => closeModalInner },
  toggleLogPane: { get: () => toggleLogPane },
  openForm: { get: () => openForm },
  seedDemo: { get: () => seedDemo },
  lastTick: { get: () => lastTick, set: (v) => { lastTick = v; } },
  tick: { get: () => tick },
  DATA_FILES: { get: () => DATA_FILES },
  autoLoadDataFile: { get: () => autoLoadDataFile },
  reidPending: { get: () => reidPending },
};
for (const k in _G) Object.defineProperty(window, k, { ..._G[k], configurable: true });

export { calUniq, reportWeekEnd, REPORT_WEEKS, setTopH, EMBEDDED_DATA, PRISTINE, EMBED_RE, STORE_KEY, ACT_DOCS, PHASES, DOC_ST, DOC_CLS, DOC_OLD, HO_ST, HO_CLS, EV_TYPES, EV_TO_ST, RESP_EV, MINE_EV, SCREEN_ST, SCREEN_ROW, SCREEN_CLS, TABS, PROJ_COLORS, TASK_ST, isOpenTask, isFutureTask, TASK_VIA, taskViaHtml, TASK_CLS, PRI, EVENT_TYPES, DATA_ST, DATA_CLS, DATA_METHOD, DATA_CYCLE, DATA_LOG, REQ_ST, RISK_TYPE, RISK_ST, DEV_IMPACT, RISK_LV, devImpactBadge, LVL, LVL_N, REQ_CLS, REQ_KIND, TC_RES, TC_CLS, TC_TEMPLATES, CAL_KINDS, calViewKinds, CAL_TAG, S, fileHandle, fileTimer, lastFileSave, dirty, modalOnClose, TYPE_ICON, typeIcon, EPIC_COLORS, epicTag, epicsOf, workDone, workDoneAt, stageIcon, hoKind, priIcon, $, uid, esc, pad, fmtD, today, parseD, addDays, calDays, HOLIDAYS, extraHolidays, holidayName, isOffDay, bizDays, wd, shortD, fileName, projShortNames, stamp, dday, toast, copyText, openPath, ICO_LINK, ICO_FOLDER, download, badge, phase, phaseColor, emptyState, normalize, load, lastJson, undoStack, lastPushAt, lastCount, suppressUndo, snapshot, itemCount, writeLocal, undo, syncFuncTCs, persist, commit, buildHtml, idb, HANDLE_KEY, rememberHandle, restoreHandle, savedHandle, markFileSaved, writeToHandle, saveFile, updateSaveInd, toggleSide, updateSaveDir, importFile, importLegacy, legacyTask, legacyEvent, legacyRecur, proj, projName, projColor, projInitial, projTag, activeProjects, inScope, ackDaysOf, hoStLabel, evLabel, lastEvent, isOpenHO, wbsDocs, docSource, wbsDocChips, wbsMakeDoc, applyTemplate, computeAlerts, currentPhase, docStats, render, renderBanner, useEmbedded, renderSide, NAV_SHORT, NAV_GROUPS, NAV_ALERT, renderTabs, selProject, selTab, goWork, goHome, persistUI, pageHead, needProject, renderDash, projDash, weekSummary, donut, statusOverview3, statusOverview, todayCard, missingDates, missingCard, alertRow, recentActivity, BOARDS, boardTitle, avatar, renderBoard, boardDrop, boardMove, boardAdd, QUICK, quickCreate, quickOpen, NOTIFY_KINDS, enableNotify, notifiedLog, pendingNotifications, checkNotify, gSearchItems, gSel, gList, gSearch, gKey, gOpen, TL_KIND, TL_ZOOM, TL_COL, tlPeriod, tlYearSpan, tlFoldBtn, tlFold, tlPids, tlFitPx, tlRange, tlRows, renderTimeline, tlSpan, tlMilestone, tlShift, tlAdd, tlDel, tlSet, calItems, projSet, toggleProjSet, projChips, calProjSet, ICO_PREV, ICO_NEXT, renderCal, calPill, itemList, upcomingList, calMove, calPick, CAL_SRC, calDrag, calDrop, calIssueBtn, calToIssue, editEvent, renderData, setData, dataFields, editData, openData, addDataLog, delDataLog, bulkData, FLOW_FIXED, FLOW_DEFAULT, flowSteps, flowIdx, flowLast, hoFlow, flowAdvance, flowNextName, flowNextBtn, HO_SIMPLE, hoSimple, hoTcChip, taskOfHO, dataOfTask, flowPipe, flowOrigin, flowNextLabel, flowNext, setHOStep, hoBack, reqToDev, wbsReqCode, workAddIssue, workAddAs, adoptHO, flowToPlan, dataToPlan, flowToDev, dataWait, reqChips, WORK_KINDS, workItems, flowMove, flowDropBefore, boardSort, flowBoard, renderTasks, markDone, parseCsv, CSV_COLS, csvToTasks, decodeText, pickTaskCsv, importTaskCsv, logTask, tlExtra, setTask, editTask, taskLogHtml, ICO_EDIT, ICO_DEL, logObj, editTaskLog, saveTaskLog, addTaskLog, delTaskLog, memoScan, memoDated, removeLines, memoPick, splitAllMemos, splitMemoToLog, formSaveThen, recurLabel, recurStep, recurFirst, recurDates, recurNext, editRecur, renderHO, nextTaskCode, nextHOCode, syncScreens, syncCodes, codeTag, hoFields, editHO, openHO, addEvent, pushEvent, quickEvent, recomputeHOStatus, noteStatus, delEvent, setHOStatus, me, nudgeText, sendText, mailto, copyNudge, mailNudge, mailSend, DOC_COLS, docRow, setDocDate, renderDocs, renderDocsMatrix, docPathHtml, setDocStatus, reviseDoc, applyRevise, editDoc, exportDocsCsv, riskScore, riskLevel, nextRiskCode, renderRisks, setRisk, editRisk, riskBoard, riskTask, riskTaskState, riskTaskChip, riskToTask, riskTaskDone, syncReqSeq, nextReqCode, reqTrace, reqTasks, reqScreens, reqChip, renderReqs, setReq, editReq, bulkReqs, exportReqCsv, renderScreens, relinkScreens, rowClick, dblEdit, setScreen, editScreen, bulkScreens, wbsCodeKey, wbsParentCode, FUNC_REVIEW, funcTC, funcPass, wbsFuncs, SCR_ST, SCR_PCT, wbsLeafProg, scrStSel, nextFuncCode, setFunc, delFunc, toggleFuncs, wbsTree, wbsSelectOpts, wbsScreenChips, wbsFoldKey, openFuncs, editFunc, addFuncRow, setFuncResult, placeFunc, docLinkCell, renderDocMap, renderFuncs, renderWBS, wbsSiblings, wbsNextChild, wbsMove, wbsCloseGap, wbsIdPrefix, wbsIdMap, wbsAutoIds, wbsDropBefore, wbsAddChild, wbsOutdent, wbsIndent, wbsCascade, wbsCols, WBS_MAX_COLS, wbsAddCol, wbsRenameCol, wbsMoveCol, wbsDelCol, wbsFreeze, wbsTasksOf, wbsTaskBoard, wbsFold, badPeriod, setWBS, WBS_MAX_DEPTH, editWBS, wbsLinkDoc, normDate, tcStats, tcChip, nextTCCode, tcFilesOf, addTcFile, editTcFile, delTcFile, renderTC, tcResultChanged, setTC, editTC, tcDefect, tcDefectSend, genTCs, genReqTCs, bulkTC, exportTCCsv, renderNotes, bindNoteEditor, noteTimer, noteFlush, NOTE_TEMPLATES, newNote, findDate, noteActions, noteSuggestions, noteSections, noteToTasks, noteTasksHtml, delNote, editProject, applyNotLead, conceptHtml, lnRow, pyRow, pyRenum, pyAdd, pyAuto, dataInfo, openSettings, openHelp, toggleTheme, buildReport, printReport, openReport, memoSplit, setMemo, openModal, modalSnap, tryCloseModal, closeModal, closeModalInner, toggleLogPane, openForm, seedDemo, lastTick, tick, DATA_FILES, autoLoadDataFile, reidPending, boot };
