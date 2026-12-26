import { scaleLinear } from "d3-scale";
import { useId } from "react";
import { flushSync } from "react-dom";
import { histogramExtent } from "./rhythms-zoom";
import { fmt, num, type Row } from "./data";
import { useRhythmSize } from "./RhythmProfile";
import type { CompareLocation } from "./rhythms-data";
export type BinSelection = { id: number; bin: number };
function Facet({
  location,
  bins,
  summary,
  maxY,
  domain,
  field,
  selected,
  preview,
  onPreview,
  onSelect,
  onKey,
  name,
}: {
  location: CompareLocation;
  bins: Row[];
  summary?: Row;
  maxY: number;
  domain: [number, number];
  field: string;
  selected: BinSelection;
  preview: BinSelection | null;
  onPreview: (s: BinSelection | null) => void;
  onSelect: (s: BinSelection) => void;
  onKey: (e: React.KeyboardEvent, s: BinSelection) => void;
  name: (id: number) => string;
}) {
  const clipId = useId().replace(/:/g, "");
  const { ref, w, h } = useRhythmSize(),
    L = 44,
    R = 14,
    T = 9,
    B = 8,
    x = scaleLinear()
      .domain(domain)
      .range([L, w - R]),
    y = scaleLinear()
      .domain([0, maxY])
      .range([h - B, T]),
    n = num(bins[0] ?? {}, "eligible_days"),
    focus = preview ?? selected;
  return (
    <section
      className="rhythm-hist-facet"
      aria-label={`${name(location.id)} observed daily variability`}
    >
      <div className="rhythm-facet-title">
        <strong style={{ color: location.color }}>{name(location.id)}</strong>
        <span>
          {summary ? (
            <>
              Median <b>{fmt(summary.median, 2)}×</b> · Typical spread (IQR){" "}
              <b>{fmt(summary.iqr, 2)}×</b>
            </>
          ) : (
            "Exact summaries unavailable"
          )}
        </span>
      </div>
      <div className="rhythm-facet-meta">
        <span>
          {n} observed {n === 1 ? "day" : "days"}
        </span>
        {summary && (
          <span>
            Middle 50%: {fmt(summary.q1, 2)}–{fmt(summary.q3, 2)}×
          </span>
        )}
      </div>
      <div className="rhythm-hist-canvas" ref={ref}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          data-x-min={domain[0]}
          data-x-max={domain[1]}
          aria-label={`${name(location.id)} histogram; all observed days retained. Arrow keys explore.`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect
                x={L}
                y={T - 2}
                width={w - R - L}
                height={Math.max(0, h - B - T + 4)}
              />
            </clipPath>
          </defs>
          {summary && (
            <rect
              x={x(num(summary, "q1"))}
              y={T}
              width={x(num(summary, "q3")) - x(num(summary, "q1"))}
              height={h - B - T}
              fill={location.color}
              opacity=".09"
            />
          )}
          {y.ticks(3).map((v) => (
            <g className="rhythm-axis" key={v}>
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end">
                {fmt(v, 0)}
                {field === "percent" ? "%" : ""}
              </text>
            </g>
          ))}
          <g clipPath={`url(#${clipId})`}>
            {bins.map((r) => {
              const bin = num(r, "bin_index"),
                active = focus.id === location.id && focus.bin === bin,
                held = selected.id === location.id && selected.bin === bin,
                v = num(r, field),
                s = { id: location.id, bin };
              return (
                <g
                  key={bin}
                  role="button"
                  tabIndex={selected.bin === bin ? 0 : -1}
                  data-hist-location={location.id}
                  data-bin={bin}
                  data-days={r.days}
                  data-percent={r.percent}
                  data-bin-start={r.bin_start}
                  data-bin-end={r.bin_end}
                  aria-pressed={held}
                  data-active-bin={active}
                  aria-label={`${name(location.id)}, ${fmt(r.bin_start, 3)} to ${fmt(r.bin_end, 3)} times annual mean, ${r.days} observed days, ${fmt(r.percent, 2)} percent`}
                  onPointerEnter={() => onPreview(s)}
                  onPointerLeave={() => onPreview(null)}
                  onFocus={() => onSelect(s)}
                  onClick={() => onSelect(s)}
                  onKeyDown={(e) => onKey(e, s)}
                >
                  <title>
                    {fmt(r.bin_start, 3)}–{fmt(r.bin_end, 3)}× annual mean ·{" "}
                    {r.days} of {n} observed days ({fmt(r.percent, 2)}%)
                  </title>
                  <rect
                    x={x(num(r, "bin_start"))}
                    y={T}
                    width={Math.max(
                      0,
                      x(num(r, "bin_end")) - x(num(r, "bin_start")),
                    )}
                    height={h - B - T}
                    fill="transparent"
                    className="rhythm-bin-hit"
                  />
                  <rect
                    x={x(num(r, "bin_start")) + 0.5}
                    y={y(v)}
                    width={Math.max(
                      0,
                      x(num(r, "bin_end")) - x(num(r, "bin_start")) - 1,
                    )}
                    height={Math.max(0, y(0) - y(v))}
                    fill={location.color}
                    opacity={active ? 1 : 0.64}
                    stroke={active ? "var(--text)" : "none"}
                    strokeWidth={active ? 1.5 : 0}
                    pointerEvents="none"
                  />
                </g>
              );
            })}
          </g>
          <line
            data-annual-reference={location.id}
            x1={x(1)}
            x2={x(1)}
            y1={T}
            y2={h - B}
            stroke="var(--text)"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            pointerEvents="none"
          />
          {summary && (
            <line
              x1={x(num(summary, "median"))}
              x2={x(num(summary, "median"))}
              y1={T}
              y2={h - B}
              stroke={location.color}
              strokeWidth="1.5"
              opacity=".75"
              pointerEvents="none"
            />
          )}
        </svg>
      </div>
    </section>
  );
}
export default function RhythmDistribution({
  locations,
  bins,
  stats,
  frequency,
  zoom,
  onZoom,
  selected,
  preview,
  onSelect,
  name,
  onInspect,
}: {
  locations: CompareLocation[];
  bins: Row[];
  stats: Row[];
  frequency: string;
  zoom: boolean;
  onZoom: () => void;
  selected: BinSelection;
  preview: BinSelection | null;
  onSelect: (s: BinSelection) => void;
  name: (id: number) => string;
  onInspect: (s: BinSelection | null) => void;
}) {
  const domain = histogramExtent(bins, zoom, selected.bin, stats);
  const field = frequency === "percent" ? "percent" : "days",
    max = scaleLinear()
      .domain([0, Math.max(0, ...bins.map((r) => num(r, field))) * 1.1 || 1])
      .nice()
      .domain()[1];
  function key(e: React.KeyboardEvent, s: BinSelection) {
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
      const index = locations.findIndex((l) => l.id === s.id),
        next = {
          id:
            e.key === "ArrowUp"
              ? locations[Math.max(0, index - 1)].id
              : e.key === "ArrowDown"
                ? locations[Math.min(locations.length - 1, index + 1)].id
                : s.id,
          bin:
            e.key === "Home"
              ? 0
              : e.key === "End"
                ? 39
                : Math.max(
                    0,
                    Math.min(
                      39,
                      s.bin +
                        (e.key === "ArrowLeft"
                          ? -1
                          : e.key === "ArrowRight"
                            ? 1
                            : 0),
                    ),
                  ),
        };
      // Commit the shared display range before focusing a potentially hidden tail.
      // Immediate focus also keeps successive arrow keys on the intended bin.
      flushSync(() => {
        onInspect(null);
        onSelect(next);
      });
      document
        .querySelector<SVGGElement>(
          `#V07 [data-hist-location="${next.id}"][data-bin="${next.bin}"]`,
        )
        ?.focus();
    }
  }
  function hover(s: BinSelection | null) {
    onInspect(s);
  }
  const { ref, w } = useRhythmSize(),
    x = scaleLinear()
      .domain(domain)
      .range([44, w - 14]);
  return (
    <>
      <div className="rhythm-distribution-key">
        <div className="rhythm-distribution-heading">
          <strong>
            {frequency === "percent"
              ? "Percentage of observed days"
              : "Number of observed days"}
          </strong>
          <button
            className="rhythm-zoom-toggle"
            aria-pressed={zoom}
            onClick={onZoom}
            title="Use one shared range that includes all occupied bins, the annual mean, median/IQR and held interval. Only empty tails are outside the view. Reset restores full range."
          >
            Zoom to data
          </button>
        </div>
        <span>
          {stats.length
            ? "Dashed line: 1× annual mean · Tinted band: middle 50% · Solid line: median"
            : "Dashed line: 1× annual mean · Exact median and middle-half summaries unavailable"}
        </span>
      </div>
      <div
        className="rhythm-hist-panels"
        data-frequency-max={max}
        data-range-min={domain[0]}
        data-range-max={domain[1]}
        data-zoomed={zoom}
      >
        {locations.map((l) => (
          <Facet
            key={l.id}
            location={l}
            bins={bins.filter((r) => r.sensor_id === l.id)}
            summary={stats.find((r) => r.sensor_id === l.id)}
            maxY={max}
            domain={domain}
            field={field}
            selected={selected}
            preview={preview}
            onPreview={hover}
            onSelect={(s) => {
              onSelect(s);
              hover(null);
            }}
            onKey={key}
            name={name}
          />
        ))}
      </div>
      <div className="rhythm-hist-xaxis" ref={ref}>
        <svg
          viewBox={`0 0 ${w} 48`}
          width="100%"
          height="48"
          aria-label={`Daily rate relative to location annual mean, zero to ${fmt(domain[1], 3)} times`}
        >
          <text
            x={x(1)}
            y="12"
            textAnchor="middle"
            className="rhythm-reference-label"
          >
            Annual mean
          </text>
          {(zoom
            ? x.ticks(w > 500 ? 6 : 4)
            : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.4].filter(
                (_, i) => w > 500 || i % 2 === 0 || i === 7,
              )
          ).map((v) => (
            <text
              key={v}
              x={x(v)}
              y="28"
              textAnchor="middle"
              className="rhythm-axis-label"
            >
              {v}×
            </text>
          ))}
          <text
            x={w - 14}
            y="46"
            textAnchor="end"
            className="rhythm-axis-title"
          >
            A day’s movement rate ÷ this location’s annual mean
          </text>
        </svg>
      </div>
      <p className="rhythm-chart-note">
        {zoom
          ? `Shared range: 0–${fmt(domain[1], 3)}×. All observed days shown; only empty tails are outside the view.`
          : "Full comparable range: 0–3.4×. Observed spread, not a forecast."}
      </p>
    </>
  );
}
