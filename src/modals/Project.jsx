import { useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, isWide, formButtons } from "./kit/form.jsx";
import { Gone } from "./Task.jsx";

// 프로젝트 추가·정보 
export const opens = ["editProject"];

// 프로젝트와 거기 속한 데이터(업무·일정·산출물·전달·화면·WBS·메모…)를 모두 지움 — 프로젝트 정보 창·왼쪽 메뉴 삭제 버튼
export function deleteProject(id) {
  const { S } = E;
  const p = S.projects.find((x) => x.id === id); if (!p) return;
  ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs", "notes"].forEach((k) => (S[k] = S[k].filter((x) => x.projectId !== id)));
  S.projects = S.projects.filter((x) => x.id !== id);
  if (S.ui.pid === id) S.ui.pid = "all";
  E.commit(); E.toast(`「${p.name}」 삭제했어`);
}

const COLOR_NAMES = ["파랑", "빨강", "초록", "주황", "보라", "청록", "자주", "회색"];

export default function ProjectModal({ args: [id] }) {
  const { S } = useStore();
  if (id && !S.projects.some((x) => x.id === id)) return <Gone />;   // 다른 사람이 지웠으면 닫음
  return <ProjectForm id={id} />;
}

function ProjectForm({ id }) {
  const { S } = useStore();
  const p = id ? E.proj(id) : { archived: false };

  const fields = [
    // 이름 바로 아래 색. 종료는 아래 버튼(왼쪽 메뉴 "…" 와 같은 동작), 메모는 정보 창에서 맨 아래 길게
    { k: "name", l: "프로젝트명", t: "text", full: true, req: true },
    { k: "color", l: "색상", t: "select", swatch: true, full: true, opts: E.PROJ_COLORS.map((c, i) => [c, COLOR_NAMES[i]]), v: E.PROJ_COLORS[S.projects.length % E.PROJ_COLORS.length] },
    { k: "client", l: "주관사", t: "text" },
    { k: "pm", l: "PM", t: "text" },
    { k: "devLead", l: "개발업체", t: "text" },
    { k: "idPrefix", l: "ID 키", t: "text", ph: "KAN" },
    { k: ["start", "end"], l: "기간", t: "period" },
    // 한 주의 기준(주간보고)은 프로젝트마다. 정보 창에서만 (추가 창은 칸을 늘리지 않음)
    id ? { k: "reportWeek", l: "주간보고 기준", t: "select", opts: E.REPORT_WEEKS, v: E.weekBasis(id) } : null,
    // 시스템 접속(아이디·비밀번호) 칸은 없음: 프로젝트 피드에 글로 적음 (예전 값은 고정 글로 한 번 옮겨짐)
    // 메모 칸은 없음: 프로젝트 대시보드 "기록"에 글을 쌓음 (예전 메모는 첫 글로 옮겨짐)
  ].filter(Boolean);

  const form = useForm(fields, p, (v) => {
    const keyChanged = id && (p.idPrefix || "") !== (v.idPrefix || "");
    if (id) Object.assign(p, v);
    if (keyChanged) { E.wbsAutoIds(id); const nk = E.wbsIdPrefix(id); S.tasks.filter((x) => x.projectId === id && /-T\d+$/.test(x.code || "")).forEach((x) => (x.code = x.code.replace(/^.*-T(\d+)$/, `${nk}-T$1`))); }
    else if (!id) {
      const np = Object.assign({ id: E.uid("p"), color: E.PROJ_COLORS[S.projects.length % E.PROJ_COLORS.length] }, v);
      S.projects.push(np); S.ui.pid = np.id;
    }
    E.commit();
  });

  // 브라우저 확인 창(confirm)은 앱 안 창에서 자동으로 '취소'가 돼서, 버튼을 두 번 누르게 함
  const [ask, setAsk] = useState(false);
  const extraBtns = id ? [{ l: ask ? "한 번 더 누르면 삭제" : "삭제", cls: "danger left", fn: () => {
    if (!ask) { setAsk(true); E.toast(`「${p.name}」와 업무·일정·산출물·WBS·메모까지 모두 지워져. 되돌릴 수 없으니 한 번 더 누르면 삭제`); return; }
    closeModal(); deleteProject(id);
  } }, { l: p.archived ? "종료 풀기" : "종료", cls: "left", fn: () => {
    p.archived = !p.archived;
    if (!form.save()) { p.archived = !p.archived; return; }   // 저장이 안 되면(이름 없음 등) 종료도 되돌림
    if (p.archived && S.ui.pid === id) { S.ui.pid = "all"; E.commit(); }
    E.toast(p.archived ? `「${p.name}」 종료` : `「${p.name}」 종료 풀기`);   // 고친 칸도 같이 저장
  } }] : [];

  return (
    <Modal title={id ? "프로젝트 정보" : "프로젝트 추가"} wide={isWide(fields)} side={!!id} buttons={formButtons(extraBtns, form.save)}>
      <FormBody form={form} fields={fields} />
    </Modal>
  );
}
