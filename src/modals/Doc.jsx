import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, isWide, formButtons, Run } from "./kit/form.jsx";

// 산출물 (오프라인판 editDoc)
export const opens = ["editDoc"];
export const samples = (S) => [
  ["editDoc", S.docs[0]?.id],
  ["editDoc", S.docs.find((d) => (d.history || []).length)?.id],
  ["editDoc", S.docs.find((d) => d.status === "완료")?.id],
  ["editDoc", null, "P2"],
  ["editDoc", null, "P1", "작성중"],
];

function DocForm({ id, phaseId, status }) {
  const { S } = useStore();
  const pid = S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id;
  const d = id ? S.docs.find((x) => x.id === id) : { phase: phaseId || "P1", status: status || "미착수", version: "v0.1", projectId: pid, history: [] };
  const fields = [
    { k: "name", l: "산출물명", t: "text", full: true, req: true },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.activeProjects().map((p) => [p.id, p.name]) },
    { k: "phase", l: "단계", t: "select", opts: E.PHASES.map((p) => [p.id, `${p.id} ${p.name}`]) },
    // 상태는 고르지 않음: 냈는지(제출함)만. 이 프로젝트에 필요 없으면 해당없음 (예전 미착수·작성중·검토중은 "안 냄"으로 그대로 둠)
    { k: "_done", l: "제출함", t: "check" },
    { k: "_na", l: "해당없음", t: "check" },
    { k: "owner", l: "작성 담당", t: "text", v: id ? undefined : E.myName() },
    { k: "plan", l: "마감일", t: "date" },
    // 버전은 칸 없이 "개정"을 누를 때 올라감. 공유(검토요청)일·승인일도 칸 없이 상태를 바꿀 때 자동으로 적힘 (검토중 → 공유일, 완료 → 승인일). 승인자는 메모에. 예전 값은 그대로
    { k: "path", l: "파일 위치 (경로 / 링크)", t: "text", full: true, ph: "\\\\server\\기획\\화면설계서_v1.2.pptx 또는 https://..." },
    { k: "memo", l: "메모", t: "textarea", side: true },
  ];
  const hist = id && d.history.length ? (
    <>
      <div className="sec-t">진행 기록</div>
      <ul className="tl">{[...d.history].reverse().map((e, i) => <li key={i}><div className="h">{e.at}</div><div className="x">{e.text}</div></li>)}</ul>
    </>
  ) : null;
  const form = useForm(fields, Object.assign({}, d, { _done: d.status === "완료", _na: d.status === "해당없음" }), (v) => {
    v.status = v._na ? "해당없음" : v._done ? "완료" : id && ["미착수", "작성중", "검토중"].includes(d.status) ? d.status : id ? "작성중" : "미착수";
    delete v._done; delete v._na;
    v.requestedAt = d.requestedAt || ""; v.approvedAt = d.approvedAt || "";
    if (v.status === "검토중" && !v.requestedAt) v.requestedAt = E.today();
    if (v.status === "완료" && !v.approvedAt) v.approvedAt = E.today();
    if (id && d.status === "완료" && ["작성중", "미착수"].includes(v.status) && v.approvedAt === d.approvedAt) { v.approvedAt = ""; v.requestedAt = ""; }
    if (id) { if (v.status !== d.status) d.history.push({ at: E.today(), ts: new Date().toISOString(), text: `${d.status} → ${v.status}` }); Object.assign(d, v); }
    else S.docs.push(Object.assign({ id: E.uid("d"), history: [{ at: E.today(), ts: new Date().toISOString(), text: `추가 (${v.status})` }], order: 99 }, v));
    E.commit();
  });
  const extraBtns = id ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { { S.docs = S.docs.filter((x) => x.id !== id); E.commit(); closeModal(); E.toast("삭제했어", true); } } }] : [];
  return (
    <Modal title={id ? `산출물 · ${d.name}` : "산출물 추가"} wide={isWide(fields)} buttons={formButtons(extraBtns, form.save)}>
      <FormBody form={form} fields={fields} extra={hist} />
    </Modal>
  );
}

export default function DocModal({ args: [id, phaseId, status] }) {
  if (!E.activeProjects().length) return <Run fn={() => E.toast("프로젝트를 먼저 만들어줘")} />;
  return <DocForm id={id} phaseId={phaseId} status={status} />;
}
