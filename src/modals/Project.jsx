import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { fetchPeople } from "../components/Who.jsx";
import { useStore } from "../lib/store.js";
import { closeModal } from "../lib/modal.js";
import { Modal } from "../components/Modal.jsx";
import { useForm, FormBody, isWide, formButtons } from "./kit/form.jsx";
import { Gone } from "./Task.jsx";
import { startForms } from "../lib/forms.js";

// 프로젝트 추가·정보 
export const opens = ["editProject"];

// 프로젝트와 거기 속한 데이터(업무·일정·산출물·전달·화면·WBS·메모…)를 모두 지움 — 프로젝트 정보 창·왼쪽 메뉴 삭제 버튼
export function deleteProject(id) {
  const { S } = E;
  const p = S.projects.find((x) => x.id === id); if (!p) return;
  // 스크럼에서 이 프로젝트를 고른 할 일은 팀으로 되돌려 남기고, 팀을 지우면 프로젝트 쪽 업무는 남긴다
  S.tasks.forEach((x) => { if (x.projectId === id && E.proj(x.teamId)) x.projectId = x.teamId; if (x.teamId === id || x.teamId === x.projectId) delete x.teamId; });
  ["tasks", "events", "recurring", "datas", "tcs", "reqs", "risks", "docs", "handoffs", "screens", "wbs", "funcs"].forEach((k) => (S[k] = S[k].filter((x) => x.projectId !== id)));
  S.projects = S.projects.filter((x) => x.id !== id);
  if (S.ui.pid === id) S.ui.pid = "all";
  E.commit(); E.toast(`「${p.name}」 삭제했어`);
}

// 팀에는 사업 정보(주관사·PM·개발업체·ID 키·기간·주간보고 기준) 칸이 없다: 이름·구분·색만
const NOT_TEAM = ["kind", "!team"];
const COLOR_NAMES = ["파랑", "빨강", "초록", "주황", "보라", "청록", "자주", "회색"];

export default function ProjectModal({ args: [id] }) {
  const { S } = useStore();
  if (id && !S.projects.some((x) => x.id === id)) return <Gone />;   // 다른 사람이 지웠으면 닫음
  return <ProjectForm id={id} />;
}

function ProjectForm({ id }) {
  const { S } = useStore();
  const me = E.myName();
  const p = id ? E.proj(id) : { archived: false, kind: E.space() || "", lead: me, people: me ? [me] : [] };
  const can = E.canTeam(p), lead = E.teamLead(p);   // 팀: 팀장·관리자만 고침. 팀원은 보기 + 나가기
  const [users, setUsers] = useState([]);   // 우리 회사 사람 이름
  useEffect(() => { fetchPeople().then((l) => setUsers(l.map((u) => u.name))); }, []);
  const kindName = E.spaceName(E.kindOf(p));   // 프로젝트 | 팀 (연 때의 구분)

  const fields = [
    // 이름 바로 아래 색. 종료는 아래 버튼(왼쪽 메뉴 "…" 와 같은 동작), 메모는 정보 창에서 맨 아래 길게
    { k: "name", l: "이름", t: "text", full: true, req: true },
    // 구분: 프로젝트 | 팀 (왼쪽 메뉴 맨 위에서 고르는 공간). 팀도 프로젝트와 똑같이 쓴다
    { k: "kind", l: "구분", t: "select", full: true, opts: E.SPACES.filter((x) => x[0] === E.kindOf(p) || E.spaces().includes(x)) },
    { k: "color", l: "색상", t: "select", swatch: true, full: true, opts: E.PROJ_COLORS.map((c, i) => [c, COLOR_NAMES[i]]), v: E.PROJ_COLORS[S.projects.length % E.PROJ_COLORS.length] },
    // 팀: 팀원 = 데일리 스크럼 표의 줄. 이름(@이름)을 적어 넣는다, 우리 회사 사람 이름이 아래에 뜸 (보는 권한은 인원 관리 "보기 권한" 그대로)
    { k: "people", l: "팀원", t: "people", ph: "@이름", full: true, opts: [...new Set([...users, ...(p.people || [])].filter(Boolean))], show: ["kind", "team"] },
    // 팀장 = 만든 사람. 다른 팀원을 고르고 저장하면 양도 (그 뒤 "나가기"가 생김)
    { k: "lead", l: "팀장", t: "select", full: true, opts: [...new Set([lead, ...(p.people || []), me].filter(Boolean))], v: lead || me, show: ["kind", "team"] },
    // 팀: 이 팀이 맡은 프로젝트(보여 주기만 — 프로젝트 데이터와 연결하지 않음)
    { k: "projIds", l: "담당 프로젝트", t: "people", fixed: true, ph: "프로젝트 이름", full: true, opts: S.projects.filter((x) => !x.archived && !E.kindOf(x)).map((x) => [x.id, x.name]), show: ["kind", "team"] },
    { k: "client", l: "주관사", t: "text", show: NOT_TEAM },
    { k: "pm", l: "PM", t: "text", show: NOT_TEAM },
    { k: "devLead", l: "개발업체", t: "text", show: NOT_TEAM },
    { k: "idPrefix", l: "ID 키", t: "text", ph: "KAN", show: NOT_TEAM },
    { k: ["start", "end"], l: "기간", t: "period", show: NOT_TEAM },
    // 한 주의 기준(주간보고)은 프로젝트마다. 정보 창에서만 (추가 창은 칸을 늘리지 않음)
    id ? { k: "reportWeek", l: "주간보고 기준", t: "select", opts: E.REPORT_WEEKS, v: E.weekBasis(id), show: NOT_TEAM } : null,
    // 시스템 접속(아이디·비밀번호) 칸은 없음: 프로젝트 피드에 글로 적음 (예전 값은 고정 글로 한 번 옮겨짐)
    // 메모 칸은 없음: 프로젝트 대시보드 "기록"에 글을 쌓음 (예전 메모는 첫 글로 옮겨짐)
  ].filter(Boolean);

  const form = useForm(fields, p, (v) => {
    const keyChanged = id && (p.idPrefix || "") !== (v.idPrefix || "");
    if (v.kind === "team") { if (!v.people.includes(v.lead)) v.lead = v.people[0] || "";   /* 팀장을 팀원에서 빼면 남은 첫 팀원이 팀장 */ } else { delete v.lead; delete v.people; delete v.projIds; }
    if (id) Object.assign(p, v);
    if (keyChanged) { E.wbsAutoIds(id); const nk = E.wbsIdPrefix(id); S.tasks.filter((x) => x.projectId === id && /-T\d+$/.test(x.code || "")).forEach((x) => (x.code = x.code.replace(/^.*-T(\d+)$/, `${nk}-T$1`))); }
    else if (!id) {
      const np = Object.assign({ id: E.uid("p"), color: E.PROJ_COLORS[S.projects.length % E.PROJ_COLORS.length] }, v.kind === "team" ? {} : startForms(), v);
      S.projects.push(np); S.ui.pid = np.id; S.ui.space = E.kindOf(np);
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
    if (p.archived && S.ui.pid === id) { S.ui.space = E.kindOf(p); S.ui.pid = "all"; E.commit(); }
    E.toast(p.archived ? `「${p.name}」 종료` : `「${p.name}」 종료 풀기`);   // 고친 칸도 같이 저장
  } }] : [];

  // 나가기: 팀장이 아닌 팀원이 스스로 팀원에서 빠짐 (팀장은 먼저 양도). 내쫓기 = 팀장이 팀원 칩의 x
  const [bye, setBye] = useState(false);
  const leave = id && E.kindOf(p) === "team" && me && me !== lead && (p.people || []).includes(me)
    ? [{ l: bye ? "한 번 더 누르면 나가기" : "나가기", cls: "danger left", fn: () => { if (!bye) { setBye(true); return; } p.people = p.people.filter((n) => n !== me); E.commit(); closeModal(); E.toast(`「${p.name}」에서 나갔어`, true); } }] : [];
  // 팀장 셀렉트 = 지금 칸에 있는 팀원(방금 넣은 사람도 저장 전에 바로 고를 수 있게)
  const live = fields.map((f) => (f.k === "lead" ? { ...f, opts: [...new Set([...(form.vals.people || []), form.vals.lead].filter(Boolean))] } : f));
  // 팀장을 바꾸는 저장은 바로 되지 않고 한 번 더 눌러야(양도하면 내가 더는 못 고침)
  const [hand, setHand] = useState("");
  const save = () => {
    const to = form.vals.kind === "team" ? form.vals.lead : "";
    if (id && lead && to && to !== lead && hand !== to) { setHand(to); E.toast(`팀장을 ${to}(으)로 바꾸면 ${lead}은(는) 팀 정보·팀원을 고칠 수 없어. 한 번 더 누르면 변경`); return false; }
    return form.save();
  };
  const buttons = can ? formButtons([...extraBtns, ...leave], save).map((b) => (b.fn === save && hand && hand === form.vals.lead ? { ...b, l: "한 번 더 누르면 팀장 변경" } : b)) : [...leave, { l: "닫기", close: true }];
  return (
    <Modal pid={id || null} title={`${kindName} ${id ? "정보" : "추가"}`} wide={isWide(fields)} side={!!id} buttons={buttons}>
      {can ? <FormBody form={form} fields={live} /> : <div inert className="ro-form"><FormBody form={form} fields={live} /></div>}
    </Modal>
  );
}
