import * as E from "../legacy/engine.js";

// 업무의 "단계" — 화면에서는 이것 하나만 고른다.
// 저장은 예전 그대로 두 칸이다: stage(어디까지 왔나: 협의·기획·개발) + status(진행중·대기·완료).
// 대시보드 집계·알림·주간보고가 status 를 보기 때문에 데이터 모양은 바꾸지 않고, 고르는 칸만 합쳤다.
//   단계 "완료"  → status = 완료 (stage 는 마지막 단계 그대로)
//   그 밖의 단계 → stage = 그 단계, status = 진행중 (대기 표시가 켜져 있으면 대기)

export const DONE = "완료";

// 지금 단계 (고르는 칸의 값)
export const stepOf = (x) => (x.status === DONE ? DONE : x.stage || "");

// 고를 수 있는 단계, 흐름 순서대로: 진행 중 → 협의(회의) → 기획 → 개발 → 완료(제출)
export const stepOpts = () => [
  ["", "진행 중"],
  ...E.flowSteps().slice(0, E.flowIdx("개발") + 1).map((n) => [n, n === "협의" ? "협의(회의)" : n]),
  [DONE, "완료(제출)"],
];

// 단계와 대기 표시 → 저장할 값 { status, stage? }
export function stepValues(step, wait) {
  return step === DONE ? { status: DONE } : { status: wait ? "대기" : "진행중", stage: step };
}

// 목록에서 바로 단계를 바꿀 때: 값 반영 + 완료일 + 기록 한 줄
export function setStep(x, step) {
  const prev = stepOf(x), prevStatus = x.status;
  if (prev === step) return;
  Object.assign(x, stepValues(step, x.status === "대기"));
  E.markDone(x, prevStatus);
  const name = (s) => stepOpts().find(([k]) => k === s)?.[1] || s;
  E.logTask(x, "status", `${name(prev)} → ${name(step)}`);
  x.updatedAt = new Date().toISOString();
  E.commit();
}
