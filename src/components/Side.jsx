import { Fragment, useEffect, useRef, useState } from "react";
import { deleteProject } from "../modals/Project.jsx";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { AdminNav, useMe } from "./Users.jsx";
import { Icon } from "./ui.jsx";

// 왼쪽 메뉴: 프로젝트 목록(빨간 숫자 = 위험 경고) + 화면 메뉴(경고 수·진행 중 수). 오프라인판 renderSide·renderTabs
const TASK_KINDS = ["마감 지연", "테스트 대기"];

export default function Side() {
  const { S } = useStore();
  const fold = !!S.ui.sideFold;
  const all = E.computeAlerts(null);
  const danger = (pid) => all.filter((a) => (pid ? a.pid === pid : true) && a.level === "danger").length;
  const sp = E.space(), spName = E.spaceName(sp);
  const me = useMe(), tabsOn = new Set([...S.projects.map(E.kindOf), ...E.SPACES.map((x) => x[0]).filter((k) => E.canMake(k))]).size > 1;   // 탭: 볼 것·만들 수 있는 것이 두 종류일 때 (관리자는 늘) — me 는 계정이 오면 다시 그리려고   // 탭: 프로젝트·팀이 둘 다 있을 때, 관리자는 늘(팀을 처음 만들 수 있게)
  const archived = S.projects.filter((p) => p.archived && E.kindOf(p) === sp);
  // 프로젝트 메뉴 = shadcn Sidebar 의 SidebarMenuAction(…) + DropdownMenu. "…" 를 누르거나 오른쪽 버튼으로 열림, 두 번 누르면 프로젝트 정보
  const [menu, setMenu] = useState(null);   // { id, x, y }
  const openMenu = (e, id) => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(); setMenu(menu?.id === id && e.type === "click" ? null : { id, x: e.type === "contextmenu" ? e.clientX : r.right + 4, y: e.type === "contextmenu" ? e.clientY : r.top }); };
  const More = ({ id }) => fold ? null : <button className="proj-more" title="메뉴" onClick={(e) => openMenu(e, id)} onDoubleClick={(e) => e.stopPropagation()}><Icon n="more" /></button>;

  // 프로젝트 줄을 끌어 순서 바꾸기 (놓을 자리에 줄 표시: 위 반 = 앞, 아래 반 = 뒤)
  const dragId = useRef(null);
  const [drop, setDrop] = useState(null);   // { id, after }
  const dnd = (id) => id === "all" ? {} : {
    draggable: true,
    onDragStart: (e) => { dragId.current = id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); },
    onDragOver: (e) => { if (!dragId.current || dragId.current === id) return; e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; if (drop?.id !== id || drop.after !== after) setDrop({ id, after }); },
    onDrop: (e) => { e.preventDefault(); const from = dragId.current, at = drop; dragId.current = null; setDrop(null); if (from && at) E.moveProject(from, at.id, at.after); },
    onDragEnd: () => { dragId.current = null; setDrop(null); },
  };
  // (컴포넌트가 아니라 그리는 함수: 끄는 동안 다시 그려도 줄이 새로 만들어지지 않게)
  const projRow = ({ id, name, color, n }) => (
    <div key={id} className={`proj ${id === "all" ? "proj-all " : ""}${sp ? "team " : ""}${S.ui.pid === id ? "active" : ""}${menu?.id === id ? " menu-on" : ""}${drop?.id === id ? (drop.after ? " drop-after" : " drop-before") : ""}`} title={name} onClick={() => E.selProject(id)} {...dnd(id)}
      onDoubleClick={id !== "all" ? () => E.editProject(id) : undefined} onContextMenu={id !== "all" ? (e) => openMenu(e, id) : undefined}>
      <span className="dot" style={color ? { background: color } : undefined}></span><span className="nm">{name}</span>{n ? <span className="cnt">{n}</span> : null}
      {id !== "all" && <More id={id} />}
    </div>
  );

  return (
    <aside className="side" id="side">
      {tabsOn ? <div className="seg side-space">{E.SPACES.map(([k, l]) => <button key={k} className={sp === k ? "on" : ""} onClick={() => E.selSpace(k)}>{l}</button>)}</div> : null}
      {tabsOn ? null : <h3 className="side-h"><span className="side-h-t">{spName}</span></h3>}
      <div className="proj-list">
        {projRow({ id: "all", name: sp ? "전체 보기" : "전체 보기 (PMO)", color: "", n: danger(null) })}
        {E.activeProjects().map((p) => projRow({ id: p.id, name: p.name, color: p.color, n: danger(p.id) }))}
        {E.canMake(sp) ? <button className="btn sm add" onClick={() => E.editProject()} title={`${spName} 추가`}><Icon n="add" /><span>{spName} 추가</span></button> : null}
      </div>
      {archived.length > 0 && (
        <div className="archived">
          <h3>종료됨</h3>
          {archived.map((p) => (
            <div key={p.id} className={`proj${sp ? " team" : ""}${menu?.id === p.id ? " menu-on" : ""}`} onClick={() => E.editProject(p.id)} onContextMenu={(e) => openMenu(e, p.id)}><span className="dot"></span><span className="nm">{p.name}</span><More id={p.id} /></div>
          ))}
        </div>
      )}
      <Nav />
      <AdminNav />
      {menu ? <ProjMenu key={menu.id} {...menu} close={() => setMenu(null)} /> : null}
    </aside>
  );
}

// 프로젝트 메뉴 (shadcn DropdownMenu 모양 = 셀렉트 목록과 같은 .sel-pop). 삭제는 두 번 눌러야 지워짐
function ProjMenu({ id, x, y, close }) {
  const p = E.proj(id);
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    const off = (e) => { if (!e.target.closest?.(".proj-menu") && !e.target.closest?.(".proj-more")) close(); };
    const key = (e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    document.addEventListener("mousedown", off, true); document.addEventListener("keydown", key, true); window.addEventListener("resize", close); document.addEventListener("scroll", close, true);
    return () => { document.removeEventListener("mousedown", off, true); document.removeEventListener("keydown", key, true); window.removeEventListener("resize", close); document.removeEventListener("scroll", close, true); };
  }, [close]);
  if (!p) return null;
  const go = (fn) => () => { close(); fn(); };
  const archive = () => { p.archived = !p.archived; if (p.archived && E.S.ui.pid === id) E.selProject("all"); E.commit(); E.toast(p.archived ? "종료됨으로 옮김" : "종료 풀림"); };
  return (
    <div className="sel-pop proj-menu" role="menu" style={{ left: Math.min(x, window.innerWidth - 200), top: Math.min(y, window.innerHeight - 140) }}>
      <div className="sel-it" role="menuitem" onClick={go(() => E.editProject(id))}><Icon n="edit" />{E.spaceName(E.kindOf(p))} 정보</div>
      {E.canTeam(p) ? <>
      <div className="sel-it" role="menuitem" onClick={go(archive)}><Icon n="archive" />{p.archived ? "종료 풀기" : "종료"}</div>
      <div className="sel-sep"></div>
      <div className="sel-it danger" role="menuitem" onClick={() => { if (!ask) { setAsk(true); E.toast(`「${p.name}」와 업무·일정·산출물·WBS까지 모두 지워져. 한 번 더 누르면 삭제`); return; } close(); deleteProject(id); }}><Icon n="del" />{ask ? "한 번 더 누르면 삭제" : "삭제"}</div>
      </> : null}
    </div>
  );
}

// 메뉴 아이콘 (Lucide, src/lib/icons.js)
export const NAV_ICON = { dash: "dash", cal: "calendar", timeline: "gantt", tasks: "tasks", scrum: "users", risks: "warning", docs: "files", notes: "note", forms: "copy" };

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
  const sc = (x) => (pid ? x.projectId === pid : E.inAll(x));
  const has = { tasks: S.tasks, risks: S.risks, docs: S.docs, reqs: E.reqTasks(), wbs: S.wbs, notes: S.notes };
  const tab = E.viewTab();
  const empty = (k) => has[k] && !has[k].some(sc) && tab !== k;
  // 업무: 회색 = 진행 중인 일 수, 빨강 = 지금 챙길 것
  const openWork = E.workItems(pid).filter((w) => w.open).length;

  const Item = ({ k }) => {
    const [n, red] = count(k), none = empty(k);
    return (
      <div className={`navi ${tab === k ? "active" : ""} ${none ? "none" : ""}`}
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
      {E.navGroups().map(([g, keys], i) => (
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
      <button className="ico-btn side-fold-btn" onClick={() => E.toggleSide()} title={S.ui.sideFold ? "메뉴 펴기" : "메뉴 접기"} aria-label="메뉴 접기·펴기"><Icon n={S.ui.sideFold ? "right" : "left"} /></button>
      <span className="crumb home" onClick={E.goHome} title="전체 보기">
        <Icon n="home" />
      </span>{SEP}
      <span className="crumb" onClick={() => E.selTab("dash")}>{pid ? E.projName(pid) : "전체"}</span>{SEP}
      <b>{label[E.viewTab()] || ""}</b>
    </nav>
  );
}
