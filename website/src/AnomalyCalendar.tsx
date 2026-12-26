import { useEffect, useRef, useState, useId } from "react";
import { flushSync } from "react-dom";
import { fmt, num, type Row } from "./data";
import {
  humanDate,
  residualColor,
  moveDate,
  residualSignColor,
} from "./anomaly-data";
export function AnomalyLegend({ extent }: { extent: number }) {
  return (
    <div className="anomaly-color-legend">
      <div>
        <span>
          Median residual score · fixed across years and screen settings
        </span>
        <span className="anomaly-unsupported-key">
          <i />
          Unsupported, not zero activity
        </span>
      </div>
      <div
        className="anomaly-gradient"
        style={{
          background: "linear-gradient(90deg,#6EAAFF,#2A3040 50%,#F5B85A)",
        }}
      />
      <div className="anomaly-legend-values">
        {[-extent, -extent / 2, 0, extent / 2, extent].map((v) => (
          <span key={v}>
            {v > 0 ? "+" : ""}
            {fmt(v, 1)}
          </span>
        ))}
      </div>
      <div className="anomaly-legend-ends">
        <span>Below local reference</span>
        <span>Near reference ≠ zero activity</span>
        <span>Above local reference</span>
      </div>
      <span className="anomaly-color-limit">
        Calendar colors saturate beyond −{extent} / +{extent}; numerical scores
        are not capped. Individual location scores can exceed this range.
      </span>
    </div>
  );
}
export default function AnomalyCalendar({
  summary,
  selected,
  preview,
  onSelect,
  onPreview,
  extent,
  onInspect,
  name,
  byDate,
  threshold,
  direction,
}: {
  summary: Row[];
  selected: string;
  preview: string | null;
  onSelect: (date: string) => void;
  onPreview: (date: string | null) => void;
  extent: number;
  onInspect: (id: number, date: string) => void;
  name: (n: number) => string;
  byDate: Map<string, Row[]>;
  threshold: number;
  direction: string;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [w, setW] = useState(818),
    pattern = useId().replace(/:/g, ""),
    dates = summary.map((r) => String(r.observation_date)),
    lookup = new Map(summary.map((r) => [String(r.observation_date), r])),
    year = Number(selected.slice(0, 4)),
    offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7,
    month = Number(selected.slice(5, 7)),
    monthOffset = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7,
    monthDates = dates.filter((d) => Number(d.slice(5, 7)) === month),
    active = preview ?? selected,
    cellW = (w - 40) / 53,
    cellH = 19,
    L = 31,
    T = 27,
    H = 170;
  useEffect(() => {
    const o = new ResizeObserver((es) => {
      if (es[0].contentRect.width > 0) setW(es[0].contentRect.width);
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  function label(date: string) {
    const r = lookup.get(date)!;
    return `${humanDate(date, true)}: ${r.median_z === null ? "network score unsupported" : `median residual ${fmt(r.median_z, 2)}`}; ${r.scored_count === null ? "no supported location scores" : `${r.candidates} of ${r.scored_count} locations flagged, ${direction === "negative" ? "below" : "above"} reference at score ${direction === "negative" ? "< −" : "> "}${threshold}`}`;
  }
  function key(e: React.KeyboardEvent, date: string, annual: boolean) {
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
      const next = moveDate(dates, date, e.key);
      flushSync(() => onSelect(next));
      document
        .querySelector<HTMLElement | SVGElement>(
          annual
            ? `#V13 [data-calendar-date="${next}"]`
            : `#V13 [data-month-date="${next}"]`,
        )
        ?.focus();
    }
  }
  const leads = (byDate.get(selected) ?? [])
    .filter((r) =>
      direction === "negative"
        ? num(r, "robust_z") < -threshold
        : num(r, "robust_z") > threshold,
    )
    .sort((a, b) => Math.abs(num(b, "robust_z")) - Math.abs(num(a, "robust_z")))
    .slice(0, 3);
  return (
    <>
      <div ref={ref} className="anomaly-annual-wrap">
        <svg
          className="anomaly-annual-calendar"
          width="100%"
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="group"
          aria-label="Annual median residual calendar: rows Monday to Sunday, weeks left to right"
          onPointerLeave={() => onPreview(null)}
        >
          <defs>
            <pattern
              id={pattern}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <rect width="5" height="5" fill="#1A2231" />
              <path d="M0 5L5 0" stroke="#8993A8" strokeWidth="1" />
            </pattern>
          </defs>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
            <text
              key={d}
              x={L - 6}
              y={T + i * cellH + 12}
              textAnchor="end"
              className="anomaly-weekday-label"
            >
              {d}
            </text>
          ))}
          {summary.map((r) => {
            const date = String(r.observation_date),
              i = Math.round(
                (Date.parse(date + "T00:00:00Z") - Date.UTC(year, 0, 1)) /
                  86400000,
              ),
              col = Math.floor((i + offset) / 7),
              row = (i + offset) % 7,
              z = r.median_z === null ? null : num(r, "median_z");
            return (
              <g key={date}>
                {date.endsWith("-01") && (
                  <text
                    x={L + col * cellW}
                    y="14"
                    className="anomaly-month-label"
                  >
                    {new Date(date + "T12:00:00Z").toLocaleString("en-AU", {
                      month: "short",
                      timeZone: "UTC",
                    })}
                  </text>
                )}
                <rect
                  role="button"
                  tabIndex={date === selected ? 0 : -1}
                  data-calendar-date={date}
                  data-median={z}
                  data-candidates={r.candidates}
                  data-scored={r.scored_count}
                  x={L + col * cellW}
                  y={T + row * cellH}
                  width={Math.max(2, cellW - 2)}
                  height={cellH - 2}
                  fill={
                    z === null ? `url(#${pattern})` : residualColor(z, extent)
                  }
                  stroke={date === active ? "#F4F5FA" : "none"}
                  strokeWidth={date === selected ? 2 : 1}
                  aria-pressed={date === selected}
                  aria-label={label(date)}
                  onPointerEnter={() => onPreview(date)}
                  onFocus={() => onSelect(date)}
                  onClick={() => onSelect(date)}
                  onKeyDown={(e) => key(e, date, true)}
                >
                  <title>{label(date)}</title>
                </rect>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="anomaly-calendar-lower">
        <div className="anomaly-month-inspector">
          <label>
            Explore a month
            <select
              aria-label="Explore anomaly month"
              value={month}
              onChange={(e) => {
                const target = dates.find(
                  (d) => Number(d.slice(5, 7)) === +e.target.value,
                );
                if (target) onSelect(target);
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option value={i + 1} key={i}>
                  {new Date(Date.UTC(year, i, 1)).toLocaleString("en-AU", {
                    month: "long",
                    timeZone: "UTC",
                  })}
                </option>
              ))}
            </select>
          </label>
          <div className="anomaly-month-weekdays" aria-hidden="true">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div
            className="anomaly-month-grid calendar"
            role="group"
            aria-label="Selected month, Monday to Sunday"
          >
            {monthDates.map((date) => {
              const r = lookup.get(date)!,
                day = Number(date.slice(8)),
                z = r.median_z === null ? null : num(r, "median_z");
              return (
                <button
                  key={date}
                  tabIndex={date === selected ? 0 : -1}
                  data-month-date={date}
                  data-median={z}
                  className={z === null ? "unsupported" : ""}
                  style={{
                    gridColumn: ((day - 1 + monthOffset) % 7) + 1,
                    gridRow: Math.floor((day - 1 + monthOffset) / 7) + 1,
                    borderBottomColor: residualColor(z, extent),
                  }}
                  aria-label={label(date)}
                  aria-pressed={date === selected}
                  onPointerEnter={() => onPreview(date)}
                  onPointerLeave={() => onPreview(null)}
                  onFocus={() => onSelect(date)}
                  onClick={() => onSelect(date)}
                  onKeyDown={(e) => key(e, date, false)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
        <div className="anomaly-investigate">
          <span className="eyebrow">FOLLOW THE EVIDENCE</span>
          <h4>{humanDate(selected)}</h4>
          <p>
            {leads.length
              ? "Start with a flagged location. Compare its observed rate with its local reference."
              : "No locations cross this directional screen on the held date, or scores are unsupported. Inspect the available evidence."}
          </p>
          {leads.map((r) => (
            <button
              key={num(r, "sensor_id")}
              className="anomaly-evidence-location"
              data-evidence-location={r.sensor_id}
              aria-label={`Inspect ${name(num(r, "sensor_id"))} on ${humanDate(selected)}; residual score ${fmt(r.robust_z, 2)}`}
              onKeyDown={(e) => {
                if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
                  e.preventDefault();
                  const buttons = Array.from(
                      e.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>(
                        "[data-evidence-location]",
                      ),
                    ),
                    index = buttons.indexOf(e.currentTarget),
                    next =
                      e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? buttons.length - 1
                          : Math.max(
                              0,
                              Math.min(
                                buttons.length - 1,
                                index + (e.key === "ArrowDown" ? 1 : -1),
                              ),
                            );
                  buttons[next]?.focus();
                }
              }}
              onClick={() => onInspect(num(r, "sensor_id"), selected)}
            >
              <span>{name(num(r, "sensor_id"))}</span>
              <b style={{ color: residualSignColor(num(r, "robust_z")) }}>
                {fmt(r.robust_z, 2)}
              </b>
            </button>
          ))}
          <button
            className="anomaly-inspect-date"
            onClick={() => onInspect(0, selected)}
          >
            Investigate this date →
          </button>
          <small>Screening leads, not verified events.</small>
        </div>
      </div>
      <p className="anomaly-chart-note">
        Calendar colors show the saved network median residual, regardless of
        threshold. Hover previews; click holds. Arrow keys move dates; Home/End
        reach the first/last available date.
      </p>
    </>
  );
}
