import { useRef, useState } from "react";
import { useStore } from "../lib/store.js";
import { Modal } from "../components/Modal.jsx";
import { Gone, useChat, useForm, useFirstFocus } from "./Task.jsx";
import { stepOptsRecur } from "../lib/step.js";
import { RECUR, recurFields, recurToTask, recurValues, recurView } from "../lib/recur.js";
import * as E from "../legacy/engine.js";

// 정기 업무 창: 업무·일정 창에서 단계를 정기 업무로 골랐을 때와 같은 칸·같은 모양 (칸들 | 메모 | 채팅). 새로 만들기는 업무·일정 창에서
export const opens = ["editRecur"];

export default function RecurModal({ args: [id] }) {
  const { S } = useStore();
  if (!S.recurring.some((x) => x.id === id)) return <Gone />;
  return <RecurForm id={id} />;
}

function RecurForm({ id }) {
  const { S } = useStore();
  const bodyRef = useRef(null);
  const [back] = useState(() => !!window._modalBack);   // WBS 창에서 열었으면 "← WBS로"
  const [r] = useState(() => S.recurring.find((x) => x.id === id));
  const [view] = useState(() => Object.assign({}, r, recurView(r), { _step: RECUR, start: E.today(), due: E.recurNext(r) }));
  const [fields] = useState(() => [
    { k: "title", l: "업무", t: "text", full: true, req: true, ph: "예: 주간업무 보고" },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.projOpts(r.projectId) },
    { k: "_step", l: "단계", t: "select", opts: stepOptsRecur },
    { k: "wbsId", l: "관련 WBS (메뉴·페이지)", t: "select", opts: (v) => [["", "-"], ...E.wbsSelectOpts(v.projectId || r.projectId)] },
    { k: "owner", l: "담당", t: "who" },
    // 단계를 다른 것으로 바꾸면(일반 업무로) 주기 대신 시작일·마감일
    { k: "start", l: "시작일", t: "date", show: ["_step", "!" + RECUR] },
    { k: "due", l: "마감일", t: "date", show: ["_step", "!" + RECUR] },
    ...recurFields(),
    { k: "path", l: "링크 (메일·문서·폴더)", t: "text", full: true, ph: "메일 제목·주소, https://..., \\\\server\\폴더 — 붙여넣기" },
    { k: "memo", l: "받은 내용 / 메모", t: "textarea", side: true, ph: "받았을 때의 요청 내용, 배경, 참고사항" },
  ]);
  const form = useForm(fields, view);
  useFirstFocus(bodyRef);
  // 채팅은 보내는 즉시 저장 (업무 창과 같게)
  const cur = S.recurring.find((x) => x.id === id) || r;
  const chat = useChat(cur.log || [], (make) => { if (!S.recurring.includes(cur)) return; cur.log = make(cur.log || []); E.commit(); });
  // "완료" = 이 정기 업무를 끝냄 (언제 끝날지 모르니 끝나는 날 누름, 그날 뒤로는 되풀이 안 함). "완료 취소" = 다시 되풀이
  const endRef = useRef(null);
  const onSave = (v) => {
    const log = chat.withPend(cur.log || []);
    if (v._step !== RECUR) { recurToTask(cur, v, log); return; }
    const rv = recurValues(v); if (!rv) return false;
    if (endRef.current !== null) { cur.status = endRef.current ? "완료" : ""; cur.doneAt = endRef.current ? E.today() : ""; }
    Object.assign(cur, { title: v.title, projectId: v.projectId, wbsId: v.wbsId, owner: v.owner, path: v.path, memo: v.memo, log }, rv);
    E.commit();
  };

  const saveEnd = (on) => { endRef.current = on; if (!form.submit(onSave)) endRef.current = null; };
  const buttons = (back ? [{ l: "← WBS로", cls: "left", fn: E.closeModal }] : []).concat([{ l: "삭제", cls: "danger left", twice: true, fn: () => { S.recurring = S.recurring.filter((x) => x.id !== id); E.commit(); E.closeModal(); E.toast("삭제했어", true); } }])
    .concat(form.vals._step !== RECUR ? [] : cur.status === "완료"
      ? [{ l: "완료 취소", cls: "left", title: "다시 되풀이", fn: () => saveEnd(false) }]
      : [{ l: "완료", cls: "left ok", title: "이 정기 업무를 끝내고 저장 (오늘 뒤로는 되풀이 안 함)", fn: () => saveEnd(true) }])
    .concat([{ l: "취소", close: true }, { l: "저장", cls: "primary", fn: () => form.submit(onSave) }]);
  return (
    <Modal pid={r.projectId} title={<>정기 업무{cur.createdBy ? <span className="made-by">{cur.createdBy} · {E.shortD(cur.createdAt ? E.fmtD(new Date(cur.createdAt)) : "")} 등록</span> : null}</>} wide buttons={buttons} bodyRef={bodyRef}>
      <div className={`form-split log-split three${chat.folded ? " folded" : ""}`} id="fForm">
        <div className="fs-main"><div className="form">{fields.filter((f) => !f.side).map((f) => form.cell(f))}</div></div>
        <div className="fs-mid">{fields.filter((f) => f.side).map((f) => form.cell(f, true))}</div>
        {chat.pane()}
      </div>
    </Modal>
  );
}
