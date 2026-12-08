// 슬랙 보고 양식 (각 보고 채널 고정 글 기준, 2026-12-08). 양식 목록은 이 파일 한 곳.
//  "보고 양식" 화면(Forms.jsx)에서 추가·수정·삭제하면 목록 전체가 S.settings.reportForms 에 들어감(모두 같이 씀).
//  아무도 안 고쳤으면 아래 기본 목록. 업무·이슈 창 "양식 복사"는 task 인 기본 양식만(그 창 값으로 채움).
//  {프로젝트}·{제목}… 자리는 업무 창에서는 그 칸 값으로, 보고 양식 화면에서는 프로젝트만 채우고 나머지는 비움.
//  사람 이름은 넣지 않고 @ 만 둔다(멘션은 슬랙에서).
import * as E from "../legacy/engine.js";

// 자리 표시 → 값 이름 (v = { project, title, owner, due, desc, plan, issue })
export const SLOTS = [["프로젝트", "project"], ["제목", "title"], ["담당", "owner"], ["마감", "due"], ["내용", "desc"], ["대응", "plan"]];

// task: 업무·이슈 창 목록에도 보임. only: 그 창 값일 때만
export const DEFAULT_FORMS = [
  { id: "start", l: "작업 착수", where: "#보고-작업착수-인력변경",
    t: `[작업 착수]\n• 프로젝트: {프로젝트}\n• 작업명: {제목}\n• 작업유형: 발표자료 / 착수·중간·최종보고 / 제안서 / 조사·분석 / 기타\n• 작업 책임자: @{담당}\n• 투입 인력(전원): @ @ @\n• 지원 투입(원소속·사유):\n• 기간:  ~   / 연결 일정:\n• 예상 투입: (예: 홍길동 3일)` },
  { id: "staff", l: "인력 변경", where: "#보고-작업착수-인력변경 (스레드)",
    t: `[인력 변경] 대상자 / 구분(추가·해제·교체) / 원소속 / 사유` },
  { id: "daily", l: "일일 변동", where: "#보고-일일변동", task: true,
    t: `[일일 변동]\n• 구분: ⚡긴급 변경 / ⏱지연 / 📌신규 지시 / ⚪부재·외근\n• 프로젝트: {프로젝트}\n• 내용: {제목}\n• 영향: 일정 / 인력 / 산출물 / 없음\n• 후속 조치:` },
  { id: "month1", l: "월간 종합 (한 줄)", where: "#보고-월간종합 (스레드)",
    t: `[{프로젝트}] 이번 달 성과: / 다음 달 일정: / 리스크:` },
  { id: "month", l: "월간 종합 (전체)", where: "#보고-월간종합",
    t: `[2026-○○ 월간 종합]\n1. 한 줄 요약:\n2. 프로젝트별 상태: 프로젝트명 — 🟢/🟡/🔴 — 이번 달 성과\n3. 인력 투입 현황: 이름 — 참여 프로젝트·작업 (지원 투입 포함)\n4. 주요 이슈·결정사항:\n5. 다음 달 주요 일정: 🔴보고·발표 / 🟠마감 / 🟢출장` },
  { id: "request", l: "업무 요청", where: "#공통-팀내요청", task: true,
    t: `[업무 요청]\n• 요청 대상: @{담당}\n• 관련 프로젝트: {프로젝트}\n• 요청 유형: 자료작성 지원 / 검토 / 정보 요청 / 인력 지원 / 타부서 협조\n• 요청 내용: {제목}\n• 희망 기한: {마감}\n• 우선순위: 높음 / 보통` },
  { id: "issue", l: "이슈 등록", where: "#총괄-주요이슈", task: true, only: (v) => v.issue,
    t: `⚠️ [이슈] {프로젝트} — {제목}\n• 무슨 일인지: {내용}\n• 우리에게 미치는 영향:\n• 제안 (이렇게 하겠습니다): {대응}\n• 결정 필요: @ (기한: {마감}) / 또는 "공유용"\n• 담당: @{담당}` },
  { id: "schedule", l: "일정 등록", where: "#총괄-일정관리", task: true, only: (v) => !!v.due,
    t: `🟠[마감] {프로젝트} — {제목}\n• 일시: {마감}\n• 장소:\n• 책임: @{담당} / 참석·발표:` },
  { id: "outside", l: "외부요청 접수", where: "#공통-외부요청",
    t: `[요청처]  / [사업] {프로젝트} / [내용] {제목} / [마감] {마감} / [담당] @{담당}` },
];

const plain = ({ id, l, where, t }) => ({ id, l, where, t });
const def = (id) => DEFAULT_FORMS.find((x) => x.id === id);

// 지금 양식 목록 (task·only 는 기본 양식 것을 그대로)
export function listForms() {
  const l = Array.isArray(E.S.settings.reportForms) ? E.S.settings.reportForms : DEFAULT_FORMS.map(plain);
  return l.map((f) => ({ ...f, task: def(f.id)?.task, only: def(f.id)?.only }));
}
const saveList = (l) => { E.S.settings.reportForms = l.map(plain); E.commit(); };
export const isDefaultList = () => !Array.isArray(E.S.settings.reportForms);
export const updateForm = (id, patch) => saveList(listForms().map((f) => (f.id === id ? { ...f, ...patch } : f)));
export const delForm = (id) => saveList(listForms().filter((f) => f.id !== id));
export const addForm = () => { const id = E.uid("rf"); saveList([...listForms(), { id, l: "새 양식", where: "", t: "" }]); return id; };
export const resetForms = () => { delete E.S.settings.reportForms; E.commit(); };

// 양식 글 + 값 → 붙여 넣을 글. 마감은 12/12(토)
export function fillForm(f, v) {
  const val = { ...v, due: v.due ? E.shortD(v.due) : "" };
  return SLOTS.reduce((s, [name, k]) => s.split(`{${name}}`).join((val[k] || "").trim()), f.t || "");
}
