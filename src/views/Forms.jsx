import { useState } from "react";
import { useStore } from "../lib/store.js";
import * as E from "../legacy/engine.js";
import { PageHead, Icon } from "../components/ui.jsx";
import { listForms, isDefaultList, updateForm, delForm, addForm, resetForms } from "../lib/forms.js";

export const tabs = ["forms"];

// 보고 양식 (왼쪽 메뉴 "기록" 묶음, 메모·회의록과 따로): 원본 보고 양식 HTML 처럼 카드마다 글이 늘 보이고 "복사" 한 번.
//  위 "양식 추가", 카드 "수정" → 이름·채널·글을 고치고 저장·취소, 수정 중 "삭제"(두 번). "기본 양식으로"(두 번)는 처음 목록으로.
//  목록은 프로젝트마다 따로(고른 프로젝트의 p.reportForms, 전체 보기는 공통 settings.reportForms — lib/forms.js). 복사는 글 그대로(앱 데이터와 연결하지 않음)
export default function Forms() {
  const { S } = useStore();
  const [editId, setEditId] = useState("");
  const [armReset, setArmReset] = useState(false);
  const one = S.ui.pid !== "all";   // 프로젝트 하나를 보는 중 = 그 프로젝트의 양식
  const reset = () => { if (!armReset) { setArmReset(true); setTimeout(() => setArmReset(false), 4000); return; } setArmReset(false); setEditId(""); resetForms(); E.toast(one ? "공통 양식으로 되돌림" : "기본 양식으로 되돌림"); };
  return (
    <>
      <PageHead title="보고 양식" actions={<>
        {isDefaultList() ? null : <button className={`btn ${armReset ? "danger" : ""}`} onClick={reset}>{armReset ? "한 번 더 누르면 되돌림" : one ? "공통 양식으로" : "기본 양식으로"}</button>}
        <button className="btn primary" onClick={() => setEditId(addForm())}><Icon n="add" />양식 추가</button>
      </>} />
      <div className="sf-grid">
        {listForms().map((f) => <FormCard key={S.ui.pid + f.id} f={f} editing={editId === f.id} setEditId={setEditId} />)}
      </div>
    </>
  );
}

function FormCard({ f, editing, setEditId }) {
  const [d, setD] = useState(null);   // 고치는 중인 값 { l, where, t }
  const [armDel, setArmDel] = useState(false);
  const cur = editing ? d || { l: f.l, where: f.where, t: f.t } : null;
  const set = (k, x) => setD({ ...cur, [k]: x });
  const close = () => { setD(null); setArmDel(false); setEditId(""); };
  const save = () => { updateForm(f.id, { l: cur.l.trim() || "새 양식", where: cur.where.trim(), t: cur.t }); close(); E.toast("양식 저장"); };
  const del = () => { if (!armDel) { setArmDel(true); return; } delForm(f.id); close(); E.toast(`${f.l} 삭제`, true); };
  const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") save(); if (e.key === "Escape") close(); };
  if (!editing) return (
    <div className="card sf-card">
      <div className="sf-h">
        <span className="sf-nm">{f.l}</span><span className="ml-auto" />
        <button className="btn sm" onClick={() => setEditId(f.id)}><Icon n="edit" />수정</button>
        <button className="btn sm" onClick={() => E.copyText(f.t || "", `${f.l} 복사됨`)}><Icon n="copy" />복사</button>
      </div>
      <div className="sf-where">{f.where}</div>
      <pre className="sf-text">{f.t}</pre>
    </div>
  );
  return (
    <div className="card sf-card editing" onKeyDown={key}>
      <div className="sf-h">
        <input type="text" className="sf-in-nm" value={cur.l} placeholder="양식 이름" autoFocus onChange={(e) => set("l", e.target.value)} />
      </div>
      <input type="text" value={cur.where} placeholder="채널 (예: #보고-일일변동)" onChange={(e) => set("where", e.target.value)} />
      <textarea className="sf-text editing" value={cur.t} spellCheck={false} onChange={(e) => set("t", e.target.value)} />
      <div className="sf-h">
        <button className="btn sm danger" onClick={del}><Icon n="del" />{armDel ? "한 번 더 누르면 삭제" : "삭제"}</button>
        <span className="ml-auto" />
        <button className="btn sm" onClick={close}>취소</button>
        <button className="btn sm primary" onClick={save}>저장</button>
      </div>
    </div>
  );
}
