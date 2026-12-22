import * as E from "../../legacy/engine.js";

// WBS 줄 바로 추가: 고르는 창 없이 새 줄을 만들고, 이름은 그 줄에서 바로 적는다 (GanttChart 의 NameCell)
//  after 가 있으면 그 작업 바로 아래(같은 단계), 없으면 프로젝트 맨 끝(맨 위 단계)
//  이름을 적기 전에는 저장하지 않는다. 비워 두고 나가면 번호도 원래대로 돌아간다.
export let editingId = null;

const parentOf = (code) => code.split(".").slice(0, -1).join(".");
const noOf = (x) => Number(x.code.split(".").pop()) || 0;
const join = (parent, n) => (parent ? parent + "." : "") + n;

export function addWbs(pid, after) {
  if (!pid) { E.toast(`${E.spaceName()}부터 만들어줘`); return; }
  if (editingId) {   // 적고 있는 줄이 있으면 그것부터. 그 줄이 없어졌거나(다시 연결) 이름 칸이 화면에 없으면 정리하고 새로
    if (document.querySelector(".gt-new") && E.S.wbs.some((x) => x.id === editingId)) return;
    finishWbs(editingId, "");
  }
  const parent = after?.code ? parentOf(after.code) : "";
  let code = E.wbsNextChild(pid, parent);
  if (after?.code) {
    // 바로 아래 자리: 뒤 형제들 번호를 하나씩 밀고 그 자리에
    E.wbsSiblings(pid, parent).filter((x) => noOf(x) > noOf(after)).reverse().forEach((x) => E.wbsMove(x, join(parent, noOf(x) + 1)));
    code = join(parent, noOf(after) + 1);
  }
  const t = E.today();   // 시작은 늘 오늘 (막대를 끌어 옮김)
  E.S.wbs.push({ id: E.uid("w"), projectId: pid, phase: "", code, title: "", owner: E.myName(), start: t, end: t, progress: 0, memo: "" });
  // 보이게: WBS 켜고, 프로젝트·상위 묶음 펼침
  const ui = E.S.ui;
  ui.tlKinds.wbs = 1;
  // 새 줄(이름 없음·오늘 시작)이 걸러져 안 보이면 이름을 못 적는다: 검색은 비우고 오늘이 있는 기간으로
  if (ui.tlQ) { ui.tlQ = ""; const q = document.querySelector('input.search[placeholder="타임라인 검색"]'); if (q) q.value = ""; }
  ui.tlAnchor = "";
  ui.tlFold = ui.tlFold || {};
  delete ui.tlFold[`p:${pid}`];
  for (let c = parent; c; c = parentOf(c)) delete ui.tlFold[`w:${pid}:${c}`];
  editingId = E.S.wbs[E.S.wbs.length - 1].id;
  E.render();
}

// 이름을 적으면 저장(ID도 매김), 비워 두면 그 줄을 없애고 번호를 되돌린다
export function finishWbs(id, title) {
  editingId = null;
  const w = E.S.wbs.find((x) => x.id === id);
  if (!w) return;
  title = title.trim();
  if (title) { w.title = title; E.wbsAutoIds(w.projectId); E.commit(); return; }
  E.S.wbs = E.S.wbs.filter((x) => x.id !== id);
  E.wbsCloseGap(w.projectId, parentOf(w.code));
  E.render();
}
