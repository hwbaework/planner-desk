import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { PageHead, Icon } from "../components/ui.jsx";

function NeedProject({ what }) {
  const ps = E.activeProjects();
  return (
    <div className="card">
      <div className="card-h"><h3>{what}은(는) 프로젝트별로 관리해</h3></div>
      <div className="card-b">
        {ps.length ? ps.map((p) => (
          <div key={p.id} className="proj" onClick={() => E.selProject(p.id)}><span className="dot" style={{ background: p.color }}></span><span className="nm">{p.name}</span></div>
        )) : <div className="empty">프로젝트가 없어</div>}
      </div>
    </div>
  );
}

// 요구사항 추적표: 구분이 요구사항인 업무 → 화면 → 테스트 (오프라인판 renderReqs)
export const tabs = ["reqs"];

export default function Reqs() {
  const { S } = useStore();
  if (S.ui.pid === "all") return <><PageHead title="요구사항 추적표" /><NeedProject what="요구사항" /></>;
  const pid = S.ui.pid, q = (S.ui.reqQ || "").toLowerCase();
  let list = E.reqTasks(pid);
  if (q) list = list.filter((r) => ((r.code || "") + r.title + (r.memo || "") + (r.link || "")).toLowerCase().includes(q));
  list.sort((a, b) => String(a.code).localeCompare(String(b.code), "ko", { numeric: true }));
  const work = E.workItems(pid);
  const stName = (t) => {
    const w = work.find((x) => x.kind === "task" && x.x.id === t.id);
    return w ? (E.workDone(w) ? "완료" : w.flow < 0 ? "일반" : E.flowSteps()[w.flow]) : t.stage || "-";
  };
  const Muted = () => <span className="muted">-</span>;

  return (
    <>
      <PageHead title="요구사항 추적표" actions={<>
        <button className="btn" onClick={() => E.selTab("tasks")}>← 업무</button>
        <button className="btn" onClick={() => E.exportReqCsv()}>CSV</button>
        <button className="btn primary" onClick={() => E.editTask(null, { kind: "req", _one: 1 })}><Icon n="add" />요구사항 추가</button>
      </>} />
      <div className="filters">
        <input className="search" placeholder="요구사항 검색" defaultValue={S.ui.reqQ || ""}
          onInput={(e) => { S.ui.reqQ = e.target.value; clearTimeout(window._q); window._q = setTimeout(() => E.render(), 250); }} />
      </div>
      <div className="card"><div className="tbl-wrap"><table className="t">
        <thead><tr><th>요구사항</th><th>단계</th><th>관련 WBS</th></tr></thead>
        <tbody>
          {list.length ? list.map((r) => {
            const w = r.wbsId && S.wbs.find((x) => x.id === r.wbsId);
            return (
              <tr key={r.id} className="row-click" onClick={(e) => E.rowClick(e.nativeEvent, () => E.editTask(r.id))}>
                <td>{r.code ? <span className="code-tag">{r.code}</span> : null}<span className="link" onClick={() => E.editTask(r.id)}>{r.title}</span></td>
                <td className="small nowrap">{stName(r)}</td>
                <td className="small nowrap">{w ? `${w.wid || w.code} ${w.title}` : <Muted />}</td>
              </tr>
            );
          }) : <tr><td colSpan={3} className="empty">요구사항이 없어</td></tr>}
        </tbody>
      </table></div></div>
    </>
  );
}
