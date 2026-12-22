import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";

// 사용 안내 (오프라인판 openHelp)
export const opens = ["openHelp"];

const Row = ({ k, v }) => (
  <div className="mrow"><span className="nm"><b>{k}</b></span><span className="small muted" style={{ textAlign: "right" }}>{v}</span></div>
);

export default function Help() {
  return (
    <Modal title="사용 안내" buttons={[{ l: "닫기", cls: "primary", fn: closeModal }]}>
      <div className="sec-t">하루 흐름</div>
      <Row k="들어오면" v="보던 화면이 그대로. 프로젝트 | 팀은 왼쪽 메뉴 맨 위 탭에서 고르기. 팀은 프로젝트 추가 창 '구분'에서 만들고, 팀에 들어가면 데일리 스크럼(달력 + 그날 표: 전날 · 할 일 · 비고, 안 끝난 지난 일은 저절로 오늘 할 일로, 비고에서 @ 로 이름 태그)" />
      <Row k="아침" v="대시보드 '오늘 할 일' → 지난 것부터 처리" />
      <Row k="일정이 생기면" v="캘린더 날짜 더블클릭 → 업무·일정 추가 (업무 목록·D-day에도 나옴)" />
      <Row k="단계 넘길 때" v="업무 창 '다음 →' 버튼. 개발로 넘겨도 같은 업무 하나 (기획·협의로 되돌릴 수 있음)" />
      <Row k="회의 끝나고" v="메모·회의록에 적어 두기 (업무는 업무 관리에서 추가)" />
      <Row k="계획 볼 때" v="타임라인 (WBS) → 제목(연·월)을 눌러 원하는 달로. 기획·개발 언제부터 같은 건 WBS 창 메모에" />
      <Row k="주말 전" v="상단 주간보고 → 복사" />
      <div className="sec-t">단축키</div>
      <Row k="C" v="추가 (업무·일정 · 요구사항 · 메모 · 프로젝트). 이슈는 업무·일정 창의 이슈 탭" />
      <Row k="Ctrl+K" v="통합 검색" />
      <Row k="Esc" v="창 닫기" />
      <div className="sec-t">데이터</div>
      <Row k="자동 저장" v="고치면 바로 서버에 저장 (다른 창에도 반영)" />
      <div className="sec-t">경고가 뜨는 경우</div>
      <div className="small muted">마감 지연 · 테스트 대기 · 이슈 기한 지남.</div>
    </Modal>
  );
}
