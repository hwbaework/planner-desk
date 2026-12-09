import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { DONE, stepOf, stepOpts, stepValues } from "../lib/step.js";
import { stLabel, stageLabel, Icon, DelIcon } from "../components/ui.jsx";
import * as E from "../legacy/engine.js";
import { listForms } from "../lib/forms.js";
import { CopyMenu, btnAt } from "../components/CopyMenu.jsx";

// 업무 창 (오프라인판 editTask: openForm + 진행 기록)
export const opens = ["editTask"];

// 오프라인판에서 열자마자 toast 하고 끝나던 경우 (창 없음)
export function Bail({ msg }) {
  useEffect(() => { E.toast(msg); closeModal(); }, []);
  return null;
}

// ── 오프라인판 openForm 의 칸 정의(fields)를 그대로 그리는 도우미 ──
const NO_KEY = ["ro", "html", "raw", "sec"];
const optsOf = (f) => f.opts.map((o) => (Array.isArray(o) ? o : [o, o]));
const initOf = (f, obj) => {
  const v = obj[f.k] !== undefined && obj[f.k] !== null && obj[f.k] !== "" ? obj[f.k] : f.v ?? "";
  if (f.t === "check") return !!v;
  if (f.t === "select") { const ov = optsOf(f).map(([x]) => String(x)); return ov.includes(String(v)) ? String(v) : ov[0] ?? ""; }   // 맞는 항목이 없으면 브라우저처럼 첫 항목
  return String(v);
};
export function useForm(fields, obj) {
  const [vals, setVals] = useState(() => Object.fromEntries(fields.filter((f) => !NO_KEY.includes(f.t)).map((f) => [f.k, initOf(f, obj)])));
  const set = (k, v) => setVals((o) => ({ ...o, [k]: v }));
  // 조건 칸: 기준 칸 값이 맞을 때만 보임 (기준 칸이 없으면 보임)
  const test = (k, want) => { if (!(k in vals)) return true; return want.startsWith("!") ? vals[k] !== want.slice(1) : vals[k] === want; };
  const cell = (f, full = f.full) => {
    if (f.inLabel || f.t === "hidden") return null;   // 다른 칸 이름 줄 오른쪽에 붙는 체크 (aside 로 그림)
    if (f.t === "check") return <div className="full" key={f.k}><label className="check"><input type="checkbox" data-k={f.k} data-check="1" checked={!!vals[f.k]} onChange={(e) => set(f.k, e.target.checked)} /> {f.l}</label></div>;
    let input;
    const on = (e) => set(f.k, e.target.value);
    if (f.t === "textarea") input = <textarea data-k={f.k} placeholder={f.ph || ""} value={vals[f.k]} onChange={on} />;
    else if (f.t === "select") input = <select data-k={f.k} value={vals[f.k]} onChange={on}>{optsOf(f).map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}</select>;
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
    if (miss) { E.toast(`${miss.l} 입력 필요`); return false; }
    if (v.start && ((v.end && v.start > v.end) || (v.due && v.start > v.due))) { E.toast("시작일이 종료일보다 늦을 수 없어"); return false; }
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
  if (!E.activeProjects().length) return <Bail msg="프로젝트를 먼저 만들어줘" />;
  if (id && !S.tasks.some((t) => t.id === id)) return null;
  return <TaskForm id={id} preset={preset} />;
}

function TaskForm({ id, preset }) {
  const { S } = useStore();
  const [, bump] = useReducer((n) => n + 1, 0);
  const bodyRef = useRef(null);
  const [fresh] = useState(() => (id ? null : Object.assign({ status: "진행중", priority: "mid", start: E.today(), projectId: S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id }, preset || {})));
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
    { k: "_step", l: "단계", t: "select", opts: id ? stepOpts() : [stepOpts()[0], ["_recur", "정기 업무"], ...stepOpts().slice(1)], aside: { k: "_wait", l: "대기 중", title: "회신·자료를 기다리는 중" } },
    { k: "_wait", l: "대기 중", t: "check", inLabel: true },   // 단계 이름 줄 오른쪽에 작게 (aside)
    { k: "wbsId", l: "관련 WBS (메뉴·페이지)", t: "select", opts: [["", "-"], ...E.wbsSelectOpts(x.projectId)] },
    { k: "owner", l: "담당", t: "text", ph: "예: 홍길동 과장", v: id ? undefined : E.myName() },
    { k: "start", l: "시작일", t: "date" },
    { k: "due", l: "마감일", t: "date" },
    { k: "link", l: "링크 (메일·문서·폴더)", t: "text", full: true, ph: "메일 제목·주소, https://..., \\\\server\\폴더 — 붙여넣기" },
    // 단계가 정기 업무일 때만
    ...(id ? [] : [{ k: "freq", l: "주기", t: "select", opts: [["weekly", "매주"], ["monthly", "매월"]], show: ["_step", "_recur"] },
      { k: "wday", l: "요일", t: "select", opts: [..."일월화수목금토"].map((d, i) => [String(i), d + "요일"]), v: "3", show: ["_step", "_recur", "freq", "weekly"] },
      { k: "mday", l: "매월 며칠", t: "number", v: 1, show: ["_step", "_recur", "freq", "monthly"] },
      { k: "nextDue", l: "다음 예정일", t: "date", show: ["_step", "_recur"] },
      { k: "recipient", l: "수신 / 보고 대상", t: "text", show: ["_step", "_recur"] }]),
    // 이슈는 메모 대신 내용 / 원인 · 대응 방안 (어떻게 할지). 값은 이슈 쪽에 저장
    ...(id && risk ? [] : [{ k: "memo", l: "받은 내용 / 메모", t: "textarea", side: true, ph: "받았을 때의 요청 내용, 배경, 참고사항", ...(id ? {} : { show: ["_type", "!issue"] }) }]),
    ...(id && !risk ? [] : [{ k: "_desc", l: "내용 / 원인", t: "textarea", side: true, ...(id ? {} : { show: ["_type", "issue"] }) },
      { k: "_plan", l: "대응 방안", t: "textarea", side: true, ...(id ? {} : { show: ["_type", "issue"] }) }]),
  ].map((f) => (id ? f
    : f.k === "_step" ? Object.assign({}, f, { show: ["_type", "!doc"] })
    : ["_wait", "wbsId", "start"].includes(f.k) ? Object.assign({}, f, { show: ["_step", "!_recur", "_type", "!doc"] })
    : ["owner", "due"].includes(f.k) ? Object.assign({}, f, { show: ["_step", "!_recur"] }) : f)));
  const obj = Object.assign({}, x, { _step: stepOf(x), _wait: x.status === "대기", _desc: risk ? risk.desc || "" : x._desc || "", _plan: risk?.plan || "" });
  const form = useForm(fields, obj);
  useFirstFocus(bodyRef);
  // 진행 기록 입력칸
  const [tlAt, setTlAt] = useState(() => E.today());
  const [tlTo, setTlTo] = useState("");
  const [tlLink, setTlLink] = useState("");
  const [tlText, setTlText] = useState("");
  const [editing, setEditing] = useState(null);
  // 기록은 창 안에서만 고치고(추가·수정·삭제) 저장을 눌러야 업무에 들어감. 취소하면 열 때 그대로
  const [log, setLog] = useState(() => (x.log || []).map((e) => ({ ...e })));
  const logDirty = JSON.stringify(log) !== JSON.stringify(x.log || []);
  const tlExtra = () => { const to = tlTo.trim(), link = tlLink.trim(); return Object.assign({}, to ? { to } : {}, link ? { link } : {}); };

  // "완료" 버튼: 단계를 완료(제출)로 바꿔 저장 (당일 끝나는 업무·일정을 바로 끝내기)
  const doneRef = useRef(false);
  const onSave = (v) => {
    const type = v._type || "task"; delete v._type;
    const rDesc = v._desc, rPlan = v._plan; delete v._desc; delete v._plan;
    if (!id && type === "doc") {   // 산출물로 저장 (산출물 창과 같은 값)
      const done = doneRef.current;
      S.docs.push({ id: E.uid("d"), name: v.title, projectId: v.projectId, phase: v.phase || "P1", status: done ? "완료" : "미착수", version: "v0.1", owner: v.owner || "", plan: v.due || "", path: v.link || "", memo: v.memo || "",
        requestedAt: "", approvedAt: done ? E.today() : "", order: 99, history: [{ at: E.today(), ts: new Date().toISOString(), text: "추가 (미착수)" }] });
      E.commit(); E.toast("산출물 추가했어"); return;
    }
    delete v.phase;
    v._issue = type === "issue";
    if (!id && v._step === "_recur") {   // 정기 업무로 저장 (정기 업무 창과 같은 값)
      const r = { id: E.uid("r"), title: v.title, projectId: v.projectId, freq: v.freq || "weekly", recipient: v.recipient || "", path: v.link || "", memo: v.memo || "", history: [], lastDone: "" };
      r.day = r.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : Number(v.wday) || 0;
      r.nextDue = v.nextDue || E.recurFirst(r); S.recurring.push(r); E.commit(); E.toast("정기 업무 추가했어"); return;
    }
    ["freq", "wday", "mday", "nextDue", "recipient"].forEach((k) => delete v[k]);
    // 고른 단계 → 저장값(status, stage). 단계가 바뀐 날·개발 시작일은 E.setStage 가 적음
    const step = doneRef.current ? DONE : v._step ?? "", wait = !!v._wait; delete v._step; delete v._wait;
    const sv = stepValues(step, wait); v.status = sv.status; const newStage = "stage" in sv ? sv.stage : undefined;
    const putStage = (t) => { if (newStage === undefined) return; if (newStage) E.setStage(t, newStage); else t.stage = ""; };
    // 이슈로도 등록: 이슈를 만들고 이 업무와 연결 (이슈에서 업무 단계·완료가 보이고, 업무에는 출처 이슈)
    const issueR = !id && v._issue ? E.workAddIssue(v, rDesc || "") : null;
    if (issueR) { v.riskId = issueR.id; issueR.plan = rPlan || ""; }
    if (id && risk && rDesc !== undefined) { risk.desc = rDesc; risk.plan = rPlan || ""; risk.title = v.title || risk.title; risk.updatedAt = new Date().toISOString(); }
    delete v._issue;
    v.updatedAt = new Date().toISOString();
    const pend = tlText.trim();
    if (id) {
      x.log = log;
      const prev = x.status, chg = [["owner", "담당"], ["due", "마감"], ["link", "링크"], ["stage", "단계"]].filter(([k]) => k in v && (x[k] || "") !== (v[k] || "")).map(([k, l]) => `${l}: ${x[k] || "없음"} → ${v[k] || "없음"}`);
      if (chg.length) E.logTask(x, "status", chg.join(" · "));
      Object.assign(x, v); putStage(x); E.markDone(x, prev); if (prev !== x.status) E.logTask(x, "status", `${prev} → ${x.status}`); if (pend) E.logTask(x, "comment", pend, tlAt || E.today(), tlExtra());
    } else {
      // 다른 화면에서 넘겨준 연결(화면·산출물·요구사항·회의록·결함)은 칸이 없어도 그대로 가져감
      const keep = Object.fromEntries(["docIds", "reqIds", "noteId", "bug"].filter((k) => fresh[k] !== undefined).map((k) => [k, fresh[k]]));
      const n = Object.assign({ id: E.uid("t"), createdAt: new Date().toISOString() }, keep, v, log.length ? { log } : {}); putStage(n); E.markDone(n, ""); if (pend) E.logTask(n, "comment", pend, tlAt || E.today(), tlExtra()); S.tasks.push(n); }
    if (issueR) issueR.taskId = (S.tasks.find((t) => t.riskId === issueR.id) || {}).id || "";
    E.commit();
  };
  const save = () => form.submit(onSave);
  // 업무 | 이슈 | 산출물을 바꿔도 창 높이는 그대로 (처음 연 업무 칸 높이로 고정)
  const splitRef = useRef(null), [minH, setMinH] = useState(0);
  useLayoutEffect(() => { if (!id && splitRef.current) setMinH(splitRef.current.offsetHeight); }, []);
  // 오프라인판 formSaveThen: 저장해서 창이 닫혔으면 다음 동작
  const saveThen = (fn) => { if (save()) fn(); };

  // 기록 칸은 창을 열 때마다 접힌 채로 (펴 둔 것을 기억하지 않음). 새로 만들 때도 같은 모양
  const [logOpen, setLogOpen] = useState(false);
  const logFolded = !logOpen;
  const toggleLogPane = () => setLogOpen((o) => !o);
  const addTaskLog = () => {
    const text = tlText.trim(); if (!text) { E.toast("내용을 적어줘"); return; }
    const tmp = { log: [...log] }; E.logTask(tmp, "comment", text, tlAt || E.today(), tlExtra()); setLog(tmp.log);
    if (logFolded) toggleLogPane();   // 접혀 있으면 펴서 방금 적은 줄이 보이게
    setTlText(""); setTlLink(""); setEditing(null);
  };
  const delTaskLog = (lid) => { setLog((l) => l.filter((e) => e.id !== lid)); setEditing(null); };
  const saveTaskLog = (lid, at, text) => {
    if (!log.some((z) => z.id === lid)) return;
    const tx = text.trim(); if (!tx) { E.toast("내용을 적어줘"); return; }
    setLog((l) => l.map((e) => (e.id === lid ? { ...e, text: tx, at: at || e.at } : e))); setEditing(null);
  };

  const side = fields.filter((f) => f.side);
  // 다음 단계 버튼: "다음 →" 하나 (어디로 가는지는 마우스를 올리면)
  const nextName = id ? E.flowNextName("task", x) : "";
  const nextLabel = nextName ? "다음 →" : "완료됨";
  const [copyAt, setCopyAt] = useState(null);
  const formVals = () => {
    const v = form.vals, p = E.proj(v.projectId);
    return { project: p ? p.name : "", title: (v.title || "").trim(), memo: v.memo || "", owner: (v.owner || "").trim(), due: v.due || "",
      desc: (v._desc || "").trim(), plan: (v._plan || "").trim(), issue: !!x.riskId || v._type === "issue" };
  };
  const buttons = (back ? [{ l: "← WBS로", cls: "left", fn: E.closeModal }] : []).concat(id ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { { S.tasks = S.tasks.filter((t) => t.id !== id); E.commit(); E.closeModal(); E.toast("삭제했어", true); } } }] : [])
    // 슬랙 보고 양식: 지금 칸 값으로 채워서 복사 (저장하지 않아도 됨)
    .concat(form.vals._type === "doc" ? [] : [{ l: "양식 복사", cls: "left", fn: () => setCopyAt(btnAt()) }])
    .concat((form.vals._type !== "doc" && form.vals._step === "_recur") || form.vals._step === DONE ? [] : [{ l: "완료", cls: "left ok", title: "완료(제출)로 바꿔 저장", fn: () => { doneRef.current = true; if (!save()) doneRef.current = false; } }])
    .concat([{ l: "취소", close: true }, { l: "저장", cls: "primary", fn: save }])
    // 저장 옆: 저장하고 다음 단계로 (진행 기록 칸에는 "+ 추가"만 둠)
    .concat(id && nextName ? [{ l: nextLabel, title: E.flowNextTip(nextName), fn: () => saveThen(() => E.flowNext(x.id)) }] : []);

  return (
    <Modal title={id ? (x.riskId ? "이슈" : "업무·일정") : one ? (fresh._type === "issue" ? "이슈 추가" : x.kind === "req" ? "요구사항 추가" : "업무 추가") : "추가"} wide buttons={buttons} bodyRef={bodyRef} dirty={logDirty}>
      {copyAt ? <CopyMenu at={copyAt} items={listForms().filter((f) => f.task)} v={formVals()} close={() => setCopyAt(null)} /> : null}
      <div className={`form-split log-split three ${logFolded ? "folded" : ""}`} id="fForm" ref={splitRef} style={minH ? { minHeight: minH } : undefined}>
        <div className="fs-main">
          {id || one ? null : <div className="seg add-type">{[["task", "업무"], ["issue", "이슈"], ["doc", "산출물"]].map(([k, l]) => (
            <button key={k} type="button" className={(form.vals._type || "task") === k ? "on" : ""} onClick={() => { form.set("_type", k); if (k === "doc" && form.vals._step === "_recur") form.set("_step", ""); }}>{l}</button>
          ))}</div>}
          <div className="form">{fields.filter((f) => !f.side).map((f) => form.cell(f))}</div>
          <div className="log-in" style={form.vals._type === "doc" ? { display: "none" } : undefined}>
            {fromNote ? <div className="small mt-3">출처 회의록: <a href="#" onClick={(e) => { e.preventDefault(); E.closeModal(); S.ui.pid = fromNote.projectId; S.ui.noteId = fromNote.id; E.selTab("notes"); }}>{fromNote.title || fromNote.date}</a></div> : null}
            <div className="sec-t log-h">진행 기록{<>
              <button className="btn sm" onClick={addTaskLog} title="적은 내용을 기록에 추가"><Icon n="add" />추가</button>
            </>}</div>
            <div className="evform tlform">
              <input type="date" id="tlAt" value={tlAt} onChange={(e) => setTlAt(e.target.value)} />
              <input type="text" id="tlTo" placeholder="누구에게" value={tlTo} onChange={(e) => setTlTo(e.target.value)} />
              <input type="text" id="tlLink" placeholder="메일 제목·링크" value={tlLink} onChange={(e) => setTlLink(e.target.value)} />
              <textarea id="tlText" placeholder="예: 자료 요청 메일 보냄, 금요일 회신 예정" value={tlText} onChange={(e) => setTlText(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="fs-mid">{side.map((f) => form.cell(f, true))}</div>
        <div className="fs-side log-side">
          <div className="sec-t log-h"><span className="log-t">기록</span><FoldIcon folded={logFolded} onClick={toggleLogPane} /></div>
          <ul className="tl" id="taskLog"><TaskLog x={{ ...x, log }} editing={editing} setEditing={setEditing} onDel={delTaskLog} onSave={saveTaskLog} /></ul>
        </div>
      </div>
    </Modal>
  );
}

// 오른쪽 기록 칸 접기·펴기: "기록" 제목 옆 아이콘 하나. 접으면 그 칸이 좁은 줄로 남아 같은 자리에서 다시 편다
const FoldIcon = ({ folded, onClick }) => (
  <button className="ico-btn" onClick={onClick} title={folded ? "기록 칸 펴기" : "기록 칸 접기"} aria-label={folded ? "기록 칸 펴기" : "기록 칸 접기"}>
    <Icon n={folded ? "panelOpen" : "panelClose"} />
  </button>
);

// 기록 글자: 자동으로 남은 줄(상태·단계 변경)은 화면 이름으로 — 완료 → 완료(제출), 협의 → 협의(회의). 직접 쓴 기록은 그대로
const AUTO_LOG = /\(으\)로( 되돌림.*)?$|^협의 결정 → 기획으로$/;
const logText = (e) => (e.type === "status" || AUTO_LOG.test(e.text || "")
  ? String(e.text || "").replace(/완료(?!\()/g, "완료(제출)").replace(/협의(?!\()/g, "협의(회의)")
  : e.text);

// 오프라인판 taskLogHtml + editTaskLog(그 자리에서 고치기)
function TaskLog({ x, editing, setEditing, onDel, onSave }) {
  const l = [...(x.log || [])].sort((a, b) => (b.at + (b.ts || "")).localeCompare(a.at + (a.ts || "")));
  if (!l.length) return <li><div className="x muted">아직 기록이 없어</div></li>;
  const lk = (u) => (/^https?:\/\//i.test(u) ? <a href={u} target="_blank" rel="noopener">{u}</a> : <span className="link" onClick={() => E.copyText(u, "복사됨")} title="눌러서 복사">{u}</span>);
  return l.map((e) => (
    <li key={e.id} className={e.type === "status" ? "mine" : "resp"} data-lid={e.id}>
      {editing === e.id ? <LogEdit e={e} onSave={(at, tx) => onSave(e.id, at, tx)} onCancel={() => setEditing(null)} /> : <>
        <div className="h"><b>{e.type === "status" ? "변경" : "기록"}</b> · {e.at} ({E.wd(e.at)}){e.to ? <> · → <b>{e.to}</b></> : null}
          <span className="log-act">
            <button className="ico-btn" onClick={() => setEditing(e.id)} title="수정" aria-label="수정" dangerouslySetInnerHTML={{ __html: E.ICO_EDIT }} />
            <DelIcon onDel={() => onDel(e.id)} />
          </span></div>
        <div className="x">{logText(e)}</div>{e.link ? <div className="small">{lk(e.link)}</div> : null}
      </>}
    </li>
  ));
}
function LogEdit({ e, onSave, onCancel }) {
  const [at, setAt] = useState(e.at || ""), [tx, setTx] = useState(e.text || "");
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="log-edit"><input type="date" value={at} className="le-at" onChange={(ev) => setAt(ev.target.value)} /><textarea className="le-tx" ref={ref} value={tx} onChange={(ev) => setTx(ev.target.value)} />
      <div><button className="btn sm primary" onClick={() => onSave(at, tx)}>저장</button> <button className="btn sm" onClick={onCancel}>취소</button></div></div>
  );
}
