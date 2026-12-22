import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { PageHead, TypeIcon, Raw, MonthJump, Icon } from "../components/ui.jsx";
import { DdayChips } from "../components/Dday.jsx";

export const tabs = ["cal"];

const openItem = (i) => E.openItem(i.kind, i.id);

const rerender = () => { E.persistUI(); E.render(); };

// 오프라인판 projTag

function CalPill({ i }) {
  const tag = E.CAL_TAG[i.kind];
  const drag = true;   // 정기 업무도 끌 수 있음: 요일(매월은 날짜)이 바뀜 (calDrop)
  const title = `${E.projName(i.pid)} · ${(tag ? tag + " · " : "") + i.title}${i.late ? ` · ${E.calDays(i.date)}일 지남` : ""}${drag ? " · 끌어서 날짜 변경" : ""}`;
  return (
    <div className={`pill ${i.done ? "done" : ""} ${i.late ? "late" : ""}`} title={title}
      {...(drag ? { draggable: "true", onDragStart: (e) => E.calDrag(e.nativeEvent, `${i.kind}|${i.id}|${i.date}|${i.edge || ""}`) } : {})}
      onClick={(e) => { e.stopPropagation(); openItem(i); }}>
      <TypeIcon kind={i.icon || i.kind} />{i.title}
    </div>
  );
}

function CalIssueBtn({ i }) {
  const { S } = useStore();
  const r = S.risks.find((x) => x.srcRef === `${i.kind}:${i.id}`);
  return r
    ? <button className="btn sm ghost" onClick={(e) => { e.stopPropagation(); E.editRisk(r.id); }} title="이 항목으로 등록한 이슈">{r.code}</button>
    : <button className="btn sm" onClick={(e) => { e.stopPropagation(); E.calToIssue(i.kind, i.id, i.date); }}>이슈로</button>;
}

function ItemList({ items, showDate }) {
  if (!items.length) return <div className="empty">일정 없음</div>;
  return items.map((i, n) => (
    <div key={`${i.kind}|${i.id}|${i.date}|${i.edge || ""}|${n}`} className="alert cursor-pointer" onClick={() => openItem(i)}>
      <span className="ic" style={{ background: E.projColor(i.pid) }}></span>
      <div className="body">
        {" "}<div className="d">
          {showDate ? <><b>{E.shortD(i.date)}</b> · </> : null}
          {E.CAL_TAG[i.kind]} · {E.projName(i.pid)}
          {i.late ? <span className="late-tag">{E.calDays(i.date)}일 지남</span> : null}
        </div>
        {" "}<div className={`tt ${i.done ? "line-through text-(--faint)" : ""}`}>
          <TypeIcon kind={i.icon || i.kind} /><span className="tlabel">{i.title}</span>
        </div>
      </div>
      {i.late ? <CalIssueBtn i={i} /> : null}
    </div>
  ));
}

function UpcomingList({ pid, n }) {
  const t = E.today();
  const items = E.calUniq(E.calItems(t, E.addDays(t, n), pid, { task: 1, doc: 1, recur: 1 }).filter((i) => !i.done)).slice(0, 25);
  return <ItemList items={items} showDate />;
}

export default function Calendar() {
  const { S } = useStore();
  const set = E.projSet(), pid = set.length ? set : null;
  const ym = S.ui.calMonth || E.today().slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const rows = Math.ceil((first.getDay() + new Date(y, m, 0).getDate()) / 7);
  const start = E.fmtD(new Date(y, m - 1, 1 - first.getDay()));
  const byDay = {};
  E.calItems(start, E.addDays(start, rows * 7 - 1), pid).forEach((i) => (byDay[i.date] = byDay[i.date] || []).push(i));
  const t = E.today(), sel = S.ui.calSel || t;
  // 캘린더에서 추가 = 업무 추가 (업무 창 그대로). 시작일은 항상 오늘, 누른 날짜는 마감일로 (지난 날짜를 누르면 그 날이 시작일)
  const addOn = (d) => E.editTask(null, { start: d < t ? d : t, due: d });
  const monthItems = E.calUniq(E.calItems(`${ym}-01`, E.fmtD(new Date(y, m, 0)), pid));
  const selItems = E.calItems(sel, sel, pid);
  const days = Array.from({ length: rows * 7 }, (_, n) => E.addDays(start, n));
  // 디데이(제목 줄 오른쪽 숫자 셋, 데일리 스크럼과 같은 부품) = 지금 보는 프로젝트의 안 끝난 업무·이슈·산출물
  const dds = [...S.tasks.filter((x) => E.inScope(x) && x.status !== "완료" && x.due).map((x) => ({ id: x.id, kind: E.taskKind(x), title: x.title, due: x.due, owner: x.owner || "" })),
    ...S.docs.filter((d) => E.inScope(d) && d.plan && !["완료", "해당없음"].includes(d.status)).map((d) => ({ id: d.id, kind: "doc", title: d.name, due: d.plan, owner: d.owner || "" }))];

  return (
    <>
      <PageHead title="캘린더" actions={<><DdayChips items={dds} onOpen={(i) => E.openItem(i.kind === "doc" ? "doc" : "task", i.id)} /><button className="btn primary" onClick={() => addOn(t)}><Icon n="add" />일정 추가</button></>} />
      <div className="cal-bar">
        <button className="btn sm icon-btn" onClick={() => E.calMove(-1)} title="이전 달" aria-label="이전 달"><Raw html={E.ICO_PREV} style={{ display: "contents" }} /></button>
        <MonthJump value={ym} onPick={(v) => { S.ui.calMonth = v; rerender(); }}><b className="cal-title">{y}년 {m}월</b></MonthJump>
        <button className="btn sm icon-btn" onClick={() => E.calMove(1)} title="다음 달" aria-label="다음 달"><Raw html={E.ICO_NEXT} style={{ display: "contents" }} /></button>
        {" "}<button className="btn sm ghost" onClick={() => { S.ui.calMonth = ""; S.ui.calSel = ""; E.render(); }}>오늘</button>
        <span className="f-right">
          {E.CAL_KINDS.map(([k, l]) => (
            <button key={k} className={`chip kchip ${S.ui.calKinds[k] ? "active" : ""}`}
              onClick={() => { S.ui.calKinds[k] = S.ui.calKinds[k] ? 0 : 1; rerender(); }}
              title={S.ui.calKinds[k] ? "누르면 숨기기" : "누르면 보이기"}><TypeIcon kind={k} />{l}</button>
          ))}
        </span>
      </div>
      <div className="cal">
        {[..."일월화수목금토"].map((d, i) => <div key={d} className={`dow ${i === 0 ? "sun" : i === 6 ? "sat" : ""}`}>{d}</div>)}
        {days.map((d) => {
          const dt = E.parseD(d), list = byDay[d] || [], hol = E.holidayName(d);
          return (
            <div key={d} className={`day ${dt.getMonth() !== m - 1 ? "out" : ""} ${d === t ? "today" : ""} ${d === sel ? "sel" : ""}`}
              onClick={() => E.calPick(d)}
              onDoubleClick={(e) => { if (!e.target.closest(".pill")) addOn(d); }}   // 빈 곳 더블클릭 = 그 날 일정 추가
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("drop"); }}
              onDragLeave={(e) => e.currentTarget.classList.remove("drop")}
              onDrop={(e) => { e.currentTarget.classList.remove("drop"); E.calDrop(e.nativeEvent, d); }}>
              {" "}<div className={`num ${dt.getDay() === 0 || hol ? "sun" : dt.getDay() === 6 ? "sat" : ""}`}>{dt.getDate()}</div>
              {hol ? <span className="hol">{hol}</span> : null}
              {list.length ? <div className="dn">{list.length}</div> : null}
              {list.slice(0, 4).map((i, n) => <CalPill key={`${i.kind}|${i.id}|${i.edge || ""}|${n}`} i={i} />)}
              {list.length > 4 ? <div className="more">+{list.length - 4}건 더</div> : null}
            </div>
          );
        })}
      </div>
      <div className="card cal-agenda">
        <div className="card-h"><h3>{m}월 일정</h3><span className="sub">{monthItems.length}건</span></div>
        <ItemList items={monthItems} showDate />
      </div>
      <div className="grid2 mt-4">
        <div className="card">
          <div className="card-h"><h3>{sel} ({E.wd(sel)})</h3><span className="sub">{selItems.length}건</span>
            {" "}<div className="actions">
              <button className="btn sm" onClick={() => addOn(sel)}><Icon n="add" />일정 추가</button>
            </div>
          </div>
          <ItemList items={selItems} showDate={false} />
        </div>
        {" "}<div className="card">
          <div className="card-h"><h3>다가오는 14일</h3></div>
          <UpcomingList pid={pid} n={14} />
        </div>
      </div>
    </>
  );
}
