import { useEffect, useState } from "react";
import { useStore } from "../lib/store.js";
import { today, wd } from "../lib/date.js";
import * as E from "../legacy/engine.js";
import { Crumbs } from "../components/Side.jsx";
import { Account, SideMe } from "../components/Users.jsx";
import { Icon } from "../components/ui.jsx";
import { ModalHost } from "../components/Modal.jsx";
import Toast from "../components/Toast.jsx";
import { call, OPS } from "./api.js";
import Dash from "./Dash.jsx";
import Companies from "./Companies.jsx";
import People from "./People.jsx";

// 운영자 화면 틀: 회사와 그 사람들을 관리한다. 프로젝트 | 팀, 업무 메뉴, 추가·주간보고·검색, 휴지통이 없다.
// 업무 데이터는 받지 않는다(main.jsx 에서 연결을 열지 않고, 서버도 막음). 모양은 App 과 같은 상단바·왼쪽 메뉴
const NAV = [["dash", "대시보드", "대시", "dash", Dash], ["companies", "회사 관리", "회사", "building", Companies], ["users", "인원 관리", "인원", "users", People]];
window.__reactTabs?.add("companies");   // 엔진이 모르는 화면 키라 대시보드로 되돌리지 않게
export default function Ops() {
  const { S } = useStore();
  const [data, setData] = useState(null);   // { items: 회사들, ops: 운영자들 }
  const [at, setAt] = useState({ n: 0 });   // 다른 화면에서 고르고 넘어온 회사·사람 { co, uid }, n = 다시 열기
  const take = (d) => d && setData(d);
  useEffect(() => {
    E.render();   // 테마·상단바 높이
    const load = () => { if (!document.hidden) call().then(take); };
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, []);
  const tab = (NAV.find((x) => x[0] === S.ui.tab) || NAV[0])[0], V = NAV.find((x) => x[0] === tab)?.[4];
  const go = (k, to = {}) => { document.body.classList.remove("side-open"); setAt((o) => ({ ...to, n: o.n + 1 })); E.selTab(k); };
  const mine = () => go("users", { co: OPS, uid: data?.ops.find((u) => u.me)?.id });   // 내 계정 = 인원 관리의 운영자 묶음에 있는 나
  return (
    <>
      <header className="top">
        <div className="brand" onClick={() => go("dash")} title="대시보드">
          <img src="/favicon.svg" alt="" />
          <div className="brand-t"><b>Planner Desk</b><span className="today">오늘 {today()} ({wd(today())})</span></div>
        </div>
        <button className="btn ghost icon side-open-btn" onClick={() => document.body.classList.toggle("side-open")} title="메뉴" aria-label="메뉴"><Icon n="menu" /></button>
        <div className="spacer"></div>
        <Account mine={mine} />
      </header>
      <div className="shell">
        <aside className="side" id="side">
          <div className="side-nav" style={{ borderTop: 0, marginTop: 0, paddingTop: 0 }}>
            {NAV.map(([k, l, s, ic]) => <div key={k} className={"navi" + (tab === k ? " active" : "")} onClick={() => go(k)} data-tip={l}><Icon n={ic} /><span className="nm">{l}</span><span className="nm-s">{s}</span></div>)}
          </div>
          <div className="side-foot"><SideMe mine={mine} /></div>
        </aside>
        <div className="side-bg" onClick={() => document.body.classList.remove("side-open")}></div>
        <main>
          <Crumbs />
          {data ? <V key={tab + at.n} items={data.items} ops={data.ops} take={take} go={go} at={at} /> : null}
        </main>
      </div>
      <ModalHost />
      <Toast />
    </>
  );
}
