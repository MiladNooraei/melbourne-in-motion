import { useState } from "react";
import { useAsset, num, fmt } from "./data";
import { Select, Loading, useName } from "./ui";
import HistoryFrame from "./HistoryFrame";
import HistoryDetails from "./HistoryDetails";
import { HistoryTrend, HistoryForest } from "./HistoryCharts";
import {
  historySelection,
  matchedSelection,
  orderedEffects,
  directionCounts,
  thresholdEnvelope,
  signed,
} from "./history-data";
import { changeStory } from "./history-story";
import "./history.css";
export default function History() {
  const asset = useAsset("history"),
    [mode, setMode] = useState("six-year"),
    [threshold, setThreshold] = useState("0.95/0.9"),
    [sensitivity, setSensitivity] = useState(false),
    [contrast, setContrast] = useState("2026/2025"),
    [sort, setSort] = useState("effect"),
    [location, setLocation] = useState(0),
    [year, setYear] = useState(2026);
  const name = useName();
  if (!asset.data) return <Loading error={asset.error} retry={asset.retry} />;
  const data = asset.data,
    s = historySelection(data, mode, threshold),
    matched = matchedSelection(data, s.modern, contrast),
    ordered = orderedEffects(matched.effects, sort, name),
    effects = ordered,
    counts = directionCounts(matched.effects),
    current =
      s.index.find((r) => num(r, "year") === year) ??
      s.index[s.index.length - 1],
    currentYear = num(current, "year"),
    value = num(current, s.key),
    selected = matched.effects.find((r) => num(r, "sensor_id") === location),
    envelope = thresholdEnvelope(data);
  function group(v: string) {
    setMode(v);
    setLocation(0);
  }
  function compare(v: string) {
    setMode(v === "2026/2023" ? "modern" : "six-year");
    if (v !== "2026/2023") setContrast(v);
    setLocation(0);
  }
  const caption = `${s.n}-location ${s.modern ? "modern reporting" : "selected index"} cohort · ${s.baseline} = 100 · 1 January–23 December each year · 2026 partial · No confidence intervals on index levels.`;
  const effectCaption = `${matched.target} versus ${matched.base} · ${matched.ids.length} fixed locations · Matched weekly-rate change (%) · Conditional 95% intervals.`;
  return (
    <>
      <HistoryFrame
        id="V04"
        title="A sharp rise. A quieter chapter."
        caption={caption}
        controls={
          <div className="history-controls">
            <Select
              label="Explore the trend"
              value={mode}
              onChange={group}
              options={[
                ["six-year", "Six-year view · 2021 benchmark"],
                ["modern", "Modern reporting · 2023 benchmark"],
              ]}
            />
            <Select
              label="Explore a year"
              value={currentYear}
              onChange={(v) => setYear(+v)}
              options={s.index.map((r) => [
                num(r, "year"),
                `${r.year}${r.year === 2026 ? " · partial year" : ""}`,
              ])}
            />
            <div className="history-primary-actions">
              <button
                onClick={() => {
                  group("six-year");
                  setThreshold("0.95/0.9");
                  setSensitivity(false);
                  setYear(2026);
                }}
              >
                Reset trend
              </button>
              <span>{s.n} qualifying locations</span>
            </div>
            <small className="history-cohort-note">
              The chapter’s{" "}
              {signed(
                num(
                  matchedSelection(data, false, "2026/2025").interval,
                  "change_percent",
                ),
              )}{" "}
              uses 10 fixed locations. This index uses {s.n}, based on the
              selected{" "}
              {s.modern ? "modern-reporting cohort" : "completeness settings"}.
            </small>
            <details className="history-advanced">
              <summary>Advanced analysis</summary>
              <div>
                <label className="control">
                  <span>Observation completeness</span>
                  <select
                    value={s.modern ? "0.95/0.9" : threshold}
                    disabled={s.modern}
                    onChange={(e) => setThreshold(e.target.value)}
                    aria-describedby="history-threshold-help"
                    title="Day: hourly coverage required. Year: qualifying-date coverage required. Changing either may change which locations qualify."
                  >
                    {s.cohorts.map((c) => (
                      <option
                        key={`${c.day_threshold}/${c.annual_threshold}`}
                        value={`${c.day_threshold}/${c.annual_threshold}`}
                      >
                        Day ≥{c.day_threshold * 100}% · Year ≥
                        {c.annual_threshold * 100}%
                      </option>
                    ))}
                  </select>
                </label>
                <p id="history-threshold-help">
                  Day: share of expected hourly observations. Year: share of
                  expected comparison dates with qualifying days. Changing
                  thresholds can change the index cohort.
                </p>
                <button
                  disabled={s.modern}
                  aria-pressed={sensitivity && !s.modern}
                  title="Show the saved minimum and maximum across all nine threshold and membership choices. This is descriptive sensitivity, not a confidence interval."
                  onClick={() => setSensitivity((v) => !v)}
                >
                  Show threshold sensitivity range
                </button>
                <p>
                  {s.modern
                    ? "The modern cohort keeps its documented 95% / 90% settings."
                    : "V05 retains its original matched-change cohort; these controls apply only to V04."}
                </p>
              </div>
            </details>
          </div>
        }
        insight={
          <div className="history-insight" aria-live="polite">
            <span>
              {currentYear}
              {currentYear === 2026 ? " · partial year" : ""} · {s.baseline}{" "}
              benchmark
            </span>
            <strong className="history-big-number">{fmt(value, 1)}</strong>
            <span>Standardized movement index · {s.baseline} = 100</span>
            <p>
              {currentYear === s.baseline ? (
                "The benchmark: an index of 100."
              ) : (
                <>
                  About <b>{(value / 100).toFixed(2)}×</b> the {s.baseline}{" "}
                  baseline index level.
                </>
              )}
            </p>
            <small>Equal weight for each qualifying location.</small>
          </div>
        }
        tools={
          <HistoryDetails
            data={data}
            selection={s.index}
            caption={caption}
            ids={s.ids}
            name={name}
            kind="index"
            baseline={s.baseline}
            n={s.n}
          />
        }
      >
        <HistoryTrend
          index={s.index}
          field={s.key}
          baseline={s.baseline}
          year={currentYear}
          onYear={setYear}
          envelope={envelope}
          sensitivity={sensitivity && !s.modern}
        />
      </HistoryFrame>
      <p className="history-connection">
        The overall trend tells one story. Individual streets tell another.
      </p>
      <HistoryFrame
        id="V05"
        title="Every street tells a different story."
        caption={effectCaption}
        controls={
          <div className="history-controls">
            <Select
              label="Compare years"
              value={`${matched.target}/${matched.base}`}
              onChange={compare}
              options={[
                ["2026/2025", "2026 vs 2025 · 10 locations"],
                ["2025/2021", "2025 vs 2021 · 10 locations"],
                ["2026/2021", "2026 vs 2021 · 10 locations"],
                ["2026/2023", "2026 vs 2023 · 14 modern locations"],
              ]}
            />
            <Select
              label="Explore a location"
              value={location}
              onChange={(v) => setLocation(+v)}
              options={[
                [0, "The whole comparison cohort"],
                ...matched.ids.map((id) => [id, name(id)] as [number, string]),
              ]}
            />
            <Select
              label="Sort locations"
              value={sort}
              onChange={setSort}
              options={[
                ["effect", "Highest first"],
                ["ascending", "Lowest first"],
                ["name", "Location name"],
                ["sensor", "Sensor ID"],
              ]}
            />
          </div>
        }
        insight={
          <div className="history-insight" aria-live="polite">
            <span>
              {matched.target} vs {matched.base} · matched dates
            </span>
            <h4>{selected ? name(location) : "The cohort, together"}</h4>
            <strong
              className="history-big-number"
              style={{
                color:
                  num(selected ?? matched.interval, "change_percent") < 0
                    ? "#D39A98"
                    : "var(--blue)",
              }}
            >
              {signed(num(selected ?? matched.interval, "change_percent"))}
            </strong>
            <span>Estimated movement-rate change</span>
            <p className="history-ci">
              Conditional 95% interval
              <br />
              <b>
                {signed(num(selected ?? matched.interval, "ci_low"))} to{" "}
                {signed(num(selected ?? matched.interval, "ci_high"))}
              </b>
            </p>
            <p>{changeStory(selected ?? matched.interval, matched.base)}</p>
            {selected && (
              <p className="history-cohort-comparison">
                Across all {matched.ids.length} locations:{" "}
                <b>{signed(num(matched.interval, "change_percent"))}</b>
                <br />
                95% interval {signed(num(matched.interval, "ci_low"))} to{" "}
                {signed(num(matched.interval, "ci_high"))}
              </p>
            )}
            <p className="history-direction-summary">
              <b>{counts.positive} positive</b> ·{" "}
              <b>{counts.negative} negative</b>
              {counts.zero ? ` · ${counts.zero} zero` : ""}
              <br />
              Estimated directions, not proof of change.
            </p>
          </div>
        }
        tools={
          <HistoryDetails
            data={data}
            selection={effects.map((r) => ({
              ...r,
              location: name(num(r, "sensor_id")),
            }))}
            caption={effectCaption}
            ids={matched.ids}
            name={name}
            kind="effects"
            baseline={matched.base}
            target={matched.target}
            n={matched.ids.length}
          />
        }
      >
        <HistoryForest
          effects={effects}
          allEffects={matched.effects}
          selected={location}
          onSelect={setLocation}
          name={name}
        />
      </HistoryFrame>
    </>
  );
}
