import { useEffect, useRef, useState } from "react";
import { useModal } from "../lib/modal.js";
import * as E from "../legacy/engine.js";
import { Icon } from "./ui.jsx";

// 지금 열린 React 창
export function ModalHost() {
  const m = useModal();
  if (!m) return null;
  const { Component, props, id } = m;
  return <Component key={id} {...props} />;
}

// 창 틀: 오프라인판 openModal 과 같은 마크업·동작
//  - buttons: [{ l: "이름", cls: "primary" | "danger" | "left …", fn }]  ("left"가 붙은 버튼은 왼쪽, 나머지는 오른쪽)
//  - Esc · × · 바깥 클릭 · 취소: 입력값이 열 때와 다르면 한 번 알리고, 한 번 더 하면 닫음 (data-nosnap 안의 칸은 빼고)
//  - twice: 지우기처럼 되돌리기 어려운 버튼. 처음 누르면 글이 "한 번 더 누르면 삭제"(또는 ask)로 바뀌고 한 번 더 눌러야 실행 (confirm 창 대신)
//  - Ctrl+Enter: primary 버튼
//  - dirty: 입력칸 말고도 고친 게 있으면 true (예: 업무 창 기록) → 닫을 때 같은 방식으로 한 번 알림
//  - pid: 이 창이 다루는 항목의 프로젝트·팀. 그곳 권한이 "보기"뿐이면 칸이 잠긴 채 열리고 아래에는 "닫기"만 (E.canEdit)
//  - side: 가운데 팝업 대신 오른쪽 옆 패널로 (이미 있는 업무·이슈를 열어 볼 때. 새로 만들기·설정은 팝업 그대로)
export function Modal({ title, wide = false, side = false, buttons: all = [], children, bodyRef, dirty = false, pid = null }) {
  const ro = !!pid && !E.canEdit(pid);
  const buttons = ro ? [{ l: "닫기", close: true }] : all;
  const body = useRef(null), snap = useRef(null), warned = useRef(false);
  const ref = bodyRef || body;
  const [armed, setArmed] = useState(-1);
  const press = (b, i) => { if (b.close) return tryClose(); if (b.twice && armed !== i) { setArmed(i); return; } setArmed(-1); b.fn(); };
  const values = () => [...(ref.current?.querySelectorAll("input, textarea, select") || [])].filter((el) => !el.closest("[data-nosnap]")).map((el) => (el.type === "checkbox" ? el.checked : el.value)).join("");
  const tryClose = () => {
    // 브라우저 확인 창 대신: 고친 내용이 있으면 처음엔 알리기만 하고, 한 번 더 닫으면 닫음
    if ((dirty || (snap.current != null && values() !== snap.current)) && !warned.current) { warned.current = true; E.toast("저장 안 한 내용이 있어. 한 번 더 누르면 저장하지 않고 닫혀"); return; }
    E.closeModal();   // 오프라인판 closeModal: React 창도 닫고, 이 창을 연 앞 창(예: WBS)이 있으면 다시 엶
  };
  // 열 때 한 번만 입력값을 기억 (닫을 때 이것과 다르면 물어봄)
  useEffect(() => {
    const t = setTimeout(() => (snap.current = values()), 60);
    return () => clearTimeout(t);
  }, []);
  // 보기만: 글 칸은 읽기 전용(긴 메모는 스크롤), 나머지 칸·버튼은 끔. 그릴 때마다 (늦게 생기는 칸까지)
  useEffect(() => {
    if (!ro) return;
    ref.current?.querySelectorAll("input, textarea, select, button").forEach((el) => { if (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && /^(text|search|url)$/.test(el.type))) el.readOnly = true; else el.disabled = true; });
  });
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); tryClose(); }
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        const b = buttons.find((x) => /primary/.test(x.cls || ""));
        if (b) { e.preventDefault(); b.fn(); }
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  const isLeft = (b) => /\bleft\b/.test(b.cls || "");
  return (
    <div className={"modal-bg open" + (side ? " sheet" : "")} onMouseDown={(e) => { if (e.target === e.currentTarget) tryClose(); }}>
      <div className={"modal" + (side ? " sheet" : wide ? " wide" : "")}>
        <div className="modal-h">
          <h2>{title}</h2>
          <button className="btn ghost icon" onClick={tryClose} title="닫기 (Esc)">
            <Icon n="close" />
          </button>
        </div>
        <div className="modal-b" ref={ref}>{children}</div>
        {buttons.length > 0 && (
          <div className="modal-f" style={{ display: "flex" }}>
            {buttons.map((b, i) => (
              <span key={i} style={{ display: "contents" }}>
                {!isLeft(b) && i > 0 && isLeft(buttons[i - 1]) && <span style={{ flex: 1 }} />}
                <button className={"btn " + (b.cls || "").replace(/\bleft\b/, "")} 
                  onClick={() => press(b, i)} onMouseLeave={() => armed === i && setArmed(-1)} title={b.title || (/primary/.test(b.cls || "") ? "Ctrl+Enter" : undefined)}>{armed === i ? b.ask || "한 번 더 누르면 삭제" : b.l}</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
