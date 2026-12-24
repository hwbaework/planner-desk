import { useState } from "react";
import * as E from "../legacy/engine.js";
import { Icon, PageHead, Avatar } from "../components/ui.jsx";
import { changeMyPw, ctrlSave, jobOf, keepPw, MemberForm, openGuide, pwOf, renameMe } from "../components/Users.jsx";
import { call, coName, OPS, opsCo } from "./api.js";
import { seenSt } from "./Companies.jsx";
import { leave } from "../lib/unsaved.js";

// 인원 관리 (운영자만): 모든 회사의 사람. 왼쪽 = 트리(회사 → 최고 관리자 n명 · 소속 → 사람), 오른쪽 = 계정(회사 안 인원 관리와 같은 칸 MemberForm).
// 최고 관리자 임명·비밀번호 초기화·추방·삭제까지. 관리자·권한 묶음은 그 회사가 정하는 것이라 여기 안 보인다
// 운영자들은 맨 위 "운영자" 묶음(회사처럼 한 줄, 서버 act "ops"). 나는 이름·비밀번호만 바꾸고 지울 수 없다 — 그래서 운영자는 늘 한 명 이상 남는다.
// 왼쪽 아래 내 계정 줄·내 이름 메뉴를 눌러도 여기(내 계정)가 열린다. 운영자에게는 설정 화면이 없다
function Mine({ u, reload }) {
  const [v, setV] = useState({ name: u.name, pw: "", n1: "", n2: "" });
  const set = (k) => (e) => setV((o) => ({ ...o, [k]: e.target.value }));
  const save = async () => {
    const name = v.name.trim(), pw = v.pw || v.n1 || v.n2;
    if (!name) return E.toast("이름 입력 필요");
    if (pw && (!v.pw || !v.n1)) return E.toast("비밀번호 입력 필요");
    if (v.n1 !== v.n2) return E.toast("새 비밀번호가 서로 달라");
    if (pw && !(await changeMyPw(v.pw, v.n1))) return;
    if (name !== u.name && !(await renameMe(name))) return;
    setV({ name, pw: "", n1: "", n2: "" }); reload();
  };
  return (
    <div className="um-d" data-nosnap onKeyDown={ctrlSave}>
      <div className="um-dh"><Avatar name={u.name} /><b className="um-dt">{u.name}</b><span className="um-sp" /><button type="button" className="btn primary" onClick={save}>저장</button></div>
      <div className="um-sec"><div className="um-grid">
        <div><label>아이디</label><input type="text" value={u.id} readOnly /></div>
        <div><label>이름</label><input type="text" maxLength={20} value={v.name} onChange={set("name")} /></div>
      </div></div>
      <div className="um-sec"><div className="um-h">비밀번호 변경</div><div className="um-grid">
        <div><label>지금 비밀번호</label><input type="password" autoComplete="current-password" value={v.pw} onChange={set("pw")} /></div>
        <div><label>새 비밀번호</label><input type="password" autoComplete="new-password" value={v.n1} onChange={set("n1")} /></div>
        <div><label>새 비밀번호 확인</label><input type="password" autoComplete="new-password" value={v.n2} onChange={set("n2")} /></div>
      </div></div>
    </div>
  );
}

export default function People({ items: cos, ops, take, at }) {
  const items = [opsCo(ops), ...cos];
  const [shut, setShut] = useState(() => new Set(at.co == null ? [] : items.filter((c) => c.code !== at.co).map((c) => c.code)));   // 접은 줄: 회사 코드 | "회사 코드/소속"
  const [sel, setSel] = useState(at.uid ? (at.uid === "new" ? "new" : at.co + "|" + at.uid) : null);
  const [q, setQ] = useState("");
  const [ask, setAsk] = useState(null);
  // 사람을 넣을 회사: 보고 있던 회사(회사 줄·사람 줄을 누른 곳)가 골라져 있다. 운영자 계정을 보다가 누르면 null = 아직 안 고름(고르기 전에는 추가 안 됨)
  const [addTo, setAddTo] = useState(at.co === OPS && at.uid !== "new" ? null : at.co ?? cos[0]?.code ?? null);
  const hit = (u) => !q || [u.name, u.id, u.dept, u.title].join(" ").toLowerCase().includes(q.toLowerCase());
  const all = items.flatMap((c) => c.people.map((u) => ({ ...u, c, key: c.code + "|" + u.id })));
  const cur = sel === "new" ? null : all.find((u) => u.key === sel) || all.find((u) => u.c.code === (at.co ?? cos[0]?.code));
  const send = async (code, body) => { const d = await call(code === OPS ? { act: "ops", body } : { act: "member", code, body }); if (d) take(d); return !!d; };
  const done = (code, v, msg) => { setSel(code + "|" + v.name); E.toast(msg); if (!v.pw) return () => {}; keepPw(v.name, v.pw); return () => openGuide(code === OPS ? "" : cos.find((c) => c.code === code)?.name, [{ id: v.name, name: v.disp }]); };
  const add = async (v) => {
    if (addTo === null) { E.toast("회사를 골라 줘"); return null; }
    return (await send(addTo, { act: "add", name: v.name, pw: v.pw, role: v.role, disp: v.disp || v.name, dept: v.dept, title: v.title })) ? done(addTo, v, `${v.disp || v.name} 추가됨`) : null;
  };
  const save = async (v) => {
    return (await send(cur.c.code, { act: "edit", name: cur.id, newName: v.name, pw: v.pw || undefined, role: (v.role === "owner") === (cur.role === "owner") ? undefined : v.role, disp: v.disp || v.name, dept: v.dept, title: v.title })) ? done(cur.c.code, v, "저장됨") : null;
  };
  const twice = (k, fn) => () => { if (ask !== k) return setAsk(k); setAsk(null); fn(); };
  const flip = (k) => setShut((o) => { const n = new Set(o); if (!n.delete(k)) n.add(k); return n; });
  const open = (k) => !!q || !shut.has(k);   // 찾는 동안은 다 펴서 보임
  const fold = (k, lv, icon, name, n, extra) => (
    <div key={k} className={"um-row tr-" + lv} role="button" aria-expanded={open(k)} onClick={() => { flip(k); if (lv === 0) setAddTo(k); }}>
      <span className="co-ic"><Icon n={open(k) ? "down" : "right"} /></span>{icon ? <span className="co-ic"><Icon n={icon} /></span> : null}
      <span className="um-nm"><b>{name}</b></span>{extra}<span className="um-st">{n}명</span>
    </div>);
  const person = (u, lv) => (
    <div key={u.key} className={"um-row tr-" + lv + (cur?.key === u.key ? " on" : "")} onClick={() => leave(() => { setSel(u.key); setAddTo(u.c.code === OPS ? null : u.c.code); }, cur?.key === u.key ? [] : undefined)}>
      <Avatar name={u.name} />
      <span className="um-nm"><b>{u.name}</b><span className="muted small">{(u.role === "owner" ? jobOf(u) : u.title) || u.id}</span></span>
      {seenSt(u)}
    </div>);
  const tree = items.flatMap((c) => {
    const us = all.filter((u) => u.c === c && hit(u));
    if (q && !us.length) return [];
    const head = fold(c.code, 0, c.code === OPS ? "shield" : "building", coName(c), us.length, c.off ? <span className="um-st off">사용 중지</span> : null);
    if (!open(c.code)) return [head];
    const own = us.filter((u) => u.role === "owner"), rest = us.filter((u) => u.role !== "owner"), ok = c.code + "/@owner";
    const depts = [...new Set(rest.map((u) => u.dept).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ko"));
    return [head, ...(own.length ? [fold(ok, 1, "crown", "최고 관리자", own.length), ...(open(ok) ? own.map((u) => person(u, 2)) : [])] : []),
      ...rest.filter((u) => !u.dept).map((u) => person(u, 1)),   // 소속을 안 적은 사람은 회사 바로 아래
      ...depts.flatMap((d) => { const k = c.code + "/" + d, l = rest.filter((u) => u.dept === d); return [fold(k, 1, null, d, l.length), ...(open(k) ? l.map((u) => person(u, 2)) : [])]; })];
  });
  return (
    <div className="co-pg um-p">
      <PageHead title="인원 관리" />
      <div className="um-l">
        <div className="um-lh"><b>사람</b><span className="sub">{all.filter((u) => u.c.code !== OPS).length}명</span><span className="um-sp" />
          <button type="button" className="btn sm primary" onClick={() => leave(() => setSel("new"), sel === "new" ? [] : undefined)}><Icon n="add" />사람 추가</button></div>
        <input type="text" className="um-q" placeholder="찾기" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="um-rows">{tree}</div>
      </div>
      <div className="um-r">
        {sel === "new" ? <MemberForm key="new" plain={addTo === OPS} outer onSave={add} pre={<div><label>회사</label><select value={addTo ?? "?"} onChange={(e) => setAddTo(e.target.value)}>{addTo === null ? <option value="?" disabled>회사 고르기</option> : null}{items.map((c) => <option key={c.code} value={c.code}>{coName(c)}</option>)}</select></div>} />
          : cur?.me ? <Mine key={cur.key} u={cur} reload={() => call().then(take)} />
          : cur ? <MemberForm plain={cur.c.code === OPS} key={cur.key + ":" + cur.role + pwOf(cur)} co={cur.c.code === OPS ? "" : cur.c.name} outer init={cur} onSave={save} pre={<div><label>회사</label><input type="text" value={coName(cur.c)} readOnly /></div>}
              extra={cur.fixed ? null : <div className="um-x" onMouseLeave={() => setAsk(null)}>
                <button type="button" className="btn danger" onClick={twice("del", async () => { if (await send(cur.c.code, { act: "del", name: cur.id })) setSel(null); })}>{ask === "del" ? "한 번 더 누르면 삭제" : "삭제"}</button>
                {cur.active ? <button type="button" className="btn" onClick={twice("off", () => send(cur.c.code, { act: "off", name: cur.id }))}>{ask === "off" ? "한 번 더 누르면 추방" : "추방"}</button>
                  : <button type="button" className="btn" onClick={() => send(cur.c.code, { act: "on", name: cur.id })}>다시 허용</button>}
              </div>} /> : null}
      </div>
    </div>
  );
}
