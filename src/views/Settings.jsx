import { useState } from "react";
import * as E from "../legacy/engine.js";
import { PageHead, Avatar } from "../components/ui.jsx";
import { useStore } from "../lib/store.js";
import { useMe, renameMe, changeMyPw, changeMyJob, myLine } from "../components/Users.jsx";

// 설정 화면 (팝업이 아니라 화면 하나 — 내 이름 동그라미 메뉴·왼쪽 메뉴 맨 아래 내 정보 줄에서 엶, engine.js 의 openSettings → 탭 "settings")
export const tabs = ["settings"];

// 내 이름: 칸에서 고치고 Enter·칸 밖 누르면 저장 (아이디는 그대로)
function MyName({ name }) {
  const [v, setV] = useState(name);
  const save = () => { const t = v.trim(); if (!t) { setV(name); return; } if (t !== name) renameMe(t); };
  return (
    <input type="text" data-nosnap value={v} maxLength={20} onChange={(e) => setV(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
  );
}

// 내 소속·직급 칸: 적고 Enter·칸 밖을 누르면 저장 (비워도 됨)
function MyJob({ k, v }) {
  const [t, setT] = useState(v);
  const save = () => { const n = t.trim(); if (n !== v) changeMyJob({ [k]: n }); };
  return <input type="text" data-nosnap value={t} maxLength={20} onChange={(e) => setT(e.target.value)} onBlur={save} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

// 내 비밀번호 카드: 지금 비밀번호 · 새 비밀번호 · 한 번 더 → 카드 머리 "비밀번호 변경" (서버가 지금 비밀번호를 확인)
function MyPw() {
  const [v, setV] = useState({ pw: "", n1: "", n2: "" });
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const go = async () => {
    if (!v.pw || !v.n1) return E.toast("비밀번호 입력 필요");
    if (v.n1 !== v.n2) return E.toast("새 비밀번호가 서로 달라");
    if (await changeMyPw(v.pw, v.n1)) setV({ pw: "", n1: "", n2: "" });
  };
  const enter = (e) => { if (e.key === "Enter") { e.preventDefault(); go(); } };
  return (
    <div className="card">
      <div className="card-h"><h3>비밀번호</h3><div className="actions"><button type="button" className="btn sm" onClick={go}>비밀번호 변경</button></div></div>
      <div className="set-row"><label>지금 비밀번호</label><input type="password" autoComplete="current-password" value={v.pw} onChange={set("pw")} onKeyDown={enter} /></div>
      <div className="set-row"><label>새 비밀번호</label><input type="password" autoComplete="new-password" value={v.n1} onChange={set("n1")} onKeyDown={enter} /></div>
      <div className="set-row"><label>새 비밀번호 확인</label><input type="password" autoComplete="new-password" value={v.n2} onChange={set("n2")} onKeyDown={enter} /></div>
    </div>
  );
}

// 설정 화면: 맨 위 내 프로필(동그라미 · 이름 — 아이디·권한은 붙이지 않는다) + 카드 두 줄(내 정보 | 비밀번호, 화면 | 백업). 카드 안은 줄(이름 | 값)만
// 테마·알림은 고르는 즉시 적용(이 브라우저에만, E.setPrefs) — 저장 버튼 없음. 이름은 칸을 벗어날 때, 비밀번호는 "비밀번호 변경"
export default function SettingsView() {
  const me = useMe();
  const { S } = useStore();
  const [sure, setSure] = useState(false);
  if (!me) return null;
  const owner = !!me.owner;
  const prefs = () => ({ theme: E.pref("theme"), desktopNotify: E.pref("desktopNotify") });
  const put = (k) => (e) => {
    const turnOn = k === "desktopNotify" && e.target.value === "on" && E.pref("desktopNotify") !== "on";
    E.setPrefs({ ...prefs(), [k]: e.target.value });
    if (turnOn) E.enableNotify();
  };
  const sel = (k, l, opts) => <div className="set-row"><label>{l}</label><select value={String(E.pref(k))} onChange={put(k)}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>;
  // 백업(내보내기·불러오기)은 최고 관리자만 보인다 — 내보내기는 데이터를 파일로 들고 나가는 길이라. 불러오기 = 백업 파일(.json)로 모든 데이터를 통째로 바꿈 → 최고 관리자만 (서버도 막음), 두 번 눌러야 파일을 고름
  const load = () => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return; } setSure(false); E.$("importFile").click(); };
  const nm = me.name || me.id || "";
  return (
    <>
      <PageHead title="설정" actions={<button type="button" className="btn" onClick={() => E.openHelp()}>사용 안내</button>} />
      <div className="set-me"><Avatar name={nm} size={48} /><div><b>{nm}</b>{myLine(me) ? <span>{myLine(me)}</span> : null}</div></div>
      <div className="set">
        <div className="card">
          <div className="card-h"><h3>내 정보</h3></div>
          <div className="set-row"><label>이름</label><MyName name={nm} /></div>
          {me.coName ? <div className="set-row"><label>회사</label><span>{me.coName}</span></div> : null}
          <div className="set-row"><label>아이디</label><span>{me.id}</span></div>
          {/* 소속·직급: 본인이 직접 적는다(안 적어도 됨). 칸을 벗어나면 저장 */}
          <div className="set-row"><label>소속</label><MyJob k="dept" v={me.dept || ""} /></div>
          <div className="set-row"><label>직급</label><MyJob k="title" v={me.title || ""} /></div>
        </div>
        <MyPw />
        <div className="card">
          <div className="card-h"><h3>화면</h3></div>
          {sel("theme", "테마", [["light", "화이트"], ["dark", "다크"]])}
          {sel("desktopNotify", "알림", [["off", "끄기"], ["on", "켜기"]])}
        </div>
        {owner ? (
          <div className="card">
            <div className="card-h"><h3>백업</h3></div>
            <div className="set-row">
              <button type="button" className="btn" onClick={() => E.download(E.fileName("json", E.projShortNames(), "업무관리 데이터"), JSON.stringify(S, null, 1), "application/json")}>백업 내보내기</button>
              <button type="button" className={"btn" + (sure ? " danger" : "")} onClick={load}>{sure ? "한 번 더 누르면 파일 고르기 (지금 데이터를 바꿈)" : "백업 불러오기"}</button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
