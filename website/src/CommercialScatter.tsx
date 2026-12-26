import { scaleLinear } from "d3-scale";
import { flushSync } from "react-dom";
import { fmt, num, type Row } from "./data";
import { MEASURES } from "./commercial-data";
import { useCommercialSize } from "./commercial-chart";
export default function CommercialScatter({
  data,
  variable,
  scale,
  focus,
  preview,
  onFocus,
  onPreview,
  name,
}: {
  data: Row[];
  variable: string;
  scale: string;
  focus: number;
  preview: number | null;
  onFocus: (n: number) => void;
  onPreview: (n: number | null) => void;
  name: (n: number) => string;
}) {
  const { ref, w, h } = useCommercialSize(),
    measure = MEASURES.find((m) => m.id === variable)!,
    L = w < 500 ? 46 : 61,
    R = 27,
    T = 32,
    B = 65,
    transform = (v: number) => (scale === "raw" ? v : Math.log1p(v)),
    valid = data.filter(
      (r) =>
        r[variable] !== null &&
        Number.isFinite(num(r, variable)) &&
        Number.isFinite(num(r, "movements_per_hour")),
    ),
    x = scaleLinear()
      .domain([
        0,
        Math.max(1e-8, ...valid.map((r) => transform(num(r, variable)))),
      ])
      .nice()
      .range([L, w - R]),
    y = scaleLinear()
      .domain([
        0,
        Math.max(
          1,
          ...valid.map((r) => transform(num(r, "movements_per_hour"))),
        ),
      ])
      .nice()
      .range([h - B, T]),
    maxSeats = Math.max(1, ...data.map((r) => num(r, "seats"))),
    active = preview ?? focus,
    ordered = [...valid].sort((a, b) =>
      name(num(a, "sensor_id")).localeCompare(name(num(b, "sensor_id"))),
    ),
    tab = valid.some((r) => r.sensor_id === focus)
      ? focus
      : num(ordered[0] ?? {}, "sensor_id");
  function key(e: React.KeyboardEvent, id: number) {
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
      const i = ordered.findIndex((r) => r.sensor_id === id),
        next =
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? ordered.length - 1
              : Math.max(
                  0,
                  Math.min(
                    ordered.length - 1,
                    i +
                      (["ArrowRight", "ArrowDown"].includes(e.key)
                        ? 1
                        : ["ArrowLeft", "ArrowUp"].includes(e.key)
                          ? -1
                          : 0),
                  ),
                ),
        nextID = num(ordered[next], "sensor_id");
      flushSync(() => onFocus(nextID));
      ref.current
        ?.querySelector<SVGCircleElement>(`[data-site="${nextID}"]`)
        ?.focus();
    }
  }
  return (
    <>
      <div
        className="commercial-bubble-key"
        aria-label="Bubble area represents recorded seating capacity"
      >
        <span>Bubble area: recorded seats</span>
        {[0.25, 0.5, 1].map((f) => {
          const count = Math.round(maxSeats * f),
            r = 18 * Math.sqrt(count / maxSeats);
          return (
            <span key={f}>
              <svg width="42" height="40" aria-hidden="true">
                <circle
                  cx="21"
                  cy="20"
                  r={r}
                  fill="#6EAAFF"
                  fillOpacity=".5"
                  stroke="#A4ACBE"
                />
              </svg>
              {fmt(count, 0)}
            </span>
          );
        })}
        <small>Hollow ring = 0 seats (4px visibility marker)</small>
      </div>
      <div className="commercial-chart commercial-scatter" ref={ref}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          aria-label="Exploratory relationship between recorded inventory and pedestrian movement"
          onPointerLeave={() => onPreview(null)}
        >
          <text x={L} y="13" className="commercial-axis-title">
            {scale === "raw"
              ? "Mean movements / hour"
              : "ln(1 + movements/hour)"}
          </text>
          {y.ticks(4).map((v) => (
            <g key={v} className="commercial-axis">
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end">
                {fmt(v, scale === "raw" ? 0 : 1)}
              </text>
            </g>
          ))}
          {x.ticks(w < 500 ? 3 : 5).map((v) => (
            <g key={v} className="commercial-axis">
              <line x1={x(v)} x2={x(v)} y1={h - B} y2={h - B + 4} />
              <text x={x(v)} y={h - B + 20} textAnchor="middle">
                {scale === "raw" && measure.share
                  ? `${fmt(v * 100, 1)}%`
                  : fmt(v, scale === "raw" ? 0 : 2)}
              </text>
            </g>
          ))}
          {[...valid]
            .sort((a, b) =>
              a.sensor_id === active ? 1 : b.sensor_id === active ? -1 : 0,
            )
            .map((r) => {
              const id = num(r, "sensor_id"),
                seats = num(r, "seats");
              return (
                <circle
                  key={id}
                  role="button"
                  tabIndex={id === tab ? 0 : -1}
                  aria-pressed={id === focus}
                  data-site={id}
                  data-x-value={r[variable]}
                  data-y-value={r.movements_per_hour}
                  data-seats={seats}
                  cx={x(transform(num(r, variable)))}
                  cy={y(transform(num(r, "movements_per_hour")))}
                  r={seats === 0 ? 4 : 18 * Math.sqrt(seats / maxSeats)}
                  fill={
                    seats === 0
                      ? "transparent"
                      : id === active
                        ? "#F5B85A"
                        : "#6EAAFF"
                  }
                  fillOpacity={id === active ? 0.9 : 0.55}
                  stroke={id === active ? "#F5B85A" : "#A4ACBE"}
                  strokeWidth={id === focus ? 2 : 1}
                  aria-label={`${name(id)}: ${fmt(measure.share ? num(r, variable) * 100 : r[variable], 2)} ${measure.unit}; ${fmt(r.movements_per_hour, 2)} mean movements per hour; ${seats} recorded seats`}
                  onPointerEnter={() => onPreview(id)}
                  onClick={() => onFocus(id)}
                  onFocus={() => onFocus(id)}
                  onKeyDown={(e) => key(e, id)}
                >
                  <title>
                    {name(id)} · {fmt(r.movements_per_hour, 2)} movements/hour ·{" "}
                    {seats} seats
                  </title>
                </circle>
              );
            })}
          <text
            x={(L + w - R) / 2}
            y={h - 23}
            textAnchor="middle"
            className="commercial-axis-title"
          >
            {measure.label}
          </text>
          <text
            x={(L + w - R) / 2}
            y={h - 7}
            textAnchor="middle"
            className="commercial-axis-title"
          >
            {scale === "raw"
              ? measure.unit
              : `ln(1 + ${measure.share ? "proportion" : measure.unit})`}
          </text>
        </svg>
      </div>
      <p className="commercial-chart-note">
        2025 · Reference locations are provisional · Hover to preview; click to
        hold; arrow keys explore.
      </p>
    </>
  );
}
