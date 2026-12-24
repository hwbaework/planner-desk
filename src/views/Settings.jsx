import { useEffect, useState } from "react";
import * as E from "../legacy/engine.js";
import { PageHead, Avatar, Icon } from "../components/ui.jsx";
import { Modal } from "../components/Modal.jsx";
import { openModal, closeModal } from "../lib/modal.js";
import { useStore } from "../lib/store.js";
import { useMe, changeMyPw, saveMyInfo, myLine } from "../components/Users.jsx";

// 설정 화면 (팝업이 아니라 화면 하나 — 내 이름 동그라미 메뉴·왼쪽 메뉴 맨 아래 내 정보 줄에서 엶, engine.js 의 openSettings → 탭 "settings")
export const tabs = ["settings"];

// 내 정보 카드: 평소에는 보기만, 카드 머리 "수정" → 칸이 열리고 "저장"·"취소" (저장되면 알림 + 다시 보기로). 회사·아이디는 본인이 못 바꾼다
function MyInfo({ me }) {
  const init = () => ({ name: me.name || me.id || "", dept: me.dept || "", title: me.title || "" });
  const [v, setV] = useState(null);   // null = 보기
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (busy) return;
    if (!v.name.trim()) return E.toast("이름 입력 필요");
    setBusy(true);
    const was = init(), ch = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim()]).filter(([k, x]) => x !== was[k]));   // 바꾼 것만
    const ok = !Object.keys(ch).length || (await saveMyInfo(ch).catch(() => { E.toast("저장 안 됨: 서버에 연결되지 않음"); return false; }));
    setBusy(false);
    if (ok) setV(null);
  };
  const key = (e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } if (e.key === "Escape") setV(null); };
  const row = (k, l) => (
    <div className="set-row"><label>{l}</label>{v ? <input type="text" data-nosnap autoFocus={k === "name"} maxLength={20} value={v[k]} onChange={(e) => setV((o) => ({ ...o, [k]: e.target.value }))} onKeyDown={key} /> : <span>{init()[k] || "-"}</span>}</div>
  );
  return (
    <div className="card">
      <div className="card-h"><h3>내 정보</h3><div className="actions">
        {v ? <><button type="button" className="btn sm" onClick={() => setV(null)}>취소</button><button type="button" className="btn sm primary" disabled={busy} onClick={save}>저장</button></>
          : <button type="button" className="btn sm" onClick={() => setV(init())}>수정</button>}
      </div></div>
      {row("name", "이름")}
      {me.coName ? <div className="set-row"><label>회사</label><span>{me.coName}</span></div> : null}
      <div className="set-row"><label>아이디</label><span>{me.id}</span></div>
      {row("dept", "소속")}
      {row("title", "직급")}
    </div>
  );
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

// AI 연결 안내 팝업. 키를 만든 직후(k) = 키 + 탭 넷(쓰는 AI 마다 등록 방법), 그 뒤에 "연결 방법"으로 열면 시작하는 법만 (키는 서버에 해시만 있어 다시 못 보여 줌)
const AI_TABS = [["paste", "에이전트에 붙여 넣기"], ["claude", "Claude Code"], ["codex", "Codex"], ["app", "Claude 앱"]];
const aiSay = ["플래너에서 나 오늘 뭐 해야 하는지 알려 줘", "플래너에 '보고서 작성' 업무를 금요일 마감으로 추가해 줘", "플래너에서 '보고서 작성' 마감을 다음 주 월요일로 바꿔 줘"];
const aiText = (k, url, who, ro) => `Planner Desk(일정·업무 관리)를 MCP 서버로 연결해 줘. 내 계정으로 업무를 ${ro ? "확인" : "확인·추가·수정"}하려고 해.

[연결 정보]
- 서버 이름: planner-desk
- 주소: ${url} (Streamable HTTP)
- 요청 헤더: Authorization: Bearer ${k}
- 이 키는 ${who} 계정 권한으로 동작하는 비밀값이야. 에이전트 설정에만 넣고, 다른 파일이나 답변에는 다시 적지 마.

[등록 방법]
- Claude Code라면 터미널에서 실행해. 이미 planner-desk가 있으면 먼저 claude mcp remove planner-desk -s user 로 지워.
  claude mcp add --transport http --scope user planner-desk ${url} --header "Authorization: Bearer ${k}"
- Codex라면:
  1) 키를 사용자 환경 변수 PLANNER_DESK_KEY에 저장해. Windows는 setx PLANNER_DESK_KEY "${k}", macOS·Linux는 셸 설정 파일에 export PLANNER_DESK_KEY="${k}"를 추가해.
  2) planner-desk가 아직 없으면 codex mcp add planner-desk --url ${url} --bearer-token-env-var PLANNER_DESK_KEY
- 다른 에이전트라면 그 에이전트의 MCP 서버 설정에 위 주소와 요청 헤더를 넣어.

등록이 끝나면 에이전트를 다시 시작하라고 알려 줘. 다시 시작한 뒤에는 planner-desk 도구로 내 업무를 확인해 줘. ${ro ? "이 키로는 보기만 할 수 있어." : "무언가를 바꾸기 전에는 무엇을 바꿀지 먼저 보여 주고 내 확인을 받아 줘. 삭제는 내가 화면에서 직접 할게."}`;
function AiGuide({ k, again, who, ro }) {
  const [tab, setTab] = useState("paste");
  const url = location.origin + "/mcp";
  const line = (t) => <div className="ai-cmd" key={t}><code>{t}</code><button type="button" className="btn sm" onClick={() => E.copyText(t)}>복사</button></div>;
  const list = (l) => <ol className="ai-steps">{l.filter(Boolean).map(([h, b]) => <li key={h}><b>{h}</b>{b}</li>)}</ol>;
  const open = ["명령 창 열기", <p>키보드 <b>윈도우 키 + R</b> → <b>cmd</b> 입력 → Enter</p>];
  const say = ["말로 시키기", <>{(ro ? aiSay.slice(0, 1) : aiSay).map(line)}</>];
  const start = ["Claude 시작", <>{line("claude")}<p>로그인하라고 나오면 <b>/login</b> 입력 후 안내대로</p></>];
  if (!k) return <Modal title="연결 방법" buttons={[{ l: "닫기", cls: "primary", fn: closeModal }]}>{list([open, start, say])}</Modal>;
  const text = aiText(k, url, who, ro);
  return (
    <Modal title="연결 키가 만들어졌습니다" buttons={[{ l: "닫기", cls: "primary", fn: closeModal }]}>
      <div className="ai-new" data-nosnap>
        <div className="ai-cmd key"><code>{k}</code><button type="button" className="btn" onClick={() => E.copyText(k)}><Icon n="copy" />복사</button></div>
        <p className="ai-sub">이 창을 닫으면 키를 다시 볼 수 없습니다. 잃어버리면 새 키를 만드세요.</p>
        <p className="ai-note">키는 비밀번호처럼 다루세요. 안내문을 에이전트에 붙여 넣으면 키가 그 AI 서비스의 대화 기록에 남습니다. 남기지 않으려면 'Claude Code'·'Codex' 탭의 명령을 명령 창에서 직접 실행하세요.</p>
        <div className="seg ai-tabs">{AI_TABS.map(([v, l]) => <button type="button" key={v} aria-pressed={tab === v} className={tab === v ? "on" : ""} onClick={() => setTab(v)}>{l}</button>)}</div>
        <div className="ai-pane">
          {tab === "paste" ? <><textarea readOnly rows={10} value={text} /><div className="ai-end"><button type="button" className="btn" onClick={() => E.copyText(text)}><Icon n="copy" />안내문 복사</button></div></> : null}
          {tab === "claude" ? list([open, again && ["예전 연결 지우기", line("claude mcp remove planner-desk --scope user")], ["연결 등록 (처음 한 번만)", line(`claude mcp add --transport http --scope user planner-desk ${url} --header "Authorization: Bearer ${k}"`)], start, say]) : null}
          {tab === "codex" ? list([open, ["키 저장 (Windows)", line(`setx PLANNER_DESK_KEY "${k}"`)], ["연결 등록 (처음 한 번만)", line(`codex mcp add planner-desk --url ${url} --bearer-token-env-var PLANNER_DESK_KEY`)], ["명령 창을 닫고 새로 연 뒤 Codex 시작", line("codex")], say]) : null}
          {tab === "app" ? list([["Claude 설정 › 커넥터에서 '사용자 지정 커넥터 추가'"], ["이름은 Planner Desk, 원격 MCP 서버 주소는", line(url)], ["로그인 방식에서 API 키를 고르고 키를 붙여 넣기", <p>보내는 방식은 'Authorization: Bearer'. API 키가 없으면 '로그인 없음'으로 두고, 요청 헤더에 이름 authorization, 값 Bearer와 키를 넣습니다.</p>], ["개인 요금제에서만 사용", <p>팀·엔터프라이즈 요금제에서는 조직 전체가 이 키를 같이 쓰게 됩니다.</p>]]) : null}
        </div>
      </div>
    </Modal>
  );
}

// 새 키 만들기 팝업: 할 수 있는 일을 고르고 "만들기" → 연결 방법 팝업(키는 이때 한 번만)
function AiNew({ on, make, lv }) {   // lv = 관리자가 정한 권한: ro 면 보기만 고를 수 있음
  const [ro, setRo] = useState(lv !== "rw");
  const opt = (k, l, t) => <label className={"ai-opt" + (ro === k ? " on" : "")}><input type="radio" name="aiRo" checked={ro === k} onChange={() => setRo(k)} /><span><b>{l}</b> — {t}</span></label>;
  return (
    <Modal title="새 키 만들기" buttons={[{ l: "취소", fn: closeModal }, { l: "만들기", cls: "primary", fn: () => make(ro) }]}>
      <div className="ai-new" data-nosnap>
        {on ? <p className="ai-note">지금 쓰는 키는 바로 멈춥니다. 연결해 둔 AI에 새 키를 다시 등록해야 합니다.</p> : null}
        {lv === "rw" ? opt(false, "보기·쓰기·수정", "업무 확인, 추가, 수정까지 합니다. 삭제는 화면에서 직접 합니다.") : null}
        {opt(true, "보기만", "확인만 하고 바꾸지 않습니다.")}
      </div>
    </Modal>
  );
}

// AI 에이전트 연결 카드(관리자 이상과, 권한 묶음에서 AI 연결을 켠 회원만 — me.ai. 다른 카드 아래에 가로로 한 줄): AI 는 이 키로 업무만 다룬다 (서버 worker/ai.js)
function AiLink({ who, lv }) {
  const [v, setV] = useState(null), [sure, setSure] = useState(false);
  const call = (body) => fetch("/api/ai", body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" })
    .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); const { key, ...rest } = j; setV(rest); return key || true; }).catch(() => { E.toast("서버에 연결되지 않음"); return false; });
  useEffect(() => { call(); }, []);
  const make = async (ro) => { const again = !!v.at, key = await call({ act: "make", ro }); if (key) openModal(AiGuide, { k: key, again, who, ro }); };
  const off = async () => { if (!sure) { setSure(true); setTimeout(() => setSure(false), 4000); return; } setSure(false); if (await call({ act: "off" })) E.toast("연결 끊음"); };
  const day = (t) => E.fmtD(new Date(t)).replace(/-/g, ".");
  if (!v) return null;
  const cell = (l, t) => <div><span>{l}</span><b>{t}</b></div>;
  return (
    <div className="card ai-card">
      <div className="card-h"><h3><Icon n="bot" />AI 에이전트 연결</h3><div className="actions">
        {v.on ? <button type="button" className="btn sm danger" onClick={off}>{sure ? "한 번 더 누르면 끊기" : "연결 끊기"}</button> : null}
        <button type="button" className="btn sm" onClick={() => openModal(AiGuide, { ro: v.ro })}>연결 방법</button>
        <button type="button" className="btn sm primary" onClick={() => openModal(AiNew, { on: v.on, make, lv })}>새 키 만들기</button>
      </div></div>
      <div className="ai-row">
        {v.on ? <>{cell("권한", v.ro ? "보기만" : "보기·쓰기·수정")}{cell("연결 키", `pdk_${v.head}…`)}{cell("만든 날", day(v.at))}{cell("마지막 사용", v.used ? day(v.used) : "아직 사용하지 않음")}</> : cell("연결 키", "아직 없음")}
      </div>
    </div>
  );
}

// 설정 화면: 맨 위 내 프로필(동그라미 · 이름 — 아이디·권한은 붙이지 않는다) + 카드 두 줄(내 정보 | 비밀번호, 화면 | 백업). 카드 안은 줄(이름 | 값)만
// 테마·알림은 고르는 즉시 적용(이 브라우저에만, E.setPrefs) — 저장 버튼 없음. 내 정보는 수정 → 저장, 비밀번호는 "비밀번호 변경"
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
        <MyInfo me={me} />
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
        {me.ai ? <AiLink who={nm} lv={me.ai} /> : null}
      </div>
    </>
  );
}
