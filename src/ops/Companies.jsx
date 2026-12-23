import { useState } from "react";
import * as E from "../legacy/engine.js";
import { Icon, PageHead, Avatar } from "../components/ui.jsx";
import { ago, cleanId, Guide, guideText, jobOf, newPw } from "../components/Users.jsx";
import { call, coName, OPS, opsCo, sizeText, usage } from "./api.js";

// 회사 관리 (운영자만): 회사마다 데이터가 통째로 따로다. 왼쪽 = 회사 목록, 오른쪽 = 고른 회사.
// 회사 추가 = 회사 + 첫 최고 관리자를 한 번에 → 그 사람에게 줄 로그인 안내가 나옴(복사) → 그 사람이 들어오면 "시작 전"이 풀림

function NewForm({ take, done }) {
  const [v, setV] = useState(() => ({ name: "", id: "", disp: "", pw: newPw() }));
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: k === "id" ? cleanId(e.target.value) : e.target.value }));
  const [busy, setBusy] = useState(false);
  const add = async () => {
    if (busy) return; setBusy(true);
    const d = await call({ act: "add", ...v }); setBusy(false);
    if (d) { take(d); E.toast("회사를 만들었어"); done(d.items[d.items.length - 1].code, guideText(v.name.trim(), v.id, v.pw)); }
  };
  return (
    <div className="um-d" data-nosnap>
      <div className="um-dh"><b className="um-dt">회사 추가</b><span className="um-sp" /><button type="button" className="btn primary" onClick={add}>추가</button></div>
      <div className="um-sec"><div className="um-grid co-grid"><div><label>회사 이름</label><input type="text" maxLength={20} value={v.name} onChange={set("name")} /></div></div></div>
      <div className="um-sec">
        <div className="um-h">첫 최고 관리자</div>
        <div className="um-grid co-grid">
          <div><label>아이디</label><input type="text" maxLength={20} value={v.id} onChange={set("id")} autoComplete="off" /></div>
          <div><label>이름</label><input type="text" maxLength={20} value={v.disp} placeholder={v.id} onChange={set("disp")} /></div>
          <div><label>처음 비밀번호</label><input type="text" value={v.pw} onChange={set("pw")} autoComplete="off" /></div>
        </div>
      </div>
    </div>
  );
}

export const seenSt = (u) => (!u.active ? <span className="um-st off">막힘</span> : u.me ? <span className="um-st">나</span> : u.windows ? <span className="um-st on">접속 중</span> : <span className="um-st">{u.seen ? ago(u.seen) : "아직 안 들어옴"}</span>);

function Detail({ c, take, go, guide }) {
  const [name, setName] = useState(c.name);
  const [ask, setAsk] = useState(false);
  const save = async () => { const d = await call({ act: "name", code: c.code, name }); if (d) { take(d); E.toast("저장됨"); } };
  const turn = async (act) => { if (act === "off" && !ask) return setAsk(true); setAsk(false); const d = await call({ act, code: c.code }); if (d) { take(d); E.toast(act === "off" ? "사용을 중지했어" : "다시 쓸 수 있어"); } };
  const row = (u) => (
    <div key={u.id} className="um-row" onClick={() => go("users", { co: c.code, uid: u.id })}>
      <Avatar name={u.name} />
      <span className="um-nm"><b>{u.name}</b>{jobOf(u) ? <span>{jobOf(u)}</span> : null}</span>
      {seenSt(u)}
    </div>);
  const owners = c.people.filter((u) => u.role === "owner"), rest = c.people.filter((u) => u.role !== "owner");   // 그 아래 관리자·권한은 그 회사가 정하는 것이라 나누지 않는다
  return (
    <div className="um-d" data-nosnap>
      <div className="um-dh"><b className="um-dt">{coName(c)}</b>
        <div className="um-x" onMouseLeave={() => setAsk(false)}>{c.off ? <button type="button" className="btn" onClick={() => turn("on")}>다시 사용</button> : <button type="button" className="btn danger" onClick={() => turn("off")}>{ask ? "한 번 더 누르면 사용 중지" : "사용 중지"}</button>}</div>
        <span className="um-sp" /><button type="button" className="btn primary" onClick={save}>저장</button></div>
      <Guide text={guide} />
      <div className="um-sec"><div className="um-grid co-grid"><div><label>회사 이름</label><input type="text" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} /></div><div><label>용량</label><input type="text" value={sizeText(c.size)} readOnly /></div></div></div>
      <div className="um-sec"><div className="um-h">최고 관리자 {owners.length}명</div>{owners.map(row)}</div>
      <div className="um-sec">
        <div className="um-h co-h">사람 {rest.length}명<button type="button" className="btn sm" onClick={() => go("users", { co: c.code, uid: "new" })}><Icon n="add" />사람 추가</button></div>
        {rest.map(row)}
      </div>
    </div>
  );
}

// 운영자 줄: 이 화면에 들어올 수 있는 사람들. 줄·"운영자 추가"는 회사 사람과 같이 인원 관리에서 연다
function OpsDetail({ c, go }) {
  return (
    <div className="um-d">
      <div className="um-dh"><b className="um-dt">{c.name}</b><span className="um-sp" /><button type="button" className="btn" onClick={() => go("users", { co: OPS, uid: "new" })}><Icon n="add" />운영자 추가</button></div>
      <div className="um-sec">{c.people.map((u) => (
        <div key={u.id} className="um-row" onClick={() => go("users", { co: OPS, uid: u.id })}><Avatar name={u.name} /><span className="um-nm"><b>{u.name}</b><span>{u.id}</span></span>{seenSt(u)}</div>))}</div>
    </div>
  );
}

export default function Companies({ items, ops, take, go, at }) {
  const [sel, setSel] = useState(at.co ?? "");   // 고른 회사 ("" = 첫 회사) | OPS = 운영자 | "+" = 회사 추가
  const [guide, setGuide] = useState(null);      // 방금 만든 회사의 로그인 안내 { co, text } — 비밀번호는 서버에 해시만 있어 이때만 보임
  const oc = opsCo(ops), cur = sel === "+" || sel === OPS ? null : items.find((c) => c.code === sel) || items[0];
  return (
    <div className="co-pg">
      <PageHead title="회사 관리" />
      <div className="um-l">
        <div className="um-lh"><b>회사</b><span className="sub">{items.length}건</span><span className="um-sp" />
          <button type="button" className="btn sm primary" onClick={() => setSel("+")}><Icon n="add" />회사 추가</button></div>
        <div className="um-rows">
          <div className={"um-row" + (sel === OPS ? " on" : "")} onClick={() => setSel(OPS)}><span className="um-nm"><b>{oc.name}</b></span><span className="um-st">{ops.length}명</span></div>
          {items.map((c) => (
            <div key={c.code || "@"} className={"um-row" + (cur === c ? " on" : "")} onClick={() => setSel(c.code)}>
              <span className="um-nm"><b>{coName(c)}</b></span>
              <span className={"um-st" + (c.off ? " off" : "")}>{c.off ? "사용 중지" : usage(c).wait ? "시작 전" : c.people.length + "명"}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="um-r">
        {sel === "+" ? <NewForm take={take} done={(co, text) => { setGuide({ co, text }); setSel(co); }} />
          : sel === OPS ? <OpsDetail c={oc} go={go} />
          : cur ? <Detail key={cur.code + ":" + cur.name} c={cur} take={take} go={go} guide={guide?.co === cur.code ? guide.text : null} /> : null}
      </div>
    </div>
  );
}
