import { PageHead } from "../components/ui.jsx";
import { coName, sizeText, usage } from "./api.js";

// 운영자 대시보드: 회사가 몇 곳이고 최고 관리자·사람이 몇 명이고 용량을 얼마나 쓰나. 숫자 카드(누르면 그 화면) + 회사 표(줄을 누르면 회사 관리). 접속 현황·프로젝트·팀·업무는 두지 않는다
export default function OpsDash({ items, go }) {
  const rows = items.map((c) => ({ c, u: usage(c) })), sum = (f) => rows.reduce((a, r) => a + f(r), 0);
  const cards = [["회사", rows.length, "companies"], ["최고 관리자", sum((r) => r.u.owners.length), "users"], ["사람", sum((r) => r.c.people.length), "users"], ["용량", sizeText(sum((r) => r.c.size || 0)), "companies"]];
  return (
    <>
      <PageHead title="대시보드" />
      <div className="stats">{cards.map(([l, n, k]) => <div key={l} className="stat" onClick={() => go(k)}><div className="stat-l">{l}</div><div className="stat-v">{n}</div></div>)}</div>
      <div className="dash-tbl ops-tbl"><table className="t"><thead><tr><th>회사</th><th>최고 관리자</th><th>사람</th><th>용량</th><th>상태</th></tr></thead><tbody>
        {rows.map(({ c, u }) => (
          <tr key={c.code || "@"} onClick={() => go("companies", { co: c.code })}>
            <td className="dash-n"><span>{coName(c)}</span></td><td title={u.owners.map((x) => x.name).join(", ")}>{u.owners.length}명</td><td>{c.people.length}명</td><td>{sizeText(c.size)}</td>
            <td><span className={"badge " + (c.off ? "late" : "out")}>{c.off ? "사용 중지" : "사용 중"}</span></td></tr>))}
      </tbody></table></div>
    </>
  );
}
