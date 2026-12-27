import { useMemo, useState } from "react";
import { useAsset, fmt } from "./data";
import { Loading, useName } from "./ui";
import {
  COVERAGE_IDS,
  COVERAGE_STATUSES,
  coverageCounts,
  coverageRows,
} from "./methods-data";
import CoverageCalendar from "./CoverageCalendar";
import CoverageDetails from "./CoverageDetails";
export default function Coverage() {
  const [year, setYear] = useState(2025),
    [sensor, setSensor] = useState(2),
    [date, setDate] = useState("2025-01-01"),
    [preview, setPreview] = useState<string | null>(null),
    [filter, setFilter] = useState("all statuses"),
    a = useAsset(`coverage-${year}`),
    name = useName();
  const records = useMemo(
    () =>
      a.data?.id === `coverage-${year}` ? coverageRows(a.data, sensor) : [],
    [a.data, year, sensor],
  );
  const counts = coverageCounts(records),
    eligibleOnly = filter === "eligible only";
  const hold = (d: string) => {
    if (records.some((r) => r.date === d)) {
      setDate(d);
      setPreview(null);
    }
  };
  function reset() {
    setYear(2025);
    setSensor(2);
    setDate("2025-01-01");
    setFilter("all statuses");
    setPreview(null);
  }
  if (!a.data || a.data.id !== `coverage-${year}`)
    return <Loading error={a.error} retry={a.retry} />;
  return (
    <figure
      id="V14"
      className="figure coverage-figure"
      aria-labelledby="V14-title"
    >
      <div className="figure-stage">
        <div className="figure-heading">
          <span className="eyebrow">V14 / EXPLORE THE EVIDENCE</span>
          <h3 id="V14-title">The observations behind the story</h3>
        </div>
        <aside className="figure-rail">
          <div className="coverage-controls">
            <label>
              Coverage year
              <select
                aria-label="Coverage year"
                value={year}
                onChange={(e) => {
                  setYear(+e.target.value);
                  setDate(`${e.target.value}-01-01`);
                  setPreview(null);
                }}
              >
                {[2021, 2022, 2023, 2024, 2025, 2026].map((y) => (
                  <option key={y} value={y}>
                    {y}
                    {y === 2026 ? " (partial)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Explore a location
              <select
                aria-label="Coverage location"
                value={sensor}
                onChange={(e) => {
                  setSensor(+e.target.value);
                  setPreview(null);
                }}
              >
                {COVERAGE_IDS.map((id) => (
                  <option key={id} value={id}>
                    {name(id)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Coverage rows
              <select
                aria-label="Coverage rows"
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setPreview(null);
                }}
              >
                <option value="all statuses">All coverage statuses</option>
                <option value="eligible only">
                  Eligible comparison days only
                </option>
              </select>
            </label>
            <label>
              Inspect coverage date
              <input
                type="date"
                aria-label="Inspect coverage date"
                value={date}
                min={`${year}-01-01`}
                max={`${year}-12-23`}
                onChange={(e) => hold(e.target.value)}
              />
            </label>
            <button onClick={reset}>Reset coverage view</button>
          </div>
          <div className="coverage-summary" aria-live="polite">
            <span className="eyebrow">
              {year} · {name(sensor)}
            </span>
            <div
              className="coverage-status-counts"
              aria-label="Observation status counts"
            >
              {(
                [
                  ["complete", "Complete days"],
                  ["incomplete", "Incomplete days"],
                ] as const
              ).map(([key, label]) => (
                <p key={key}>
                  <strong
                    data-coverage-count={key}
                    style={{
                      color: COVERAGE_STATUSES[key].color,
                    }}
                  >
                    {fmt(counts[key], 0)}
                  </strong>
                  <span>{label}</span>
                </p>
              ))}
            </div>
            <div
              className="coverage-eligibility-flag"
              aria-label="Separate analytical eligibility flag"
            >
              <strong
                data-coverage-count="excluded"
                style={{ color: COVERAGE_STATUSES.dst_excluded.color }}
              >
                {fmt(counts.excluded, 0)}
              </strong>
              <span>
                Excluded from analysis
                <small>Separate flag · overlaps coverage statuses</small>
              </span>
            </div>
            <small>
              {counts.eligible} eligible of {counts.total} matched-calendar
              days, before display filtering. Do not add excluded to the status
              counts.
            </small>
            <p>
              Incomplete can still qualify: 23 of 24 hours passes the 95%
              historical rule. DST days never qualify.
            </p>
          </div>
        </aside>
        <div className="figure-visual">
          <CoverageCalendar
            records={records}
            selected={date}
            preview={preview}
            onSelect={hold}
            onPreview={setPreview}
            eligibleOnly={eligibleOnly}
          />
        </div>
      </div>
      <figcaption>
        {year === 2026 ? "Partial 2026" : "Year " + year} · {name(sensor)} ·
        10-location historical cohort · Jan 1–Dec 23, no February 29 · coverage
        and quality only, not pedestrian activity.
      </figcaption>
      <div className="figure-tools">
        <CoverageDetails
          asset={a.data}
          records={records}
          date={date}
          filter={filter}
          name={name(sensor)}
        />
      </div>
    </figure>
  );
}
