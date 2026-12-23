import { useEffect, useRef, useState } from "react";
import * as E from "../../legacy/engine.js";
import { closeModal } from "../../lib/modal.js";
import { Icon, Avatar } from "../../components/ui.jsx";
import { Who } from "../../components/Who.jsx";

// 오프라인판 openForm 을 JSX로: 칸 정의(fields)를 그대로 받아 같은 마크업으로 그린다.
// (src/modals 바로 아래 .jsx 는 창 파일로 읽히므로 도우미는 이 폴더에 둔다)
//  - useForm(fields, obj, onSave) → { vals, set, cell, save, formRef }
//    cell(f): 칸 하나 / save(): 필수값 → 시작·종료일 → onSave(v) → 닫기 (닫았으면 true)
//  - t:"raw" 칸의 btn·html, t:"html" 칸의 html 은 JSX
const optPair = (o) => (Array.isArray(o) ? o : [o, o]);
const pick = (obj, f) => (obj[f.k] !== undefined && obj[f.k] !== null && obj[f.k] !== "" ? obj[f.k] : f.v ?? "");
const NOVAL = ["ro", "html", "raw", "sec"];

function initVals(fields, obj) {
  const v = {};
  for (const f of fields) {
    const x = pick(obj, f);
    if (f.t === "period") { v[f.k[0]] = String(obj[f.k[0]] || ""); v[f.k[1]] = String(obj[f.k[1]] || ""); }
    else if (f.t === "multi" || f.t === "people") v[f.k] = [...new Set(x || [])];
    else if (f.t === "check") v[f.k] = !!x;
    else if (f.t === "select") {
      // 목록에 없는 값이면 브라우저처럼 첫 항목
      const vals = f.opts.map((o) => String(optPair(o)[0]));
      v[f.k] = vals.includes(String(x)) ? String(x) : vals[0] ?? "";
    } else if (!NOVAL.includes(f.t)) v[f.k] = String(x);
  }
  return v;
}

export const isWide = (fields) => fields.length > 9 || fields.some((f) => f.side);
export const formButtons = (extraBtns, save) => [...extraBtns, { l: "취소", close: true }, { l: "저장", cls: "primary", fn: save }];

// 링크 칸 옆 "열기": 주소(https)면 새 창, 폴더·파일 경로(\\server\…, C:\…)는 탐색기로 (E.openHref → plannerdesk-open:, PC에 tools/open-path/install.cmd 한 번 설치).
//  설치 안 한 PC는 아무 일도 없으니 옆 복사 아이콘으로 복사해 탐색기 주소창에 붙여넣기
export function OpenLink({ to }) {
  const url = /^https?:\/\//i.test(to);
  return <>
    <a className="btn sm flex-none" href={E.openHref(to)} target={url ? "_blank" : undefined} rel="noopener"><Icon n="link" />열기</a>
    {url ? null : <button type="button" className="ico-btn flex-none" title="경로 복사" onClick={() => E.copyText(to, "경로 복사됨")}><Icon n="copy" /></button>}
  </>;
}
export function useForm(fields, obj, onSave) {
  const [vals, setVals] = useState(() => initVals(fields, obj));
  const set = (k, x) => setVals((o) => ({ ...o, [k]: x }));
  const formRef = useRef(null);
  const [opened, setOpened] = useState({});
  useEffect(() => { const t = setTimeout(() => formRef.current?.querySelector("[data-k]")?.focus(), 30); return () => clearTimeout(t); }, []);

  // 조건 칸: 기준 칸 값이 맞을 때만 보임
  const test = (k, want) => { if (!(k in vals)) return true; return want.startsWith("!") ? vals[k] !== want.slice(1) : vals[k] === want; };
  const shown = (f) => !f.show || (test(f.show[0], f.show[1]) && (!f.show[2] || test(f.show[2], f.show[3])));

  const cell = (f, i) => {
    const v = vals[f.k];
    if (f.inLabel) return null;   // 다른 칸 이름 줄에 붙는 체크 (aside 로 그림)
    // fold: 비어 있으면 "＋ 이름" 버튼만, 누르거나 내용이 있으면 칸이 보임
    if (f.fold && !v && !opened[f.k]) return <div key={f.k} className="full"><button type="button" className="btn sm ghost" onClick={() => setOpened((o) => ({ ...o, [f.k]: 1 }))}><Icon n="add" />{f.l}</button></div>;
    let input;
    if (f.t === "textarea") input = <textarea data-k={f.k} className={f.cls} placeholder={f.ph || ""} value={v} onChange={(e) => set(f.k, e.target.value)} />;
    // swatch: 색 고르기를 색 동그라미로 (프로젝트 색). 값·저장은 select 와 같음
    else if (f.t === "select" && f.swatch) input = (
      <div className="swatches" role="radiogroup">
        {f.opts.map((o) => { const [ov, ol] = optPair(o); return <button type="button" key={ov} role="radio" aria-checked={v === ov} title={ol} className={v === ov ? "on" : ""} style={{ background: ov }} onClick={() => set(f.k, ov)}>{v === ov ? <Icon n="check" /> : null}</button>; })}
      </div>
    );
    else if (f.t === "select") input = (
      <select data-k={f.k} value={v} onChange={(e) => set(f.k, e.target.value)}>
        {f.opts.map((o) => { const [ov, ol] = optPair(o); return <option key={ov} value={ov}>{ol}</option>; })}
      </select>
    );
    else if (f.t === "multi") input = f.opts.length
      ? <select multiple data-k={f.k} data-multi="1" value={v} onChange={(e) => set(f.k, [...e.target.selectedOptions].map((o) => o.value))}>
          {f.opts.map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}
        </select>
      : <div className="muted small">(등록된 항목 없음)</div>;
    else if (f.t === "people") input = <People vals={v} opts={f.opts.map(optPair)} free={!f.fixed} ph={f.ph} onChange={(a) => set(f.k, a)} />;
    else if (f.t === "who") input = <Who k={f.k} value={v} onChange={(x) => set(f.k, x)} />;
    else if (f.t === "ro") input = <input type="text" value={String(pick(obj, f))} disabled readOnly className="mono" />;
    else if (f.t === "html") input = <div className="ro-box">{f.html || <span className="muted">-</span>}</div>;
    else if (f.t === "raw") return <div key={f.k} className={f.full ? "full" : ""}><label className="raw-l">{f.l}{f.btn || null}</label>{f.html}</div>;
    else if (f.t === "sec") return <div key={i} className="full form-sec">{f.l}</div>;
    else if (f.t === "check") return (
      <div key={f.k} className="check-cell"><label className="check"><input type="checkbox" data-k={f.k} data-check="1" checked={v} onChange={(e) => set(f.k, e.target.checked)} /> {f.l}</label></div>
    );
    else if (f.t === "period") {
      const [a, b] = f.k;
      return (
        <div key={a} className="full" style={shown(f) ? undefined : { display: "none" }}><label>{f.l}</label><div className="date-pair">
          <input type="date" data-k={a} value={vals[a]} max={vals[b]} onChange={(e) => set(a, e.target.value)} />
          <span className="muted">~</span>
          <input type="date" data-k={b} value={vals[b]} min={vals[a]} onChange={(e) => set(b, e.target.value)} />
        </div></div>
      );
    }
    else input = (
      <>
        {f.open ? <div className="flex gap-2 items-center">
          <input type={f.t} data-k={f.k} value={v} placeholder={f.ph || ""} className="flex-1 min-w-0" onChange={(e) => set(f.k, e.target.value)} />
          {String(v || "").trim() ? <OpenLink to={String(v).trim()} /> : null}
        </div>
        : <input type={f.t} data-k={f.k} value={v} placeholder={f.ph || ""} list={f.list ? `dl_${f.k}` : undefined} onChange={(e) => set(f.k, e.target.value)} />}
        {f.list ? <datalist id={`dl_${f.k}`}>{f.list.map((o) => <option key={o} value={o} />)}</datalist> : null}
      </>
    );
    return (
      <div key={f.k} className={f.full ? "full" : ""} style={shown(f) ? undefined : { display: "none" }}>
        {f.aside
          ? <div className="lab-row"><label>{f.l}</label><label className="check lab-aside" title={f.aside.title || ""}><input type="checkbox" data-k={f.aside.k} data-check="1" checked={!!vals[f.aside.k]} onChange={(e) => set(f.aside.k, e.target.checked)} /> {f.aside.l}</label></div>
          : <label>{f.l}{f.req ? <> <span className="req">*</span></> : null}</label>}{input}
      </div>
    );
  };

  const save = () => {
    const v = {};
    for (const f of fields) {
      if (f.t === "people") v[f.k] = [...vals[f.k]];
      else if (f.t === "multi") v[f.k] = f.opts.length ? [...vals[f.k]] : [];
      else if (f.t === "check") v[f.k] = vals[f.k];
      else if (f.t === "period") { v[f.k[0]] = vals[f.k[0]].trim(); v[f.k[1]] = vals[f.k[1]].trim(); }
      else if (!NOVAL.includes(f.t)) v[f.k] = String(vals[f.k]).trim();
    }
    const miss = fields.find((f) => f.req && !v[f.k]);
    if (miss) { E.toast(`${miss.l} 입력 필요`); return false; }
    if (v.start && ((v.end && v.start > v.end) || (v.due && v.start > v.due))) { E.toast("시작일이 종료일보다 늦을 수 없어"); return false; }
    if (onSave(v) === false) return false;
    closeModal();
    return true;
  };

  return { vals, set, cell, save, formRef };
}

// 오프라인판 openForm 의 기본 배치 (extraPos = "below")
export function FormBody({ form, fields, extra = null, cls = "" }) {
  const side = fields.filter((f) => f.side);
  if (!side.length) return <><div className="form" id="fForm" ref={form.formRef}>{fields.map(form.cell)}</div>{extra}</>;
  return (
    <>
      <div className={"form-split" + (cls ? " " + cls : "")} id="fForm" ref={form.formRef}>
        <div className="fs-main"><div className="form">{fields.filter((f) => !f.side).map(form.cell)}</div></div>
        <div className="fs-side">{side.map(form.cell)}</div>
      </div>
      {extra ? <div className="form-below">{extra}</div> : null}
    </>
  );
}

// 창 없이 끝나는 경우(프로젝트 없음 안내 등): 열린 React 창을 닫고 한 번만 실행
export function Run({ fn }) {
  const done = useRef(false);
  useEffect(() => { if (done.current) return; done.current = true; closeModal(); fn(); }, []);
  return null;
}

// 칩으로 고르기(팀원·담당 프로젝트): 고른 것은 칩(x 로 뺌), 입력칸에 이름(@이름도 됨)을 적으면 목록이 아래에 뜨고 Enter·눌러서 넣음.
//  free(사람) = 목록에 없는 이름도 적고 Enter 로 넣는다(아직 계정이 없는 사람), 칩에 동그라미. 빈 입력칸에서 Backspace = 마지막 것 빼기
export function People({ vals, opts, free, ph, onChange }) {
  const [q, setQ] = useState("");
  const [on, setOn] = useState(false);
  const key = q.trim().replace(/^@/, "");
  const label = (v) => (opts.find((o) => o[0] === v) || [v, v])[1];
  const hits = opts.filter(([v, l]) => !vals.includes(v) && String(l).includes(key));
  const add = (v) => { if (v && !vals.includes(v)) onChange([...vals, v]); setQ(""); };
  const face = (v) => (free ? <Avatar name={label(v)} withName size={20} /> : label(v));
  return (
    <div className="people">
      {vals.map((v) => (
        <span key={v} className="people-chip">{face(v)}<button type="button" onClick={() => onChange(vals.filter((x) => x !== v))} title="빼기" aria-label={`${label(v)} 빼기`}><Icon n="close" /></button></span>
      ))}
      <span className="people-in">
        <input type="text" value={q} placeholder={ph || ""} onChange={(e) => setQ(e.target.value)} onFocus={() => setOn(true)} onBlur={() => setTimeout(() => setOn(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.stopPropagation(); add(hits[0] && (key || !free) ? hits[0][0] : free ? key : ""); }
            else if (e.key === "Backspace" && !q && vals.length) onChange(vals.slice(0, -1));
          }} />
        {on && hits.length ? <div className="ds-at">{hits.map(([v]) => <button type="button" key={v} onMouseDown={(e) => { e.preventDefault(); add(v); }}>{face(v)}</button>)}</div> : null}
      </span>
    </div>
  );
}
