import { ChartFrame } from "./ui";
import { extent, max } from "d3-array";
import { scaleLinear } from "d3-scale";
import { line, arc } from "d3-shape";
import { useState } from "react";
import { fmt, num, str, type Row } from "./data";
import { COLORS } from "./ui";
export { max, scaleLinear };
export const W = 760,
  H = 380,
  L = 68,
  R = 28,
  T = 28,
  B = 60;
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function Axes({
  x,
  y,
  xLabel,
  yLabel,
  xTicks,
}: {
  x: ReturnType<typeof scaleLinear<number, number>>;
  y: ReturnType<typeof scaleLinear<number, number>>;
  xLabel: string;
  yLabel: string;
  xTicks?: number[];
}) {
  return (
    <g className="axis">
      <text x={L} y={16}>
        {yLabel}
      </text>
      {y.ticks(4).map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
          <text x={L - 10} y={y(v) + 4} textAnchor="end">
            {fmt(v)}
          </text>
        </g>
      ))}
      {(xTicks ?? x.ticks(6)).map((v) => (
        <text key={v} x={x(v)} y={H - B + 25} textAnchor="middle">
          {fmt(v, 0)}
        </text>
      ))}
      <text x={W - R} y={H - 10} textAnchor="end">
        {xLabel}
      </text>
    </g>
  );
}
export function Lines({
  series,
  xKey,
  yKey,
  xLabel,
  yLabel,
  baseline,
  xTicks,
  lastLabel,
}: {
  series: { label: string; data: Row[] }[];
  xKey: string;
  yKey: string;
  xLabel: string;
  yLabel: string;
  baseline?: number;
  xTicks?: number[];
  lastLabel?: string;
}) {
  const all = series.flatMap((s) => s.data);
  const [focus, set] = useState("");
  const ex = extent(all, (d) => num(d, xKey));
  const ey = max(all, (d) => num(d, yKey)) ?? 1;
  if (ex[0] === undefined) return <p>No supported observations.</p>;
  const x = scaleLinear()
    .domain(
      ex[0] === ex[1] ? [ex[0] - 1, ex[1]! + 1] : (ex as [number, number]),
    )
    .range([L, W - R]);
  const y = scaleLinear()
    .domain([
      Math.min(0, ...all.map((d) => num(d, yKey)).filter(Number.isFinite)),
      Math.max(ey, baseline ?? 0) * 1.08 || 1,
    ])
    .nice()
    .range([H - B, T]);
  const path = line<Row>()
    .defined((d) => d[yKey] !== null && Number.isFinite(num(d, yKey)))
    .x((d) => x(num(d, xKey)))
    .y((d) => y(num(d, yKey)));
  return (
    <>
      <div className="legend">
        {series.map((s, i) => (
          <span key={s.label} style={{ color: COLORS[i % 3] }}>
            ● {s.label}
          </span>
        ))}
      </div>
      <ChartFrame>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${yLabel} by ${xLabel}; numerical table follows`}
        >
          <Axes x={x} y={y} xLabel={xLabel} yLabel={yLabel} xTicks={xTicks} />
          {baseline !== undefined && (
            <line
              className="reference"
              x1={L}
              x2={W - R}
              y1={y(baseline)}
              y2={y(baseline)}
            />
          )}{" "}
          {series.map((s, i) => (
            <g key={s.label} stroke={COLORS[i % 3]}>
              <path
                d={
                  path(
                    [...s.data].sort((a, b) => num(a, xKey) - num(b, xKey)),
                  ) ?? ""
                }
                fill="none"
                strokeWidth="2.5"
                strokeDasharray={i === 1 ? "7 3" : undefined}
              />
              {s.data
                .filter((d) => d[yKey] !== null)
                .map((d, j) => {
                  const text = `${s.label} · ${xLabel} ${fmt(d[xKey], 0)} · ${fmt(d[yKey], 3)} ${yLabel}`;
                  return (
                    <circle
                      key={j}
                      cx={x(num(d, xKey))}
                      cy={y(num(d, yKey))}
                      r={all.length > 60 ? 3 : 4}
                      fill="var(--background)"
                      tabIndex={0}
                      aria-label={text}
                      onFocus={() => set(text)}
                      onMouseEnter={() => set(text)}
                      onClick={() => set(text)}
                    >
                      <title>{text}</title>
                    </circle>
                  );
                })}
            </g>
          ))}
          {lastLabel && series[0]?.data.length > 0 && (
            <text
              x={W - R - 6}
              y={Math.max(
                25,
                y(num(series[0].data[series[0].data.length - 1], yKey)) - 16,
              )}
              textAnchor="end"
              style={{ fill: "var(--amber)" }}
            >
              {lastLabel}
            </text>
          )}
        </svg>
      </ChartFrame>
      <p className="readout" aria-live="polite">
        {focus || "Focus or tap a point to inspect its value."}
      </p>
    </>
  );
}
export function Clock({
  data,
  field,
  selected,
  onSelect,
}: {
  data: Row[];
  field: string;
  selected: number;
  onSelect: (h: number) => void;
}) {
  const top = max(data, (d) => num(d, field)) || 1;
  const radius = scaleLinear().domain([0, top]).range([0, 228]);
  const sector = arc<unknown>().innerRadius(0);
  const current = data.find((d) => num(d, "hour") === selected);
  return (
    <>
      <ChartFrame>
        <svg
          viewBox="0 0 600 600"
          className="clock"
          role="img"
          aria-label="24-hour radial activity clock; radius begins at zero"
        >
          <g transform="translate(300 300)">
            {[0.25, 0.5, 0.75, 1].map((n) => (
              <circle key={n} r={228 * n} className="clock-ring" />
            ))}
            {data.map((d) => {
              const h = num(d, "hour");
              const text = `${h}:00 · ${fmt(d[field], 2)}`;
              return (
                <path
                  key={h}
                  d={
                    sector({
                      startAngle: (h / 24) * Math.PI * 2 + 0.012,
                      endAngle: ((h + 1) / 24) * Math.PI * 2 - 0.012,
                      outerRadius: radius(num(d, field)),
                    }) ?? ""
                  }
                  fill={h === selected ? "var(--amber)" : "var(--blue)"}
                  fillOpacity={
                    h === selected ? 1 : 0.25 + (0.6 * num(d, field)) / top
                  }
                  tabIndex={0}
                  aria-label={text}
                  onFocus={() => onSelect(h)}
                  onMouseEnter={() => onSelect(h)}
                  onClick={() => onSelect(h)}
                >
                  <title>{text}</title>
                </path>
              );
            })}
            {[0, 6, 12, 18].map((h) => (
              <text
                key={h}
                x={Math.sin((h / 24) * Math.PI * 2) * 263}
                y={-Math.cos((h / 24) * Math.PI * 2) * 263 + 5}
                textAnchor="middle"
              >
                {String(h).padStart(2, "0")}:00
              </text>
            ))}
          </g>
        </svg>
      </ChartFrame>
      <p className="clock-readout" aria-live="polite">
        <strong>{String(selected).padStart(2, "0")}:00</strong>
        <span>
          {fmt(current?.[field], 2)}{" "}
          {field.includes("percent")
            ? "% of hourly profile"
            : "movements / hour"}
        </span>
      </p>
    </>
  );
}
export function Heatmap({
  data,
  selected,
  onSelect,
}: {
  data: Row[];
  selected: [number, number];
  onSelect: (p: [number, number]) => void;
}) {
  const top = max(data, (d) => num(d, "profile_percent")) || 1;
  const current = data.find(
    (d) => num(d, "dow") === selected[0] && num(d, "hour") === selected[1],
  );
  return (
    <>
      <ChartFrame>
        <svg
          viewBox="0 0 760 310"
          role="img"
          aria-label="Weekly profile: seven weekdays by twenty-four hours"
        >
          <g>
            {weekdays.map((d, i) => (
              <text key={d} x="0" y={42 + i * 33}>
                {d}
              </text>
            ))}
            {[0, 6, 12, 18, 23].map((h) => (
              <text key={h} x={64 + h * 28} y="285">
                {h}:00
              </text>
            ))}
            {data.map((d) => {
              const day = num(d, "dow"),
                h = num(d, "hour");
              return (
                <rect
                  key={`${day}-${h}`}
                  x={60 + h * 28}
                  y={20 + (day - 1) * 33}
                  width="25"
                  height="29"
                  fill="var(--blue)"
                  fillOpacity={0.06 + (0.94 * num(d, "profile_percent")) / top}
                  stroke={
                    selected[0] === day && selected[1] === h
                      ? "var(--amber)"
                      : "transparent"
                  }
                  strokeWidth="2"
                  onClick={() => onSelect([day, h])}
                >
                  <title>
                    {weekdays[day - 1]} {h}:00: {fmt(d.profile_percent, 3)}% of
                    weekly profile
                  </title>
                </rect>
              );
            })}
          </g>
        </svg>
      </ChartFrame>
      <p className="readout" aria-live="polite">
        {weekdays[selected[0] - 1]} {selected[1]}:00 ·{" "}
        {fmt(current?.profile_percent, 3)}% of the 168-hour profile. Darker =
        lower; brighter = higher.
      </p>
    </>
  );
}
export function Bars({
  data,
  valueKey,
  labelKey,
  unit,
  color = COLORS[0],
}: {
  data: Row[];
  valueKey: string;
  labelKey: string;
  unit: string;
  color?: string;
}) {
  const x = scaleLinear()
    .domain([0, max(data, (d) => num(d, valueKey)) || 1])
    .range([0, 410]);
  return (
    <ChartFrame>
      <svg
        viewBox={`0 0 760 ${Math.max(150, data.length * 35 + 50)}`}
        role="img"
        aria-label={`${unit}; numerical table follows`}
      >
        {data.map((d, i) => (
          <g key={str(d, labelKey)} transform={`translate(0 ${i * 35 + 24})`}>
            <text x="0" y="0">
              {str(d, labelKey).slice(0, 34)}
            </text>
            <rect
              x="280"
              y="-13"
              width={x(num(d, valueKey))}
              height="18"
              fill={color}
            />
            <text x={290 + x(num(d, valueKey))} y="0">
              {fmt(d[valueKey])}
            </text>
            <title>
              {str(d, labelKey)}: {fmt(d[valueKey], 3)} {unit}
            </title>
          </g>
        ))}
        <text x="280" y={data.length * 35 + 35}>
          {unit}
        </text>
      </svg>
    </ChartFrame>
  );
}
