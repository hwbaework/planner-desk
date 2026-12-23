import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import Ops from "./ops/Ops.jsx";
import * as store from "./lib/store.js";
import { fetchMe } from "./components/Users.jsx";
import "./index.css";
import "./lib/selectPop.js";
import "./lib/datePop.js";

if (import.meta.env.DEV) window.desk = store;

// 운영자(회사 관리만 하는 계정)는 프로젝트·팀 화면이 아니라 Ops 를 그리고, 업무 데이터 연결도 열지 않는다.
// 내 계정을 못 받아 오면(연결 끊김) 예전처럼 이 브라우저에 남은 데이터로 연다
fetchMe().then((me) => {
  if (!me?.ops) store.connect();
  createRoot(document.getElementById("root")).render(<StrictMode>{me?.ops ? <Ops /> : <App />}</StrictMode>);
});
