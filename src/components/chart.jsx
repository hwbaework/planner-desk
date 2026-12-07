import { useId } from "react";
import { ResponsiveContainer, Tooltip } from "recharts";

// 차트 틀 (shadcn/ui Charts 방식, MIT). Recharts 위에 색·글자·말풍선만 앱에 맞춘다.
//  config: { 키: { label: "보이는 이름", color: "#색" } } → 차트 안에서 var(--color-키) 로 씀
export function ChartContainer({ config, className = "", style, children }) {
  const id = "c" + useId().replace(/:/g, "");
  const vars = Object.entries(config).map(([k, v]) => `--color-${k}: ${v.color};`).join(" ");
  return (
    <div data-chart={id} className={`chart ${className}`} style={style}>
      <style>{`[data-chart=${id}] { ${vars} }`}</style>
      <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
    </div>
  );
}

// 말풍선: 색 점 · 이름 · 값
export function ChartTooltip(props) {
  return <Tooltip cursor={{ fill: "var(--sub)" }} isAnimationActive={false} {...props} />;
}
export function ChartTooltipContent({ active, payload, config = {}, hideLabel = true, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tip">
      {hideLabel ? null : <div className="chart-tip-l">{label}</div>}
      {payload.map((p, i) => {
        const key = p.payload?.key ?? p.dataKey ?? p.name;
        const c = config[key] || {};
        return (
          <div key={i} className="chart-tip-r">
            <i style={{ background: p.payload?.fill || c.color || p.color }}></i>
            <span>{c.label || p.name}</span><b>{p.value}</b>
          </div>
        );
      })}
    </div>
  );
}
