import * as E from "../legacy/engine.js";
import { TypeIcon } from "../components/ui.jsx";

// 주간보고 위 주간 간트: 그 주 7일에 걸친 일정·업무·WBS·개발·데이터·산출물 (캘린더와 같은 calItems, 새 데이터 없음)
//  색은 종류 아이콘(TYPE_ICON)과 같은 색. 끝난 것은 흐리게, 지난 것은 빨간 테두리
// 줄을 누르면 그 항목 창으로 (calItems 의 click 과 같은 함수: editTask('id') 등)
const go = (c) => { const m = /^(\w+)\('([^']*)'\)$/.exec(c || ""); if (m && typeof E[m[1]] === "function") E[m[1]](m[2]); };

export default function WeekGantt({ from, pids }) {
  const days = Array.from({ length: 7 }, (_, i) => E.addDays(from, i)), to = days[6], t = E.today();
  const kinds = { event: 1, task: 1, data: 1, ho: 1, doc: 1, recur: 1, wbs: 1 };
  const rows = new Map();
  for (const i of E.calItems(from, to, pids, kinds)) {
    const k = i.kind + ":" + i.id + (i.kind === "recur" ? ":" + i.date : "");
    const r = rows.get(k);
    if (r) { r.a = r.a < i.date ? r.a : i.date; r.b = r.b > i.date ? r.b : i.date; r.done = r.done && i.done; r.late ||= i.late; continue; }
    const w = i.kind === "wbs" && E.S.wbs.find((x) => x.id === i.id);
    const a = w ? (w.start > from ? w.start : from) : i.date, b = w ? (w.end < to ? w.end : to) : i.date;
    rows.set(k, { kind: i.kind === "ho" && i.icon === "bug" ? "bug" : i.kind, title: w ? w.title : i.title, a, b, done: !!i.done, late: !!i.late, click: i.click });
  }
  // 이 주를 통째로 지나가는 긴 업무·WBS 도 (캘린더는 마감일에만 보이므로) 그 주 안 구간으로
  const inP = (x) => pids.includes(x.projectId);
  const span = (kind, x, s0, e0, title, done) => {
    if (!s0 || !e0 || s0 > to || e0 < from) return;
    const k = kind + ":" + x.id, a = s0 > from ? s0 : from, b = e0 < to ? e0 : to, r = rows.get(k);
    if (r) { r.a = a; r.b = b; return; }
    rows.set(k, { kind, title, a, b, done, late: !done && e0 < t, click: `${kind === "wbs" ? "editWBS" : "editTask"}('${x.id}')` });
  };
  E.S.tasks.filter(inP).forEach((x) => span("task", x, x.start, x.due, x.title, x.status === "완료"));
  E.S.wbs.filter(inP).forEach((x) => span("wbs", x, x.start, x.end, x.title, E.wbsLeafProg(x).progress >= 100));
  const list = [...rows.values()].sort((x, y) => x.a.localeCompare(y.a) || x.b.localeCompare(y.b));
  if (!list.length) return null;
  const col = (d) => days.indexOf(d) + 2;
  return (
    <div className="wg">
      <div className="wg-h"><span></span>{days.map((d) => <span key={d} className={d === t ? "on" : ""}>{E.wd(d)} {d.slice(8)}</span>)}</div>
      <div className="wg-b">
        {list.map((r, i) => (
          <div key={i} className="wg-r" onClick={() => go(r.click)} title="열기">
            <span className="wg-n"><TypeIcon kind={r.kind} />{r.title}</span>
            <i className={`wg-bar${r.done ? " done" : ""}${r.late ? " late" : ""}`} title={r.title}
              style={{ gridColumn: `${col(r.a)} / ${col(r.b) + 1}`, background: (E.TYPE_ICON[r.kind] || E.TYPE_ICON.task)[0] }} />
          </div>
        ))}
      </div>
    </div>
  );
}
