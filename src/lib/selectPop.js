import { MI } from "./icons.js";

// 셀렉트 펼친 목록 = shadcn/ui Select 모양 (앱 전체 한 곳).
//  화면의 <select> 는 그대로 두고(값·저장·키보드는 원래대로), 마우스로 열 때만 브라우저 기본 목록 대신 이 목록을 띄운다.
//  고르면 원래 select 값을 바꾸고 change 를 보내므로 React·엔진 화면 모두 그대로 동작한다.
let pop = null, cur = null;

const setValue = (sel, v) => {
  Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(sel, v);
  sel.dispatchEvent(new Event("input", { bubbles: true }));
  sel.dispatchEvent(new Event("change", { bubbles: true }));
};

function close() {
  if (!pop) return;
  pop.remove(); pop = null;
  cur?.focus({ preventScroll: true }); cur = null;
}

function open(sel) {
  close();
  cur = sel;
  pop = document.createElement("div");
  pop.className = "sel-pop";
  pop.setAttribute("role", "listbox");
  const items = [];
  const add = (o) => {
    const it = document.createElement("div");
    it.className = "sel-it" + (o.disabled ? " dis" : "");
    it.setAttribute("role", "option");
    it.textContent = o.textContent;
    if (o.value === sel.value) {
      it.classList.add("on");
      it.insertAdjacentHTML("beforeend", `<svg class="sel-ck" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${MI.check}</svg>`);
    }
    if (!o.disabled) {
      it.addEventListener("mouseenter", () => focusIt(items.indexOf(it)));
      it.addEventListener("click", () => { const changed = o.value !== sel.value; close(); if (changed) setValue(sel, o.value); });
      it._v = o.value;
    }
    items.push(it); pop.appendChild(it);
  };
  for (const c of sel.children) {
    if (c.tagName === "OPTGROUP") {
      const l = document.createElement("div"); l.className = "sel-lbl"; l.textContent = c.label; pop.appendChild(l);
      [...c.children].forEach(add);
    } else if (c.tagName === "OPTION" && !c.hidden) add(c);
  }
  let act = -1;
  function focusIt(i) {
    if (i < 0 || i >= items.length || items[i].classList.contains("dis")) return;
    items[act]?.classList.remove("act"); act = i; items[i].classList.add("act");
  }
  pop._key = (e) => {
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }   // 목록만 닫고 뒤 창은 그대로
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const d = e.key === "ArrowDown" ? 1 : -1;
      for (let i = act + d; i >= 0 && i < items.length; i += d) if (!items[i].classList.contains("dis")) { focusIt(i); items[i].scrollIntoView({ block: "nearest" }); break; }
    }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); items[act]?.click(); }
    if (e.key === "Tab") close();
  };
  document.body.appendChild(pop);
  // 자리: select 바로 아래(공간이 없으면 위), 폭은 select 이상
  const r = sel.getBoundingClientRect(), h = Math.min(pop.scrollHeight, 300);
  const below = window.innerHeight - r.bottom - 8;
  pop.style.minWidth = r.width + "px";
  pop.style.left = Math.max(4, Math.min(r.left, window.innerWidth - Math.max(r.width, pop.offsetWidth) - 4)) + "px";
  pop.style.top = (below >= h || below >= r.top ? r.bottom + 4 : r.top - h - 4) + "px";
  const on = items.findIndex((x) => x.classList.contains("on"));
  focusIt(on >= 0 ? on : items.findIndex((x) => !x.classList.contains("dis")));
  items[act]?.scrollIntoView({ block: "nearest" });
}

document.addEventListener("mousedown", (e) => {
  if (pop && pop.contains(e.target)) { e.preventDefault(); return; }   // 목록 안 누름: 포커스 유지
  const sel = e.target.closest?.("select");
  if (sel && !sel.multiple && !sel.disabled && !(sel.size > 1) && e.button === 0) {
    e.preventDefault();
    if (pop && cur === sel) { close(); return; }
    sel.focus({ preventScroll: true });
    open(sel);
    return;
  }
  close();
}, true);
document.addEventListener("keydown", (e) => { if (pop) pop._key(e); }, true);
window.addEventListener("resize", close);
document.addEventListener("scroll", (e) => { if (pop && !pop.contains(e.target)) close(); }, true);
