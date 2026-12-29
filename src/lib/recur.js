import * as E from "../legacy/engine.js";
import { stepValues } from "./step.js";

// 정기 업무의 칸·저장값, 일반 업무 ↔ 정기 업무 바꾸기 (업무·일정 창과 정기 업무 창이 같이 씀)
export const RECUR = "_recur";   // "단계"에서 정기 업무를 고른 값 (저장하지 않음)
const DAYS = [..."일월화수목금토"];

// 시작일·마감일 자리에 보이는 주기 칸: 단계가 정기 업무일 때만
export const recurFields = () => [
  { k: "freq", l: "주기", t: "select", opts: E.RECUR_FREQ, show: ["_step", RECUR] },
  { k: "wday", l: "요일", t: "select", opts: DAYS.map((d, i) => [String(i), d + "요일"]), show: ["_step", RECUR, "freq", "weekly"] },
  { k: "base", l: "첫 날짜 (2주마다)", t: "date", show: ["_step", RECUR, "freq", "biweekly"] },
  { k: "mday", l: "매월 며칠", t: "number", show: ["_step", RECUR, "freq", "monthly"] },
];
// 그 칸들의 처음 값: 업무면 마감일(없으면 오늘)에 맞춤, 정기 업무면 지금 주기
export const recurView = (x) => {
  const d = x.freq ? x.base || E.recurNext(x) || E.today() : x.due || E.today(), p = E.parseD(d);
  return { freq: x.freq || "weekly", base: d, wday: String(x.freq === "weekly" ? x.day : p.getDay()), mday: x.freq === "monthly" ? x.day : p.getDate() };
};
// 칸 값 → 저장값. 격주인데 첫 날짜가 없으면 알리고 null
export function recurValues(v) {
  if (v.freq === "biweekly" && !v.base) { E.toast("첫 날짜 입력 필요"); return null; }
  const r = { freq: v.freq || "weekly", base: v.freq === "biweekly" ? v.base : "" };
  r.day = r.freq === "monthly" ? Math.max(1, Math.min(31, Number(v.mday) || 1)) : r.base ? E.parseD(r.base).getDay() : Number(v.wday) || 0;
  r.nextDue = E.recurFirst(r);
  return r;
}

// 같은 id 로 목록만 옮긴다. 정기 업무에 자리가 없는 업무 값(번호·산출물·요구사항 연결 등)은 task 에 넣어 두었다가 되돌릴 때 다시 씀.
// 사람 이름이 든 값(owner·createdBy·log)은 task 에 넣지 않는다 (서버가 이름 ↔ 아이디를 바꾸는 자리는 항목 맨 위뿐, eachName)
export function taskToRecur(t, v, rv, log) {
  const { id, projectId, title, memo, link, owner, wbsId, createdAt, createdBy, log: _l, ...task } = t;
  E.S.tasks = E.S.tasks.filter((x) => x.id !== id);
  E.S.recurring.push({ id, projectId: v.projectId, title: v.title, memo: v.memo || "", path: v.link || "", owner: v.owner || "", wbsId: v.wbsId || "", createdAt, createdBy, log, ...rv, history: [], lastDone: "", recipient: "", task });
  E.commit(); E.toast("정기 업무로 바꿨어");
}
export function recurToTask(r, v, log) {
  const sv = stepValues(v._step, false);
  const t = { priority: "mid", ...(r.task || {}), id: r.id, projectId: v.projectId, title: v.title, memo: v.memo || "", link: v.path || "", owner: v.owner || "", wbsId: v.wbsId || "", start: v.start || "", due: v.due || "",
    createdAt: r.createdAt, createdBy: r.createdBy, log, status: sv.status, updatedAt: new Date().toISOString() };
  if (sv.stage) E.setStage(t, sv.stage); else if ("stage" in sv) t.stage = "";
  E.markDone(t, "");
  E.S.recurring = E.S.recurring.filter((x) => x.id !== r.id); E.S.tasks.push(t);
  E.commit(); E.toast("일반 업무로 바꿨어");
}
