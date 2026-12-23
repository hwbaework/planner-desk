import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { openModal } from "../lib/modal.js";
import { Modal } from "./Modal.jsx";

// 휴지통 (관리자만). 지운 항목은 서버가 담아 둔다. 여기서는 보고, 되살리고, 완전히 지운다.
const KIND = { projects: "프로젝트", tasks: "업무·일정", recurring: "정기 업무", datas: "데이터 협의", tcs: "테스트 케이스", reqs: "요구사항", risks: "이슈·리스크", docs: "산출물", handoffs: "개발 전달", screens: "화면", wbs: "WBS", funcs: "기능", notes: "메모·회의록" };
const nameOf = (x) => x.title || x.name || x.code || x.id;
const when = (t) => { const d = new Date(t), p = (n) => String(n).padStart(2, "0"); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const call = (body) => fetch("/api/trash", body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" })
  .then((r) => (r.ok ? r.json() : null)).catch(() => null);

export const openTrash = () => openModal(TrashModal);

// 없앤 기능의 데이터(화면·기능·TC·데이터 협의·예전 전달·일정·메모)는 되살려도 보일 곳이 없으므로 되살리기 없음
const GONE = ["screens", "funcs", "tcs", "datas", "handoffs", "events", "notes"];

function TrashModal() {
  const [items, setItems] = useState(null);
  const [sure, setSure] = useState("");   // 두 번 눌러야 지워지는 버튼: 지금 한 번 눌린 것
  const take = (d) => { if (d) setItems(d.items); };
  useEffect(() => { call().then(take); }, []);

  // 되살리기 = 그 항목을 다시 저장 (서버가 휴지통에서 뺌). 프로젝트는 같이 지워진 항목도 함께
  const restore = (it) => {
    const back = it.col === "projects" ? [it, ...items.filter((x) => x.col !== "projects" && !GONE.includes(x.col) && x.data.projectId === it.id && Math.abs((x.at || 0) - (it.at || 0)) < 10000)] : [it];   // 프로젝트와 같이(같은 때) 지워진 것만
    back.forEach((x) => { if (!E.S[x.col].some((y) => y.id === x.id)) E.S[x.col].push(x.data); });
    E.commit();
    setItems(items.filter((x) => !back.includes(x)));
    E.toast(back.length > 1 ? `되살렸어 (${back.length}개)` : "되살렸어", true);
  };
  const twice = (key, fn) => () => { if (sure !== key) { setSure(key); return; } setSure(""); fn(); };
  const purge = (it) => call({ act: "purge", col: it.col, id: it.id }).then(take);
  const empty = () => call({ act: "empty" }).then(take);

  const n = items?.length || 0;
  return (
    <Modal title={`휴지통${n ? " · " + n : ""}`} wide buttons={[
      ...(n && E.isOwner() ? [{ l: sure === "all" ? "한 번 더 누르면 전부 삭제" : "비우기", cls: "left danger", fn: twice("all", empty) }] : []),
      { l: "닫기", close: true },
    ]}>
      {!items ? <div className="empty">불러오는 중</div> : !n ? <div className="empty">비어 있어</div> : (
        <div className="tbl-wrap"><table className="t">
          <tbody>
            {items.map((it) => {
              const key = it.col + ":" + it.id;
              return (
                <tr key={key}>
                  <td><span className="muted small">{KIND[it.col] || it.col}</span>{" "}{nameOf(it.data)}</td>
                  <td className="nowrap small muted">{it.by} · {when(it.at)}</td>
                  <td className="nowrap" style={{ textAlign: "right" }}>
                    {GONE.includes(it.col) ? null : <><button className="btn sm" onClick={() => restore(it)}>되살리기</button>{" "}</>}
                    {E.isOwner() ? <button className="btn sm danger" onClick={twice(key, () => purge(it))}>{sure === key ? "한 번 더 누르면 삭제" : "완전 삭제"}</button> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table></div>
      )}
    </Modal>
  );
}
