import { useSyncExternalStore } from "react";
import { COLS, normalize, emptyState } from "./model.js";

// 서버(worker/index.js)와 주고받는 데이터.
//  - 상태 S는 객체 하나를 계속 쓴다 (화면 코드가 S를 직접 고치고 commit() 하는 방식 그대로)
//  - commit() 때 이전 모습과 비교해 바뀐 항목만 서버로 보냄 (put / del / meta)
//  - 서버 확인 전 변경은 pending에 두고 브라우저에도 보관 → 끊겼다 붙으면 다시 보냄 (같은 id라 중복 안 생김)
//  - 마지막으로 받은 상태는 브라우저에 보관해서 다음에 열 때 바로 보여줌
//  - S.ui(보던 탭·프로젝트 등)는 서버에 보내지 않고 이 브라우저에만 둔다

// 회사마다 따로: 이 브라우저에 남긴 데이터·아직 못 보낸 변경이 다른 회사로 들어가지 않게 (pd_co 쿠키 = 로그인한 회사 코드, 첫 회사는 빈 값 = 예전 키 그대로)
const CO = ((document.cookie.match(/(?:^|;\s*)pd_co=([a-z0-9-]*)/) || [])[1] || "");
const CO_SFX = CO ? ":" + CO : "";
// 서버 요청마다 이 창의 회사를 같이 보낸다. 다른 창에서 다른 회사로 로그인했으면 서버가 거절(409)하고 이 창은 새로 고친다
const rawFetch = window.fetch.bind(window);
window.fetch = (u, o = {}) => {
  if (typeof u !== "string" || !u.startsWith("/api/")) return rawFetch(u, o);
  const headers = new Headers(o.headers || {}); headers.set("X-PD-Co", CO || "main");   // 첫 회사는 "main" (빈 머리는 중간에서 빠질 수 있음)
  return rawFetch(u, { ...o, headers }).then((r) => { if (r.status === 409 && r.headers.get("X-PD-Co-Mismatch")) location.reload(); return r; });
};
const CACHE_KEY = "planner-desk-web:cache" + CO_SFX;
const PENDING_KEY = "planner-desk-web:pending" + CO_SFX;
const UI_KEY = "planner-desk-web:ui";
const META = ["v", "updatedAt", "settings", "seq"];

const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const S = {};
const cache = lsGet(CACHE_KEY);
assign(cache || emptyState());
S.ui = mergeUI(lsGet(UI_KEY));
let base = index(S);                 // 서버와 맞춰진 마지막 모습: { col: Map(id → [json, ord]), meta: {key: json} }
let pending = lsGet(PENDING_KEY) || [];
let ws = null, conn = "connecting", retry = 0, started = false, loaded = !!cache;
let undoStack = [], lastJson = JSON.stringify(strip(S)), lastPushAt = 0, lastCount = count();

function mergeUI(u) {
  const e = emptyState().ui;
  return { ...e, ...(u || {}), calKinds: { ...e.calKinds, ...(u?.calKinds || {}) }, tlKinds: { ...e.tlKinds, ...(u?.tlKinds || {}) } };
}
// S를 새 데이터로 바꾸되 객체는 그대로 (화면 상태 ui는 유지)
function assign(d) {
  const n = normalize(d);
  for (const k of Object.keys(S)) if (k !== "ui") delete S[k];
  Object.assign(S, n);
}
function strip(s) { const o = {}; for (const k of [...META, ...COLS]) o[k] = s[k]; return o; }
function count() { return COLS.reduce((a, c) => a + (S[c] || []).length, 0); }
function index(s, ords) {
  const b = { meta: {} };
  for (const c of COLS) b[c] = new Map((s[c] || []).map((x, i) => [x.id, [JSON.stringify(x), ords?.[c]?.[i] ?? i]]));
  for (const k of META) b.meta[k] = JSON.stringify(s[k] ?? null);
  return b;
}

// ── 구독 ──
let version = 0, snap = null, presence = [];
const subs = new Set();
function emit() { version++; snap = null; subs.forEach((f) => f()); }
function getSnap() {
  if (!snap) snap = { S, ui: S.ui, version, conn, loaded, pending: pending.length, canUndo: undoStack.length > 0, presence };
  return snap;
}
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };
export const useStore = () => useSyncExternalStore(subscribe, getSnap, getSnap);
// S를 직접 고치고 저장 없이 화면만 다시 그릴 때 (필터·접기 등)
export const touch = () => emit();

// 서버·다른 창에서 데이터가 바뀌었을 때 (화면을 다시 그려야 함)
const remoteSubs = new Set();
export function onRemote(f) { remoteSubs.add(f); return () => remoteSubs.delete(f); }
const fireRemote = (kind, snap) => remoteSubs.forEach((f) => f(kind, snap));   // snap = 서버가 전체를 다시 보낸 것 (처음·다시 연결·권한이 바뀜)

// ── 알림(토스트) ──
const listeners = new Set();
export function onToast(f) { listeners.add(f); return () => listeners.delete(f); }
export const toast = (text, opts = {}) => listeners.forEach((f) => f({ text, ...opts }));

// ── 데이터 고치기 ──
// S를 직접 고친 뒤 commit(). 되돌리기 단계는 1초에 한 번(지운 경우는 바로) 쌓는다
export function commit(trackUndo = true) {
  const json = JSON.stringify(strip(S)), n = count();
  const removed = n < lastCount; lastCount = n;
  if (trackUndo && json !== lastJson && (removed || Date.now() - lastPushAt > 1000)) {
    undoStack.push(lastJson); if (undoStack.length > 30) undoStack.shift(); lastPushAt = Date.now();
  }
  lastJson = json;
  lsSet(UI_KEY, S.ui);
  const ops = diff();
  if (ops.length) send(ops); else emit();
}
export function update(fn, { undo = true } = {}) {
  fn(S);
  S.updatedAt = new Date().toISOString();
  commit(undo);
}
export function undo() {
  if (!undoStack.length) return false;
  assign(JSON.parse(undoStack.pop()));
  lastJson = JSON.stringify(strip(S)); lastCount = count(); lastPushAt = 0;
  const ops = diff();
  if (ops.length) send(ops); else emit();
  return undoStack.length;
}

// 바뀐 것만 골라 op로
function diff() {
  const ops = [];
  for (const c of COLS) {
    const arr = S[c] || (S[c] = []), old = base[c], seen = new Set();
    let last = -Infinity;
    // 순서(ord)는 앞뒤 항목 사이 값으로 → 하나 지우거나 끼워 넣어도 나머지는 다시 안 보냄
    const nextOrd = (i) => { for (let j = i + 1; j < arr.length; j++) { const p = old.get(arr[j].id); if (p && p[1] > last) return p[1]; } return null; };
    arr.forEach((x, i) => {
      if (!x.id) x.id = uid(c[0]);
      if (seen.has(x.id)) return;
      seen.add(x.id);
      const json = JSON.stringify(x), prev = old.get(x.id);
      if (prev && prev[0] === json && prev[1] > last) { last = prev[1]; return; }
      const n = nextOrd(i);
      const ord = prev && prev[1] > last && (n ?? Infinity) > prev[1] ? prev[1]
        : n == null ? (last === -Infinity ? 0 : last + 1) : last === -Infinity ? n - 1 : (last + n) / 2;
      last = ord;
      ops.push({ t: "put", col: c, id: x.id, ord, data: JSON.parse(json) });
      old.set(x.id, [json, ord]);
    });
    for (const id of [...old.keys()]) if (!seen.has(id)) { ops.push({ t: "del", col: c, id }); old.delete(id); }
  }
  for (const k of META) {
    const json = JSON.stringify(S[k] ?? null);
    if (base.meta[k] !== json) { ops.push({ t: "meta", key: k, data: JSON.parse(json) }); base.meta[k] = json; }
  }
  return ops;
}

// 가져오기: 서버 데이터를 통째로 바꿈
// 로그아웃할 때: 이 브라우저에 둔 데이터와 아직 못 보낸 변경을 지운다 (다음에 들어오는 사람에게 안 보이게)
export function clearLocal() { try { localStorage.removeItem(CACHE_KEY); localStorage.removeItem(PENDING_KEY); } catch {} }

export function replaceAll(data) {
  undoStack.push(lastJson);
  assign(data); base = index(S);
  lastJson = JSON.stringify(strip(S)); lastCount = count();
  const msg = { type: "replace", reqId: uid("r"), state: strip(S) };
  pending.push(msg); savePending(); lsSet(CACHE_KEY, strip(S));
  wsSend(msg); emit();
}

function send(ops) {
  const msg = { type: "ops", reqId: uid("r"), ops };
  pending.push(msg); savePending(); lsSet(CACHE_KEY, strip(S));
  wsSend(msg); emit();
}
function savePending() { lsSet(PENDING_KEY, pending); }
function wsSend(m) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); }

// ── 연결 ──
export function connect() {
  if (!started) {
    started = true;
    setInterval(() => { if (ws && ws.readyState === 1) ws.send("ping"); }, 30000);
    addEventListener("online", () => { if (!ws || ws.readyState === 3) open(); });
    addEventListener("pagehide", () => { try { ws?.close(1000, "bye"); } catch {} });   // 창을 닫거나 다른 주소로 가면 바로 나감
  }
  open();
}
// 창 하나에 연결은 늘 하나: 새로 열기 전에 예전 연결을 닫고, 예전 연결이 닫혀도 다시 열지 않음 (창 수가 늘어나 보이지 않게)
function open() {
  if (ws && ws.readyState < 2) return;
  conn = retry ? "reconnecting" : "connecting"; emit();
  const me = (ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/ws?co=${CO || "main"}`));
  me.onopen = () => { retry = 0; };
  me.onmessage = (e) => { if (me !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; } handle(m); };
  me.onclose = (e) => {
    if (me !== ws) return;
    // 관리자가 내보냈거나 로그인이 풀렸으면 로그인 화면으로
    if (e.code === 4001) return location.reload();
    fetch("/api/me", { cache: "no-store" }).then((r) => { if (r.status === 401) location.reload(); }).catch(() => {});
    conn = "offline"; emit();
    setTimeout(open, Math.min(15000, 500 * 2 ** retry++));
  };
}

function handle(m) {
  switch (m.type) {
    case "snapshot": {
      const first = !loaded || conn !== "online";
      conn = "online"; loaded = true;
      assign(m.state); base = index(S, m.state._ords);
      // 아직 확인 안 된 내 변경은 다시 얹고 다시 보냄
      for (const p of pending) { applyMsg(p); wsSend(p); }
      lastJson = JSON.stringify(strip(S)); lastCount = count(); undoStack = [];
      lsSet(CACHE_KEY, strip(S));
      emit(); fireRemote(first ? "snapshot" : "remote", true);
      return;
    }
    case "kicked":
      location.reload();
      return;
    case "presence":   // 지금 들어와 있는 사람 (상단바)
      presence = m.users || [];
      break;
    case "ack":
      pending = pending.filter((p) => p.reqId !== m.reqId); savePending();
      break;
    case "error":
      pending = pending.filter((p) => p.reqId !== m.reqId); savePending();
      toast("저장 안 됨: " + m.message, { level: "danger" });
      break;
    case "ops":   // 다른 창에서 고친 것
      applyMsg(m); lastJson = JSON.stringify(strip(S)); lastCount = count(); undoStack = [];   // 통째로 되돌리면 방금 받은 남의 변경이 지워지므로 비움
      lsSet(CACHE_KEY, strip(S));
      emit(); fireRemote("remote");
      return;
  }
  emit();
}

// 받은 변경을 S와 base에 반영 (배열은 그대로 두고 안에서 고침)
function applyMsg(m) {
  if (m.type === "replace") { assign(m.state); base = index(S); return; }
  for (const op of m.ops || []) {
    if (op.t === "meta") { S[op.key] = op.data; base.meta[op.key] = JSON.stringify(op.data ?? null); continue; }
    const arr = S[op.col], b = base[op.col];
    const i = arr.findIndex((x) => x.id === op.id);
    if (i >= 0) arr.splice(i, 1);
    if (op.t === "del") { b.delete(op.id); continue; }
    // ord가 더 큰 첫 항목 앞에 끼움
    const at = arr.findIndex((x) => (b.get(x.id)?.[1] ?? Infinity) > op.ord);
    arr.splice(at < 0 ? arr.length : at, 0, op.data);
    b.set(op.id, [JSON.stringify(op.data), op.ord]);
  }
}

export const uid = (p = "x") => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// 개발할 때만: 다른 사람이 들어온 모양을 화면에서 시험 (window.__setPresence([{ id, name }]))
if (import.meta.env.DEV) window.__setPresence = (u) => { presence = u; emit(); };
