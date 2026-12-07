import { useStore } from "../lib/store.js";
import { today, wd } from "../lib/date.js";
import * as E from "../legacy/engine.js";
import Search from "./Search.jsx";
import { Account } from "./Users.jsx";
import { Icon } from "./ui.jsx";


// 상단바: 오프라인판과 같은 자리·모양 (id는 오프라인판 코드가 찾는 이름 그대로)
export default function TopBar() {
  const { S, conn, pending } = useStore();
  const dark = S.settings.theme === "dark";
  // 저장 상태는 평소엔 안 보이고, 서버 연결이 끊겼을 때만 알림
  const lost = conn === "offline" || conn === "reconnecting";
  return (
    <header className="top">
      <div>
        <div className="brand" onClick={() => E.goHome()} title="홈 (전체 보기 대시보드)" style={{ cursor: "pointer" }}>
          <img src="/favicon.svg" alt="" />Planner Desk
        </div>
        <div className="today" id="todayLabel">오늘 {today()} ({wd(today())})</div>
      </div>
      <Search />
      <div className="spacer"></div>
      {lost && <span className="save-ind dirty">연결 끊김{pending ? ` · ${pending}건 저장 대기` : ""}</span>}
      <button className="btn primary" onClick={() => E.quickCreate()} title="어디서든 바로 만들기 (C)">
        <Icon n="add" /><span>만들기</span>
      </button>
      <button className="btn" onClick={() => E.openReport()} title="주간보고 초안">
        <Icon n="report" /><span>주간보고</span>
      </button>
      <input type="file" id="importFile" accept=".html,.htm,.json,.txt" style={{ display: "none" }} onChange={(e) => E.importFile(e.nativeEvent)} />
      <button className="btn ghost icon" onClick={() => E.toggleTheme()} title="화이트 / 다크 전환" id="themeBtn">
        <Icon n={dark ? "light" : "dark"} />
      </button>
      <button className="btn ghost icon" onClick={() => E.openSettings()} title="설정 · 불러오기 · 내보내기">
        <Icon n="settings" />
      </button>
      <Account />
    </header>
  );
}
