import { scaleLinear } from "d3-scale";
import { flushSync } from "react-dom";
import { num, fmt, type Row } from "./data";
import { useCommercialSize } from "./commercial-chart";
export default function CommercialCapacity({
  data,
  unit,
  year,
  preview,
  onSelect,
  onPreview,
}: {
  data: Row[];
  unit: string;
  year: number;
  preview: number | null;
  onSelect: (n: number) => void;
  onPreview: (n: number | null) => void;
}) {
  const { ref, w, h } = useCommercialSize(),
    L = w < 500 ? 49 : 65,
    R = 20,
    T = 30,
    B = 41,
    active = preview ?? year,
    value = (r: Row, k: string) =>
      unit === "count"
        ? num(r, k)
        : num(r, "total_seats") > 0
          ? (num(r, k) / num(r, "total_seats")) * 100
          : null,
    max =
      unit === "count"
        ? Math.max(
            1,
            ...data.flatMap((r) => [num(r, "indoor"), num(r, "outdoor")]),
          ) * 1.1
        : 100,
    y = scaleLinear()
      .domain([0, max])
      .nice()
      .range([h - B, T]),
    step = (w - L - R) / 5,
    bw = Math.min(28, step * 0.27);
  function key(e: React.KeyboardEvent, v: number) {
    if (
      ["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "].includes(e.key)
    ) {
      e.preventDefault();
      const next =
        e.key === "Home"
          ? 2021
          : e.key === "End"
            ? 2025
            : Math.max(
                2021,
                Math.min(
                  2025,
                  v +
                    (e.key === "ArrowLeft"
                      ? -1
                      : e.key === "ArrowRight"
                        ? 1
                        : 0),
                ),
              );
      flushSync(() => onSelect(next));
      ref.current
        ?.querySelector<SVGGElement>(`[data-seat-year="${next}"]`)
        ?.focus();
    }
  }
  return (
    <>
      <div className="commercial-seat-legend">
        <span>
          <i style={{ background: "#6EAAFF" }} />
          Indoor
        </span>
        <span>
          <i style={{ background: "#F5B85A" }} />
          Outdoor
        </span>
        <span>
          {unit === "count"
            ? "Recorded seating capacity"
            : "Share of each year’s recorded total"}
        </span>
      </div>
      <div className="commercial-chart commercial-capacity" ref={ref}>
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          aria-label="Annual indoor and outdoor recorded seating capacity"
          onPointerLeave={() => onPreview(null)}
        >
          <text x={L} y="13" className="commercial-axis-title">
            {unit === "count"
              ? "Recorded seats"
              : "Share of total recorded seats / %"}
          </text>
          {y.ticks(4).map((v) => (
            <g key={v} className="commercial-axis">
              <line x1={L} x2={w - R} y1={y(v)} y2={y(v)} />
              <text x={L - 8} y={y(v) + 4} textAnchor="end">
                {fmt(v, 0)}
                {unit === "share" ? "%" : ""}
              </text>
            </g>
          ))}
          {data.map((r, i) => {
            const v = num(r, "census_year"),
              cx = L + (i + 0.5) * step;
            return (
              <g
                key={v}
                role="button"
                tabIndex={v === year ? 0 : -1}
                aria-pressed={v === year}
                data-seat-year={v}
                data-indoor={r.indoor}
                data-outdoor={r.outdoor}
                data-total={r.total_seats}
                aria-label={`${v}, ${r.indoor} indoor, ${r.outdoor} outdoor, ${r.total_seats} total recorded seats`}
                onPointerEnter={() => onPreview(v)}
                onClick={() => onSelect(v)}
                onFocus={() => onSelect(v)}
                onKeyDown={(e) => key(e, v)}
              >
                <rect
                  x={cx - step / 2 + 2}
                  y={T}
                  width={step - 4}
                  height={h - B - T}
                  fill={v === active ? "#192234" : "transparent"}
                />
                {["indoor", "outdoor"].map((k, j) => {
                  const val = value(r, k);
                  return val !== null ? (
                    <rect
                      key={k}
                      data-seat-kind={k}
                      data-value={val}
                      x={cx + (j === 0 ? -bw - 2 : 2)}
                      y={y(val)}
                      width={bw}
                      height={Math.max(0, y(0) - y(val))}
                      fill={j === 0 ? "#6EAAFF" : "#F5B85A"}
                      opacity={v === active ? 1 : 0.7}
                      stroke={v === active ? "var(--text)" : "none"}
                      strokeWidth="1"
                    >
                      <title>
                        {v} {k}: {fmt(val, 2)}
                        {unit === "count" ? " seats" : "%"}
                      </title>
                    </rect>
                  ) : null;
                })}
                <text
                  x={cx}
                  y={h - B + 24}
                  textAnchor="middle"
                  className="commercial-year-label"
                >
                  {String(v)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="commercial-chart-note">
        Hover to preview · Click to hold · Left/Right or Home/End explore years.
        Recorded capacity is not actual seating use.
      </p>
    </>
  );
}
