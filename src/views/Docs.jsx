import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { PageHead, Badge, TypeIcon, ChangeInput, IconBtn, Icon, DelIcon } from "../components/ui.jsx";
import { ColMenu } from "../components/ColMenu.jsx";

// 표 칸: 처음엔 산출물·담당·마감일만 (많으면 쓰기 힘듦). 나머지는 표 머리 오른쪽 버튼으로 켬, 값은 산출물 창에서도 고침
// 숨긴 칸은 이 브라우저에 기억 (S.ui.docHide, 안 정했으면 DOC_HIDE)
const DOC_COLS = [["owner", "담당", 120], ["plan", "마감일", 150], ["sent", "완료", 64], ["path", "파일 위치", 140]];   // 담당·날짜가 잘리지 않는 폭. 공유·승인 칸은 없음 (날짜는 상태로 자동, 승인자는 메모)
const DOC_HIDE = ["path"];   // 버전은 표에 두지 않음 (산출물 창에만)

export const tabs = ["docs"];


// 오프라인판 reqChip
function ReqChip({ pid }) {
  const l = E.reqTasks(pid); if (!l.length) return null;
  return <>{" "}<span className="chip-ref cursor-pointer" onClick={() => E.selTab("reqs")} title="요구사항 현황">요구사항 {l.length}</span></>;
}

// 오프라인판 docPathHtml: 링크면 열기, 폴더 경로면 복사
function DocPath({ d }) {
  if (!d.path) return <span className="muted small link" onClick={() => E.editDoc(d.id)}>위치 입력</span>;
  const isUrl = /^https?:\/\//i.test(d.path), name = d.path.split(/[\\/]/).filter(Boolean).pop() || d.path;
  return (
    <>
      {isUrl ? <a href={d.path} target="_blank" rel="noopener" title={d.path}>{name}</a> : <span title={d.path}>{name}</span>}
      <IconBtn icon="copy" title="경로 복사" onClick={() => E.copyText(d.path, "경로 복사됨")} />
    </>
  );
}

// 오프라인판 dblEdit(…,'owner','docs'): 더블클릭 → 그 자리에서 입력 (Enter·바깥 클릭 저장, Esc 취소)
function OwnerCell({ d }) {
  const [edit, setEdit] = useState(false);
  const fin = (save, inp) => {
    setEdit(false);
    const nv = inp.value.trim(), ov = d.owner || "";
    if (save && nv !== ov) { d.owner = nv; d.updatedAt = new Date().toISOString(); E.commit(); }
  };
  return (
    <td className="nowrap dbl-edit" onDoubleClick={() => { clearTimeout(window._rowT); setEdit(true); }}>
      {edit ? (
        <input className="dbl-inp" defaultValue={d.owner || ""} autoFocus onFocus={(e) => e.target.select()}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } if (e.key === "Escape") { e.currentTarget.dataset.cancel = "1"; e.currentTarget.blur(); } }}
          onBlur={(e) => fin(e.currentTarget.dataset.cancel !== "1", e.currentTarget)} />
      ) : <>{d.owner || ""}</>}
    </td>
  );
}

// 오프라인판 reviseDoc: [개정] → 칸이 '개정 내용' 입력으로 바뀌고 Enter·바깥 클릭이면 applyRevise, Esc면 취소
// 산출물 지우기: 두 번 눌러야 지워짐 (지운 것은 관리자 휴지통에)
function DocDel({ d }) {
  return <DelIcon className="doc-del" onDel={() => { E.S.docs = E.S.docs.filter((x) => x.id !== d.id); E.commit(); E.toast("삭제했어", true); }} />;
}

// 방법론 산출물 목록 넣기: 빠진 것만 (같은 단계·같은 이름이 이미 있으면 건너뜀)
function addTemplateDocs(pid) {
  let n = 0;
  E.PHASES.forEach((ph) => ph.docs.forEach((name, i) => {
    if (E.S.docs.some((d) => d.projectId === pid && d.phase === ph.id && d.name === name)) return;
    E.S.docs.push({ id: E.uid("d"), projectId: pid, phase: ph.id, name, status: "미착수", version: "v0.1", owner: "", plan: "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: i });
    n++;
  }));
  return n;
}
// 방법론 산출물 = 방법론 목록(PHASES.docs)에 있는 단계·이름. 직접 추가한 산출물은 아님
const isTemplateDoc = (d) => (E.PHASES.find((p) => p.id === d.phase)?.docs || []).includes(d.name);
// 위쪽 버튼 둘:
//  - 방법론 산출물이 없으면 "방법론 적용"(목록 넣기), 있으면 "방법론 초기화"(방법론 산출물만 지움, 직접 추가한 것은 남김)
//  - "전체 초기화"(이 프로젝트 산출물을 모두 지움, 산출물이 있을 때만)
//  지우기는 두 번 눌러야 함. 지운 것은 관리자 휴지통에
function DocTools({ pid }) {
  useStore();
  const [ask, setAsk] = useState("");   // "tpl" | "all": 한 번 누른 버튼
  const mine = E.S.docs.filter((d) => d.projectId === pid), applied = mine.some(isTemplateDoc);
  const arm = (k) => { if (ask === k) { setAsk(""); return true; } setAsk(k); setTimeout(() => setAsk((a) => (a === k ? "" : a)), 3000); return false; };
  const apply = () => { const n = addTemplateDocs(pid); E.commit(); E.toast(n ? `방법론 산출물 ${n}개 넣었어` : "빠진 산출물 없음"); };
  const resetTpl = () => {
    if (!arm("tpl")) return;
    const n = mine.filter(isTemplateDoc).length;
    E.S.docs = E.S.docs.filter((d) => !(d.projectId === pid && isTemplateDoc(d))); E.commit(); E.toast(`방법론 산출물 ${n}개 지웠어`, true);
  };
  const resetAll = () => {
    if (!arm("all")) return;
    E.S.docs = E.S.docs.filter((d) => d.projectId !== pid); E.commit(); E.toast(`산출물 ${mine.length}개 모두 지웠어`, true);
  };
  return <>
    {applied ? <button className="btn danger" onClick={resetTpl}>{ask === "tpl" ? "한 번 더 누르면 초기화" : "방법론 초기화"}</button> : <button className="btn" onClick={apply}>방법론 적용</button>}
    {mine.length ? <button className="btn danger" onClick={resetAll}>{ask === "all" ? "한 번 더 누르면 전부 삭제" : "전체 초기화"}</button> : null}
  </>;
}

// 줄 끝: 삭제만 (두 번). "개정"(버전업) 버튼은 없앰 — 파일이 바뀌면 파일 위치에 새 파일이 있음
function ReviseCell({ d }) {
  return <td className="nowrap"><DocDel d={d} /></td>;
}

// 줄 아래쪽 반에 놓으면 그 줄 뒤로
const lowerHalf = (e) => { const r = e.currentTarget.getBoundingClientRect(); return e.clientY > r.top + r.height / 2; };
function DocRow({ d, hid }) {
  const on = (k) => !hid.has(k);
  const { S } = useStore();
  const late = d.plan && d.plan < E.today() && !["완료", "해당없음", "검토중"].includes(d.status);
  const hoCnt = S.tasks.filter((x) => (x.docIds || []).includes(d.id)).length;
  return (
    <tr className="row-click" draggable onClick={(e) => E.rowClick(e.nativeEvent, () => E.editDoc(d.id))} style={d.status === "해당없음" ? { opacity: 0.5 } : undefined}
      onDragStart={(e) => { e.dataTransfer.setData("text/doc", d.id); e.dataTransfer.effectAllowed = "move"; }}
      onDragOver={(e) => { if (!e.dataTransfer.types.includes("text/doc")) return; e.preventDefault(); const after = lowerHalf(e); e.currentTarget.classList.toggle("drop-after", after); e.currentTarget.classList.toggle("drop-before", !after); }}
      onDragLeave={(e) => e.currentTarget.classList.remove("drop-before", "drop-after")}
      onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drop-before", "drop-after"); E.moveDoc(e.dataTransfer.getData("text/doc"), d.id, lowerHalf(e)); }}>
      <td>
        <span className={"link" + (d.status === "완료" ? " doc-done" : "")} onClick={() => E.editDoc(d.id)}><TypeIcon kind={d.status === "완료" ? "docdone" : "doc"} />{d.code ? <span className="doc-code">{d.code}</span> : null}<span className="tlabel">{d.name}</span></span>
        <IconBtn icon="copy" title="파일 이름 복사 (PR01_산출물_날짜(이름))" onClick={(e) => { e.stopPropagation(); E.copyText(E.docFileName(d), "파일 이름 복사됨"); }} />
        {/* 저장한 링크 열기: 주소면 새 창, 폴더·파일 경로면 탐색기 (E.openHref) */}
        {d.path ? <a className="ico-btn" href={E.openHref(d.path)} target={/^https?:/i.test(d.path) ? "_blank" : undefined} rel="noopener" title={`열기: ${d.path}`} onClick={(e) => e.stopPropagation()}><Icon n="link" /></a> : null}
        {/요구사항 정의서/.test(d.name) ? <ReqChip pid={d.projectId} /> : null}
        {hoCnt ? <>{" "}<span className="chip-ref" title="연결된 개발 업무">개발 {hoCnt}</span></> : null}
      </td>
      {on("owner") ? <OwnerCell d={d} /> : null}
      {on("plan") ? <td className="nowrap"><ChangeInput type="date" className="inline wdate" style={late ? { color: "var(--danger)", fontWeight: 600 } : undefined} value={d.plan || ""} onCommit={(v) => E.setDocDate(d.id, "plan", v)} /></td> : null}
      {on("sent") ? <td className="doc-ck">{d.status === "해당없음" ? null : <button className={"doc-ok" + (d.status === "완료" ? " on" : "")} title={d.status === "완료" ? "완료 취소" : "완료"}
        onClick={(e) => { e.stopPropagation(); E.setDocStatus(d.id, d.status === "완료" ? "작성중" : "완료"); }}><Icon n="check" /></button>}</td> : null}   {/* 완료 동그라미: 누르면 완료 · 다시 누르면 완료 취소 (날짜는 적지 않음) */}
      {on("path") ? <td className="doc-path"><DocPath d={d} /></td> : null}
      <ReviseCell d={d} />
    </tr>
  );
}

// 오프라인판 renderDocsMatrix
function DocsMatrix() {
  const { S } = useStore();
  const go = (pid) => { S.ui.pid = pid; E.render(); };
  const ps = E.activeProjects();
  return (
    <>
      <PageHead title="산출물 현황 (전체)" />
      <div className="card"><div className="tbl-wrap"><table className="t">
        <thead><tr><th>프로젝트</th>{E.PHASES.map((p) => <th key={p.id} style={{ boxShadow: `inset 0 -3px 0 ${p.color}` }}>P.{p.id.slice(1)} {p.name}</th>)}<th>합계</th></tr></thead>
        <tbody>
          {ps.length ? ps.map((p) => {
            const tot = E.docStats(p.id);
            return (
              <tr key={p.id}>
                <td className="link" onClick={() => go(p.id)}>{p.name}</td>
                {E.PHASES.map((ph) => {
                  const s = E.docStats(p.id, ph.id);
                  if (!s.total) return <td key={ph.id} className="muted">-</td>;
                  const cls = s.ok === s.total ? "green" : s.req ? "violet" : s.ok || s.wip ? "blue" : "gray";
                  return <td key={ph.id} className="cursor-pointer" onClick={() => go(p.id)}><Badge cls={cls}>{`${s.ok}/${s.total}`}</Badge>{s.req ? <>{" "}<span className="small muted">검토 {s.req}</span></> : null}</td>;
                })}
                <td className="nowrap"><b>{tot.ok}/{tot.total}</b></td>
              </tr>
            );
          }) : <tr><td colSpan={8} className="empty">프로젝트 없음</td></tr>}
        </tbody>
      </table></div></div>
    </>
  );
}

export default function Docs() {
  const { S } = useStore();
  const [menu, setMenu] = useState(null);   // 표 머리 오른쪽 버튼 메뉴
  if (S.ui.pid === "all") return <DocsMatrix />;
  const pid = S.ui.pid, s = E.docStats(pid);
  const cur = E.currentPhase(pid);
  // 해당없음은 예외: 목록엔 있지만 기본은 숨김
  const naN = S.docs.filter((d) => d.projectId === pid && d.status === "해당없음").length;
  const hid = new Set(S.ui.docHide || DOC_HIDE), cols = DOC_COLS.filter(([k]) => !hid.has(k));
  // 단계 숨김 = 토글: 위 단계 칩(켠 것 = 보임)을 눌러 하나씩 숨기고 보이기. 프로젝트마다 (p.docOff, 산출물은 그대로)
  const p = E.proj(pid) || {}, off = p.docOff || [];
  const flip = (id) => { p.docOff = off.includes(id) ? off.filter((x) => x !== id) : [...off, id]; E.commit(); };
  const toggle = (k) => { const h = new Set(hid); if (h.has(k)) h.delete(k); else h.add(k); S.ui.docHide = [...h]; E.persistUI(); E.render(); };
  const onMenu = (e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY }); };
  return (
    <>
      {menu ? <ColMenu x={menu.x} y={menu.y} items={DOC_COLS} hid={hid} toggle={toggle} close={() => setMenu(null)} /> : null}
      <PageHead title="산출물 관리"
        actions={<DocTools pid={pid} />} />
      {<div className="filters">{E.PHASES.map((ph) => <button key={ph.id} className={`chip ${off.includes(ph.id) ? "" : "active"}`} onClick={() => flip(ph.id)} title={off.includes(ph.id) ? "보이기" : "숨기기"}><i className="ph-dot" style={{ background: ph.color }}></i>{ph.name}</button>)}{naN ? <button className={`chip ${S.ui.showNA ? "active" : ""}`} onClick={() => { S.ui.showNA = S.ui.showNA ? 0 : 1; E.persistUI(); E.render(); }}>해당없음 {naN}개 {S.ui.showNA ? "숨기기" : "보기"}</button> : null}</div>}
      {E.PHASES.map((ph) => {
        const ds = S.docs.filter((d) => d.projectId === pid && d.phase === ph.id && (S.ui.showNA || d.status !== "해당없음")).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        const st = E.docStats(pid, ph.id);
        if (off.includes(ph.id)) return null;
        return (
          <div className="mx" key={ph.id}>
            <div className="mx-ph" style={{ background: ph.color }}>
              {/* 추가는 단계마다: 왼쪽 단계 칸 맨 위 "P.n" 줄 오른쪽 (그 단계로 열림) */}
              <div className="id"><span>P.{ph.id.slice(1)}{cur === ph.id ? " · 현재 단계" : ""}</span><button className="ph-add" onClick={() => E.editDoc(null, ph.id)} title={`${ph.name} 산출물 추가`}><Icon n="add" />추가</button></div><div className="nm">{ph.name}</div>
              <ul>{ph.acts.map((a, i) => <li key={i}>{a}</li>)}</ul><div className="prog">완료 {st.ok}/{st.total}</div>
            </div>
            <div className="mx-body">
              <div className="tbl-wrap"><table className="t doc-t">
                <colgroup><col />{cols.map(([k, , w]) => <col key={k} style={{ width: w }} />)}<col style={{ width: 48 }} /></colgroup>
                <thead onContextMenu={onMenu}><tr><th>산출물</th>{cols.map(([k, l]) => <th key={k} className={k === "sent" ? "doc-ck" : undefined}>{l}</th>)}<th></th></tr></thead>
                <tbody>
                  {ds.length ? ds.map((d) => <DocRow key={d.id} d={d} hid={hid} />) : <tr><td colSpan={cols.length + 2} className="empty">산출물 없음</td></tr>}
                </tbody>
              </table></div>
            </div>
          </div>
        );
      })}
      <p className="muted small mt-2">※ 프로젝트 산출물은 일정과 범위에 따라 고객사와 협의 후 변경 가능 — 불필요한 산출물은 '해당없음'으로 테일러링.</p>
    </>
  );
}
