import * as E from "../legacy/engine.js";
// 운영자 요청 하나로: 읽기(내용 없음)·고치기 모두 회사 목록 전체({ items })를 돌려받는다. 틀리면 알림을 띄우고 null
export const call = (body) => fetch("/api/companies", body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) { E.toast(j.error || "실패"); return null; } return j; }).catch(() => null);

// 운영자들도 회사처럼 한 묶음으로 보인다(회사 관리·인원 관리의 맨 위 줄). 진짜 회사가 아니라 이름·용량은 없다
export const OPS = "@ops";
export const opsCo = (ops) => ({ code: OPS, name: "운영자", people: ops.map((u) => ({ ...u, role: "ops" })) });
export const coName = (c) => c?.name || "이름 없음";
// 저장소 용량(바이트) → 글. 1MB = 1,000,000바이트(클라우드플레어가 재는 방식). 못 받은 회사는 "-"
export const sizeText = (n) => n == null ? "-" : n < 1e6 ? Math.ceil(n / 1e3) + "KB" : n < 1e9 ? (n / 1e6).toFixed(1) + "MB" : (n / 1e9).toFixed(2) + "GB";
// 회사의 최고 관리자들 (대시보드·회사 관리가 같이 씀). wait = 시작 전: 최고 관리자가 아직 한 번도 안 들어옴 (회사 관리에서만 보임)
export function usage(c) {
  const owners = c.people.filter((u) => u.role === "owner");
  return { owners, wait: !c.off && !owners.some((u) => u.windows || u.seen) };
}
