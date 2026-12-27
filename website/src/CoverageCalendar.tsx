import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fmt, type Row } from "./data";
import { coverageLabel, COVERAGE_STATUSES } from "./methods-data";
import { humanDate } from "./anomaly-data";
export default function CoverageCalendar({
  records,
  selected,
  preview,
  onSelect,
  onPreview,
  eligibleOnly,
}: {
  records: Row[];
  selected: string;
  preview: string | null;
  onSelect: (d: string) => void;
  onPreview: (d: string | null) => void;
  eligibleOnly: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    [w, setW] = useState(800);
  useEffect(() => {
    const o = new ResizeObserver(([e]) =>
      setW(Math.max(240, e.contentRect.width)),
    );
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const year = Number(selected.slice(0, 4)),
    month = Number(selected.slice(5, 7)),
    offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
  const lookup = new Map(records.map((r) => [String(r.date), r]));
  const visible = records.filter(
      (r) => !eligibleOnly || r.eligible_primary === true,
    ),
    dates = visible.map((r) => String(r.date));
  const active = preview ?? selected,
    chosen = lookup.get(active),
    L = 35,
    T = 27,
    H = 184,
    cellW = (w - L - 6) / 53,
    cellH = 21;
  const monthRows = visible.filter(
    (r) => Number(String(r.date).slice(5, 7)) === month,
  );
  const monthOffset =
    (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  function key(e: KeyboardEvent, d: string, annual: boolean) {
    const i = dates.indexOf(d);
    let next = i;
    if (e.key === "ArrowLeft") next = i - 1;
    else if (e.key === "ArrowRight") next = i + 1;
    else if (e.key === "ArrowUp") next = i - 7;
    else if (e.key === "ArrowDown") next = i + 7;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = dates.length - 1;
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(d);
      return;
    } else return;
    e.preventDefault();
    const date = dates[Math.max(0, Math.min(dates.length - 1, next))];
    if (!date) return;
    onSelect(date);
    requestAnimationFrame(() =>
      document
        .querySelector<SVGElement | HTMLButtonElement>(
          `#V14 [data-${annual ? "coverage" : "coverage-month"}-date="${date}"]`,
        )
        ?.focus(),
    );
  }
  const fill = (r: Row) =>
    COVERAGE_STATUSES[String(r.status)]?.color ?? "#252D3E";
  return (
    <>
      <div
        className="coverage-legend"
        aria-label="Observation coverage categories"
      >
        {Object.entries(COVERAGE_STATUSES).map(([id, s]) => (
          <span key={id}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
      <div ref={ref} className="coverage-annual-wrap">
        <svg
          className="coverage-annual"
          width="100%"
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="group"
          aria-label="Annual observation coverage; rows Monday to Sunday, columns advance by week"
          onPointerLeave={() => onPreview(null)}
        >
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
            <text key={d} x={L - 6} y={T + i * cellH + 13} textAnchor="end">
              {d}
            </text>
          ))}
          {records.map((r) => {
            const d = String(r.date),
              index = Math.round(
                (Date.parse(d + "T00:00:00Z") - Date.UTC(year, 0, 1)) /
                  86400000,
              ),
              col = Math.floor((index + offset) / 7),
              row = (index + offset) % 7,
              shown = !eligibleOnly || r.eligible_primary === true;
            return (
              <g key={d}>
                {d.endsWith("-01") && (
                  <text x={L + col * cellW} y="15">
                    {new Date(d + "T12:00:00Z").toLocaleString("en-AU", {
                      month: "short",
                      timeZone: "UTC",
                    })}
                  </text>
                )}
                {shown && (
                  <rect
                    role="button"
                    tabIndex={d === selected ? 0 : -1}
                    data-coverage-date={d}
                    data-status={r.status}
                    data-completeness={r.completeness_ratio}
                    data-hours={r.observed_hour_labels}
                    aria-label={`${humanDate(d, true)}: ${coverageLabel(r)}`}
                    aria-pressed={d === selected}
                    x={L + col * cellW}
                    y={T + row * cellH}
                    width={Math.max(2, cellW - 2)}
                    height={cellH - 2}
                    fill={fill(r)}
                    stroke={
                      d === selected
                        ? "#F5B85A"
                        : d === preview
                          ? "#F4F5FA"
                          : "none"
                    }
                    strokeWidth={d === selected ? 2.5 : 1.5}
                    onPointerEnter={() => onPreview(d)}
                    onClick={() => onSelect(d)}
                    onKeyDown={(e) => key(e, d, true)}
                  >
                    <title>
                      {humanDate(d, true)} · {coverageLabel(r)}
                    </title>
                  </rect>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="coverage-lower">
        <div className="coverage-month">
          <label>
            Explore a month
            <select
              aria-label="Inspect calendar month"
              value={month}
              onChange={(e) => {
                const prefix = `${year}-${e.target.value.padStart(2, "0")}`;
                onSelect(
                  String(
                    records.find(
                      (r) =>
                        String(r.date).startsWith(prefix) &&
                        (!eligibleOnly || r.eligible_primary),
                    )?.date ?? `${prefix}-01`,
                  ),
                );
              }}
            >
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {new Date(Date.UTC(year, i, 1)).toLocaleString("en-AU", {
                    month: "long",
                    timeZone: "UTC",
                  })}
                </option>
              ))}
            </select>
          </label>
          <div className="coverage-weekdays" aria-hidden="true">
            {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
              <span key={i}>{d}</span>
            ))}
          </div>
          <div
            className="coverage-month-grid"
            role="group"
            aria-label="Month coverage inspector; columns Monday to Sunday"
            onPointerLeave={() => onPreview(null)}
          >
            {monthRows.map((r) => {
              const d = String(r.date),
                day = Number(d.slice(8, 10));
              return (
                <button
                  key={d}
                  data-coverage-month-date={d}
                  aria-label={`${humanDate(d, true)}: ${coverageLabel(r)}`}
                  aria-pressed={d === selected}
                  data-preview={d === preview}
                  style={{
                    gridColumn: ((day - 1 + monthOffset) % 7) + 1,
                    gridRow: Math.floor((day - 1 + monthOffset) / 7) + 1,
                    borderBottomColor: fill(r),
                  }}
                  onPointerEnter={() => onPreview(d)}
                  onClick={() => onSelect(d)}
                  onKeyDown={(e) => key(e, d, false)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
        <div className="coverage-date" aria-live="polite">
          <span className="eyebrow">
            {preview ? "PREVIEW · CLICK TO HOLD" : "SELECTED DATE"}
          </span>
          <h4>{humanDate(active, true)}</h4>
          <strong style={{ color: chosen ? fill(chosen) : undefined }}>
            {chosen?.completeness_ratio === null || !chosen
              ? "Unavailable"
              : `${fmt(Number(chosen.completeness_ratio) * 100, 2)}%`}
          </strong>
          <span>observation completeness</span>
          <p>
            {chosen?.observed_hour_labels === null || !chosen
              ? "Observed hour count unavailable"
              : `${fmt(chosen.observed_hour_labels, 0)} observed hour labels`}
          </p>
          <p>
            {chosen
              ? COVERAGE_STATUSES[String(chosen.status)]?.label
              : "No matched-calendar record"}{" "}
            · {chosen?.eligible_primary ? "eligible" : "excluded / unavailable"}
          </p>
          {eligibleOnly && chosen?.eligible_primary === false && (
            <p>Held date is excluded by the current display filter.</p>
          )}
          <small>
            Coverage describes what was recorded—not how busy the street was.
          </small>
        </div>
      </div>
      <p className="coverage-instruction">
        Gold outline: selected date. White outline: hover preview. Click or
        Enter holds a date; arrows move through displayed dates, Home/End jump
        to the first/last. Jan 1–Dec 23; February 29 is omitted.
      </p>
    </>
  );
}
