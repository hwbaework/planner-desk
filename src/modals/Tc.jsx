import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal as closeReactModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { OpenForm } from "./_openForm.jsx";

// 테스트 케이스 (오프라인판 editTC) · 결함 전달 (tcDefect)
export const opens = ["editTC", "tcDefect"];

// 열자마자 안내만 하고 닫기 (오프라인판은 창을 열지 않음)
function Bail({ msg }) {
  useEffect(() => { closeReactModal(); E.toast(msg); }, []);
  return null;
}

function EditTC({ id, preset }) {
  const { S } = useStore();
  const [init] = useState(() => (id || !E.activeProjects().length ? null : Object.assign({ result: "미수행", projectId: S.ui.pid !== "all" ? S.ui.pid : E.activeProjects()[0].id }, preset || {})));
  if (!E.activeProjects().length) return <Bail msg="프로젝트를 먼저 만들어줘" />;
  const c = id ? S.tcs.find((x) => x.id === id) : init;
  if (!c) return null;
  const fields = [
    { k: "scenario", l: "시나리오", t: "text", full: true, req: true, ph: "예: 회원가입 필수값 미입력 시 안내" },
    { k: "projectId", l: "프로젝트", t: "select", opts: E.activeProjects().map((p) => [p.id, p.name]) },
    { k: "screenId", l: "화면", t: "select", opts: [["", "(화면 없음)"], ...S.screens.filter((x) => x.projectId === c.projectId).map((x) => [x.id, `${x.code} ${x.name}`])] },
    { k: "reqId", l: "요구사항", t: "select", opts: [["", "(연결 안 함)"], ...E.reqTasks(c.projectId).filter((x) => x.status !== "제외").map((x) => [x.id, `${x.code} ${x.title.slice(0, 30)}`])] },
    { k: "result", l: "결과", t: "select", opts: E.TC_RES },
    { k: "stage", l: "테스트 단계", t: "select", opts: [["통합", "통합테스트 (P5)"], ["단위", "단위테스트 (P4)"]] },
    { k: "pre", l: "사전 조건", t: "text", full: true, ph: "예: 일반 회원으로 로그인" },
    { k: "steps", l: "테스트 절차", t: "textarea", full: true, ph: "1. 메뉴 진입\n2. 이름 비우고 저장" },
    { k: "expected", l: "예상 결과", t: "textarea", full: true },
    { k: "actual", l: "실제 결과 (Fail·Block일 때)", t: "textarea", full: true },
    { k: "tester", l: "수행자", t: "text" },
    { k: "testedAt", l: "수행일", t: "date" },
  ];
  const onSave = (v) => {
    const sc = S.screens.find((x) => x.id === v.screenId); if (sc && sc.projectId !== v.projectId) v.screenId = "";
    if (id) { const prev = c.result; Object.assign(c, v); if (v.result !== prev) E.tcResultChanged(c); }
    else { const n = Object.assign({ id: E.uid("tc"), code: E.nextTCCode() }, c, v); if (n.result !== "미수행") n.testedAt = n.testedAt || E.today(); S.tcs.push(n); }
    E.commit();
  };
  const extraBtns = id ? [
    { l: "삭제", cls: "danger left", twice: true, fn: () => { { S.tcs = S.tcs.filter((x) => x.id !== id); E.commit(); E.closeModal(); E.toast("삭제했어", true); } } },
    ...(["Fail", "Block"].includes(c.result) && !c.taskId ? [{ l: "결함 전달", cls: "left", fn: () => { E.closeModal(); E.tcDefect(c.id); } }] : []),
  ] : [];
  return <OpenForm title={id ? `테스트 케이스 · ${c.code}` : "테스트 케이스 추가"} fields={fields} obj={c} onSave={onSave} extraBtns={extraBtns} />;
}

// Fail TC → 결함 업무(개발 단계) 하나 만들기. 담당은 화면의 개발 담당자(없으면 그 화면의 지난 결함 담당)
function TcDefect({ id }) {
  const { S } = useStore();
  const c = S.tcs.find((x) => x.id === id);
  const [obj] = useState(() => {
    if (!c) return null;
    const sc = S.screens.find((x) => x.id === c.screenId);
    const last = S.tasks.filter((t) => t.projectId === c.projectId && t.owner && (t.screenIds || []).includes(sc?.id)).pop();
    return { actual: c.actual || "", to: sc?.dev || last?.owner || "", dueDate: E.addDays(E.today(), 3) };
  });
  if (!c) return null;
  const fields = [
    { k: "actual", l: "실제 결과", t: "textarea", full: true, req: true, ph: "예: 이름을 비우고 저장해도 오류 안내 없이 저장됨" },
    { k: "to", l: "담당 (개발)", t: "text", req: true },
    { k: "dueDate", l: "마감일", t: "date" },
  ];
  const onSave = (v) => { c.actual = v.actual; E.tcDefectSend(id, v); };
  return <OpenForm title={`결함 전달 · ${c.code}`} fields={fields} obj={obj} onSave={onSave} />;
}


export default function TcModal({ args, name }) {
  if (name === "tcDefect") return <TcDefect id={args[0]} />;
  return <EditTC id={args[0]} preset={args[1]} />;
}
