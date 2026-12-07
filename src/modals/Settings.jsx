import { useState } from "react";
import * as E from "../legacy/engine.js";
import { Avatar, Icon } from "../components/ui.jsx";
import { addFlowStep, delFlowStep, moveFlowStep } from "../lib/step.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { exportOffline } from "../lib/offlineExport.js";
import { Modal } from "../components/Modal.jsx";
import { useMe, renameMe } from "../components/Users.jsx";
import { useForm, FormBody, isWide, formButtons } from "./kit/form.jsx";

// 설정 (오프라인판 openSettings, 웹판: 다른 이름으로 저장 없음)
export const opens = ["openSettings"];
export const samples = () => [["openSettings"]];

// 오프라인판 dataInfo
function DataInfo({ S }) {
  const kb = Math.round(JSON.stringify(S).length / 1024);
  const n = S.tasks.length + S.handoffs.length + S.docs.length + S.datas.length + S.tcs.length + S.reqs.length + S.risks.length + S.screens.length + S.wbs.length + S.notes.length + S.events.length;
  return (
    <div className="note-box" style={{ marginTop: 14 }}>
      데이터 {n.toLocaleString()}건 · 약 {kb.toLocaleString()}KB (브라우저 저장 한도는 보통 5MB)
      {" "}· 마지막 파일 저장 {S.fileSavedAt ? S.fileSavedAt.slice(0, 16).replace("T", " ") : "없음"}
    </div>
  );
}

// 이름은 로그인한 계정 이름을 쓰고(메일 문구), 저장 폴더·추가 휴일은 웹판에선 안 씀(예전 값은 그대로 둠).
// 업무 흐름 단계는 모두가 같이 쓰는 값이라 관리자만 고침.
// 업무 흐름 단계: 협의·기획·개발·완료는 고정, 그 사이에 단계를 추가·삭제(삭제는 두 번 눌러야). 바로 저장
function FlowSteps() {
  useStore();
  const steps = E.flowSteps();
  const [name, setName] = useState("");
  const [ask, setAsk] = useState("");
  const [pick, setAfter] = useState("");
  const after = steps.slice(0, -1).includes(pick) ? pick : steps[steps.length - 2];
  // 고른 단계 다음에 넣음(처음엔 완료 바로 앞). 넣은 뒤에도 끌어서 옮길 수 있음
  const add = () => { const n = name.trim(); if (addFlowStep(n, after)) { setName(""); setAfter(n); } };
  // 추가한 단계는 끌어서 순서를 옮김: 놓은 단계 앞에(협의 앞은 안 되고 그 다음으로)
  const [drag, setDrag] = useState("");
  const drop = (to) => { moveFlowStep(drag, to); setDrag(""); };
  const del = (s) => { if (ask !== s) { setAsk(s); return; } delFlowStep(s); setAsk(""); };
  return (
    <div className="flow-steps">
      <div className="flow-row">
        {steps.map((s, i) => (
          <span key={s} className="flow-item">
            {i ? <Icon n="right" /> : null}
            <span className={"badge" + (E.FLOW_FIXED.includes(s) ? "" : " flow-own") + (ask === s ? " danger" : "") + (drag === s ? " dragging" : "")}
              draggable={!E.FLOW_FIXED.includes(s)} title={E.FLOW_FIXED.includes(s) ? undefined : "끌어서 순서 바꾸기"}
              onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setDrag(s); }} onDragEnd={() => setDrag("")}
              onDragOver={(e) => { if (drag) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); drop(s); }}>
              {s}
              {E.FLOW_FIXED.includes(s) ? null : <button type="button" title={ask === s ? "한 번 더 누르면 삭제" : "삭제"} onClick={() => del(s)}><Icon n="close" /></button>}
            </span>
          </span>
        ))}
      </div>
      <div className="flow-add">
        <select value={after} onChange={(e) => setAfter(e.target.value)} aria-label="넣을 자리">
          {steps.slice(0, -1).map((s) => <option key={s} value={s}>{s} 다음</option>)}
        </select>
        <input type="text" value={name} placeholder="단계 이름" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="btn sm" onClick={add}><Icon n="add" />추가</button>
      </div>
    </div>
  );
}

// 내 이름: 칸에서 고치고 Enter·칸 밖 누르면 저장 (아이디는 그대로)
function MyName({ name }) {
  const [v, setV] = useState(name);
  const save = () => { const t = v.trim(); if (!t) { setV(name); return; } if (t !== name) renameMe(t); };
  return (
    <div className="me-info" data-nosnap><Avatar name={v || name} size={24} />
      <input type="text" value={v} maxLength={20} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
    </div>
  );
}

export default function SettingsModal() {
  const me = useMe();
  return me ? <SettingsForm admin={!!me.admin} name={me.name || me.id || ""} id={me.id || ""} /> : null;   // 관리자 여부를 안 뒤에 칸을 정함
}

// 승인 회신·진행 공유 없음·테스트 대기 일수는 화면에서 고치지 않음(기본값 그대로)
function SettingsForm({ admin, name, id }) {
  const { S } = useStore();
  const fields = [
    // 내 정보: 이름(여기서 바꿈) · 아이디(로그인용, 읽기만) · 역할(일반/관리자, 읽기만)
    { k: "who", l: "이름", t: "raw", html: <MyName name={name} /> },
    { k: "id", l: "아이디", t: "html", html: <span className="me-info">{id}</span> },
    { k: "role", l: "역할", t: "html", html: <span className="me-info">{admin ? "관리자" : "일반"}</span> },
    { k: "reportWeek", l: "한 주의 기준 (주간보고)", t: "select", opts: E.REPORT_WEEKS },
    { k: "fontScale", l: "글자 크기", t: "select", opts: [["1", "보통"], ["1.1", "크게"], ["1.2", "아주 크게"]] },
    { k: "theme", l: "화면 테마", t: "select", opts: [["light", "화이트"], ["dark", "다크"]] },
    { k: "desktopNotify", l: "알림", t: "select", opts: [["off", "끄기"], ["on", "켜기"]] },
    admin ? { k: "flow", l: "업무 흐름 단계", t: "raw", full: true, html: <FlowSteps /> } : null,
  ].filter(Boolean);
  const form = useForm(fields, S.settings, (v) => {
    const turnOn = v.desktopNotify === "on" && S.settings.desktopNotify !== "on";
    Object.assign(S.settings, v); E.commit();
    if (turnOn) E.enableNotify();
  });
  const extraBtns = [
    { l: "사용 안내", cls: "left", fn: () => { closeModal(); E.openHelp(); } },
    // 백업 불러오기 = 백업 파일(.json)로 모든 데이터를 통째로 바꿈 → 관리자만
    admin ? { l: "백업 불러오기", cls: "left", fn: () => { closeModal(); E.$("importFile").click(); } } : null,
    { l: "백업 내보내기", cls: "left", fn: () => E.download(E.fileName("json", E.projShortNames(), "업무관리 데이터"), JSON.stringify(S, null, 1), "application/json") },
    { l: "오프라인 HTML 내보내기", cls: "left", fn: () => exportOffline() },
  ].filter(Boolean);
  return (
    <Modal title="설정" wide buttons={formButtons(extraBtns, form.save)}>
      <FormBody form={form} fields={fields} extra={<DataInfo S={S} />} />
    </Modal>
  );
}
