// 저장 안 한 칸이 있는 채로 다른 곳을 고르면 먼저 묻는다 (인원 관리). 묻는 팝업은 Users.jsx 의 useUnsaved 와 같이 둔다
//  held = 지금 고친 채 저장 안 한 칸들 { kind: "member" | "group", name, save }, save() 는 저장되면 그 뒤에 할 일(함수), 안 되면 null
export const held = new Map();
let ask = null;
export const setAsker = (f) => { ask = f; };
// fn = 하려던 이동. kinds = 그 이동으로 닫히는 칸 종류(없으면 전부 — 다른 화면으로 나갈 때)
export function leave(fn, kinds) {
  const all = [...held].filter(([, h]) => !kinds || kinds.includes(h.kind));
  if (!all.length || !ask) return fn();
  ask(all.map(([, h]) => h), () => { all.forEach(([k]) => held.delete(k)); fn(); });
}
