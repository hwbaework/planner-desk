import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import * as store from "./lib/store.js";
import "./index.css";
import "./lib/selectPop.js";
import "./lib/datePop.js";

// 확인 창(confirm): 앱 안 창처럼 확인 창이 안 뜨고 바로 '취소'가 되는 곳에서는
// 알림으로 내용을 보여 주고, 5초 안에 같은 버튼을 한 번 더 누르면 '확인'으로 친다. 보통 브라우저는 그대로 확인 창.
{
  const native = window.confirm.bind(window);
  let last = { msg: "", at: 0 };
  window.confirm = (msg = "") => {
    msg = String(msg);
    if (last.msg === msg && Date.now() - last.at < 5000) { last = { msg: "", at: 0 }; return true; }
    const t = Date.now();
    if (native(msg)) return true;
    if (Date.now() - t > 150) return false;   // 사람이 직접 '취소'를 누른 것
    last = { msg, at: Date.now() };
    store.toast(msg.replace(/\s*\?\s*$/, "") + " — 한 번 더 누르면 진행", { level: "danger" });
    return false;
  };
}

store.connect();
if (import.meta.env.DEV) window.desk = store;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
);
