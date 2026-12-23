import { useStore } from "../lib/store.js";
import { today, wd } from "../lib/date.js";
import * as E from "../legacy/engine.js";
import Search from "./Search.jsx";
import { Account, Online } from "./Users.jsx";
import { Icon } from "./ui.jsx";


// 상단바: 오프라인판과 같은 자리·모양 (id는 오프라인판 코드가 찾는 이름 그대로)
export default function TopBar() {
  const { conn, pending } = useStore();
  // 저장 상태는 평소엔 안 보이고, 서버 연결이 끊겼을 때만 알림
  const lost = conn === "offline" || conn === "reconnecting";
  return (
    <header className="top">
      {/* shadcn Sidebar 머리처럼: 검정 네모 로고 + 이름·오늘 두 줄 */}
      <div className="brand" onClick={() => E.goHome()} title="전체 보기">
        <img src="/favicon.svg" alt="" />
        <div className="brand-t"><b>Planner Desk</b><span className="today" id="todayLabel">오늘 {today()} ({wd(today())})</span></div>
      </div>
      {/* 좁은 화면(휴대폰)에서만 보임: 왼쪽 메뉴를 옆에서 여닫음 (shadcn Sidebar 의 모바일 = 옆 패널) */}
      <button className="btn ghost icon side-open-btn" onClick={() => document.body.classList.toggle("side-open")} title="메뉴" aria-label="메뉴"><Icon n="menu" /></button>
      <Search />
      <div className="spacer"></div>
      {lost && <span className="save-ind dirty">연결 끊김{pending ? ` · ${pending}건 저장 대기` : ""}</span>}
{/* 추가·주간보고는 프로젝트 공간의 것 — 팀(데일리 스크럼)에서는 안 보임 */}
      {E.space() ? null : <>
      <button className="btn primary" onClick={() => E.quickCreate()} title="업무·일정, 이슈, 요구사항, 메모, 프로젝트 추가 (C)">
        <Icon n="add" /><span>추가</span>
      </button>
      <button className="btn" onClick={() => E.openReport()} title="주간보고 초안">
        <Icon n="report" /><span>주간보고</span>
      </button>
      </>}
      <input type="file" id="importFile" accept=".html,.htm,.json,.txt" style={{ display: "none" }} onChange={(e) => E.importFile(e.nativeEvent)} />
      <Online />
      <Account />
    </header>
  );
}
