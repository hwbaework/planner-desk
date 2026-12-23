import { useState } from "react";
import * as E from "../legacy/engine.js";
import { Avatar, TypeIcon } from "./ui.jsx";

// 디데이 칸 = 화면 제목 줄 오른쪽 숫자 셋 (지남 · 오늘 · 마감 임박 = 내일부터 7일, 대시보드 숫자 카드와 같은 묶음). 데일리 스크럼·프로젝트 캘린더가 같이 쓴다
//  따로 적는 값이 아니라 마감일에서 나온다: items = 안 끝났고 마감일이 있는 것 [{ id, kind(아이콘), title, due, owner }]
//  걸린 것이 없어도 칸은 늘 보인다 (0건은 흐리게 — 없다는 것도 알 수 있게)
//  칸 = 건수 + 그 묶음에서 가장 급한 디데이(지남 = 가장 오래 지난 D+5, 마감 임박 = 가장 가까운 D-3), 누르면 그 묶음 목록이 아래로, 줄을 누르면 onOpen
export function DdayChips({ items, onOpen }) {
  const [on, setOn] = useState(null);
  const t = E.today(), end = E.addDays(t, 7);
  const list = items.filter((i) => i.due && i.due <= end).sort((a, b) => a.due.localeCompare(b.due));
  // 묶음마다 무엇을 세는지는 마우스를 올리면 (마감 임박 = 7일 안만 — 그보다 먼 마감은 안 셈)
  const G = [["late", "지남", list.filter((i) => i.due < t), "마감이 지났는데 안 끝난 것"], ["today", "오늘", list.filter((i) => i.due === t), "오늘 마감인 안 끝난 것"], ["week", "마감 임박", list.filter((i) => i.due > t), `내일부터 7일 안(~${E.shortD(end)}) 마감만 — 그 뒤 마감은 안 보임`]];
  const shown = G.find((g) => g[0] === on)?.[2] || [];
  return (
    <span className="ds-ddw">
      {G.map(([k, l, v, tip]) => <button key={k} title={tip} className={`ds-dday ${k}${on === k ? " on" : ""}`} aria-disabled={!v.length} onClick={() => v.length && setOn(on === k ? null : k)}>{l}<b>{v.length}</b>{v.length && k !== "today" ? <span className="ds-ddn">{E.dday(v[0].due)}</span> : null}</button>)}
      {on && shown.length ? <>
        <i className="ds-ddbg" onClick={() => setOn(null)} />
        <div className="ds-ddpop">{shown.map((i) => (
          <button key={`${i.kind}|${i.id}`} onClick={(e) => { setOn(null); onOpen(i, e); }}>
            <TypeIcon kind={i.kind} /><span className="ds-ddt">{i.title}</span>
            {i.owner ? <Avatar name={i.owner} size={20} /> : null}
            <span className="ds-p">{E.shortD(i.due)}</span>
            <b className={i.due < t ? "late" : i.due === t ? "today" : ""}>{E.dday(i.due)}</b>
          </button>))}
        </div>
      </> : null}
    </span>
  );
}
