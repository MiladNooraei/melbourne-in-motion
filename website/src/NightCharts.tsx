import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { scaleLinear } from "d3-scale";
import { line } from "d3-shape";
import { fmt, num, type Row } from "./data";
import { NIGHT_DAYS, NIGHT_WINDOWS } from "./night-data";
function useNightSize() {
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
export function NightBars({
  data,
  selected,
  preview,
  onSelect,
  onPreview,
}: {
  data: Row[];
  selected: number;
  preview: number | null;
  onSelect: (v: number) => void;
  onPreview: (v: number | null) => void;
}) {
  const { ref, w, h } = useNightSize(),
    L = w < 500 ? 91 : 110,
    R = w < 500 ? 48 : 60,
    T = 26,
    B = 37,
    inner = h - T - B,
    step = inner / 7,
    bar = Math.min(40, step * 0.65),
    x = scaleLinear()
      .domain([
        0,
        Math.max(
          1,
          ...data
            .map((r) => num(r, "movements_per_hour"))
            .filter(Number.isFinite),
        ) * 1.14,
      ])
      .nice()
      .range([L, w - R]),
    active = preview ?? selected;
  function key(e: React.KeyboardEvent, dow: number) {
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "Enter",
        " ",
      ].includes(e.key)
    ) {
      e.preventDefault();
      const next =
        e.key === "Home"
          ? 1
          : e.key === "End"
            ? 7
            : Math.max(
                1,
                Math.min(
                  7,
                  dow +
                    (["ArrowRight", "ArrowDown"].includes(e.key)
                      ? 1
                      : ["ArrowLeft", "ArrowUp"].includes(e.key)
                        ? -1
                        : 0),
                ),
              );
      flushSync(() => onSelect(next));
      ref.current
        ?.querySelector<SVGGElement>(`[data-night="${next}"]`)
        ?.focus();
    }
  }
  return (
    <div ref={ref} className="night-chart night-bars">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${w} ${h}`}
        role="group"
        aria-label="Mean pedestrian movements per observed night hour by evening weekday"
        onPointerLeave={() => onPreview(null)}
      >
        <text x={L} y="12" className="night-axis-title">
          Mean movements / hour
        </text>
        {x.ticks(w < 500 ? 3 : 5).map((v) => (
          <g className="night-axis" key={v}>
            <line x1={x(v)} x2={x(v)} y1={T - 3} y2={h - B} />
            <text x={x(v)} y={h - B + 20} textAnchor="middle">
              {fmt(v, 0)}
            </text>
          </g>
        ))}
        {data.map((r) => {
          const dow = num(r, "night_dow"),
            value = num(r, "movements_per_hour"),
            y = T + (dow - 1) * step + step / 2,
            color = [5, 6].includes(dow) ? "#BBA5FF" : "#8293AD";
          return (
            <g
              key={dow}
              tabIndex={selected === dow ? 0 : -1}
              role="button"
              aria-pressed={selected === dow}
              aria-label={`${NIGHT_DAYS[dow - 1]} night, ${fmt(value, 2)} mean movements per hour`}
              data-night={dow}
              data-rate={r.movements_per_hour}
              data-active={active === dow}
              onPointerEnter={() => onPreview(dow)}
              onFocus={() => onSelect(dow)}
              onClick={() => onSelect(dow)}
              onKeyDown={(e) => key(e, dow)}
            >
              <title>
                {NIGHT_DAYS[dow - 1]} evening · {fmt(value, 2)} mean
                movements/hour
              </title>
              <rect
                x="0"
                y={y - step / 2}
                width={w}
                height={step}
                fill="transparent"
              />
              <text
                x={L - 12}
                y={y + 4}
                textAnchor="end"
                fill={color}
                className="night-day-label"
              >
                {NIGHT_DAYS[dow - 1]}
              </text>
              <rect
                x={L}
                y={y - bar / 2}
                width={Math.max(0, x(value) - L)}
                height={bar}
                fill={color}
                opacity={active === dow ? 1 : 0.77}
                stroke={active === dow ? "var(--text)" : "none"}
                strokeWidth="1.5"
              />
              <text x={x(value) + 8} y={y + 4} className="night-value">
                {fmt(value, 1)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
export function NightShareChart({
  data,
  all,
  year,
  preview,
  onYear,
  onPreview,
}: {
  data: Row[];
  all: Row[];
  year: number;
  preview: number | null;
  onYear: (v: number) => void;
  onPreview: (v: number | null) => void;
}) {
  const { ref, w, h } = useNightSize(),
    L = w < 500 ? 41 : 53,
    R = w < 500 ? 24 : 32,
    T = 27,
    B = 58,
    x = scaleLinear()
      .domain([2021, 2026])
      .range([L, w - R]),
    y = scaleLinear()
      .domain([
        0,
        Math.max(
          1,
          ...all.map((r) => num(r, "percent")).filter(Number.isFinite),
        ) * 1.12,
      ])
      .nice()
      .range([h - B, T]),
    active = preview ?? year,
    draw = line<Row>()
      .defined((r) => r.percent !== null && Number.isFinite(num(r, "percent")))
      .x((r) => x(num(r, "year")))
      .y((r) => y(num(r, "percent")));
  function choose(v: number) {
    onPreview(null);
    onYear(v);
  }
  function key(e: React.KeyboardEvent) {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      choose(
        e.key === "Home"
          ? 2021
          : e.key === "End"
            ? 2026
            : Math.max(
                2021,
                Math.min(2026, year + (e.key === "ArrowRight" ? 1 : -1)),
              ),
      );
    }
  }
  function pointer(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.max(
      2021,
      Math.min(
        2026,
        Math.round(x.invert(((e.clientX - r.left) / r.width) * w)),
      ),
    );
  }
  return (
    <>
      <div className="night-era-key">
        <span>2021–22 · Legacy / transition</span>
        <span>2023–26 · Modern reporting</span>
      </div>
      <div ref={ref} className="night-chart night-share-chart">
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          tabIndex={0}
          role="slider"
          aria-label="Explore nighttime share by year"
          aria-valuemin={2021}
          aria-valuemax={2026}
          aria-valuenow={year}
          aria-valuetext={`${year}${year === 2026 ? " partial" : ""}: ${data
            .filter((r) => r.year === year)
            .map(
              (r) =>
                `${NIGHT_WINDOWS.find((d) => d.id === r.definition)?.label}, ${fmt(r.percent, 2)} percent`,
            )
            .join("; ")}`}
          onKeyDown={key}
          onPointerMove={(e) => {
            if (e.pointerType !== "touch") onPreview(pointer(e));
          }}
          onPointerLeave={() => onPreview(null)}
          onClick={(e) => choose(pointer(e))}
        >
          <rect
            x={L}
            y={T}
            width={x(2022.5) - L}
            height={h - B - T}
            fill="#8293AD"
            opacity=".06"
          />
          <line
            x1={x(2022.5)}
            x2={x(2022.5)}
            y1={T}
            y2={h - B}
            stroke="#8293AD"
            strokeDasharray="4 5"
            opacity=".5"
          />
          <text x={L} y="13" className="night-axis-title">
            Nighttime share / %
          </text>
          {y.ticks(4).map((v) => (
            <g key={v} className="night-axis">
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 9} y={y(v) + 4} textAnchor="end">
                {fmt(v, 0)}%
              </text>
            </g>
          ))}
          <line
            x1={x(active)}
            x2={x(active)}
            y1={T}
            y2={h - B}
            stroke="var(--amber)"
            opacity=".5"
            strokeDasharray="3 4"
          />
          {NIGHT_WINDOWS.filter((d) =>
            data.some((r) => r.definition === d.id),
          ).map((d) => {
            const series = data
              .filter((r) => r.definition === d.id)
              .sort((a, b) => num(a, "year") - num(b, "year"));
            return (
              <g key={d.id} data-share-series={d.id}>
                {[
                  series.filter((r) => num(r, "year") <= 2022),
                  series.filter((r) => num(r, "year") >= 2023),
                ].map((s, i) => (
                  <path
                    key={i}
                    data-period={i ? "modern" : "legacy-transition"}
                    d={draw(s) ?? ""}
                    fill="none"
                    stroke={d.color}
                    strokeWidth="2.4"
                    strokeDasharray={i ? undefined : "5 4"}
                  />
                ))}
                {series
                  .filter((r) => r.percent !== null)
                  .map((r) => (
                    <circle
                      key={num(r, "year")}
                      data-definition={d.id}
                      data-year={r.year}
                      data-percent={r.percent}
                      data-active={r.year === active}
                      cx={x(num(r, "year"))}
                      cy={y(num(r, "percent"))}
                      r={r.year === active ? 5.5 : 3.6}
                      fill={d.color}
                      stroke={r.year === active ? "var(--text)" : "var(--bg)"}
                      strokeWidth="1.5"
                    >
                      <title>
                        {String(r.year)}
                        {r.year === 2026 ? " (partial)" : ""} · {d.label}:{" "}
                        {fmt(r.percent, 2)}%
                      </title>
                    </circle>
                  ))}
              </g>
            );
          })}
          {[2021, 2022, 2023, 2024, 2025, 2026].map((v) => (
            <g key={v} className="night-axis">
              <text x={x(v)} y={h - B + 22} textAnchor="middle">
                {String(v)}
              </text>
              {v === 2026 && (
                <text
                  x={x(v)}
                  y={h - B + 38}
                  textAnchor="middle"
                  className="night-partial-label"
                >
                  partial
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className="night-share-legend">
        {NIGHT_WINDOWS.filter((d) =>
          data.some((r) => r.definition === d.id),
        ).map((d) => (
          <span key={d.id}>
            <i style={{ background: d.color }} />
            {d.label}
          </span>
        ))}
      </div>
      <p className="night-chart-note">
        Select a year to explore · A share describes timing, not absolute
        movement volume.
      </p>
    </>
  );
}
