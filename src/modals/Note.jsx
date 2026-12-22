import * as E from "../legacy/engine.js";
import { Run } from "./kit/form.jsx";

// 새 메모(회의록 양식 하나, 고르는 창 없이 바로)
export const opens = ["newNote"];

// 새 메모: 회의록 양식으로 만들고 메모 화면에서 편집
function makeNote(tpl, pid) {
  const [label, body] = E.NOTE_TEMPLATES[tpl] || E.NOTE_TEMPLATES.meeting;
  const d = E.today();
  const n = { id: E.uid("n"), projectId: pid, title: `${d.slice(2).replace(/-/g, "")} ${label}`, date: d, content: body.replace("{date}", `${d} (${E.wd(d)})`), updatedAt: new Date().toISOString() };
  E.S.notes.push(n); E.S.ui.noteId = n.id; E.commit(); setTimeout(() => E.$("noteTitle")?.focus(), 0);
}


export default function NoteModal({ args }) {
  const tpl = args[0];
  const pid = E.S.ui.pid !== "all" ? E.S.ui.pid : E.activeProjects()[0]?.id;
  if (!pid) return <Run fn={() => E.toast(`${E.spaceName()}부터 만들어줘`)} />;
  return <Run fn={() => makeNote(tpl || "meeting", pid)} />;
}
