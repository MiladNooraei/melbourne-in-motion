import { ChartFrame } from "./ui";
import { useState } from "react";
import { useAsset, rows, num, str, fmt, type Row } from "./data";
import { Figure, Select, Loading, LocationSelect, useName } from "./ui";
/** Annual overview plus a large-target month inspector; both use identical values. */
export function Calendar({
  dates,
  selected,
  onSelect,
  value,
  label,
  status,
}: {
  dates: string[];
  selected: string;
  onSelect: (s: string) => void;
  value: (date: string) => number | null;
  label: (date: string) => string;
  status?: (date: string) => string;
}) {
  const year = Number(dates[0]?.slice(0, 4));
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
  const month = Number(selected.slice(5, 7)) || 1;
  const monthOffset =
    (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const monthDates = dates.filter((d) => Number(d.slice(5, 7)) === month);
  function fill(date: string) {
    const v = value(date);
    if (v === null) return "#252D3E";
    if (status)
      return (
        {
          complete: "#6EAAFF",
          incomplete: "#F5B85A",
          no_eligible_observations: "#354052",
          outside_observed_span: "#171D2A",
          dst_excluded: "#BBA5FF",
        }[status(date)] ?? "#354052"
      );
    return v < 0
      ? `rgba(110,170,255,${Math.min(1, 0.15 + Math.abs(v) / 6)})`
      : `rgba(245,184,90,${Math.min(1, 0.15 + v / 6)})`;
  }
  return (
    <div className="calendar-explorer">
      <svg
        className="annual-calendar"
        viewBox="0 0 750 140"
        role="img"
        aria-label="Annual calendar overview. Rows Monday to Sunday; columns advance by week. Use the large month inspector below to select a date."
      >
        <defs>
          <pattern
            id={`missing-${year}-${status ? "coverage" : "scores"}`}
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <path d="M0 5L5 0" stroke="#66758D" strokeWidth="1" />
          </pattern>
        </defs>
        {dates.map((date) => {
          const index = Math.round(
            (Date.parse(date + "T00:00:00Z") - Date.UTC(year, 0, 1)) / 86400000,
          );
          return (
            <g key={date}>
              <rect
                x={10 + Math.floor((index + offset) / 7) * 13.7}
                y={25 + ((index + offset) % 7) * 13}
                width="10.5"
                height="10"
                fill={
                  value(date) === null
                    ? `url(#missing-${year}-${status ? "coverage" : "scores"})`
                    : fill(date)
                }
                stroke={selected === date ? "#F5B85A" : "none"}
              >
                <title>{label(date)}</title>
              </rect>
              {date.endsWith("-01") && (
                <text x={10 + Math.floor((index + offset) / 7) * 13.7} y="12">
                  {new Date(date + "T12:00Z").toLocaleString("en-AU", {
                    month: "short",
                    timeZone: "UTC",
                  })}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="month-inspector">
        <Select
          label="Inspect calendar month"
          value={month}
          onChange={(v) => onSelect(`${year}-${v.padStart(2, "0")}-01`)}
          options={Array.from(
            { length: 12 },
            (_, i) =>
              [
                i + 1,
                new Date(Date.UTC(year, i, 1)).toLocaleString("en-AU", {
                  month: "long",
                  timeZone: "UTC",
                }),
              ] as [number, string],
          )}
        />
        <div className="month-weekdays" aria-hidden="true">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div
          className="calendar"
          role="group"
          aria-label="Month inspector; columns Monday to Sunday"
        >
          {monthDates.map((date) => {
            const day = Number(date.slice(8, 10));
            return (
              <button
                key={date}
                className={`day ${value(date) === null ? "missing" : ""} ${selected === date ? "chosen" : ""}`}
                style={{
                  gridColumn: ((day - 1 + monthOffset) % 7) + 1,
                  gridRow: Math.floor((day - 1 + monthOffset) / 7) + 1,
                  borderBottom: `4px solid ${fill(date)}`,
                }}
                onClick={() => onSelect(date)}
                aria-label={label(date)}
                aria-pressed={selected === date}
                title={label(date)}
              >
                {day}
                <span className="sr-only"> {label(date)}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="instruction">
        Annual overview: rows Monday → Sunday; columns advance by week. The
        month inspector uses the same colours beneath large date buttons.
        Stripes indicate unsupported scores, never zero activity. Dates beyond
        the source period or excluded from this comparison calendar are absent.
      </p>
    </div>
  );
}
export default function Anomalies() {
  const network = useAsset("anomaly-network");
  const [year, setYear] = useState(2026),
    [threshold, setThreshold] = useState(4),
    [direction, setDirection] = useState("negative"),
    [date, setDate] = useState("2026-10-25"),
    [sensor, setSensor] = useState(0),
    [panel, setPanel] = useState("calendar");
  const shard = useAsset(`anomalies-${year}`);
  const name = useName();
  if (!network.data || !shard.data)
    return (
      <Loading
        error={network.error || shard.error}
        retry={() => {
          network.retry();
          shard.retry();
        }}
      />
    );
  const dates = shard.data.parameters.dates as string[];
  const scores = rows(shard.data, "scores").map<Row>((r) => ({
    ...r,
    observation_date: dates[num(r, "date_index")],
  }));
  const calendar = rows(network.data, "calendar").filter((r) =>
    str(r, "observation_date").startsWith(String(year)),
  );
  const grouped = new Map<string, Row[]>();
  scores.forEach((r) => {
    const d = str(r, "observation_date");
    if (!grouped.has(d)) grouped.set(d, []);
    grouped.get(d)!.push(r);
  });
  const summary = calendar.map<Row>((r) => {
    const d = str(r, "observation_date"),
      day = grouped.get(d) ?? [];
    return {
      ...r,
      candidates: day.filter((s) =>
        direction === "negative"
          ? num(s, "robust_z") < -threshold
          : num(s, "robust_z") > threshold,
      ).length,
      threshold,
      direction,
    };
  });
  const inspect = scores
    .filter(
      (r) =>
        r.observation_date === date &&
        (!sensor || num(r, "sensor_id") === sensor),
    )
    .map<Row>((r) => ({
      ...r,
      location: name(num(r, "sensor_id")),
      candidate:
        direction === "negative"
          ? num(r, "robust_z") < -threshold
          : num(r, "robust_z") > threshold,
    }));
  const selectedDay = summary.find((r) => r.observation_date === date);
  const selectedValues = inspect.flatMap((r) => [
    num(r, "observed_hourly_rate"),
    num(r, "reference_median"),
  ]);
  const top = Math.max(...selectedValues, 1);
  return (
    <Figure
      id="V13"
      title="Observation is not explanation"
      takeaway="On 25 October 2026, 23 of 26 scored locations were unusually low. No event or weather cause has been established."
      data={summary}
      caption={`${year === 2026 ? "Partial 2026, through 23 Dec" : "2025"} · up to 26 monitored locations · retrospective log-scale robust residuals, not calibrated p-values · candidate threshold |score| > ${threshold}. Network median requires at least 10 scores.`}
      meta={network.data}

      controls={
        <>
          <div className="controls panel-switch" aria-label="Anomaly view">
            <button
              aria-pressed={panel === "calendar"}
              onClick={() => setPanel("calendar")}
            >
              Calendar
            </button>
            <button
              aria-pressed={panel === "inspector"}
              onClick={() => setPanel("inspector")}
            >
              Date inspector
            </button>
          </div>
          <div className="controls">
            <Select
              label="Scored year"
              value={year}
              onChange={(v) => {
                setYear(+v);
                setDate(`${v}-01-01`);
                setSensor(0);
              }}
              options={[2025, 2026]}
            />
            <Select
              label="Screening threshold"
              value={threshold}
              onChange={(v) => setThreshold(+v)}
              options={[4, 5]}
            />
            <Select
              label="Candidate direction"
              value={direction}
              onChange={setDirection}
              options={["negative", "positive"]}
            />
          </div>
          <div className="controls">
            <label className="control">
              <span>Inspect local date</span>
              <input
                type="date"
                min={`${year}-01-01`}
                max={year === 2026 ? "2026-12-23" : `${year}-12-31`}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <LocationSelect
              value={sensor}
              onChange={setSensor}
              ids={[
                ...new Set(
                  inspect.length
                    ? scores
                        .filter((r) => r.observation_date === date)
                        .map((r) => num(r, "sensor_id"))
                    : scores.map((r) => num(r, "sensor_id")),
                ),
              ]}
            />
          </div>
        </>
      }
      readout={
        <>
          <p className="readout" aria-live="polite">
            {date} ·{" "}
            {selectedDay?.median_z === null
              ? "Network median unavailable (fewer than 10 scored locations)."
              : `${fmt(selectedDay?.median_z, 2)} median residual.`}{" "}
            {selectedDay
              ? `${selectedDay.candidates} / ${selectedDay.scored_sensors} ${direction} candidates at threshold ${threshold}.`
              : "No supported network estimate."}
          </p>

          {panel === "calendar" && (
            <p className="legend">
              <span style={{ color: "#6EAAFF" }}>■ Below local reference</span>
              <span style={{ color: "#F5B85A" }}>■ Above local reference</span>
              <span>▨ Unsupported</span>
            </p>
          )}
          {panel === "inspector" && (
            <div className="legend">
              <span>○ Local reference median</span>
              <span style={{ color: "var(--amber)" }}>
                ● Observed hourly rate
              </span>
            </div>
          )}
        </>
      }
      context={
        <>
          <p>
            Concurrence is computed from the complete loaded year shard,
            including threshold 5. Calendar colours always represent median
            residual, rather than changing with the candidate threshold.
          </p>
          <details>
            <summary>Limited unusual-hour evidence</summary>
            <p>
              The following is the preselected top 40 absolute hourly residuals
              across 2025–2026, not a complete hourly inspector.
            </p>
            <FigureTable
              data={rows(network.data, "top_sensor_hours")}
              caption="Truncated 40 greatest absolute hourly residuals · not event attribution"
            />
          </details>
          <FigureTable
            data={inspect}
            caption={`${date} observed / local reference movements per hour · reference same weekday ±84 days excluding ±7; ≥8 references. Complete 24-hour ordinary days. Scores use log1p/MAD, not linear-count z-scores.`}
          />
          <p className="notice">
            This retrospective baseline includes future reference days. Weather,
            holidays, calendar effects and silent device faults remain
            unresolved. A candidate is a prompt for investigation.
          </p>
        </>
      }
    >
      {panel === "calendar" && (
        <Calendar
          dates={calendar.map((r) => str(r, "observation_date"))}
          selected={date}
          onSelect={setDate}
          value={(d) => {
            const r = calendar.find((r) => r.observation_date === d);
            return r && r.median_z !== null ? num(r, "median_z") : null;
          }}
          label={(d) => {
            const r = summary.find((r) => r.observation_date === d)!;
            return `${d}: median residual ${fmt(r.median_z, 2)}, ${r.candidates}/${r.scored_sensors} ${direction} candidates above threshold ${threshold}`;
          }}
        />
      )}

      {panel === "inspector" &&
        (inspect.length ? (
          <ChartFrame>
            <svg
              viewBox={`0 0 760 ${Math.max(240, Math.ceil(inspect.length / 2) * 32 + 45)}`}
              role="img"
              aria-label="Observed rates versus local reference medians"
            >
              {inspect.map((r, i) => (
                <g
                  key={num(r, "sensor_id")}
                  transform={`translate(${Math.floor(i / Math.ceil(inspect.length / 2)) * 380} ${(i % Math.ceil(inspect.length / 2)) * 32 + 20})`}
                >
                  <text x="0">{str(r, "location").slice(0, 26)}</text>
                  <line
                    x1={175 + (num(r, "reference_median") / top) * 175}
                    x2={175 + (num(r, "observed_hourly_rate") / top) * 175}
                    stroke="var(--muted)"
                  />
                  <circle
                    cx={285 + (num(r, "reference_median") / top) * 400}
                    r="5"
                    fill="none"
                    stroke="var(--text)"
                  />
                  <circle
                    cx={285 + (num(r, "observed_hourly_rate") / top) * 400}
                    r="4"
                    fill="var(--amber)"
                  >
                    <title>
                      {r.location}: observed {fmt(r.observed_hourly_rate)}{" "}
                      movements/hour; reference {fmt(r.reference_median)};
                      robust residual {fmt(r.robust_z, 2)}; n references{" "}
                      {r.reference_count}
                    </title>
                  </circle>
                </g>
              ))}
              <text
                x="175"
                y={Math.max(240, Math.ceil(inspect.length / 2) * 32 + 45) - 10}
              >
                0 → {fmt(top, 0)} movements/hour · common linear rate scale
              </text>
            </svg>
          </ChartFrame>
        ) : (
          <p>
            No supported sensor-day scores for this selection. This is not zero
            movement.
          </p>
        ))}
    </Figure>
  );
}
import { Table as FigureTable } from "./ui";
