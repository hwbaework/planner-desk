import { MI } from "./icons.js";

// 날짜 칸을 누르면 뜨는 달력 = shadcn/ui Calendar 모양 (앱 전체 한 곳, ui.shadcn.com/docs/components/calendar).
//  화면의 <input type="date"> 는 그대로 두고(값·저장·키보드 입력은 원래대로), 누르면 브라우저 기본 달력 대신 이 달력을 띄운다.
//  고르면 원래 칸 값을 바꾸고 input·change 를 보내므로 React·엔진 화면 모두 그대로 동작한다.
//  머리: 이전 · [월 ▾] [연도 ▾] · 다음 (월·연도 셀렉트는 selectPop 이 shadcn Select 모양으로 펼침)
let pop = null, cur = null, view = null;

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const svg = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MI[n]}</svg>`;

const setValue = (inp, v) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(inp, v);
  inp.dispatchEvent(new Event("input", { bubbles: true }));
  inp.dispatchEvent(new Event("change", { bubbles: true }));
};

function close() {
  if (!pop) return;
  pop.remove(); pop = null; cur = null; view = null;
}

function draw() {
  const { y, m } = view, sel = cur.value, today = ymd(new Date());
  const first = new Date(y, m, 1), start = new Date(y, m, 1 - first.getDay());   // 일요일부터
  const weeks = Math.ceil((first.getDay() + new Date(y, m + 1, 0).getDate()) / 7);
  const years = []; for (let i = y - 10; i <= y + 10; i++) years.push(i);
  let html = `<div class="dp-h">
    <button type="button" class="dp-nav" data-go="-1" aria-label="이전 달">${svg("left")}</button>
    <div class="dp-cap">
      <select class="dp-m" aria-label="월">${Array.from({ length: 12 }, (_, i) => `<option value="${i}"${i === m ? " selected" : ""}>${i + 1}월</option>`).join("")}</select>
      <select class="dp-y" aria-label="연도">${years.map((v) => `<option value="${v}"${v === y ? " selected" : ""}>${v}</option>`).join("")}</select>
    </div>
    <button type="button" class="dp-nav" data-go="1" aria-label="다음 달">${svg("right")}</button>
  </div><div class="dp-grid"><div class="dp-wk">${[..."일월화수목금토"].map((d) => `<span>${d}</span>`).join("")}</div>`;
  for (let w = 0; w < weeks; w++) {
    html += `<div class="dp-row">`;
    for (let i = 0; i < 7; i++) {
      const d = new Date(start); d.setDate(start.getDate() + w * 7 + i);
      const v = ymd(d), off = (cur.min && v < cur.min) || (cur.max && v > cur.max), cls = ["dp-d", d.getMonth() !== m ? "out" : "", v === today ? "today" : "", v === sel ? "on" : ""].filter(Boolean).join(" ");
      html += `<button type="button" class="${cls}" data-v="${v}"${off ? " disabled" : ""}>${d.getDate()}</button>`;   // min·max 밖은 못 고름
    }
    html += `</div>`;
  }
  pop.innerHTML = html + `</div>`;
  pop.querySelector(".dp-m").addEventListener("change", (e) => { view.m = Number(e.target.value); draw(); });
  pop.querySelector(".dp-y").addEventListener("change", (e) => { view.y = Number(e.target.value); draw(); });
}

function place() {
  const r = cur.getBoundingClientRect(), h = pop.offsetHeight, w = pop.offsetWidth;
  const below = window.innerHeight - r.bottom - 8;
  pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - w - 4)) + "px";
  pop.style.top = (below >= h || below >= r.top ? r.bottom + 4 : Math.max(4, r.top - h - 4)) + "px";
}

function open(inp) {
  close();
  cur = inp;
  const base = inp.value ? new Date(inp.value + "T00:00") : new Date();
  view = { y: base.getFullYear(), m: base.getMonth() };
  pop = document.createElement("div");
  pop.className = "dp-pop";
  pop.setAttribute("role", "dialog");
  pop.addEventListener("click", (e) => {
    const go = e.target.closest(".dp-nav");
    if (go) { view.m += Number(go.dataset.go); if (view.m < 0) { view.m = 11; view.y--; } if (view.m > 11) { view.m = 0; view.y++; } draw(); return; }
    const d = e.target.closest(".dp-d:not([disabled])");
    if (d) { const t = cur, v = d.dataset.v; close(); if (t.value !== v) setValue(t, v); t.focus({ preventScroll: true }); }
  });
  draw();
  document.body.appendChild(pop);
  place();
}

document.addEventListener("mousedown", (e) => {
  if (pop && (pop.contains(e.target) || e.target.closest?.(".sel-pop"))) return;   // 달력 안·월/연도 목록 안
  const inp = e.target.closest?.('input[type="date"]');
  if (inp && !inp.disabled && !inp.readOnly && e.button === 0) {
    if (pop && cur === inp) { close(); return; }
    open(inp);
    return;
  }
  close();
}, true);
document.addEventListener("keydown", (e) => {
  if (!pop) return;
  if (e.key === "Escape" && !document.querySelector(".sel-pop")) { e.preventDefault(); e.stopPropagation(); close(); }   // 달력만 닫고 뒤 창은 그대로
  if (e.key === "Tab") close();
}, true);
window.addEventListener("resize", close);
document.addEventListener("scroll", (e) => { if (pop && !pop.contains(e.target)) close(); }, true);
