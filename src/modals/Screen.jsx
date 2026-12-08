import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { Modal } from "../components/Modal.jsx";
import { OpenForm } from "./_openForm.jsx";

// 화면 (오프라인판 editScreen)
export const opens = ["editScreen"];

// 화면은 메뉴(WBS) 아래에만 있음: 새 화면 = 고른 메뉴 아래 WBS 항목 + 화면, ID는 WBS ID 그대로
function EditScreen({ id }) {
  const { S } = useStore();
  const pid = S.ui.pid;
  const [init] = useState(() => (id ? null : { status: "작성중", owner: E.me() }));
  const s = id ? S.screens.find((x) => x.id === id) : init;
  if (!s) return null;
  const w = id ? S.wbs.find((x) => (x.screenIds || []).includes(id)) : null;
  const parents = E.wbsSelectOpts(pid).filter(([wid]) => { const x = S.wbs.find((y) => y.id === wid); return x && x.code.split(".").length < E.WBS_MAX_DEPTH; });
  const fields = [
    ...(id ? [{ k: "_code", l: "화면ID", t: "ro", v: s.code }] : [{ k: "_parent", l: "위치 (어느 메뉴 아래)", t: "select", req: true, opts: [["", "-"], ...parents] }]),
    { k: "name", l: "화면명", t: "text", req: true, full: !id },
    { k: "status", l: "설계 상태", t: "select", opts: E.SCREEN_ST },
    { k: "owner", l: "기획 담당", t: "text" },
    { k: "dev", l: "개발 담당", t: "text" },
    { k: "url", l: "화면 URL", t: "text", full: true },
    { k: "path", l: "화면설계서 위치 (이 화면만 따로 있을 때)", t: "text", full: true },
    { k: "memo", l: "비고", t: "textarea", side: true },
  ];
  const onSave = (v) => {
    if (id) {
      Object.assign(s, v);
      if (w && v.name) w.title = v.name;   // 화면명 = WBS 작업명
    } else {
      const par = S.wbs.find((x) => x.id === v._parent); delete v._parent;
      if (!par) { E.toast("위치를 골라줘"); return false; }
      const sc = Object.assign({ id: E.uid("s"), projectId: pid, history: [] }, v);
      const nw = { id: E.uid("w"), projectId: pid, code: E.wbsNextChild(pid, par.code), title: v.name, phase: "", start: "", end: "", progress: 0, owner: "", memo: "", screenIds: [sc.id] };
      S.wbs.push(nw); E.wbsAutoIds(pid); sc.code = nw.wid || ""; S.screens.push(sc);
    }
    E.commit();
  };
  const del = () => { { S.screens = S.screens.filter((x) => x.id !== id); S.wbs.forEach((x) => { if (x.screenIds) x.screenIds = x.screenIds.filter((y) => y !== id); }); E.commit(); E.closeModal(); E.toast("삭제했어", true); } };
  return (
    <OpenForm title={id ? "화면" : "화면 추가"} fields={fields} obj={s} onSave={onSave}
      extraBtns={id ? [{ l: "삭제", cls: "danger left", twice: true, fn: del }] : []} />
  );
}


export default function ScreenModal({ args, name }) {
  return <EditScreen id={args[0]} />;
}
