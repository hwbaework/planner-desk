import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { DONE, stepOf, stepOpts, stepValues } from "../lib/step.js";
import { Icon, DelIcon, Avatar } from "../components/ui.jsx";
import * as E from "../legacy/engine.js";

// 업무 창 (오프라인판 editTask: openForm + 진행 기록)
export const opens = ["editTask"];

// 오프라인판에서 열자마자 toast 하고 끝나던 경우 (창 없음)
export function Bail({ msg }) {
  useEffect(() => { E.toast(msg); closeModal(); }, []);
  return null;
}

// 열어 둔 항목이 없어졌을 때(다른 사람이 지움): 빈 창을 남기지 않고 닫는다
export function Gone() {
  useEffect(() => { closeModal(); }, []);
  return null;
}

// ── 오프라인판 openForm 의 칸 정의(fields)를 그대로 그리는 도우미 ──
const NO_KEY = ["ro", "html", "raw", "sec"];
const optsOf = (f, vals) => (typeof f.opts === "function" ? f.opts(vals || {}) : f.opts).map((o) => (Array.isArray(o) ? o : [o, o]));
const initOf = (f, obj) => {
  const v = obj[f.k] !== undefined && obj[f.k] !== null && obj[f.k] !== "" ? obj[f.k] : f.v ?? "";
  if (f.t === "check") return !!v;
  if (f.t === "select") { const ov = optsOf(f, obj).map(([x]) => String(x)); return ov.includes(String(v)) ? String(v) : ov[0] ?? ""; }   // 맞는 항목이 없으면 브라우저처럼 첫 항목
  return String(v);
};
export function useForm(fields, obj) {
  const [vals, setVals] = useState(() => Object.fromEntries(fields.filter((f) => !NO_KEY.includes(f.t)).map((f) => [f.k, initOf(f, obj)])));
  const set = (k, v) => setVals((o) => ({ ...o, [k]: v, ...(k === "projectId" && "wbsId" in o && o.projectId !== v ? { wbsId: "" } : {}) }));   // 프로젝트를 바꾸면 관련 WBS 는 비움
  // 조건 칸: 기준 칸 값이 맞을 때만 보임 (기준 칸이 없으면 보임)
  const test = (k, want) => { if (!(k in vals)) return true; return want.startsWith("!") ? vals[k] !== want.slice(1) : vals[k] === want; };
  const cell = (f, full = f.full) => {
    if (f.inLabel || f.t === "hidden") return null;   // 다른 칸 이름 줄 오른쪽에 붙는 체크 (aside 로 그림)
    if (f.t === "check") return <div className="full" key={f.k}><label className="check"><input type="checkbox" data-k={f.k} data-check="1" checked={!!vals[f.k]} onChange={(e) => set(f.k, e.target.checked)} /> {f.l}</label></div>;
    let input;
    const on = (e) => set(f.k, e.target.value);
    if (f.t === "textarea") input = <textarea data-k={f.k} placeholder={f.ph || ""} value={vals[f.k]} onChange={on} />;
    else if (f.t === "select") input = <select data-k={f.k} value={vals[f.k]} onChange={on}>{optsOf(f, vals).map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}</select>;
    else if (f.t === "ro") input = <input type="text" value={initOf(f, obj)} disabled className="mono" />;
    else input = <input type={f.t} data-k={f.k} value={vals[f.k]} placeholder={f.ph || ""} onChange={on} />;
    const shown = !f.show || (test(f.show[0], f.show[1]) && (!f.show[2] || test(f.show[2], f.show[3])));
    return (
      <div key={f.k} className={full ? "full" : ""} style={shown ? undefined : { display: "none" }}>
        {f.aside
          ? <div className="lab-row"><label>{f.l}</label><label className="check lab-aside" title={f.aside.title || ""}><input type="checkbox" data-k={f.aside.k} data-check="1" checked={!!vals[f.aside.k]} onChange={(e) => set(f.aside.k, e.target.checked)} /> {f.aside.l}</label></div>
          : <label>{typeof f.l === "function" ? f.l(vals) : f.l}{f.req ? <> <span className="req">*</span></> : null}</label>}{input}{f.hint ? <div className="hint">{f.hint}</div> : null}
      </div>
    );
  };
  // 오프라인판 저장 버튼: 값 모으기 → 필수값 → 시작일·종료일 → onSave → 닫기. 닫았으면 true
  const submit = (onSave) => {
    const v = {};
    fields.filter((f) => !NO_KEY.includes(f.t)).forEach((f) => (v[f.k] = f.t === "check" ? !!vals[f.k] : String(vals[f.k] ?? "").trim()));
    const miss = fields.find((f) => f.req && !v[f.k]);
    if (miss) { E.toast(`${typeof miss.l === "function" ? miss.l(vals) : miss.l} 입력 필요`); return false; }
    const noStart = v._type === "doc" || v._step === "_recur";   // 시작일 칸이 안 보이는 종류
    if (!noStart && v.start && ((v.end && v.start > v.end) || (v.due && v.start > v.due))) { E.toast("시작일이 종료일보다 늦을 수 없어"); return false; }
    if (onSave(v) === false) return false;
    E.closeModal(); return true;
  };
  return { vals, set, cell, submit };
}
// 열면 첫 칸에 커서 (오프라인판 openForm)
export function useFirstFocus(ref) {
  useEffect(() => { const t = setTimeout(() => ref.current?.querySelector("[data-k]")?.focus(), 30); return () => clearTimeout(t); }, []);
}

export default function TaskModal({ args: [id, preset] }) {
  const { S } = useStore();
  if (!E.activeProjects().length) return <Bail msg={`${E.spaceName()}부터 만들어줘`} />;
  if (id && !S.tasks.some((t) => t.id === id)) return <Gone />;
  return <TaskForm id={id} preset={preset} />;
}

function TaskForm({ id, preset }) {
  const { S } = useStore();
  const bodyRef = useRef(null);
  // 정기 업무 칸에서 연 "추가"(kind: recur)는 단계가 정기 업무로 시작 (업무에 kind 값은 남기지 않음)
  const [fresh] = useState(() => {
    if (id) return null;
    const f = Object.assign({ status: "진행중", priority: "mid", start: E.today(), projectId: S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id }, preset || {});
    if (f.kind === "recur") { delete f.kind; f._recur = 1; }
    return f;
  });
  const [back] = useState(() => !!window._modalBack);
  const x = id ? S.tasks.find((t) => t.id === id) || fresh || {} : fresh;
  // 업무 화면·이슈 화면에서 연 "추가"는 그 종류 하나 (탭 없음). 캘린더·상단 "추가"만 업무 | 이슈 | 산출물 탭
  const one = !id && !!fresh?._one;
  const fromNote = x.noteId && S.notes.find((n) => n.id === x.noteId);
  const risk = x.riskId && S.risks.find((r) => r.id === x.riskId);
  const [fields] = useState(() => [
    ...(id && x.code ? [{ k: "_code", l: "번호", t: "ro", v: x.code }] : []),
    // 새로 만들 때 맨 위 업무 | 이슈 | 산출물 (이슈 = 이슈 + 처리할 업무, 산출물 = 산출물 목록의 그 단계에 들어감, 업무 목록·보드에도 같은 산출물로 보임)
    ...(id ? [] : [{ k: "_type", t: "hidden", v: "task" }]),
    { k: "title", l: (v) => (v._type === "doc" ? "산출물명" : v._type === "issue" ? "이슈" : "업무"), t: "text", full: true, req: true, ph: "예: 협력사 자료 회신 확인" },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.activeProjects().map((p) => [p.id, p.name]) },
    ...(id ? [] : [{ k: "phase", l: "방법론 단계", t: "select", opts: E.PHASES.map((p) => [p.id, `${p.id} ${p.name}`]), v: E.currentPhase(x.projectId) || "P1", show: ["_type", "doc"] }]),
    // 무슨 일인지(일반 업무·정기 업무·협의(회의)·기획 …)는 "단계" 하나로 고른다. 정기 업무는 새로 만들 때만 (lib/step.js). 개발로 넘어가도 같은 업무의 단계일 뿐. 회신·자료를 기다리는 중이면 대기 표시
    { k: "_step", l: "단계", t: "select", opts: (v) => (id || v._type === "issue" ? stepOpts() : [stepOpts()[0], ["_recur", "정기 업무"], ...stepOpts().slice(1)]), aside: { k: "_wait", l: "대기 중", title: "회신·자료를 기다리는 중" } },
    { k: "_wait", l: "대기 중", t: "check", inLabel: true },   // 단계 이름 줄 오른쪽에 작게 (aside)
    { k: "wbsId", l: "관련 WBS (메뉴·페이지)", t: "select", opts: (v) => [["", "-"], ...E.wbsSelectOpts(v.projectId || x.projectId)] },
    { k: "owner", l: "담당", t: "text", ph: "예: 홍길동 과장", v: id ? undefined : E.myName() },
    { k: "start", l: "시작일", t: "date" },
    { k: "due", l: "마감일", t: "date" },
    { k: "link", l: "링크 (메일·문서·폴더)", t: "text", full: true, ph: "메일 제목·주소, https://..., \\\\server\\폴더 — 붙여넣기" },
    // 단계가 정기 업무일 때만
    ...(id ? [] : [{ k: "freq", l: "주기", t: "select", opts: [["weekly", "매주"], ["monthly", "매월"]], show: ["_step", "_recur"] },
      { k: "wday", l: "요일", t: "select", opts: [..."일월화수목금토"].map((d, i) => [String(i), d + "요일"]), v: "3", show: ["_step", "_recur", "freq", "weekly"] },
      { k: "mday", l: "매월 며칠", t: "number", v: 1, show: ["_step", "_recur", "freq", "monthly"] },
    ]),
    // 이슈는 메모 대신 내용 / 원인 · 대응 방안 (어떻게 할지). 값은 이슈 쪽에 저장
    ...(id && risk ? [] : [{ k: "memo", l: "받은 내용 / 메모", t: "textarea", side: true, ph: "받았을 때의 요청 내용, 배경, 참고사항", ...(id ? {} : { show: ["_type", "!issue"] }) }]),
    ...(id && !risk ? [] : [{ k: "_desc", l: "내용 / 원인", t: "textarea", side: true, ...(id ? {} : { show: ["_type", "issue"] }) },
      { k: "_plan", l: "대응 방안", t: "textarea", side: true, ...(id ? {} : { show: ["_type", "issue"] }) }]),
  ].map((f) => (id ? f
    : f.k === "_step" ? Object.assign({}, f, { show: ["_type", "!doc"] })
    : ["_wait", "wbsId", "start"].includes(f.k) ? Object.assign({}, f, { show: ["_step", "!_recur", "_type", "!doc"] })
    : ["owner", "due"].includes(f.k) ? Object.assign({}, f, { show: ["_step", "!_recur"] }) : f)));
  const obj = Object.assign({}, x, { _step: x._recur ? "_recur" : stepOf(x), _wait: x.status === "대기", _desc: risk ? risk.desc || "" : x._desc || "", _plan: risk?.plan || "" });
  const form = useForm(fields, obj);
  useFirstFocus(bodyRef);
  // 진행 기록 입력칸
  const [tlText, setTlText] = useState("");
  const [editing, setEditing] = useState(null);
  // 채팅은 보내는 즉시 저장된다(수정·삭제도): 이미 있는 업무는 바로 업무에 적고 commit. 새로 만드는 중이면 만들 때 같이 들어감
  const [newLog, setNewLog] = useState([]);
  const log = id ? x.log || [] : newLog;
  const putLog = (make) => {
    if (!id) { setNewLog(make(newLog)); return; }
    if (!S.tasks.includes(x)) return;
    x.log = make(x.log || []); x.updatedAt = new Date().toISOString(); E.commit();
  };

  // "완료"·"완료 취소" 버튼: 고른 단계 대신 이 단계로 저장 (완료 = 완료(제출), 완료 취소 = 끝내기 전 단계, 없으면 일반 업무)
  const stepRef = useRef(null);
  const onSave = (v) => {
    const type = v._type || "task"; delete v._type; delete v._recur;
    const rDesc = v._desc, rPlan = v._plan; delete v._desc; delete v._plan;
    if (!id && type === "doc") {   // 산출물로 저장 (산출물 창과 같은 값)
      S.docs.push({ id: E.uid("d"), name: v.title, projectId: v.projectId, phase: v.phase || "P1", status: "미착수", version: "v0.1", owner: v.owner || "", plan: v.due || "", path: v.link || "", memo: v.memo || "",
        requestedAt: "", approvedAt: "", order: 99, history: [] });
      E.commit(); E.toast("산출물 추가했어"); return;
    }
    delete v.phase;
    v._issue = type === "issue";
    if (!id && v._step === "_recur") {   // 정기 업무로 저장 (정기 업무 창과 같은 값)
      const r = { id: E.uid("r"), title: v.title, projectId: v.projectId, freq: v.freq || "weekly", recipient: "", path: v.link || "", memo: v.memo || "", history: [], lastDone: "" };
      r.day = r.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : Number(v.wday) || 0;
      r.nextDue = E.recurFirst(r); S.recurring.push(r); E.commit(); E.toast("정기 업무 추가했어"); return;
    }
    ["freq", "wday", "mday"].forEach((k) => delete v[k]);
    // 고른 단계 → 저장값(status, stage). 단계가 바뀐 날·개발 시작일은 E.setStage 가 적음
    const step = stepRef.current ?? v._step ?? "", wait = !!v._wait; delete v._step; delete v._wait;
    const sv = stepValues(step, wait); v.status = sv.status; const newStage = "stage" in sv ? sv.stage : undefined;
    const putStage = (t) => { if (newStage === undefined) return; if (newStage) E.setStage(t, newStage); else t.stage = ""; };
    // 이슈로도 등록: 이슈를 만들고 이 업무와 연결 (이슈에서 업무 단계·완료가 보이고, 업무에는 출처 이슈)
    const issueR = !id && v._issue ? E.workAddIssue(v, rDesc || "") : null;
    if (issueR) { v.riskId = issueR.id; issueR.plan = rPlan || ""; }
    if (id && risk && rDesc !== undefined) { risk.desc = rDesc; risk.plan = rPlan || ""; risk.title = v.title || risk.title; if ("owner" in v) risk.owner = v.owner; if ("due" in v) risk.due = v.due; risk.updatedAt = new Date().toISOString(); }
    delete v._issue;
    v.updatedAt = new Date().toISOString();
    const pend = tlText.trim();
    if (id) {
      const prev = x.status;
      Object.assign(x, v); putStage(x); E.markDone(x, prev); if (pend) E.logTask(x, "comment", pend, E.today(), { by: E.myName() });
    } else {
      // 다른 화면에서 넘겨준 연결(화면·산출물·요구사항·회의록·결함)은 칸이 없어도 그대로 가져감
      const keep = Object.fromEntries(["kind", "docIds", "reqIds", "noteId", "bug"].filter((k) => fresh[k] !== undefined).map((k) => [k, fresh[k]]));
      const n = Object.assign({ id: E.uid("t"), createdAt: new Date().toISOString(), createdBy: E.myName() }, keep, v, log.length ? { log } : {}); putStage(n); E.markDone(n, ""); if (pend) E.logTask(n, "comment", pend, E.today(), { by: E.myName() }); S.tasks.push(n); }
    if (issueR) issueR.taskId = (S.tasks.find((t) => t.riskId === issueR.id) || {}).id || "";
    E.commit();
  };
  const save = () => form.submit(onSave);
  // 업무 | 이슈 | 산출물을 바꿔도 창 높이는 그대로 (처음 연 업무 칸 높이로 고정)
  const splitRef = useRef(null), [minH, setMinH] = useState(0);
  useLayoutEffect(() => { if (!id && splitRef.current) setMinH(splitRef.current.offsetHeight); }, []);
  // 오프라인판 formSaveThen: 저장해서 창이 닫혔으면 다음 동작
  const saveThen = (fn) => { if (save()) fn(); };
  const saveAs = (step) => { stepRef.current = step; if (!save()) stepRef.current = null; };

  // 채팅 칸은 창을 열 때마다 펴져 있다 (접어 둔 것을 기억하지 않음). 제목 옆 아이콘으로 접었다 편다
  const [logOpen, setLogOpen] = useState(true);
  const logFolded = !logOpen;
  const openLogPane = () => { setLogOpen((o) => !o); setTimeout(() => newRef.current?.focus(), 0); };
  // 기록 추가: 아래 입력칸에 적고 Enter·보내기 (날짜는 적은 날, 쓴 사람 by). 바로 저장(putLog)
  const addTaskLog = () => {
    const text = tlText.trim(); if (!text) return;
    putLog((l) => { const tmp = { log: [...l] }; E.logTask(tmp, "comment", text, E.today(), { by: E.myName() }); return tmp.log; });
    setTlText(""); setEditing(null);
  };
  const newRef = useRef(null);
  // 채팅처럼 오래된 것이 위·새 것이 아래: 열 때와 추가할 때 맨 아래로
  const listRef = useRef(null);
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [log.length, logOpen]);
  const delTaskLog = (lid) => { putLog((l) => l.filter((e) => e.id !== lid)); setEditing(null); };
  const saveTaskLog = (lid, text) => {
    if (!log.some((z) => z.id === lid)) return;
    const tx = text.trim(); if (!tx) { E.toast("내용을 적어줘"); return; }
    putLog((l) => l.map((e) => (e.id === lid ? { ...e, text: tx } : e))); setEditing(null);
  };

  // 산출물·정기 업무에는 기록이 없다: 산출물 탭이나 단계 정기 업무면 기록 칸을 숨김 (그 창들과 같은 모양: 칸들 | 메모)
  const noLog = !id && (form.vals._type === "doc" || form.vals._step === "_recur");
  const side = fields.filter((f) => f.side);
  // 다음 단계 버튼: "다음 →" 하나 (어디로 가는지는 마우스를 올리면)
  const nextName = id && x.status !== DONE ? E.flowNextName("task", x) : "";
  const buttons = (back ? [{ l: "← WBS로", cls: "left", fn: E.closeModal }] : []).concat(id ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { E.closeModal(); E.delWork("task", id); } }] : [])
    .concat(!id ? [] : form.vals._step === DONE
      ? [{ l: "완료 취소", cls: "left", title: "끝내기 전 단계로 되돌려 저장", fn: () => saveAs(x.stage && x.stage !== DONE ? x.stage : "") }]
      : [{ l: "완료", cls: "left ok", title: "완료(제출)로 바꿔 저장", fn: () => saveAs(DONE) }])
    .concat([{ l: "취소", close: true }, { l: "저장", cls: "primary", fn: save }])
    // 저장 옆: 저장하고 다음 단계로
    .concat(id && nextName ? [{ l: "다음 →", title: E.flowNextTip(nextName), fn: () => saveThen(() => E.flowNext(x.id)) }] : []);

  return (
    <Modal title={id ? <>{x.riskId ? "이슈" : "업무·일정"}{x.createdBy ? <span className="made-by">{x.createdBy} · {E.shortD(x.createdAt ? E.fmtD(new Date(x.createdAt)) : "")} 등록</span> : null}</> : one ? (fresh._type === "issue" ? "이슈 추가" : x.kind === "req" ? "요구사항 추가" : fresh._recur ? "정기 업무 추가" : "업무 추가") : "추가"} wide buttons={buttons} bodyRef={bodyRef} dirty={!id && newLog.length > 0}>
      <div className={`form-split log-split three${logFolded ? " folded" : ""}${noLog ? " no-log" : ""}`} id="fForm" ref={splitRef} style={minH ? { minHeight: minH } : undefined}>
        <div className="fs-main">
          {id || one ? null : <div className="seg add-type">{[["task", "업무"], ["issue", "이슈"], ["doc", "산출물"]].map(([k, l]) => (
            <button key={k} type="button" className={(form.vals._type || "task") === k ? "on" : ""} onClick={() => { form.set("_type", k); if (k !== "task" && form.vals._step === "_recur") form.set("_step", ""); }}>{l}</button>
          ))}</div>}
          <div className="form">{fields.filter((f) => !f.side).map((f) => form.cell(f))}</div>
          {fromNote ? <div className="small mt-3">출처 회의록: <a href="#" onClick={(e) => { e.preventDefault(); E.closeModal(); S.ui.pid = fromNote.projectId; S.ui.noteId = fromNote.id; E.selTab("notes"); }}>{fromNote.title || fromNote.date}</a></div> : null}
        </div>
        <div className="fs-mid">{side.map((f) => form.cell(f, true))}</div>
        <div className="fs-side log-side" style={noLog ? { display: "none" } : undefined}>
          <div className="sec-t log-h"><span className="log-t">채팅</span><FoldIcon folded={logFolded} onClick={openLogPane} /></div>
          <div className="msgs" id="taskLog" ref={listRef} role="log"><TaskLog x={{ ...x, log }} editing={editing} setEditing={setEditing} onDel={delTaskLog} onSave={saveTaskLog} /></div>
          <div className="msg-in">
            <textarea id="tlText" ref={newRef} rows={2} placeholder="메시지 입력" value={tlText} onChange={(e) => setTlText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); addTaskLog(); } }} />
            <div className="msg-in-b">
              <button type="button" className="btn sm primary icon msg-send" onClick={addTaskLog} title="보내기 (Enter)" aria-label="보내기"><Icon n="arrowUp" /></button>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}

// 오른쪽 채팅 칸: 화면 이름 "채팅", 저장값은 log 그대로. 접기·펴기는 "채팅" 제목 옆 아이콘 하나 (접어도 좁은 줄로 남아 자리가 안 바뀜)
const FoldIcon = ({ folded, onClick }) => (
  <button className="ico-btn" onClick={onClick} title={folded ? "채팅 펴기" : "채팅 접기"} aria-label={folded ? "채팅 펴기" : "채팅 접기"}>
    <Icon n={folded ? "panelOpen" : "panelClose"} />
  </button>
);

// 기록 글자: 자동으로 남은 줄(상태·단계 변경)은 화면 이름으로 — 완료 → 완료(제출), 협의 → 협의(회의). 직접 쓴 기록은 그대로
const AUTO_LOG = /\(으\)로( 되돌림.*)?$|^협의 결정 → 기획으로$/;
const logText = (e) => (e.type === "status" || AUTO_LOG.test(e.text || "")
  ? String(e.text || "").replace(/완료(?!\()/g, "완료(제출)").replace(/협의(?!\()/g, "협의(회의)")
  : e.text);

// 오프라인판 taskLogHtml + editTaskLog(그 자리에서 고치기)
// 기록 = 채팅 모양 (shadcn Message·Bubble·Marker): 날짜마다 구분선, 내가 쓴 것은 오른쪽 검정 말풍선·다른 사람은 왼쪽 회색, 쓴 사람 동그라미.
// 쓴 사람(by)이 없는 예전 기록은 내 것으로 보인다. 자동으로 남았던 줄(변경)은 가운데 작은 글. 말풍선에 올리면 수정·삭제
function TaskLog({ x, editing, setEditing, onDel, onSave }) {
  const me = E.myName();
  const l = [...(x.log || [])].sort((a, b) => (a.at + (a.ts || "")).localeCompare(b.at + (b.ts || "")));
  if (!l.length) return <div className="msg-mark msg-empty">아직 메시지가 없어</div>;
  const lk = (u) => (/^https?:\/\//i.test(u) ? <a href={u} target="_blank" rel="noopener">{u}</a> : <span className="link" onClick={() => E.copyText(u, "복사됨")} title="눌러서 복사">{u}</span>);
  const acts = (e, edit) => (
    <span className="msg-act">
      {edit ? <button className="ico-btn" onClick={() => setEditing(e.id)} title="수정" aria-label="수정" dangerouslySetInnerHTML={{ __html: E.ICO_EDIT }} /> : null}
      <DelIcon onDel={() => onDel(e.id)} />
    </span>
  );
  let day = "";
  return l.map((e) => {
    const mark = e.at !== day ? <div className="msg-mark">{e.at} ({E.wd(e.at)})</div> : null;
    day = e.at;
    const mine = !e.by || e.by === me;
    return (
      <Fragment key={e.id}>
        {mark}
        {e.type === "status"
          ? <div className="msg-mark msg-sys" data-lid={e.id}>{logText(e)}{acts(e, false)}</div>
          : <div className={"msg" + (mine ? " end" : "")} data-lid={e.id}>
              <Avatar name={e.by || me} size={24} />
              <div className="msg-c">
                {editing === e.id ? <LogEdit e={e} onSave={(tx) => onSave(e.id, tx)} onCancel={() => setEditing(null)} /> : <>
                  <div className="bubble-w"><div className={"bubble" + (mine ? "" : " muted")}>{logText(e)}</div>{acts(e, true)}</div>
                  {e.to || e.link ? <div className="msg-f">{e.to ? <>→ {e.to}</> : null}{e.to && e.link ? " · " : null}{e.link ? lk(e.link) : null}</div> : null}
                </>}
              </div>
            </div>}
      </Fragment>
    );
  });
}
function LogEdit({ e, onSave, onCancel }) {
  const [tx, setTx] = useState(e.text || "");
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="log-edit"><textarea className="le-tx" ref={ref} value={tx} onChange={(ev) => setTx(ev.target.value)} />
      <div><button className="btn sm primary" onClick={() => onSave(tx)}>저장</button> <button className="btn sm" onClick={onCancel}>취소</button></div></div>
  );
}
