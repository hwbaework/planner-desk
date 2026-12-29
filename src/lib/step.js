import * as E from "../legacy/engine.js";

// 업무의 "단계" — 화면에서는 이것 하나만 고른다.
// 저장은 예전 그대로 두 칸이다: stage(어디까지 왔나: 협의·기획·개발) + status(진행중·대기·완료).
// 대시보드 집계·알림·주간보고가 status 를 보기 때문에 데이터 모양은 바꾸지 않고, 고르는 칸만 합쳤다.
//   단계 "완료"  → status = 완료 (stage 는 마지막 단계 그대로)
//   그 밖의 단계 → stage = 그 단계, status = 진행중 (대기 표시가 켜져 있으면 대기)

export const DONE = "완료";

// 지금 단계 (고르는 칸의 값)
export const stepOf = (x) => (x.status === DONE ? DONE : x.stage || "");

// 고를 수 있는 단계 = 보드 칸 그대로: 일반 업무(단계 없음) → 설정의 업무 흐름 단계 전부(추가한 단계 포함) → 완료(제출)
export const stepOpts = () => [
  ["", "일반 업무"],
  ...E.flowSteps().filter((n) => n !== DONE).map((n) => [n, n === "협의" ? "협의(회의)" : n]),
  [DONE, "완료(제출)"],
];

// 업무·일정 창과 정기 업무 창의 "단계" 목록: 일반 업무 다음에 정기 업무 (서로 바꿀 수 있음, lib/recur.js)
export const stepOptsRecur = () => [stepOpts()[0], ["_recur", "정기 업무"], ...stepOpts().slice(1)];

// 흐름 단계 추가·삭제 (설정 창·업무 보드 공통, 관리자만 부름). 협의·기획·개발·완료는 고정
// 추가: after 다음에(없으면 완료 바로 앞). 성공하면 true
export function addFlowStep(name, after) {
  const n = String(name || "").trim(), st = [...E.flowSteps()];
  if (!n) return false;
  if (st.includes(n) || n === "일반 업무" || n === "정기 업무") { E.toast("이미 있는 단계"); return false; }
  const i = st.indexOf(after);
  st.splice(i < 0 || i >= st.length - 1 ? st.length - 1 : i + 1, 0, n);
  E.S.settings.flowSteps = st; E.commit(); return true;
}
// 삭제: 진행 중인 업무가 그 단계에 있으면 못 지움
export function delFlowStep(name) {
  if (E.FLOW_FIXED.includes(name)) return false;
  const n = E.S.tasks.filter((t) => t.stage === name && t.status !== DONE).length;
  if (n) { E.toast(`이 단계에 진행 중인 항목 ${n}건이 있어 지울 수 없음`); return false; }
  E.S.tasks.forEach((t) => { if (t.stage === name) t.stage = ""; });   // 끝난 업무가 없어진 단계를 가리키지 않게 (완료 취소하면 일반 업무로)
  E.S.settings.flowSteps = E.flowSteps().filter((x) => x !== name); E.commit(); return true;
}
// 끌어서 옮기기: name 을 to 앞에(협의 앞은 안 되고 그 다음으로)
export function moveFlowStep(name, to) {
  if (!name || name === to || E.FLOW_FIXED.includes(name)) return;
  const st = E.flowSteps().filter((x) => x !== name);
  st.splice(Math.max(1, st.indexOf(to)), 0, name); E.S.settings.flowSteps = st; E.commit();
}

// 단계와 대기 표시 → 저장할 값 { status, stage? }
export function stepValues(step, wait) {
  return step === DONE ? { status: DONE } : { status: wait ? "대기" : "진행중", stage: step };
}

// 목록에서 바로 단계를 바꿀 때: 값 반영 + 완료일 (자동 기록 줄은 남기지 않는다)
export function setStep(x, step) {
  const prev = stepOf(x), prevStatus = x.status;
  if (prev === step) return;
  const v = stepValues(step, x.status === "대기");
  x.status = v.status; if ("stage" in v) { if (v.stage) E.setStage(x, v.stage); else x.stage = ""; }   // 단계가 바뀐 날·개발 시작일은 setStage 가 적음
  E.markDone(x, prevStatus);
  x.updatedAt = new Date().toISOString();
  E.commit();
}
