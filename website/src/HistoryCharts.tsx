import { useEffect, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { line, area } from "d3-shape";
import { num, fmt, type Row } from "./data";
import { signed } from "./history-data";
import { trendHeadline } from "./history-story";
function useSize() {
  const ref = useRef<HTMLDivElement>(null),
    [size, setSize] = useState({ w: 760, h: 400 });
  useEffect(() => {
    const o = new ResizeObserver((es) => {
      const r = es[0].contentRect;
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return { ref, ...size };
}
export function HistoryTrend({
  index,
  field,
  baseline,
  year,
  onYear,
  envelope,
  sensitivity,
}: {
  index: Row[];
  field: string;
  baseline: number;
  year: number;
  onYear: (year: number) => void;
  envelope: Row[];
  sensitivity: boolean;
}) {
  const { ref, w, h } = useSize(),
    small = w < 500,
    L = small ? 44 : 60,
    R = small ? 24 : 44,
    T = 52,
    B = 52;
  const first = num(index[0], "year"),
    last = num(index[index.length - 1], "year"),
    modern = baseline === 2023;
  const values = index.map((r) => num(r, field)).filter(Number.isFinite),
    upper = Math.max(
      100,
      ...values,
      ...(sensitivity ? envelope.map((r) => num(r, "maximum")) : []),
    );
  const x = scaleLinear()
      .domain([first, last])
      .range([L, w - R]),
    y = scaleLinear()
      .domain([0, upper * 1.12])
      .nice()
      .range([h - B, T]);
  const path = line<Row>()
    .defined((r) => r[field] !== null && Number.isFinite(num(r, field)))
    .x((r) => x(num(r, "year")))
    .y((r) => y(num(r, field)));
  const legacy = index.filter((r) => num(r, "year") <= 2022),
    recent = index.filter((r) => num(r, "year") >= 2023),
    recentValues = recent.map((r) => num(r, field)),
    band = Math.max(...recentValues) - Math.min(...recentValues);
  const current =
    index.find((r) => num(r, "year") === year) ?? index[index.length - 1];
  function keySelect(e: React.KeyboardEvent, id: number) {
    const i = index.findIndex((r) => num(r, "year") === id);
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      const next =
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? index.length - 1
            : Math.max(
                0,
                Math.min(
                  index.length - 1,
                  i + (e.key === "ArrowLeft" ? -1 : 1),
                ),
              );
      const n = num(index[next], "year");
      onYear(n);
      ref.current
        ?.querySelector<SVGCircleElement>(`[data-year="${n}"]`)
        ?.focus();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onYear(id);
    }
  }
  const envPath = area<Row>()
    .x((r) => x(num(r, "year")))
    .y0((r) => y(num(r, "minimum")))
    .y1((r) => y(num(r, "maximum")));
  return (
    <>
      <div className="history-trend-headline">
        <strong>{trendHeadline(index, field)}</strong>
        <span>
          2023–2026 · {fmt(band, 1)} index-point range · selected index cohort.
        </span>
      </div>
      <div className="history-trend-legend">
        {!modern && (
          <span className="legacy-key">2021–22 · legacy / transition</span>
        )}
        <span className="modern-key">2023–26 · modern reporting</span>
        {sensitivity && (
          <span className="sensitivity-key">
            Nine-choice range · not a confidence interval
          </span>
        )}
      </div>
      <div ref={ref} className="history-trend-canvas">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          aria-label={`Standardized index, ${baseline} equals 100. Select a year; arrow keys move between years.`}
        >
          <text className="history-axis-title" x={L} y={18}>
            Movement index · {baseline} = 100
          </text>
          {!modern && (
            <>
              <rect
                x={L}
                y={T}
                width={x(2022.5) - L}
                height={h - B - T}
                fill="#4B91FF"
                opacity=".035"
              />
              <line
                x1={x(2022.5)}
                x2={x(2022.5)}
                y1={T}
                y2={h - B}
                stroke="var(--muted)"
                strokeDasharray="3 6"
                opacity=".4"
              />
            </>
          )}
          {y.ticks(4).map((v) => (
            <g className="history-axis" key={v}>
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 9} y={y(v) + 4} textAnchor="end">
                {fmt(v, 0)}
              </text>
            </g>
          ))}
          <line
            className="history-baseline"
            x1={L}
            x2={w - R}
            y1={y(100)}
            y2={y(100)}
          />
          {sensitivity &&
            [
              envelope.filter((r) => num(r, "year") <= 2022),
              envelope.filter((r) => num(r, "year") >= 2023),
            ].map((segment, i) => (
              <path
                key={i}
                d={envPath(segment) ?? ""}
                fill="var(--violet)"
                opacity=".16"
                data-sensitivity="true"
              />
            ))}
          {[legacy, recent]
            .filter((s) => s.length)
            .map((segment, i) => (
              <path
                key={num(segment[0], "year")}
                d={path(segment) ?? ""}
                fill="none"
                stroke={
                  num(segment[0], "year") < 2023
                    ? "var(--blue)"
                    : "var(--violet)"
                }
                strokeWidth="3"
                strokeDasharray={!modern && i === 0 ? "6 4" : undefined}
                data-source-segment={
                  num(segment[0], "year") < 2023
                    ? "legacy-transition"
                    : "modern"
                }
              />
            ))}
          <line
            x1={x(num(current, "year"))}
            x2={x(num(current, "year"))}
            y1={T}
            y2={h - B}
            stroke="var(--amber)"
            strokeDasharray="2 5"
            opacity=".4"
          />
          {index.map((r) => {
            const yr = num(r, "year"),
              value = num(r, field);
            return (
              <g key={yr}>
                <circle
                  data-year={yr}
                  data-index={value}
                  cx={x(yr)}
                  cy={y(value)}
                  r={year === yr ? 7 : 5}
                  fill={year === yr ? "var(--amber)" : "var(--background)"}
                  stroke={yr < 2023 ? "var(--blue)" : "var(--violet)"}
                  strokeWidth="2.5"
                  tabIndex={0}
                  role="button"
                  aria-pressed={year === yr}
                  aria-label={`${yr}${yr === 2026 ? ", partial year" : ""}: index ${fmt(value, 2)}, ${baseline} equals 100`}
                  onClick={() => onYear(yr)}
                  onFocus={() => onYear(yr)}
                  onKeyDown={(e) => keySelect(e, yr)}
                >
                  <title>
                    {yr}: {fmt(value, 3)} · {baseline} = 100
                  </title>
                </circle>
                <text
                  className="history-year-label"
                  x={x(yr)}
                  y={h - B + 24}
                  textAnchor="middle"
                >
                  {yr}
                </text>
              </g>
            );
          })}
          {index
            .filter(
              (r) =>
                num(r, "year") === baseline ||
                num(r, "year") === 2023 ||
                num(r, "year") === 2026,
            )
            .map((r) => {
              const yr = num(r, "year"),
                v = num(r, field);
              return (
                <text
                  className="history-annotation"
                  key={yr}
                  x={x(yr) + (yr === first ? 4 : yr === last ? -4 : 0)}
                  y={y(v) - 17}
                  textAnchor={
                    yr === first ? "start" : yr === last ? "end" : "middle"
                  }
                >
                  {yr === baseline
                    ? `${baseline} = 100`
                    : yr === 2026
                      ? `${fmt(v, 1)} · partial`
                      : `${fmt(v, 1)}`}
                </text>
              );
            })}
          <text
            className="history-axis-title"
            x={w - R}
            y={h - 8}
            textAnchor="end"
          >
            {small
              ? "2026 partial · to 23 Dec"
              : "Matched annual window · 1 January–23 December · 2026 partial"}
          </text>
        </svg>
      </div>
      <p className="history-chart-note">
        {modern
          ? "Modern reporting only · 2023 benchmark."
          : "2022 spans the reporting change; the gap is not missing annual data."}{" "}
        Select a year to explore.
      </p>
    </>
  );
}
export function HistoryForest({
  effects,
  allEffects,
  selected,
  onSelect,
  name,
}: {
  effects: Row[];
  allEffects: Row[];
  selected: number;
  onSelect: (id: number) => void;
  name: (id: number) => string;
}) {
  const { ref, w, h } = useSize(),
    small = w < 520,
    L = small ? 20 : Math.min(250, w * 0.31),
    R = small ? 68 : 76,
    T = 34,
    B = 40;
  const lo = Math.min(0, ...allEffects.map((r) => num(r, "ci_low"))),
    hi = Math.max(0, ...allEffects.map((r) => num(r, "ci_high"))),
    x = scaleLinear()
      .domain([lo - 5, hi + 5])
      .range([L, w - R]);
  const row = (h - T - B) / Math.max(1, effects.length);
  const label = (s: string) => {
    const max = small ? Math.floor((w - 16) / 6.2) : Math.floor((L - 20) / 6.1);
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  };
  function key(e: React.KeyboardEvent, id: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const i = effects.findIndex((r) => num(r, "sensor_id") === id),
        n = num(
          effects[
            Math.max(
              0,
              Math.min(
                effects.length - 1,
                i + (e.key === "ArrowDown" ? 1 : -1),
              ),
            )
          ],
          "sensor_id",
        );
      onSelect(n);
      ref.current
        ?.querySelector<SVGGElement>(`[data-effect-id="${n}"]`)
        ?.focus();
    }
  }
  return (
    <>
      <div className="history-forest-legend">
        <span>
          <i className="positive" /> Positive estimate
        </span>
        <span>
          <i className="negative" /> Negative estimate
        </span>
        <span>
          <i className="neutral" /> Zero
        </span>
        <span>Color is direction, not significance.</span>
      </div>
      <div
        ref={ref}
        className={`history-forest-canvas ${small ? "small-forest" : ""}`}
        style={small ? { height: effects.length * 62 + 74 } : undefined}
      >
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          aria-label="Estimated location changes with conditional 95 percent intervals. Select a location; arrow keys move between rows."
        >
          <rect
            x={L}
            y={T - 12}
            width={x(0) - L}
            height={h - B - T + 22}
            fill="#C98788"
            opacity=".04"
          />
          <rect
            x={x(0)}
            y={T - 12}
            width={w - R - x(0)}
            height={h - B - T + 22}
            fill="#4B91FF"
            opacity=".04"
          />
          <text x={L} y={16} className="history-axis-title">
            Lower activity ←
          </text>
          <text
            x={w - R}
            y={16}
            textAnchor="end"
            className="history-axis-title"
          >
            → Higher activity
          </text>
          <line
            x1={x(0)}
            x2={x(0)}
            y1={T - 12}
            y2={h - B + 10}
            stroke="var(--text)"
            strokeWidth="1.5"
            data-zero-line="true"
          />
          {effects.map((r, i) => {
            const id = num(r, "sensor_id"),
              value = num(r, "change_percent"),
              cy = T + (i + 0.5) * row,
              color =
                value > 0
                  ? "var(--blue)"
                  : value < 0
                    ? "#D39A98"
                    : "var(--muted)",
              active = selected === id,
              n = name(id);
            return (
              <g
                key={id}
                data-effect-id={id}
                data-estimate={value}
                data-ci-low={num(r, "ci_low")}
                data-ci-high={num(r, "ci_high")}
                tabIndex={0}
                role="button"
                aria-pressed={active}
                aria-label={`${n}: ${signed(value)}, conditional 95 percent interval ${signed(num(r, "ci_low"))} to ${signed(num(r, "ci_high"))}`}
                onClick={() => onSelect(id)}
                onKeyDown={(e) => key(e, id)}
              >
                <title>
                  {n}: {signed(value)} [{signed(num(r, "ci_low"))},{" "}
                  {signed(num(r, "ci_high"))}] · {r.matched_days} matched days ·
                  adjusted q {fmt(r.bh_q_all_location_contrasts ?? r.bh_q, 8)}
                </title>
                <rect
                  className="history-effect-hit"
                  x="0"
                  y={cy - row / 2}
                  width={w}
                  height={row}
                  fill={active ? "#F5B85A10" : "transparent"}
                />
                <text
                  x={small ? 8 : 0}
                  y={small ? cy - 12 : cy + 4}
                  className="history-location-label"
                  style={{ fill: active ? "var(--amber)" : "var(--text)" }}
                >
                  {label(n)}
                </text>
                <line
                  data-interval="true"
                  x1={x(num(r, "ci_low"))}
                  x2={x(num(r, "ci_high"))}
                  y1={small ? cy + 10 : cy}
                  y2={small ? cy + 10 : cy}
                  stroke={color}
                  strokeWidth="2"
                />
                {[num(r, "ci_low"), num(r, "ci_high")].map((v, j) => (
                  <line
                    key={j}
                    x1={x(v)}
                    x2={x(v)}
                    y1={(small ? cy + 10 : cy) - 4}
                    y2={(small ? cy + 10 : cy) + 4}
                    stroke={color}
                  />
                ))}
                <circle
                  cx={x(value)}
                  cy={small ? cy + 10 : cy}
                  r={active ? 5.5 : 4.5}
                  fill={color}
                  stroke={active ? "var(--amber)" : "var(--background)"}
                  strokeWidth="2"
                />
                <text
                  x={w - 2}
                  y={(small ? cy + 10 : cy) + 4}
                  textAnchor="end"
                  className="history-effect-value"
                  style={{ fill: color }}
                >
                  {signed(value, 1)}
                </text>
              </g>
            );
          })}
          {x.ticks(small ? 4 : 5).map((v) => (
            <text
              key={v}
              x={x(v)}
              y={h - 15}
              textAnchor="middle"
              className="history-axis-label"
            >
              {v > 0 ? "+" : ""}
              {fmt(v, 0)}%
            </text>
          ))}
        </svg>
      </div>
      <p className="history-chart-note">
        Intervals describe this sample, not citywide certainty.
      </p>
    </>
  );
}
