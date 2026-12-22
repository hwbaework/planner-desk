import { useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { PageHead, Avatar, Icon, Raw, MonthJump, DelIcon, TypeIcon } from "../components/ui.jsx";
import { useMe } from "../components/Users.jsx";
import { openModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";

export const tabs = ["scrum"];

// 데일리 스크럼 = 팀 공간의 화면 하나(팀에는 대시보드·업무 같은 다른 메뉴가 없다). 위는 달력(하루짜리는 그날 블록, 여러 날 걸친 일은 시작~마감을 이어진 막대로, 색은 팀 색),
//  날짜를 누르면 달력 **아래에** 그날 항목이 보인다(다른 화면으로 넘어가지 않음): 표 하나(이름 | 전날 | 할 일 | 비고)에 사람마다 줄 하나(사람이 늘면 줄이 늘어남).
//  항목 하나 = 업무 하나(담당 = 그 사람).
//  · 전날 = 그 사람이 마지막으로 적은 날(연차·주말·휴일을 건너뜀, `prevDay`)부터 끝낸 것
//  · 안 끝난 지난 일은 **저절로 오늘 할 일**로 온다(빨간 배지에 원래 마감일, 마감일 값은 안 바꿈 — 지난 날 표에는 그대로 남음). 가져오기 버튼 없음
//  · 할 일 = 시작일~마감일 사이에 있는 안 끝난 것 + 그날 끝낸 것(줄 그음) + 입력칸(할 일 + 마감일, Enter)
//  · 비고 = 그날 그 사람 옆에 글로 적는 칸 (칸을 꽉 채움, 팀의 `remarks[날짜][이름]`, 칸을 벗어날 때 저장). @ 를 치면 이름 목록, @이름은 강조만(알림 없음)
//  항목 = 체크박스 + 그 자리에서 고치는 글(창이 뜨지 않음), 줄 끝 휴지통. 이슈 칸·대기 중 아이콘은 없다(막힌 건 비고에)
//  체크 = 완료(제출)·다시 누르면 완료 취소.
//  지난 날은 보기만 한다(추가·고치기·체크·삭제·비고 모두 막음). 오늘과 앞으로의 날만 적는다
//  사람(줄) = 팀 정보 "팀원"(`p.people`, 아직 없으면 나) + 고른 날에 할 일이 걸려 있는 담당. 이름 옆 x(팀장·관리자, 두 번) = 팀에서 내보내기
// 프로젝트 일정을 누르면: 팀장·관리자는 프로젝트에서 열 때와 같은 창(업무·일정 창, 산출물 창 — 그 자리에서 고침, 아래 Scrum 의 open),
//  팀원은 오른쪽 옆 패널에 그 항목의 메모만 (보기만 — 어떤 일인지 적어 둔 것)
//  업무 = 메모, 이슈 = 내용 / 원인 · 대응 방안, 산출물 = 메모
function Peek({ kind, id }) {
  const { S } = useStore();
  const doc = kind === "doc", x = (doc ? S.docs : S.tasks).find((v) => v.id === id);
  if (!x) return null;
  const r = !doc && x.riskId ? S.risks.find((v) => v.id === x.riskId) : null;
  const due = doc ? x.plan : x.due || x.start, memo = r ? [r.desc, r.plan].filter(Boolean).join("\n\n") : x.memo || "";
  return (
    <Modal title={E.projName(x.projectId)} side buttons={[{ l: "닫기", close: true }]}>
      <div className="pp-view">
        <div className="pp-h"><TypeIcon kind={doc ? "doc" : E.taskKind(x)} />{x.owner ? <Avatar name={x.owner} withName size={24} /> : null}{due ? <span className="muted small">{E.shortD(due)}</span> : null}</div>
        <div className="pp-edit">
          <input type="text" className="pp-ti" value={doc ? x.name : x.title} readOnly aria-label="이름" />
          <textarea value={memo} readOnly aria-label="메모" />
        </div>
      </div>
    </Modal>
  );
}

export default function Scrum() {
  useMe();   // 내 계정(이름·관리자)을 받은 뒤 다시 그림 — 받기 전에는 내 줄도 잠겨 보임
  const { S } = useStore();
  const t = E.today();
  const [day, setDay] = useState(t);
  // 보는 주·달(at)과 고른 날(day)은 따로: 앞뒤 화살표·달 고르기는 보는 곳만 옮기고(조회) 고른 날·아래 표는 그대로, 날을 누르거나 "오늘"을 눌러야 고른 날이 바뀜
  const [at, setAt] = useState(t);
  const go = (d) => { setDay(d); setAt(d); };
  // 보기: 주 = 그 주 7일 한 줄, 월 = 달 달력 — 어느 쪽이든 아래에 고른 날의 표. 달력 위 줄 맨 왼쪽 월 | 주 탭(.seg)으로 바꾼다(주로 바꾸면 고른 날의 주), 날을 눌러도 보기는 그대로. 이 브라우저에 기억
  const view = S.ui.dsView === "month" ? "month" : "week";
  const setView = (v) => { S.ui.dsView = v; E.persistUI(); E.render(); };
  const pick = (d) => go(d);   // 날을 눌러도 보기(주·월)는 그대로 — 아래 그날 표만 바뀜
  // 담당 프로젝트(팀 정보 "담당 프로젝트")의 업무·이슈·산출물: 달력(프로젝트 캘린더 모양) + 그날 표 위 한 줄 (사람 줄에는 넣지 않음)
  const teamsAll = (S.ui.pid !== "all" ? [E.proj(S.ui.pid)] : E.activeProjects()).filter(Boolean);
  const linked = new Set(teamsAll.flatMap((p) => p.projIds || []).filter((id) => { const q = E.proj(id); return q && !q.archived; }));
  // 누르면: 그 프로젝트를 맡은 팀의 팀장·관리자는 프로젝트에서 열 때와 같은 창(E.openItem — 이슈를 처리하는 업무도 업무·일정 창), 팀원은 메모만 보기(Peek)
  const open = (i) => (e) => {
    e.stopPropagation();
    const kind = i.kind === "doc" ? "doc" : "task";
    if (teamsAll.some((p) => (p.projIds || []).includes(i.pid) && E.canTeam(p))) E.openItem(kind, i.id);
    else openModal(Peek, { kind, id: i.id });
  };
  const all = S.tasks.filter(E.inScope);   // 표의 줄 = 팀 할 일만. 담당 프로젝트 것은 사람 줄에 넣지 않고 달력·표 위 "프로젝트 일정"에 공통으로 보여 주기만
  const one = S.ui.pid !== "all" ? E.proj(S.ui.pid) : null;
  const teams = one ? [one] : E.activeProjects();
  const people = teams.flatMap((p) => p.people || []);
  // 줄 = 팀원(아직 없으면 나) + 고른 날에 할 일이 걸려 있는 담당(내보낸 사람도 그날 기록은 남게)
  const onDay = (x) => (from(x) <= day && (x.due || FAR) >= day) || x.completedAt === day;
  const names = [...new Set([...(people.length ? people : [E.myName()]), ...all.filter((x) => x.owner && onDay(x)).map((x) => x.owner)].filter(Boolean))];
  // 내보내기: 팀장·관리자가 이름 옆 휴지통 (두 번). 팀장을 빼면 남은 첫 팀원이 팀장
  const boss = teams.every((p) => E.canTeam(p));   // 팀장·관리자는 모든 줄, 팀원은 자기 줄만 고침
  const kick = one && E.canTeam(one) ? (n) => { one.people = (one.people || []).filter((v) => v !== n); if (E.teamLead(one) === n || !one.people.includes(one.lead)) one.lead = one.people[0] || ""; E.commit(); E.toast(`${n} 내보냄`, true); } : null;
  const mine = one ? (one.projIds || []).map((id) => E.proj(id)).filter((p) => p && !p.archived) : [];   // 이 팀이 맡은 프로젝트 (팀 정보에서 고름) — 그 업무도 표·달력에 같이 보임
  // 달력: 고른 날이 있는 달. 항목은 마감일 칸에 (안 끝난 지난 것은 그 자리에서 빨강 — 가져와야 옮겨짐)
  const ym = at.slice(0, 7), [y, m] = ym.split("-").map(Number);
  const first = new Date(y, m - 1, 1), rows = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const start = E.fmtD(new Date(y, m - 1, 1 - first.getDay()));
  const days = Array.from({ length: rows * 7 }, (_, n) => E.addDays(start, n));
  const wk0 = E.addDays(at, -E.parseD(at).getDay()), shownDays = view === "week" ? days.slice(days.indexOf(wk0), days.indexOf(wk0) + 7) : days;
  // 달력 칸: 여러 날 걸친 일은 시작~마감을 **이어진 막대**로(주마다 같은 줄에 놓아 옆 칸과 이어짐), 하루짜리는 그 아래 블록.
  //  안 끝난 지난 일은 오늘 칸 하루짜리로. 색 = 그 팀 색
  const late = (x) => x.status !== "완료" && !x.noDue && x.due < t;   // 지연 = 마감일이 지난 것만 (마감일 없이 시작일 칸에 놓인 업무는 아님 — 캘린더 calItems 와 같은 기준)
  const span = (x) => (late(x) ? [t, t] : [from(x) > x.due ? x.due : from(x), x.due]);
  //  달력: 팀 할 일은 막대·블록(담당 동그라미), 담당 프로젝트에서 온 것은 **프로젝트 캘린더와 같은 모양**(종류 아이콘 + 이름 알약, 마감일 칸 하나, 지난 것 빨강 — `calItems` 그대로, 담당이 누구든)
  const shown = all.filter((x) => x.owner).map((x) => (x.due ? x : { ...x, due: x.start || "", noDue: true })).filter((x) => x.due).map((x) => ({ x, a: span(x)[0], b: span(x)[1] }));
  const pills = {};
  const pillsOf = (d) => pills[d] || [];
  if (linked.size) E.calItems(days[0], days[days.length - 1], [...linked], { task: 1, doc: 1 }).forEach((i) => (pills[i.date] = pills[i.date] || []).push(i));
  //  그날 표 위 공통 한 줄: 담당 프로젝트의 일정 가운데 그날 걸려 있는 것(시작~마감 사이, 시작일이 없으면 마감 7일 전부터 — 언제까지인지 날짜가 붙음) + 오늘 표에는 마감이 지났는데 안 끝난 것(빨강) — 누구 줄에도 넣지 않음
  const projAll = linked.size ? [...S.tasks.filter((x) => linked.has(x.projectId)).map((x) => ({ id: x.id, kind: E.taskKind(x), title: x.title, pid: x.projectId, start: x.start || "", due: x.due || "", owner: x.owner || "", done: x.status === "완료" })),
    ...S.docs.filter((d) => linked.has(d.projectId) && d.plan && d.status !== "해당없음").map((d) => ({ id: d.id, kind: "doc", title: d.name, pid: d.projectId, start: "", due: d.plan, owner: d.owner || "", done: d.status === "완료" }))] : [];
  //   마감일이 없는 업무는 지연이 아니다: 시작한 뒤로 끝낼 때까지 날짜 없이 보임 (시작일을 마감일처럼 빨갛게 세지 않음 — 대시보드 "마감 지연"과 같은 기준)
  const projDay = projAll.map((i) => ({ ...i, late: !i.done && !!i.due && i.due < t }))
    .filter((i) => (i.late ? day >= t : i.due ? (i.start || E.addDays(i.due, -7)) <= day && i.due >= day && !(i.done && i.due !== day) : !i.done && i.start && i.start <= day && day >= t))
    .sort((a, b) => b.late - a.late || (a.due || "9").localeCompare(b.due || "9"));
  // 디데이(제목 줄 오른쪽) = 안 끝난 것의 마감까지 남은 날. 따로 적는 값이 아니라 마감일에서 나온다 (팀 할 일 + 담당 프로젝트 것):
  //  숫자 셋만 보이고(지남 = 마감 지난 것 · 오늘 · 이번 주 = 내일부터 7일 — 대시보드 숫자 카드와 같은 묶음) 누르면 그 묶음 목록이 아래로 펼쳐짐
  const wkEnd = E.addDays(t, 7);
  const dds = [...all.filter((x) => x.status !== "완료" && x.due).map((x) => ({ id: x.id, kind: E.taskKind(x), title: x.title, due: x.due, owner: x.owner || "", team: x.projectId })),
    ...projAll.filter((i) => !i.done && i.due)].filter((i) => i.due <= wkEnd).sort((a, b) => a.due.localeCompare(b.due));
  const ddG = [["late", "지남", dds.filter((i) => i.due < t)], ["today", "오늘", dds.filter((i) => i.due === t)], ["week", "마감 임박", dds.filter((i) => i.due > t)]];
  const [ddOn, setDdOn] = useState(null);
  const ddList = ddG.find((g) => g[0] === ddOn)?.[2] || [];
  const ddBox = dds.length ? (
    <span className="ds-ddw">
      {ddG.map(([k, l, v]) => <button key={k} className={`ds-dday ${k}${ddOn === k ? " on" : ""}`} disabled={!v.length} onClick={() => setDdOn(ddOn === k ? null : k)}>{l}<b>{v.length}</b>{v.length && k !== "today" ? <span className="ds-ddn">{E.dday(v[0].due)}</span> : null}</button>)}
      {ddOn && ddList.length ? <>
        <i className="ds-ddbg" onClick={() => setDdOn(null)} />
        <div className="ds-ddpop">{ddList.map((i) => (
          <button key={`${i.kind}|${i.id}`} onClick={(e) => { setDdOn(null); if (i.pid) open(i)(e); else go(t); }}>
            <TypeIcon kind={i.kind} /><span className="ds-ddt">{i.title}</span>
            {i.owner ? <Avatar name={i.owner} size={20} /> : null}
            <span className="ds-p">{E.shortD(i.due)}</span>
            <b className={i.due < t ? "late" : i.due === t ? "today" : ""}>{E.dday(i.due)}</b>
          </button>))}
        </div>
      </> : null}
    </span>
  ) : null;
  const cells = {};   // 날짜 → { lanes: [막대|null…], one: [하루짜리…] }
  for (let w = 0; w < rows; w++) {
    const wk = days.slice(w * 7, w * 7 + 7), ends = [];
    wk.forEach((d) => (cells[d] = { lanes: [], one: shown.filter((v) => v.a === v.b && v.a === d) }));
    shown.filter((v) => v.a !== v.b && v.a <= wk[6] && v.b >= wk[0]).sort((p, q) => p.a.localeCompare(q.a) || p.x.id.localeCompare(q.x.id)).forEach((v) => {
      let n = ends.findIndex((e) => e < v.a); if (n < 0) n = ends.length;
      ends[n] = v.b;
      wk.forEach((d) => { if (d >= v.a && d <= v.b) cells[d].lanes[n] = v; });
    });
    wk.forEach((d) => { for (let n = 0; n < ends.length; n++) cells[d].lanes[n] ||= null; });
  }
  // 칸 폭: 표 머리의 칸 사이 줄을 끌어 늘리고 줄인다(이름·전날·비고 폭 px, 할 일이 나머지). 두 번 누르면 처음 폭. 이 브라우저에 기억
  const [cw, setCw] = useState(() => S.ui.dsCols || null);
  const grab = (i) => (e) => {
    e.preventDefault();
    const ths = [...e.currentTarget.closest("tr").children].map((el) => el.offsetWidth), x0 = e.clientX;
    const base = [ths[0], ths[1], ths[3]], all4 = ths[0] + ths[1] + ths[2] + ths[3];
    let cur = base;
    const move = (ev) => {
      const d = ev.clientX - x0, n = [...base], k = i === 2 ? 2 : i;
      n[k] = Math.max(k ? 120 : 96, Math.min(base[k] + (i === 2 ? -d : d), all4 - 320 - base.reduce((a, v, j) => a + (j === k ? 0 : v), 0)));
      setCw((cur = n));
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.classList.remove("ds-resizing"); S.ui.dsCols = cur; E.persistUI(); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); document.body.classList.add("ds-resizing");
  };
  const rz = (i) => <i className="ds-rz" title="끌어서 칸 폭 바꾸기" onPointerDown={grab(i)} onDoubleClick={() => { setCw(null); delete S.ui.dsCols; E.persistUI(); }} />;
  const tint = (x) => ({ "--c": E.proj(x.projectId)?.color || "var(--dim)" });
  const move = (n) => {
    if (view === "week") return setAt(E.addDays(at, n * 7));
    const v = E.fmtD(new Date(y, m - 1 + n, 1)); setAt(v.slice(0, 7) === t.slice(0, 7) ? t : v);
  };
  const head = <PageHead title={one ? one.name : `전체 ${E.spaceName()} 현황`} actions={<>{ddBox}{one ? <button className="btn" onClick={() => E.editProject(one.id)}>{E.spaceName()} 정보</button> : null}</>} />;
  const tags = mine.length ? <span className="f-right">{mine.map((p) => <span key={p.id} className="ptag"><i style={{ background: p.color }}></i>{p.name}</span>)}</span> : null;
  if (!teams.length) return <><PageHead title={`전체 ${E.spaceName()} 현황`} actions={E.canMake("team") ? <button className="btn primary" onClick={() => E.editProject()}><Icon n="add" />팀 추가</button> : null} /><div className="card"><div className="empty">팀이 아직 없어</div></div></>;
  return (
    <>
      {head}
      <div className="cal-bar">
        <div className="seg">{[["month", "월"], ["week", "주"]].map(([k, l]) => <button key={k} className={view === k ? "on" : ""} onClick={() => { if (k === "week") setAt(day); setView(k); }}>{l}</button>)}</div>
        
        <button className="btn sm icon-btn" onClick={() => move(-1)} title={view === "week" ? "이전 주" : "이전 달"} aria-label="이전"><Raw html={E.ICO_PREV} style={{ display: "contents" }} /></button>
        <MonthJump value={ym} onPick={(v) => { setAt(v === t.slice(0, 7) ? t : `${v}-01`); setView("month"); }}><b className="cal-title">{y}년 {m}월</b></MonthJump>
        <button className="btn sm icon-btn" onClick={() => move(1)} title={view === "week" ? "다음 주" : "다음 달"} aria-label="다음"><Raw html={E.ICO_NEXT} style={{ display: "contents" }} /></button>
        {" "}<button className="btn sm ghost" onClick={() => go(t)}>오늘</button>
        {tags}
      </div>
      <div className={`cal ds-cal${view === "week" ? " ds-week" : ""}`}>{/* 주 보기: 이 주 줄이 스크롤해도 위에 따라다님 — 사람 줄을 보면서 누가 뭘 하기로 했는지 같이 봄 */}
        {[..."일월화수목금토"].map((d, i) => <div key={d} className={`dow ${i === 0 ? "sun" : i === 6 ? "sat" : ""}`}>{d}</div>)}
        {shownDays.map((d) => {
          const dt = E.parseD(d), hol = E.holidayName(d), { lanes, one } = cells[d];   // 칸마다 전부 보임 (줄이지 않음 — 길어져도 어떤 일이 있는지 다 보이게)
          const cls = (x) => (x.status === "완료" ? " done" : late(x) ? " late" : "");
          return (
            <div key={d} className={`day ${dt.getMonth() !== m - 1 ? "out" : ""} ${d === t ? "today" : ""} ${d === day ? "sel" : ""}`} onClick={() => pick(d)}>
              {" "}<div className={`num ${dt.getDay() === 0 || hol ? "sun" : dt.getDay() === 6 ? "sat" : ""}`}>{dt.getDate()}</div>
              {hol ? <span className="hol">{hol}</span> : null}
              {lanes.map((v, n) => (v
                ? <div key={v.x.id} className={`ds-blk bar${d === v.a ? " a" : ""}${d === v.b ? " b" : ""}${cls(v.x)}`} style={tint(v.x)} title={`${v.x.owner} · ${v.x.title} (${E.shortD(v.a)} ~ ${E.shortD(v.b)})`}>
                    {d === v.a || dt.getDay() === 0 ? <>{v.x.owner ? <Avatar name={v.x.owner} size={16} /> : null}<span>{v.x.title}</span></> : null}
                  </div>
                : <div key={n} className="ds-blk gap"></div>))}
              {one.map(({ x }) => (
                <div key={x.id} className={`ds-blk${cls(x)}`} style={tint(x)} title={`${x.owner} · ${x.title}`}>{x.owner ? <Avatar name={x.owner} size={16} /> : null}<span>{x.title}</span></div>
              ))}
              {pillsOf(d).map((i, n) => <div key={`${i.kind}|${i.id}|${n}`} className={`pill ${i.done ? "done" : ""} ${i.late ? "late" : ""}`} title={`${E.projName(i.pid)} · ${i.title}`} onClick={open(i)}><TypeIcon kind={i.icon || i.kind} />{i.title}</div>)}
            </div>
          );
        })}
      </div>
      <><div className="ds-day">{Number(day.slice(5, 7))}월 {Number(day.slice(8))}일 ({E.wd(day)})</div>
      {[["지남", projDay.filter((i) => i.late)], ["진행 중", projDay.filter((i) => !i.late)]].map(([l, v]) => v.length ? <div key={l} className="ds-proj"><b className={`ds-pl${l === "지남" ? " late" : ""}`}>{l}</b>{v.map((i) => <div key={`${i.kind}|${i.id}`} className={`pill ${i.done ? "done" : ""} ${i.late ? "late" : ""}`} title={E.projName(i.pid)} onClick={open(i)}><TypeIcon kind={i.kind} />{i.title}{i.due ? <span className={i.late ? "badge ds-late" : "ds-p"}>{!i.late && i.due > day ? "~" : ""}{E.shortD(i.due)}</span> : null}<span className="ds-p">{E.projName(i.pid)}</span></div>)}</div> : null)}
      <div className="card ds-tbl"><div className="tbl-wrap"><table className="t">
        {cw ? <colgroup><col style={{ width: cw[0] }} /><col style={{ width: cw[1] }} /><col /><col style={{ width: cw[2] }} /></colgroup> : null}
        <thead><tr><th>이름{rz(0)}</th><th>전날{rz(1)}</th><th>{day === t ? "오늘 할 일" : "할 일"}{rz(2)}</th><th>비고</th></tr></thead>
        <tbody>{names.map((n) => <Person key={n + day} name={n} names={names} day={day} today={t} tasks={all} teams={teams} own={boss || n === E.myName()} onKick={kick && people.includes(n) ? () => kick(n) : null} />)}</tbody>
      </table></div></div></>
    </>
  );
}

const FAR = "9999-12-31";

const from = (x) => x.start || x.due || (x.createdAt || "").slice(0, 10);

// 전날 = 이 사람이 고른 날 전에 마지막으로 적은 날 (시작·마감·끝낸 날 가운데 가장 늦은 날). 어제가 아니라 — 연차·주말·휴일을 건너뜀
function prevDay(mine, day) {
  let p = "";
  mine.forEach((x) => [x.start, x.due, x.completedAt].forEach((d) => { if (d && d < day && d > p) p = d; }));
  return p;
}

function Person({ name, names, day, today, tasks, teams, own, onKick }) {
  const [pid, setPid] = useState(E.S.ui.pid !== "all" ? E.S.ui.pid : teams[0]?.id || "");
  const [text, setText] = useState("");
  const [due, setDue] = useState(day);
  const mine = tasks.filter((x) => x.owner === name);
  const ro = day < today || !own;   // 지난 날·남의 줄은 보기만
  const prev = prevDay(mine, day);
  const did = prev ? mine.filter((x) => x.status === "완료" && x.completedAt >= prev && x.completedAt < day) : [];
  const open = (x) => x.status !== "완료";
  const left = day === today ? mine.filter((x) => open(x) && x.due && x.due < day).sort((a, b) => a.due.localeCompare(b.due)) : [];   // 안 끝난 지난 일 = 저절로 오늘 할 일 (마감일은 그대로 두고 보이기만)
  const todo = mine.filter((x) => (from(x) <= day && (x.due || FAR) >= day) || (x.status === "완료" && x.completedAt === day));   // 끝낸 것도 그 자리에 남는다 (줄만 그음)
  const add = () => {
    const title = text.trim(); if (!title || !pid) return;
    const at = new Date().toISOString(), end = due && due >= day ? due : day;
    E.S.tasks.push({ id: E.uid("t"), code: E.nextTaskCode(pid), projectId: pid, title, status: "진행중", stage: "", priority: "mid", start: day, due: end, owner: name, memo: "", log: [], createdAt: at, updatedAt: at, createdBy: E.myName() });
    setText(""); setDue(day); E.commit();
  };
  // 비고 = 그날 그 사람 옆에 적는 글. 팀(프로젝트)의 `remarks[날짜][이름]` 에, 칸을 벗어날 때 저장
  //  어느 팀에 적나: 그날 이 사람 비고가 이미 있는 팀, 없으면 이 사람이 팀원인 팀(없으면 첫 팀) — 할 일 입력칸의 팀 셀렉트와 상관없음
  const team = teams.find((p) => p.remarks?.[day]?.[name]) || teams.find((p) => (p.people || []).includes(name)) || teams[0];
  const saved = team?.remarks?.[day]?.[name] || "";
  const [note, setNote] = useState(saved), [base, setBase] = useState(saved);
  if (saved !== base) { setBase(saved); if (note === base) setNote(saved); }   // 다른 사람이 고친 비고를 받음 (내가 고치는 중이 아니면) — 옛 글로 덮어쓰지 않게
  const saveNote = () => {
    if (!team || note === saved) return;
    const r = { ...(team.remarks || {}) }, d = { ...(r[day] || {}) };
    if (note.trim()) d[name] = note; else delete d[name];
    if (Object.keys(d).length) r[day] = d; else delete r[day];
    team.remarks = r; E.commit();
  };
  // @이름: 커서 바로 앞이 "@글자"면 이름 목록, 고르면 그 자리에 넣음
  const ta = useRef(null), [at, setAt] = useState(null);
  const typed = (e) => { setNote(e.target.value); const m = /@([^\s@]*)$/.exec(e.target.value.slice(0, e.target.selectionStart)); setAt(m ? m[1] : null); };
  const hits = at === null ? [] : names.filter((n) => n.includes(at));
  const pick = (n) => {
    const el = ta.current, pos = el.selectionStart, head = note.slice(0, pos).replace(/@[^\s@]*$/, `@${n} `);
    setNote(head + note.slice(pos)); setAt(null);
    setTimeout(() => { el.focus(); el.setSelectionRange(head.length, head.length); });
  };
  const marks = note.split(new RegExp(`(@(?:${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")}))`)).map((v, i) => (i % 2 ? <mark key={i}>{v}</mark> : v));
  const put = (x, status) => { const was = x.status; x.status = status; E.markDone(x, was); x.updatedAt = new Date().toISOString(); E.commit(); };
  const list = [...left.map((x) => [x, true]), ...todo.map((x) => [x, false])];   // 넘어온 지난 일이 위
  const row = (x, late, grip) => {
    const done = x.status === "완료" && (!ro || (x.completedAt || "") <= day);   // 지난 날은 그날 기준: 그 뒤에 끝낸 것은 그날에는 안 끝난 것으로
    return (
      <div key={x.id} className={`ds-row${done ? " done" : ""}${late ? " late" : ""}`}>
        <input type="checkbox" checked={done} disabled={ro} onChange={() => put(x, done ? "진행중" : "완료")} title={done ? "완료 취소" : "완료(제출)"} />
        <input type="text" className="ds-t" defaultValue={x.title} key={x.title} aria-label="할 일" readOnly={ro}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.target.blur(); }}
          onBlur={(e) => { const v = e.target.value.trim(); if (!v) e.target.value = x.title; else if (v !== x.title) { x.title = v; x.updatedAt = new Date().toISOString(); E.commit(); } }} />
        <label className={`ds-due${late ? " badge ds-late" : " ds-p"}`} title={grip ? "마감일 바꾸기" : undefined}>
          {!late && x.due > day ? "~" : ""}{E.shortD(x.due)}
          {grip ? <input type="date" value={x.due || ""} min={day} aria-label="마감일" onChange={(e) => { const v = e.target.value; if (!v || v === x.due || v < day) return; x.due = v; if ((x.start || "") > v) x.start = v; x.updatedAt = new Date().toISOString(); E.commit(); }} /> : null}
        </label>
        {teams.length > 1 ? <span className="ds-p">{E.projName(x.projectId)}</span> : null}
        {x.createdBy && x.createdBy !== x.owner ? <span className="ds-p" title={`${x.createdBy}이(가) 기록`}>{x.createdBy} 기록</span> : null}
        {ro ? null : <DelIcon className="ds-del" onDel={() => E.delWork("task", x.id)} />}
      </div>
    );
  };
  return (
    <tr>
      <td className="ds-name"><Avatar name={name} withName size={24} />{onKick ? <DelIcon className="ds-kick" title="팀에서 내보내기" onDel={onKick} /> : null}</td>
      <td>
        {did.length ? <div className="ds-prev">{E.shortD(prev)}</div> : null}
        {did.map((x) => row(x))}
        {did.length ? null : <span className="ds-none">-</span>}
      </td>
      <td>
        {list.map(([x, late]) => row(x, late, !ro))}
        {ro ? (todo.length || left.length ? null : <span className="ds-none">-</span>) : <div className="ds-add">
          {teams.length > 1 ? <select value={pid} onChange={(e) => setPid(e.target.value)}>{teams.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select> : null}
          <input type="text" value={text} placeholder="할 일" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) add(); }} />
          <input type="date" value={due} min={day} title="마감일" aria-label="마감일" onChange={(e) => setDue(e.target.value)} />
        </div>}
      </td>
      <td className="ds-note-td">
        <div className="ds-note">
          <div className="ds-note-bg" aria-hidden="true">{marks}{"\n"}</div>
          <textarea ref={ta} value={note} aria-label="비고" readOnly={ro} onChange={typed} onBlur={() => { saveNote(); setTimeout(() => setAt(null), 150); }}
            onKeyDown={(e) => { if (hits.length && e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); pick(hits[0]); } else if (e.key === "Escape") setAt(null); }} />
          {hits.length ? <div className="ds-at">{hits.map((n) => <button key={n} onMouseDown={(e) => { e.preventDefault(); pick(n); }}><Avatar name={n} withName size={20} /></button>)}</div> : null}
        </div>
      </td>
    </tr>
  );
}
