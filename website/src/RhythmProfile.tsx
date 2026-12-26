import { useEffect, useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { fmt, num, type Row } from "./data";
import { peakRows, time24, type CompareLocation } from "./rhythms-data";
export function useRhythmSize() {
  const ref = useRef<HTMLDivElement>(null),
    [size, setSize] = useState({ w: 760, h: 360 });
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
export interface RhythmLine {
  location: CompareLocation;
  data: Row[];
}
export default function RhythmProfile({
  series,
  field,
  annual,
  selected,
  onSelect,
  name,
}: {
  series: RhythmLine[];
  field: string;
  annual: boolean;
  selected: number;
  onSelect: (value: number) => void;
  name: (id: number) => string;
}) {
  const { ref, w, h } = useRhythmSize(),
    small = w < 500,
    L = small ? 46 : 58,
    R = small ? 18 : 28,
    T = 30,
    B = 44,
    [preview, setPreview] = useState<number | null>(null);
  const key = annual ? "year" : "hour",
    active = preview ?? selected,
    x = scaleLinear()
      .domain(annual ? [2021, 2026] : [0, 23])
      .range([L, w - R]);
  const all = series.flatMap((s) => s.data),
    top = Math.max(
      annual ? 100 : 0,
      ...all.map((r) => num(r, field)).filter(Number.isFinite),
    ),
    y = scaleLinear()
      .domain([0, top * 1.12 || 1])
      .nice()
      .range([h - B, T]);
  const draw = line<Row>()
    .defined((r) => r[field] !== null && Number.isFinite(num(r, field)))
    .x((r) => x(num(r, key)))
    .y((r) => y(num(r, field)));
  function fromPointer(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect(),
      xx = ((e.clientX - r.left) / r.width) * w;
    return Math.max(
      annual ? 2021 : 0,
      Math.min(annual ? 2026 : 23, Math.round(x.invert(xx))),
    );
  }
  function keyboard(e: React.KeyboardEvent) {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      onSelect(
        e.key === "Home"
          ? annual
            ? 2021
            : 0
          : e.key === "End"
            ? annual
              ? 2026
              : 23
            : Math.max(
                annual ? 2021 : 0,
                Math.min(
                  annual ? 2026 : 23,
                  selected + (e.key === "ArrowLeft" ? -1 : 1),
                ),
              ),
      );
    }
  }
  return (
    <>
      <div
        className={`rhythm-peak-legend ${series.length === 3 ? "three" : ""}`}
        aria-label={
          annual
            ? "Locations and index baselines"
            : "Peak hours by selected location"
        }
      >
        {series.map((s) => {
          const peaks = peakRows(s.data, field);
          return (
            <div
              key={s.location.id}
              style={{ borderTopColor: s.location.color }}
            >
              <span style={{ color: s.location.color }}>
                {name(s.location.id)}
              </span>
              {annual ? (
                <>
                  <strong>
                    {s.data.length ? "2021 = 100" : "Unavailable"}
                  </strong>
                  <small>
                    {s.data.length
                      ? "Own-location benchmark"
                      : "Annual history unavailable"}
                  </small>
                </>
              ) : (
                <>
                  <strong>
                    {peaks.length
                      ? peaks.map((p) => time24(num(p, "hour"))).join(" / ")
                      : "Unavailable"}
                  </strong>
                  <small>
                    {peaks.length
                      ? `${fmt(peaks[0][field], field === "profile_percent" ? 2 : 1)} ${field === "profile_percent" ? "% of daily activity" : "mean movements / hour"}${peaks.length > 1 ? " · tied peaks" : " · peak"}`
                      : "No eligible profile"}
                  </small>
                </>
              )}
            </div>
          );
        })}
      </div>
      {annual && series.some((s) => !s.data.length) && (
        <p className="rhythm-unavailable" role="status">
          Annual index unavailable:{" "}
          {series
            .filter((s) => !s.data.length)
            .map((s) => name(s.location.id))
            .join(" · ")}
          . V07 keeps all selected locations.
        </p>
      )}
      <div ref={ref} className="rhythm-profile-canvas">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          tabIndex={0}
          aria-label={`${annual ? "Annual index, 2021 equals 100" : field === "profile_percent" ? "Daily activity share in percent" : "Mean pedestrian movements per hour"}. Hover to preview; click or use arrow keys to select ${annual ? "a year" : "an hour"}.`}
          onKeyDown={keyboard}
          onPointerMove={(e) => setPreview(fromPointer(e))}
          onPointerLeave={() => setPreview(null)}
          onClick={(e) => {
            onSelect(fromPointer(e));
            setPreview(null);
          }}
        >
          <text className="rhythm-axis-title" x={L} y={15}>
            {annual
              ? "Movement index · 2021 = 100"
              : field === "profile_percent"
                ? "Daily activity share (%)"
                : "Mean movements / hour"}
          </text>
          {y.ticks(4).map((v) => (
            <g className="rhythm-axis" key={v}>
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 9} y={y(v) + 4} textAnchor="end">
                {fmt(v, 0)}
                {field === "profile_percent" ? "%" : ""}
              </text>
            </g>
          ))}
          {annual && (
            <>
              <line
                x1={L}
                x2={w - R}
                y1={y(100)}
                y2={y(100)}
                stroke="var(--muted)"
                strokeDasharray="4 5"
              />
              <line
                x1={x(2022.5)}
                x2={x(2022.5)}
                y1={T}
                y2={h - B}
                stroke="var(--muted)"
                strokeDasharray="3 6"
                opacity=".5"
              />
            </>
          )}
          {series.map((s) => (
            <g key={s.location.id}>
              {(annual
                ? [
                    s.data.filter((r) => num(r, "year") <= 2022),
                    s.data.filter((r) => num(r, "year") >= 2023),
                  ]
                : [s.data]
              ).map((seg, i) => (
                <path
                  key={i}
                  d={draw(seg) ?? ""}
                  fill="none"
                  stroke={s.location.color}
                  strokeWidth="2.6"
                  strokeDasharray={annual && i === 0 ? "6 4" : undefined}
                  data-profile-line={s.location.id}
                />
              ))}
              {s.data.map((r) => {
                const v = num(r, key),
                  n = num(r, field);
                if (!Number.isFinite(n)) return null;
                return (
                  <circle
                    key={v}
                    data-profile-point={s.location.id}
                    data-time={v}
                    data-value={n}
                    cx={x(v)}
                    cy={y(n)}
                    r={v === active ? 5.5 : annual ? 3.5 : 2}
                    fill={v === active ? s.location.color : "var(--background)"}
                    stroke={s.location.color}
                    strokeWidth={v === active ? 2.5 : 1.5}
                  >
                    <title>
                      {name(s.location.id)} ·{" "}
                      {annual ? v : `${time24(v)}–${time24(v + 1)}`} ·{" "}
                      {fmt(n, 3)}{" "}
                      {annual
                        ? "index"
                        : field === "profile_percent"
                          ? "% of daily activity"
                          : "mean movements/hour"}
                    </title>
                  </circle>
                );
              })}
            </g>
          ))}
          <line
            x1={x(active)}
            x2={x(active)}
            y1={T}
            y2={h - B}
            stroke="var(--text)"
            strokeDasharray="2 5"
            opacity=".4"
          />
          {(annual
            ? [2021, 2022, 2023, 2024, 2025, 2026]
            : small
              ? [0, 6, 12, 18, 23]
              : [0, 4, 8, 12, 16, 20, 23]
          ).map((v) => (
            <text
              className="rhythm-axis-label"
              key={v}
              x={x(v)}
              y={h - B + 24}
              textAnchor="middle"
            >
              {annual ? String(v) : time24(v)}
            </text>
          ))}
          <text
            className="rhythm-axis-title"
            x={w - R}
            y={h - 3}
            textAnchor="end"
          >
            {annual
              ? "2026 partial · matched dates to 23 Dec"
              : "Hour beginning · Melbourne local time"}
          </text>
        </svg>
      </div>
      <div
        className="rhythm-hover-strip"
        aria-live={preview === null ? "polite" : "off"}
      >
        <strong>
          {annual ? active : `${time24(active)}–${time24(active + 1)}`}
        </strong>
        {series.map((s) => {
          const r = s.data.find((r) => num(r, key) === active);
          return (
            <span key={s.location.id}>
              <i style={{ background: s.location.color }} />
              {name(s.location.id)}{" "}
              <b>
                {r
                  ? fmt(r[field], field === "profile_percent" ? 2 : 1)
                  : "Unavailable"}
                {r && field === "profile_percent" ? "%" : ""}
              </b>
            </span>
          );
        })}
      </div>
      <p className="rhythm-chart-note">
        {annual
          ? "2022 spans a reporting change. Broken segments separate reporting periods; no index confidence intervals."
          : "Hover to preview · Click or tap to hold · Arrow keys explore hours · Movements are not unique people."}
      </p>
    </>
  );
}
