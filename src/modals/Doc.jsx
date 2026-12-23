import { useRef } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, formButtons, Run } from "./kit/form.jsx";
import { Gone } from "./Task.jsx";

// 산출물 (오프라인판 editDoc)
export const opens = ["editDoc"];

function DocForm({ id, phaseId, status }) {
  const { S } = useStore();
  const pid = S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id;
  const d = id ? S.docs.find((x) => x.id === id) : { phase: phaseId || "P1", status: status || "미착수", version: "v0.1", projectId: pid, history: [] };
  const fields = [
    { k: "name", l: "산출물명", t: "text", full: true, req: true },   // ID(PR01…)는 칸 없이 자동 (engine syncCodes), 창 제목에 보임
    { k: "projectId", l: "프로젝트", t: "select", opts: E.projOpts(d.projectId) },
    { k: "phase", l: "단계", t: "select", opts: E.PHASES.map((p) => [p.id, `${p.id} ${p.name}`]) },
    // 상태는 고르지 않음: 끝났는지(완료)만. 이 프로젝트에 필요 없으면 해당없음 (예전 미착수·작성중·검토중은 "안 끝남"으로 그대로 둠)
    { k: "owner", l: "작성 담당", t: "text", v: id ? undefined : E.myName() },
    { k: "plan", l: "마감일", t: "date" },
    { k: "_done", l: "완료", t: "check" },   // 두 체크는 한 줄에 나란히 (칸 두 개)
    { k: "_na", l: "해당없음", t: "check" },
    // 버전은 칸 없이 "개정"을 누를 때 올라감. 공유(검토요청)일·승인일도 칸 없이 상태를 바꿀 때 자동으로 적힘 (검토중 → 공유일, 완료 → 승인일). 승인자는 메모에. 예전 값은 그대로
    // 링크를 저장해 두고 옆 "열기"로 바로 엶 (경로면 복사). 진행 상황·승인자 같은 건 메모에
    { k: "path", l: "링크 (파일 위치)", t: "text", full: true, open: true, ph: "https://... 또는 \\\\server\\폴더\\파일" },
    { k: "memo", l: "메모", t: "textarea", side: true },
  ];
  // "완료"·"완료 취소" 버튼: 완료 체크를 켜거나 끄고 저장 (업무 창과 같음)
  const doneRef = useRef(null);
  // 산출물에는 진행 기록이 없다 (예전 history 값은 그대로 두고 보이지도, 더 쌓지도 않음)
  const form = useForm(fields, Object.assign({}, d, { _done: d.status === "완료", _na: d.status === "해당없음" }), (v) => {
    if (doneRef.current !== null) { v._done = doneRef.current; if (v._done) v._na = false; }
    v.status = v._na ? "해당없음" : v._done ? "완료" : id && ["미착수", "작성중", "검토중"].includes(d.status) ? d.status : id ? "작성중" : "미착수";
    delete v._done; delete v._na;
    v.requestedAt = d.requestedAt || ""; v.approvedAt = d.approvedAt || "";
    if (v.status === "검토중" && !v.requestedAt) v.requestedAt = E.today();
    if (v.status === "완료" && !v.approvedAt) v.approvedAt = E.today();
    if (v.status === "완료" && d.status !== "완료") v.plan = E.today();   // 완료하면 마감일 = 완료한 날 (engine.js 의 setDocStatus 와 같게)
    if (id && d.status === "완료" && ["작성중", "미착수"].includes(v.status) && v.approvedAt === d.approvedAt) { v.approvedAt = ""; v.requestedAt = ""; }
    if (id) Object.assign(d, v);
    else S.docs.push(Object.assign({ id: E.uid("d"), history: [], order: 99 }, v));
    E.commit();
  });
  const saveAs = (done) => { doneRef.current = done; if (!form.save()) doneRef.current = null; };
  const extraBtns = (id ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { S.docs = S.docs.filter((x) => x.id !== id); E.commit(); closeModal(); E.toast("삭제했어", true); } }] : [])
    .concat(!id || form.vals._na ? [] : [form.vals._done
      ? { l: "완료 취소", cls: "left", title: "완료를 풀고 저장", fn: () => saveAs(false) }
      : { l: "완료", cls: "left ok", title: "완료로 바꿔 저장", fn: () => saveAs(true) }]);
  return (
    <Modal pid={id ? d.projectId : null} title={id ? `산출물 · ${d.code ? d.code + " " : ""}${d.name}` : "산출물 추가"} wide buttons={formButtons(extraBtns, form.save)}>
      {/* 만들 때 창(업무·일정 창의 산출물 탭)과 같은 크기·배치 */}
      <FormBody form={form} fields={fields} cls="same-split" />
    </Modal>
  );
}

export default function DocModal({ args: [id, phaseId, status] }) {
  const { S } = useStore();
  if (id && !S.docs.some((x) => x.id === id)) return <Gone />;   // 다른 사람이 지웠으면 닫음
  if (!E.activeProjects().length) return <Run fn={() => E.toast(`${E.spaceName()}부터 만들어줘`)} />;
  return <DocForm id={id} phaseId={phaseId} status={status} />;
}
