// 슬랙 보고 양식 (각 보고 채널 고정 글 기준, 2026-12-08). 양식 목록은 이 파일 한 곳.
//  "보고 양식" 화면(Forms.jsx)에서 추가·수정·삭제하면 목록 전체가 그 프로젝트(p.reportForms)나 공통(S.settings.reportForms)에 들어감.
//  아무도 안 고쳤으면 아래 기본 목록. 앱의 다른 데이터(업무·프로젝트)와 연결하지 않는다: 복사는 글 그대로.
//  사람 이름은 넣지 않고 @ 만 둔다(멘션은 슬랙에서).
import * as E from "../legacy/engine.js";

export const DEFAULT_FORMS = [
  { id: "start", l: "작업 착수", where: "#보고-작업착수-인력변경",
    t: `[작업 착수]\n• 프로젝트:\n• 작업명:\n• 작업유형: 발표자료 / 착수·중간·최종보고 / 제안서 / 조사·분석 / 기타\n• 작업 책임자: @\n• 투입 인력(전원): @ @ @\n• 지원 투입(원소속·사유):\n• 기간:  ~   / 연결 일정:\n• 예상 투입: (예: 홍길동 3일)` },
  { id: "staff", l: "인력 변경", where: "#보고-작업착수-인력변경 (스레드)",
    t: `[인력 변경] 대상자 / 구분(추가·해제·교체) / 원소속 / 사유` },
  { id: "daily", l: "일일 변동", where: "#보고-일일변동",
    t: `[일일 변동]\n• 구분: ⚡긴급 변경 / ⏱지연 / 📌신규 지시 / ⚪부재·외근\n• 프로젝트:\n• 내용:\n• 영향: 일정 / 인력 / 산출물 / 없음\n• 후속 조치:` },
  { id: "month1", l: "월간 종합 (한 줄)", where: "#보고-월간종합 (스레드)",
    t: `[] 이번 달 성과: / 다음 달 일정: / 리스크:` },
  { id: "month", l: "월간 종합 (전체)", where: "#보고-월간종합",
    t: `[2026-○○ 월간 종합]\n1. 한 줄 요약:\n2. 프로젝트별 상태: 프로젝트명 — 🟢/🟡/🔴 — 이번 달 성과\n3. 인력 투입 현황: 이름 — 참여 프로젝트·작업 (지원 투입 포함)\n4. 주요 이슈·결정사항:\n5. 다음 달 주요 일정: 🔴보고·발표 / 🟠마감 / 🟢출장` },
  { id: "request", l: "업무 요청", where: "#공통-팀내요청",
    t: `[업무 요청]\n• 요청 대상: @\n• 관련 프로젝트:\n• 요청 유형: 자료작성 지원 / 검토 / 정보 요청 / 인력 지원 / 타부서 협조\n• 요청 내용:\n• 희망 기한:\n• 우선순위: 높음 / 보통` },
  { id: "issue", l: "이슈 등록", where: "#총괄-주요이슈",
    t: `⚠️ [이슈] —\n• 무슨 일인지:\n• 우리에게 미치는 영향:\n• 제안 (이렇게 하겠습니다):\n• 결정 필요: @ (기한:) / 또는 "공유용"\n• 담당: @` },
  { id: "schedule", l: "일정 등록", where: "#총괄-일정관리",
    t: `🟠[마감] —\n• 일시:\n• 장소:\n• 책임: @ / 참석·발표:` },
  { id: "outside", l: "외부요청 접수", where: "#공통-외부요청",
    t: `[요청처]  / [사업] / [내용] / [마감] / [담당] @` },
];

const plain = ({ id, l, where, t }) => ({ id, l, where, t });

// 양식은 프로젝트마다 따로: 왼쪽 메뉴에서 고른 프로젝트의 목록(p.reportForms)을 보고 고친다.
//  "전체 보기"는 공통 목록(settings.reportForms, 아무도 안 고쳤으면 기본 목록).
//  아직 자기 목록이 없는 프로젝트는 공통 목록으로 시작하고, 처음 고칠 때 그 프로젝트 것으로 따로 저장된다(공통 목록은 그대로).
const here = () => (E.S.ui.pid !== "all" ? E.proj(E.S.ui.pid) : null);
const common = () => (Array.isArray(E.S.settings.reportForms) ? E.S.settings.reportForms : DEFAULT_FORMS.map(plain));
export const listForms = () => { const p = here(); return p && Array.isArray(p.reportForms) ? p.reportForms : common(); };
const saveList = (l) => { const p = here(); if (p) p.reportForms = l.map(plain); else E.S.settings.reportForms = l.map(plain); E.commit(); };
// 되돌릴 것이 있나: 프로젝트는 자기 목록이 있을 때(→ 공통 양식으로), 전체 보기는 공통 목록을 고쳤을 때(→ 기본 양식으로)
export const isDefaultList = () => { const p = here(); return p ? !Array.isArray(p.reportForms) : !Array.isArray(E.S.settings.reportForms); };
export const updateForm = (id, patch) => saveList(listForms().map((f) => (f.id === id ? { ...f, ...patch } : f)));
export const delForm = (id) => saveList(listForms().filter((f) => f.id !== id));
export const addForm = () => { const id = E.uid("rf"); saveList([...listForms(), { id, l: "새 양식", where: "", t: "" }]); return id; };
export const resetForms = () => { const p = here(); if (p) delete p.reportForms; else delete E.S.settings.reportForms; E.commit(); };
