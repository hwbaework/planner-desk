import { Pie, PieChart, Label, Bar, BarChart, XAxis, YAxis, LabelList } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "../../components/chart.jsx";
import "./status.css";

// 상태 개요 차트 (shadcn/ui Charts 모양: 가운데 숫자 도넛, 가로 막대). 대시보드를 열 때만 불러온다.

// 상태 색 (모든 상태 개요가 같은 색)
// 업무 단계: 일반 업무 · 협의(회의) · 기획 · 개발 · 완료(제출). 직접 추가한 단계는 회색
const ST_COLOR = { 진행: "#3b82f6", 완료: "#10b981", 오픈: "#ef4444", 미착수: "#cbd5e1", 작성중: "#3b82f6", 검토중: "#f59e0b",
  "일반 업무": "#94a3b8", "협의(회의)": "#8b5cf6", 기획: "#f59e0b", 개발: "#3b82f6", "완료(제출)": "#10b981" };
const isDone = (l) => l === "완료" || l === "완료(제출)";

// 한 묶음(업무·이슈·산출물): 도넛 가운데 남은 수, 오른쪽에 상태별 수. 누르면 그 화면으로
// 끝난 것은 도넛·목록에 넣지 않고(해야 할 일만) 제목 옆 "완료 76% (19/25)"로만 (업무 보드 완료 칸과 같게)
export function StatDonut({ title, parts, onOpen }) {
  const total = parts.reduce((x, p) => x + p[1], 0), done = parts.find(([l]) => isDone(l))?.[1] || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const config = Object.fromEntries(parts.map(([l]) => [l, { label: l, color: ST_COLOR[l] || "#cbd5e1" }]));
  const left = parts.filter(([l]) => !isDone(l));
  const data = total - done ? left.filter((p) => p[1]).map(([l, v]) => ({ key: l, name: l, value: v, fill: ST_COLOR[l] || "#cbd5e1" })) : [{ key: "_", name: "없음", value: 1, fill: "var(--sub)" }];
  return (
    <div className="sb" onClick={onOpen}>
      <div className="sb-h"><span>{title}</span>{total ? <span className="sb-pct">완료 {pct}% ({done}/{total})</span> : null}</div>
      <div className="sb-body">
        <ChartContainer config={config} className="sb-donut">
          <PieChart>
            {total - done ? <ChartTooltip content={<ChartTooltipContent config={config} />} /> : null}
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={60} paddingAngle={total - done > 1 ? 2 : 0} cornerRadius={4} strokeWidth={0} isAnimationActive={false}>
              <Label content={({ viewBox }) => (viewBox?.cx ? (
                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                  <tspan x={viewBox.cx} y={viewBox.cy - 4} className="sb-dn-v">{total - done}</tspan>
                  <tspan x={viewBox.cx} y={viewBox.cy + 16} className="sb-dn-l">남음</tspan>
                </text>
              ) : null)} />
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="sb-leg">
          {left.map(([l, v]) => <div key={l} className={v ? "" : "zero"}><i style={{ background: ST_COLOR[l] || "#cbd5e1" }}></i><span>{l}</span><b>{v}</b></div>)}
        </div>
      </div>
    </div>
  );
}

// 항목 수: 가로 막대 (이름은 막대 안, 수는 끝에). 막대를 누르면 그 화면으로
export function TypeBars({ items, onOpen }) {
  const data = items.map(([k, l, n, tab]) => ({ key: k, name: l, value: n, tab }));
  const config = { value: { label: "개수", color: "#3b82f6" } };
  return (
    <div className="sb sb-types">
      <div className="sb-h"><span>항목 수</span></div>
      <ChartContainer config={config} style={{ height: Math.max(120, data.length * 34) }}>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 28, top: 4, bottom: 4 }} barCategoryGap={6}>
          <YAxis dataKey="name" type="category" hide />
          <XAxis dataKey="value" type="number" hide allowDecimals={false} />
          <ChartTooltip content={<ChartTooltipContent config={config} />} />
          <Bar dataKey="value" fill="var(--color-value)" fillOpacity={0.22} radius={6} minPointSize={3} isAnimationActive={false} cursor="pointer" onClick={(d) => onOpen(d.tab)}>
            <LabelList dataKey="name" position="insideLeft" offset={8} className="sb-bar-l" />
            {/* 수는 막대 끝에. 막대가 이름보다 짧으면(0건 등) 이름 뒤에 놓아 겹치지 않게 */}
            <LabelList dataKey="value" content={({ x, y, width, height, value, index }) => (
              <text x={Math.max(x + width, x + 8 + (data[index]?.name.length || 0) * 13) + 8} y={y + height / 2} dominantBaseline="central" className="sb-bar-v">{value}</text>
            )} />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}
