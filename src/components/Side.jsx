import { Fragment, useState } from "react";
import { deleteProject } from "../modals/Project.jsx";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { AdminNav } from "./Users.jsx";
import { Icon } from "./ui.jsx";

// 왼쪽 메뉴: 프로젝트 목록(빨간 숫자 = 위험 경고) + 화면 메뉴(경고 수·진행 중 수). 오프라인판 renderSide·renderTabs
const TASK_KINDS = ["마감 지연", "정기 업무 지남", "개발 기한 지남", "테스트 대기"];

export default function Side() {
  const { S } = useStore();
  const fold = !!S.ui.sideFold;
  const all = E.computeAlerts(null);
  const danger = (pid) => all.filter((a) => (pid ? a.pid === pid : true) && a.level === "danger").length;
  const archived = S.projects.filter((p) => p.archived);
  // 프로젝트 옆 삭제: 한 번 누르면 "삭제?"로 바뀌고 한 번 더 누르면 지움 (관련 데이터 모두)
  const [ask, setAsk] = useState(null);
  const Del = ({ id, name }) => fold ? null : (
    <button className={`proj-del ${ask === id ? "ask" : ""}`} title="프로젝트 삭제"
      onClick={(e) => {
        e.stopPropagation();
        if (ask !== id) { setAsk(id); E.toast(`「${name}」와 업무·일정·산출물·WBS·메모까지 모두 지워져. 한 번 더 누르면 삭제`); return; }
        setAsk(null); deleteProject(id);
      }}>
      {ask === id ? "삭제?" : <span dangerouslySetInnerHTML={{ __html: E.ICO_DEL }} />}
    </button>
  );

  const Proj = ({ id, name, color, n }) => (
    <div className={`proj ${id === "all" ? "proj-all " : ""}${S.ui.pid === id ? "active" : ""}`} title={name} onClick={() => E.selProject(id)} onMouseLeave={() => ask === id && setAsk(null)}>
      <span className="dot" style={color ? { background: color } : undefined}></span><span className="nm">{name}</span>{n ? <span className="cnt">{n}</span> : null}
      {id !== "all" && <Del id={id} name={name} />}
    </div>
  );

  return (
    <aside className="side" id="side">
      <h3 className="side-h">
        <span className="side-h-t">프로젝트</span>
        <button className="ico-btn side-fold-btn" onClick={() => E.toggleSide()} title={fold ? "메뉴 펴기" : "메뉴 접기"}>
          <Icon n={fold ? "right" : "left"} style={{ width: 16, height: 16, margin: 0 }} />
        </button>
      </h3>
      <div className="proj-list">
        <Proj id="all" name="전체 보기 (PMO)" color="" n={danger(null)} />
        {E.activeProjects().map((p) => <Proj key={p.id} id={p.id} name={p.name} color={p.color} n={danger(p.id)} />)}
        <button className="btn sm add" onClick={() => E.editProject()} title="프로젝트 추가"><Icon n="add" /><span>프로젝트 추가</span></button>
      </div>
      {archived.length > 0 && (
        <div className="archived">
          <h3>보관됨</h3>
          {archived.map((p) => (
            <div key={p.id} className="proj" onClick={() => E.editProject(p.id)} onMouseLeave={() => ask === p.id && setAsk(null)}><span className="dot"></span><span className="nm">{p.name}</span><Del id={p.id} name={p.name} /></div>
          ))}
        </div>
      )}
      <Nav />
      <AdminNav />
    </aside>
  );
}

// 메뉴 아이콘 (Lucide, src/lib/icons.js)
const NAV_ICON = { dash: "dash", cal: "calendar", timeline: "gantt", tasks: "tasks", risks: "warning", docs: "files", funcs: "fileCode", screens: "monitor", tc: "checklist", notes: "note" };

function Nav() {
  const { S } = useStore();
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const alerts = E.computeAlerts(pid);
  const label = Object.fromEntries(E.TABS);
  const count = (k) => {
    // 업무 옆 숫자 = 지금 챙길 것만: 마감 지난 업무·정기 업무, 기한 지난 개발, 개발 끝나서 내가 확인할 것(테스트 대기)
    const a = alerts.filter((x) => (E.NAV_ALERT[k] || []).includes(x.ref[0]) && (k !== "tasks" || TASK_KINDS.includes(x.kind)));
    return [a.length, a.some((x) => x.level === "danger")];
  };
  const sc = (x) => (pid ? x.projectId === pid : !E.proj(x.projectId)?.archived);
  const has = { tasks: S.tasks, data: S.datas, ho: S.handoffs, risks: S.risks, docs: S.docs, reqs: E.reqTasks(), screens: S.screens, wbs: S.wbs, funcs: S.funcs, notes: S.notes };
  const empty = (k) => has[k] && !has[k].some(sc) && S.ui.tab !== k;
  // 업무: 회색 = 진행 중인 일 수, 빨강 = 지금 챙길 것
  const openWork = E.workItems(pid).filter((w) => w.open).length;

  const Item = ({ k }) => {
    const [n, red] = count(k), none = empty(k);
    return (
      <div className={`navi ${S.ui.tab === k ? "active" : ""} ${none ? "none" : ""}`}
        title={none ? "아직 항목 없음" : ""} onClick={() => E.selTab(k)} data-tip={label[k]}>
        <Icon n={NAV_ICON[k] || "report"} /><span className="nm">{label[k]}</span><span className="nm-s">{E.NAV_SHORT[k] || label[k]}</span>
        {k === "tasks"
          ? <>{openWork ? <span className="cnt gray" title="진행 중">{openWork}</span> : null}{n ? <span className="cnt" title="챙길 것 (마감 지남·확인 필요)">{n}</span> : null}</>
          : n ? <span className={`cnt ${red ? "" : "gray"}`}>{n}</span> : null}
      </div>
    );
  };

  // 메뉴는 항상 전부, 원래 순서대로. 묶음 사이는 구분선
  return (
    <div id="sideNav" className="side-nav">
      {E.NAV_GROUPS.map(([g, keys], i) => (
        <Fragment key={g}>
          {i > 0 && <div className="nav-sep"></div>}
          {keys.map((k) => <Item key={k} k={k} />)}
        </Fragment>
      ))}
    </div>
  );
}

// 본문 위 경로: 프로젝트 / 전체 보기(또는 프로젝트 이름) / 화면 이름
const SEP = <Icon n="right" className="sep" />;
export function Crumbs() {
  const { S } = useStore();
  const pid = S.ui.pid === "all" ? null : S.ui.pid;
  const label = Object.fromEntries(E.TABS);
  return (
    <nav className="tabs" id="tabs">
      <span className="crumb home" onClick={E.goHome} title="처음 화면">
        <Icon n="home" />
      </span>{SEP}
      <span className="crumb" onClick={() => E.selTab("dash")}>{pid ? E.projName(pid) : "전체"}</span>{SEP}
      <b>{label[S.ui.tab] || ""}</b>
    </nav>
  );
}
