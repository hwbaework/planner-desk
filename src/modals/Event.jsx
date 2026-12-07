import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, isWide, formButtons, Run } from "./kit/form.jsx";
import { stLabel } from "../components/ui.jsx";

// 일정 (오프라인판 editEvent) · 타임라인에 추가 고르기 (오프라인판 tlAdd)
export const opens = ["editEvent", "tlAdd"];
export const samples = (S) => [
  ["editEvent", S.events[0]?.id],
  ["editEvent", S.events.find((e) => e.end || e.memo || e.location)?.id],
  ["editEvent", null, E.today()],
  ["editEvent", null, "2026-11-20"],
  ["tlAdd"],
  ["tlAdd", S.projects[0]?.id],
  ["tlAdd", S.projects[1]?.id],
];

// 일정 = 업무: 일정을 저장하면 같은 제목·날짜(마감 = 끝나는 날)의 업무를 만들거나 맞춰 둠 (업무 목록·D-day·알림에 나오게)
// 캘린더에는 일정 하나만 보이고(연결된 업무는 숨김), 업무 창에서 날짜·제목을 고치면 일정도 따라감 (Task.jsx)
export function syncEventTask(S, ev) {
  let t = ev.taskId && S.tasks.find((x) => x.id === ev.taskId);
  const due = ev.end && ev.end > ev.start ? ev.end : ev.start, at = new Date().toISOString();
  if (!t) {
    t = { id: E.uid("t"), status: "진행중", priority: "mid", stage: "", owner: "", memo: [ev.location, ev.memo].filter(Boolean).join("\n") };
    S.tasks.push(t); ev.taskId = t.id; E.logTask(t, "comment", `캘린더 일정(${ev.type || "일정"})에서 추가`);
  }
  const prev = t.status;
  if (ev.status) { t.status = ev.status; E.markDone(t, prev); if (prev && prev !== t.status) E.logTask(t, "status", `${prev} → ${t.status}`); }
  delete ev.status;   // 상태는 업무 쪽에만 둠
  Object.assign(t, { title: ev.title, projectId: ev.projectId, start: ev.start, due, priority: ev.priority || t.priority || "mid", owner: ev.owner ?? t.owner ?? "", eventId: ev.id, updatedAt: at });
}

function EventForm({ id, date }) {
  const { S } = useStore();
  const linked = id && S.tasks.find((t) => t.eventId === id);
  const e = id ? S.events.find((x) => x.id === id) : { status: "진행중", start: date || E.today(), type: "회의", priority: "mid", projectId: S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0]?.id };
  // 업무 창과 같은 순서·이름: 제목 → 프로젝트 → 상태 → 우선순위 → 담당 → 시작일 → 마감일. 일정에만 있는 건 종류·장소
  const fields = [
    { k: "title", l: "일정", t: "text", full: true, req: true, ph: "예: 상황실 플랫폼 시연" },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.activeProjects().map((p) => [p.id, p.name]) },
    { k: "status", l: "상태", t: "select", opts: E.TASK_ST.map((x) => [x, stLabel(x)]) },
    { k: "priority", l: "우선순위", t: "select", opts: E.PRI },
    { k: "owner", l: "담당", t: "text", ph: "예: 홍길동 과장" },
    { k: "start", l: "시작일", t: "date", req: true },
    { k: "end", l: "마감일", t: "date" },
    { k: "type", l: "일정 종류", t: "select", opts: E.EVENT_TYPES },
    { k: "location", l: "장소", t: "text" },
    { k: "memo", l: "메모 (시간·참석자·준비사항)", t: "textarea", side: true },
  ];
  const form = useForm(fields, id ? { ...e, status: linked?.status || "진행중" } : e, (v) => {
    const ev = id ? Object.assign(e, v) : Object.assign({ id: E.uid("ev") }, v);
    if (!id) S.events.push(ev);
    syncEventTask(S, ev);
    S.ui.calSel = v.start; E.commit();
  });
  const extraBtns = id ? [{ l: "삭제", cls: "danger left", fn: () => { if (confirm("일정을 삭제할까? (연결된 업무도 같이)")) { S.events = S.events.filter((x) => x.id !== id); S.tasks = S.tasks.filter((t) => !(e.taskId && t.id === e.taskId)); E.commit(); closeModal(); E.toast("삭제했어", true); } } }] : [];
  return (
    <Modal title={id ? "일정" : "일정 추가"} wide={isWide(fields)} buttons={formButtons(extraBtns, form.save)}>
      <FormBody form={form} fields={fields} />
    </Modal>
  );
}

// 타임라인에서 바로 추가: 고르면 그 프로젝트로 맞추고 해당 창을 연다
function TlAdd({ pid }) {
  const go = (fn) => () => { closeModal(); E.S.ui.pid = pid; fn(); };
  const opt = (fn, l, d) => (
    <button className="btn" style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 8, padding: "10px 12px" }} onClick={go(fn)}>
      <b>{l}</b><div className="small muted">{d}</div>
    </button>
  );
  return (
    <Modal title={`타임라인에 추가 · ${E.projName(pid)}`} buttons={[{ l: "취소", close: true }]}>
      {opt(() => E.editWBS(null, ""), "WBS 작업", "단계별 작업 · 시작~종료 막대")}
      {opt(() => E.editTask(null, { start: E.today(), due: E.addDays(E.today(), 7) }), "업무", "시작일~마감 막대")}
      {opt(() => E.editData(), "데이터 협의", "요청일~수신 예정일")}
      {opt(() => E.editProject(pid), "사업 기간", "프로젝트 줄의 전체 기간 막대 (시작·종료일)")}
    </Modal>
  );
}

export default function EventModal({ args, name }) {
  if (name === "tlAdd") {
    const pid = args[0] || (E.S.ui.pid !== "all" ? E.S.ui.pid : E.activeProjects()[0]?.id);
    if (!pid) return <Run fn={() => E.toast("프로젝트를 먼저 만들어줘")} />;
    return <TlAdd pid={pid} />;
  }
  if (!E.activeProjects().length) return <Run fn={() => E.toast("프로젝트를 먼저 만들어줘")} />;
  return <EventForm id={args[0]} date={args[1]} />;
}
