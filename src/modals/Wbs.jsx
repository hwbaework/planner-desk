import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { OpenForm } from "./_openForm.jsx";

// WBS 작업 (오프라인판 editWBS)
export const opens = ["editWBS"];

// workItems 의 click (창 열기)
function workOpen(it) {
  const x = it.x;
  if (it.kind === "req") return E.editReq(x.id);
  if (it.kind === "task") return E.editTask(x.id);
}

// 관련 업무: 일반 · 협의 · 기획 · 개발 · 테스트 · 완료 칸 (오프라인판 wbsTaskBoard)
function TaskBoard({ w }) {
  const list = E.wbsTasksOf(w), FL = E.flowSteps();
  if (!list.length) return <span className="muted small">-</span>;
  const cols = [["일반", (it) => it.flow < 0 && !E.workDone(it)], ...FL.map((n, i) => [n, (it) => (E.workDone(it) ? i === FL.length - 1 : it.flow === i)])].filter(([n, f]) => n !== "일반" || list.some(f));
  return (
    <div className="wbs-tk-in" style={{ gridTemplateColumns: `repeat(${cols.length},minmax(160px,1fr))` }}>
      {cols.map(([n, f]) => { const its = list.filter(f);
        return (
          <div key={n} className="wbs-tk-col"><div className="wbs-tk-h">{n} <span className="muted">{its.length}</span></div>
            {its.map((it, i) => (
              <div key={it.x.id || i} className={`wbs-tk-i ${E.workDone(it) ? "is-done" : ""}`}
                onClick={() => { E.closeModal(); window._modalBack = () => E.editWBS(w.id); workOpen(it); }}>
                {it.code ? <span className="code-tag">{it.code}</span> : null} {it.title}
              </div>
            ))}
          </div>
        ); })}
    </div>
  );
}

export default function WbsModal({ args: [id, phaseId, pid, parentCode] }) {
  const { S } = useStore();
  // 새 작업: 열 때 한 번만 (번호 미리 보기)
  const [init] = useState(() => {
    if (id) return null;
    const w = { phase: phaseId ?? "", progress: 0, projectId: pid || (S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0]?.id) };
    // 하위 추가: 상위 기간을 그대로 (나중에 상위 기간을 바꾸면 같이 따라감)
    const up = parentCode && S.wbs.find((x) => x.projectId === w.projectId && x.code === parentCode);
    if (up) { const r = E.wbsTree(w.projectId).roll.get(up.id) || {}; w.start = r.start || ""; w.end = r.end || ""; }
    const tmp = { id: "__new", projectId: w.projectId, code: E.wbsNextChild(w.projectId, parentCode || "") };
    S.wbs.push(tmp); const roWid = E.wbsIdMap(w.projectId)[tmp.id] || ""; S.wbs.pop();
    return { w, roCode: tmp.code, roWid };
  });
  const w = id ? S.wbs.find((x) => x.id === id) : init.w;
  if (!w) return null;
  const hasKids = !!(w.code && S.wbs.some((x) => x.projectId === w.projectId && x.code && E.wbsParentCode(x.code) === w.code));
  const menuWbs = !id || !!w.code;
  const roCode = id ? w.code || "" : init.roCode, roWid = id ? w.wid || "" : init.roWid;
  const cols = E.wbsCols(w.projectId);
  const fields = [
    ...(roCode ? [{ k: "_code", l: "WBS 번호", t: "ro", v: roCode }, { k: "_wid", l: "ID", t: "ro", v: roWid }] : []),
    { k: "title", l: "작업 (메뉴·화면·업무)", t: "text", full: true, req: true },
    { k: "owner", l: "담당", t: "text", v: id ? undefined : E.myName() },
    // 계획 = 오늘 기준 기간이 얼마나 지났나(계산), 실적 = 완성률(직접, 하위가 있으면 하위 평균)
    ...(id ? [{ k: "_plan", l: "계획", t: "ro", v: `${(E.wbsTree(w.projectId).roll.get(w.id) || {}).elapsed ?? E.wbsElapsed(w.start, w.end)}%` }] : []),
    ...(hasKids ? [{ k: "_act", l: "실적", t: "ro", v: `${(E.wbsTree(w.projectId).roll.get(w.id) || {}).progress || 0}%` }] : [{ k: "progress", l: "실적(%)", t: "number" }]),
    ...(menuWbs ? [] : [{ k: "phase", l: "수행 단계", t: "select", opts: [["", "일반 업무 / 미분류"], ...E.PHASES.map((p) => [p.id, `${p.id} ${p.name}`])] },
      { k: "note", l: "비고 (차년도 등)", t: "text" }]),
    { k: ["start", "end"], l: "기간", t: "period" },
    ...(menuWbs && cols.length ? [{ k: "_cfsec", l: "", t: "sec" }] : []),
    ...(menuWbs ? cols.map((c) => ({ k: "cf." + c.id, l: c.name, t: "text", v: (w.cf || {})[c.id] || "" })) : []),
    ...(menuWbs ? [] : [{ k: "docIds", l: "이 작업의 산출물", t: "multi", opts: S.docs.filter((d) => d.projectId === w.projectId).map((d) => [d.id, `${d.phase || ""} ${d.name} (${d.status})`]) },
      { k: "newDoc", l: "산출물 새로 만들어 연결", t: "text" }]),
    // 기획·개발 언제부터 같은 건 따로 칸을 만들지 않고 메모에 적는다 (늘 펴져 있음)
    { k: "memo", l: "메모", t: "textarea", full: true, grow: true },
  ];
  const obj = Object.assign({}, w, { docIds: E.wbsDocs(w).filter((x) => x.doc).map((x) => x.doc.id), newDoc: "" });

  const onSave = (v) => {
    if (v.progress !== undefined) v.progress = Math.max(0, Math.min(100, Math.round(Number(v.progress) || 0)));
    // 컬럼 값은 cf로 모음
    Object.keys(v).filter((k) => k.startsWith("cf.")).forEach((k) => { v.cf = Object.assign({}, w.cf, v.cf, { [k.slice(3)]: v[k] }); delete v[k]; });
    // WBS 번호는 자동: 수정은 그대로, 새로 만들면 맨 뒤 (하위 추가면 그 아래 맨 뒤)
    v.code = id ? w.code : E.wbsNextChild(w.projectId, parentCode || "");
    if (v.code && !/^\d+(\.\d+)*$/.test(v.code)) { E.toast("WBS 번호는 1.2.1 처럼 숫자와 점으로"); return false; }
    if (v.code && S.wbs.some((x) => x.id !== id && x.projectId === w.projectId && x.code === v.code)) { E.toast(`${v.code} 번호가 이미 있어`); return false; }
    // 산출물 새로 만들기 → 산출물 목록에 추가하고 이 작업에 연결
    String(v.newDoc || "").split(",").map((x) => x.trim()).filter(Boolean).forEach((name) => {
      const d = { id: E.uid("d"), projectId: w.projectId, phase: v.phase || "", name, status: "미착수", version: "v0.1", owner: v.owner || "", plan: v.end || "", requestedAt: "", approvedAt: "", approver: "", path: "", memo: "", history: [], order: 99 };
      S.docs.push(d); v.docIds = [...(v.docIds || []), d.id];
    });
    delete v.newDoc;
    const auto = E.wbsDocs(Object.assign({}, w, { docIds: undefined })).filter((x) => x.doc).map((x) => x.doc.id).sort().join();
    if (!v.code && (!id || v.docIds.slice().sort().join() === auto)) delete v.docIds;   // 수행 단계 작업은 기본과 같으면 저장 안 함 (작업명 바뀌면 따라감)
    // 번호를 바꾸면(위·아래 단계로 이동) 하위 항목도 같이 옮김. ID는 그대로
    if (id && w.code && v.code && v.code !== w.code) {
      const kids = S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + "."));
      const clash = kids.map((k) => v.code + k.code.slice(w.code.length)).find((c) => S.wbs.some((x) => x.projectId === w.projectId && x.code === c && !kids.includes(x)));
      if (clash || v.code.startsWith(w.code + ".")) { E.toast(clash ? `${clash} 번호가 이미 있어` : "자기 하위로는 옮길 수 없어"); return false; }
      kids.forEach((k) => (k.code = v.code + k.code.slice(w.code.length)));
    }
    let casc = 0;
    if (id) {
      const ov = { owner: w.owner || "", start: w.start || "", end: w.end || "", cf: Object.assign({}, w.cf) };
      Object.assign(w, v);
      casc += E.wbsCascade(w, "owner", ov.owner, w.owner || "");
      // 상위 기간을 바꾸면 날짜가 비었거나 상위와 같던 하위도 같이 (전체 기간에 맞춤)
      casc += E.wbsCascade(w, "start", ov.start, w.start || "") + E.wbsCascade(w, "end", ov.end, w.end || "");
      E.wbsCols(w.projectId).forEach((c) => (casc += E.wbsCascade(w, "cf." + c.id, ov.cf[c.id] || "", (w.cf || {})[c.id] || "")));
    } else S.wbs.push(Object.assign({ id: E.uid("w"), projectId: w.projectId }, v));
    if (casc) setTimeout(() => E.toast(`하위 ${casc}개도 같이 바꿨어`, true), 0);
    E.wbsAutoIds(w.projectId);
    E.commit();
  };

  const del = () => {
    const sub = w.code ? S.wbs.filter((x) => x.projectId === w.projectId && x.code && x.code.startsWith(w.code + ".")) : [];
    const delIds = new Set([id, ...sub.map((x) => x.id)]);
    S.wbs = S.wbs.filter((x) => !delIds.has(x.id));
    S.tasks.forEach((t) => { if (delIds.has(t.wbsId)) t.wbsId = ""; });
    // 지운 자리는 뒤 번호가 당겨 채우고 ID도 다시 매김
    if (w.code) { E.wbsCloseGap(w.projectId, E.wbsParentCode(w.code)); E.wbsAutoIds(w.projectId); }
    E.commit(); E.closeModal(); E.toast("삭제했어", true);
  };

  const nTk = menuWbs && id ? E.wbsTasksOf(w).length : 0;
  return (
    <OpenForm title={id ? "WBS 작업" : parentCode ? "하위 작업 추가" : "WBS 작업 추가"} fields={fields} obj={obj} onSave={onSave} side={!!id}
      extraBtns={id ? [{ l: "삭제", cls: "danger left", twice: true, fn: del }] : []}
      extra={nTk ? <><div className="sec-t">관련 업무 {nTk}</div><TaskBoard w={w} /></> : null} />
  );
}
