import { useRef, useState } from "react";
import * as E from "../legacy/engine.js";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, isWide, formButtons } from "./kit/form.jsx";
import { Icon } from "../components/ui.jsx";

// 프로젝트 추가·정보 (오프라인판 editProject 시스템 접속 줄 lnRow)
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
export const samples = (S) => [
  ["editProject", S.projects[0]?.id],
  ["editProject", S.projects.find((p) => (p.years || []).length || (p.links || []).length)?.id],
  ["editProject", S.projects.find((p) => p.archived)?.id],
  ["editProject"],
];

const COLOR_NAMES = ["파랑", "빨강", "초록", "주황", "보라", "청록", "자주", "회색"];
const Del = ({ onClick }) => <button className="ico-btn del" onClick={onClick} title="삭제" dangerouslySetInnerHTML={{ __html: E.ICO_DEL }} />;

export default function ProjectModal({ args: [id] }) {
  const { S } = useStore();
  const p = id ? E.proj(id) : { archived: false };
  const seq = useRef(0);
  const row = (o) => ({ key: ++seq.current, ...o });
  // 시스템 접속 줄
  const [links, setLinks] = useState(() => (p.links || []).map((l) => row({ name: l.name || "", url: l.url || "", user: l.user || "", pass: l.pass || "", memo: l.memo || "" })));
  const setLink = (key, k, x) => setLinks((ls) => ls.map((l) => (l.key === key ? { ...l, [k]: x } : l)));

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
    // 시스템 접속: 쓰는 사람만. 비어 있으면 버튼 하나, 한 줄에 이름·주소·아이디·비밀번호
    !id ? null : !links.length ? { k: "_ln", l: "", t: "raw", full: true, html: <button type="button" className="btn sm ghost" onClick={() => setLinks((ls) => [...ls, row({ name: "", url: "", user: "", pass: "", memo: "" })])}><Icon n="add" />시스템 접속</button> } :
    { k: "_ln", l: "시스템 접속", t: "raw", full: true,
      html: (
        <div id="lnList">
          {links.map((l) => (
            <div className="ln-row" key={l.key}>
              <input type="text" className="ln-n" placeholder="이름" value={l.name} onChange={(e) => setLink(l.key, "name", e.target.value)} />
              <input type="text" className="ln-u" placeholder="주소" value={l.url} onChange={(e) => setLink(l.key, "url", e.target.value)} />
              <Del onClick={() => setLinks((ls) => ls.filter((z) => z.key !== l.key))} />
              <input type="text" className="ln-id" placeholder="아이디" value={l.user} onChange={(e) => setLink(l.key, "user", e.target.value)} />
              <input type="text" className="ln-pw" placeholder="비밀번호" value={l.pass} onChange={(e) => setLink(l.key, "pass", e.target.value)} />
              <input className="ln-m" type="hidden" value={l.memo} readOnly />
            </div>
          ))}
        </div>
      ),
      btn: <span className="raw-btns"><button className="btn sm ghost" onClick={() => setLinks((ls) => [...ls, row({ name: "", url: "", user: "", pass: "", memo: "" })])}><Icon n="add" />추가</button></span> },
    id ? { k: "memo", l: "메모", t: "textarea", full: true, cls: "memo-long" } : null,
  ].filter(Boolean);

  const form = useForm(fields, p, (v) => {
    v.links = links.map((l) => ({ name: l.name.trim(), url: l.url.trim(), user: l.user.trim(), pass: l.pass, memo: l.memo.trim() })).filter((l) => l.url || l.user || l.name);
    const keyChanged = id && (p.idPrefix || "") !== (v.idPrefix || "");
    if (id) Object.assign(p, v);
    if (keyChanged) { E.wbsAutoIds(id); const nk = E.wbsIdPrefix(id); [...S.tasks, ...S.handoffs].filter((x) => x.projectId === id && /-T\d+$/.test(x.code || "")).forEach((x) => (x.code = x.code.replace(/^.*-T(\d+)$/, `${nk}-T$1`))); }
    else if (!id) {
      const np = Object.assign({ id: E.uid("p"), color: E.PROJ_COLORS[S.projects.length % E.PROJ_COLORS.length] }, v);
      S.projects.push(np); S.ui.pid = np.id;
    }
    E.commit();
  });

  // 브라우저 확인 창(confirm)은 앱 안 창에서 자동으로 '취소'가 돼서, 버튼을 두 번 누르게 함
  const [ask, setAsk] = useState(false);
  const extraBtns = id ? [{ l: ask ? "정말 삭제? (관련 데이터 모두)" : "삭제", cls: "danger left", fn: () => {
    if (!ask) { setAsk(true); E.toast(`「${p.name}」와 업무·일정·산출물·WBS·메모까지 모두 지워져. 되돌릴 수 없으니 한 번 더 누르면 삭제`); return; }
    closeModal(); deleteProject(id);
  } }, { l: p.archived ? "종료 풀기" : "종료", cls: "left", fn: () => {
    p.archived = !p.archived; if (p.archived && S.ui.pid === id) S.ui.pid = "all";
    if (form.save()) E.toast(p.archived ? `「${p.name}」 종료` : `「${p.name}」 종료 풀기`);   // 고친 칸도 같이 저장
  } }] : [];

  return (
    <Modal title={id ? "프로젝트 정보" : "프로젝트 추가"} wide={isWide(fields)} side={!!id} buttons={formButtons(extraBtns, form.save)}>
      <FormBody form={form} fields={fields} />
    </Modal>
  );
}
