// 슬랙 보고 양식: 프로젝트마다 완전히 따로다. "보고 양식" 화면(Forms.jsx)에서 고친 목록은 그 프로젝트(p.reportForms)에만,
//  "전체 보기"의 목록은 전체 보기에만(S.settings.reportForms) 들어간다. 서로 이어지지 않는다.
//  새 프로젝트는 전체 보기 목록을 복사해 시작하고(startForms), 전체 보기를 아직 안 고친 회사는 샘플 하나만 보인다. 앱의 다른 데이터(업무·프로젝트)와도 연결하지 않는다: 복사는 글 그대로.
import * as E from "../legacy/engine.js";

const SAMPLE = [{ id: "sample", l: "샘플", where: "", t: "[업무 보고]\n• 한 일:\n• 할 일:\n• 이슈:" }];
const plain = ({ id, l, where, t }) => ({ id, l, where, t });

const box = () => (E.S.ui.pid !== "all" && E.proj(E.S.ui.pid)) || E.S.settings;   // 지금 보는 곳의 목록이 들어 있는 자리
export const isDefaultList = () => !Array.isArray(box().reportForms);
export const listForms = () => (isDefaultList() ? SAMPLE : box().reportForms);
const saveList = (l) => { box().reportForms = l.map(plain); E.commit(); };
export const updateForm = (id, patch) => saveList(listForms().map((f) => (f.id === id ? { ...f, ...patch } : f)));
export const delForm = (id) => saveList(listForms().filter((f) => f.id !== id));
export const addForm = () => { const id = E.uid("rf"); saveList([...listForms(), { id, l: "새 양식", where: "", t: "" }]); return id; };
// 새로 만드는 프로젝트는 그때의 "전체 보기" 목록(회사 양식)을 복사해 시작한다 — 그 뒤로는 따로. 없으면 샘플
export const startForms = () => (Array.isArray(E.S.settings.reportForms) ? { reportForms: E.S.settings.reportForms.map(plain) } : {});
export const resetForms = () => { delete box().reportForms; E.commit(); };
