import { useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { Modal } from "../components/Modal.jsx";
import { Bail, Gone, useForm, useFirstFocus } from "./Task.jsx";
import * as E from "../legacy/engine.js";

// 정기 업무 창 (오프라인판 editRecur)
export const opens = ["editRecur"];

export default function RecurModal({ args: [id] }) {
  const { S } = useStore();
  if (!E.activeProjects().length) return <Bail msg={`${E.spaceName()}부터 만들어줘`} />;
  if (id && !S.recurring.some((x) => x.id === id)) return <Gone />;
  return <RecurForm id={id} />;
}

function RecurForm({ id }) {
  const { S } = useStore();
  const bodyRef = useRef(null);
  const [r] = useState(() => (id ? S.recurring.find((x) => x.id === id) : { freq: "weekly", day: 3, projectId: S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id }));
  const [view] = useState(() => Object.assign({}, r, { wday: r.freq === "weekly" ? String(r.day) : "3", mday: r.freq === "monthly" ? r.day : 1 }));
  const [fields] = useState(() => [
    { k: "title", l: "정기 업무", t: "text", full: true, req: true, ph: "예: 주간업무 보고" },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.projOpts(r.projectId) },
    { k: "freq", l: "주기", t: "select", opts: [["weekly", "매주"], ["monthly", "매월"]] },
    { k: "wday", l: "요일", t: "select", opts: [..."일월화수목금토"].map((d, i) => [String(i), d + "요일"]), show: ["freq", "weekly"] },
    { k: "mday", l: "매월 며칠", t: "number", show: ["freq", "monthly"] },
    { k: "path", l: "파일 경로", t: "text", full: true },
    { k: "memo", l: "메모", t: "textarea", side: true },
  ]);
  const form = useForm(fields, view);
  useFirstFocus(bodyRef);
  // "완료" = 이 정기 업무를 끝냄 (언제 끝날지 모르니 끝나는 날 누름, 그날 뒤로는 되풀이 안 함). "완료 취소" = 다시 되풀이
  const endRef = useRef(null);
  const onSave = (v) => {
    if (endRef.current !== null) { v.status = endRef.current ? "완료" : ""; v.doneAt = endRef.current ? E.today() : ""; }
    v.day = v.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : Number(v.wday) || 0;
    delete v.wday; delete v.mday;
    v.nextDue = E.recurFirst(v);   // 다음 날짜는 주기·요일로 정해짐 (칸 없음)
    if (id) Object.assign(S.recurring.find((x) => x.id === id) || r, v); else S.recurring.push(Object.assign({ id: E.uid("r"), history: [], lastDone: "" }, v));
    E.commit();
  };

  const saveEnd = (on) => { endRef.current = on; if (!form.submit(onSave)) endRef.current = null; };
  const buttons = (id ? [{ l: "삭제", cls: "danger left", twice: true, fn: () => { S.recurring = S.recurring.filter((x) => x.id !== id); E.commit(); E.closeModal(); E.toast("삭제했어", true); } }] : [])
    .concat(!id ? [] : (S.recurring.find((x) => x.id === id) || r).status === "완료"
      ? [{ l: "완료 취소", cls: "left", title: "다시 되풀이", fn: () => saveEnd(false) }]
      : [{ l: "완료", cls: "left ok", title: "이 정기 업무를 끝내고 저장 (오늘 뒤로는 되풀이 안 함)", fn: () => saveEnd(true) }])
    .concat([{ l: "취소", close: true }, { l: "저장", cls: "primary", fn: () => form.submit(onSave) }]);
  return (
    <Modal pid={id ? r.projectId : null} title={id ? "정기 업무" : "정기 업무 추가"} wide buttons={buttons} bodyRef={bodyRef}>
      <div className="form-split same-split" id="fForm">
        <div className="fs-main"><div className="form">{fields.filter((f) => !f.side).map((f) => form.cell(f))}</div></div>
        <div className="fs-side">{fields.filter((f) => f.side).map((f) => form.cell(f))}</div>
      </div>
    </Modal>
  );
}
