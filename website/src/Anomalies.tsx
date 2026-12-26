import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useAsset, rows, num, fmt, type Row } from "./data";
import { Loading, useName } from "./ui";
import {
  SCORE_EXPLANATION,
  residualSignColor,
  screenColor,
  INITIAL_ANOMALY_DATE,
  humanDate,
  scoreRows,
  groupScores,
  calendarSummary,
  isCandidate,
  residualExtent,
} from "./anomaly-data";
import AnomalyFrame from "./AnomalyFrame";
import AnomalyCalendar, { AnomalyLegend } from "./AnomalyCalendar";
import AnomalyInspector from "./AnomalyInspector";
import AnomalyDetails from "./AnomalyDetails";
import "./anomaly.css";
export default function Anomalies() {
  const network = useAsset("anomaly-network"),
    [year, setYear] = useState(2026),
    [threshold, setThreshold] = useState(4),
    [direction, setDirection] = useState("negative"),
    [date, setDate] = useState(INITIAL_ANOMALY_DATE),
    [sensor, setSensor] = useState(0),
    [focus, setFocus] = useState(0),
    [panel, setPanel] = useState(() =>
      new URLSearchParams(location.search).get("anomalyView") === "inspector"
        ? "inspector"
        : "calendar",
    ),
    [preview, setPreview] = useState<string | null>(null),
    [locationPreview, setLocationPreview] = useState<number | null>(null),
    [advanced, setAdvanced] = useState(false),
    shard = useAsset(`anomalies-${year}`),
    name = useName();
  const scores = useMemo(
      () =>
        shard.data?.id === `anomalies-${year}` ? scoreRows(shard.data) : [],
      [shard.data, year],
    ),
    byDate = useMemo(() => groupScores(scores), [scores]),
    calendar = useMemo(
      () =>
        network.data
          ? rows(network.data, "calendar").filter((r) =>
              String(r.observation_date).startsWith(String(year)),
            )
          : [],
      [network.data, year],
    ),
    summary = useMemo(
      () => calendarSummary(calendar, byDate, threshold, direction),
      [calendar, byDate, threshold, direction],
    ),
    lookup = useMemo(
      () => new Map(summary.map((r) => [String(r.observation_date), r])),
      [summary],
    ),
    ids = useMemo(
      () =>
        [...new Set(scores.map((r) => num(r, "sensor_id")))].sort((a, b) =>
          name(a).localeCompare(name(b)),
        ),
      [scores, name],
    );
  if (!network.data || !shard.data || shard.data.id !== `anomalies-${year}`)
    return (
      <Loading
        error={network.error || shard.error}
        retry={() => {
          network.retry();
          shard.retry();
        }}
      />
    );
  const activeDate = preview ?? date,
    selectedDay = lookup.get(activeDate),
    dayRows: Row[] = (byDate.get(activeDate) ?? [])
      .map((r) => ({
        ...r,
        location: name(num(r, "sensor_id")),
        candidate: isCandidate(r, threshold, direction),
      }))
      .sort(
        (a, b) =>
          Math.abs(num(b, "robust_z")) - Math.abs(num(a, "robust_z")) ||
          num(a, "sensor_id") - num(b, "sensor_id"),
      ),
    visible = dayRows.filter((r) => !sensor || r.sensor_id === sensor),
    heldLocation =
      locationPreview ?? (focus || num(visible[0] ?? {}, "sensor_id")),
    local = dayRows.find((r) => r.sensor_id === heldLocation),
    extent = residualExtent(network.data),
    screen = `score ${direction === "negative" ? "< −" : "> "}${threshold}`,
    caption = `${year === 2026 ? "Partial 2026, through 23 December" : "2025"} · Up to ${ids.length} study locations · Active ${direction === "negative" ? "below-reference" : "above-reference"} screen: ${screen} · Saved network median needs at least 10 scores · Retrospective screening, not event explanation.`;
  function holdDate(v: string) {
    if (lookup.has(v)) {
      setDate(v);
      setPreview(null);
      setLocationPreview(null);
    }
  }
  function reset() {
    setYear(2026);
    setDate(INITIAL_ANOMALY_DATE);
    setThreshold(4);
    setDirection("negative");
    setSensor(0);
    setFocus(0);
    setPanel("calendar");
    setPreview(null);
    setLocationPreview(null);
    setAdvanced(false);
  }
  function openInspector(id: number, selectedDate: string) {
    flushSync(() => {
      holdDate(selectedDate);
      setPanel("inspector");
      setPreview(null);
      setLocationPreview(null);
      setSensor(id);
      setFocus(id);
    });
    const target = document.querySelector<HTMLElement>(
      id
        ? `#V13 [data-inspector-id="${id}"]`
        : "#V13 .anomaly-inspector-heading",
    );
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }
  return (
    <AnomalyFrame
      id="V13"
      title="When the city breaks its pattern."
      caption={caption}
      controls={
        <div className="anomaly-controls">
          <div
            className="anomaly-segment"
            role="group"
            aria-label="Explore anomaly evidence"
          >
            {[
              ["calendar", "Calendar"],
              ["inspector", "Date inspector"],
            ].map(([v, label]) => (
              <button
                key={v}
                aria-pressed={panel === v}
                onClick={() => {
                  setPanel(v);
                  setPreview(null);
                  setLocationPreview(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="anomaly-control-pair">
            <label>
              Year
              <select
                aria-label="Anomaly year"
                value={year}
                onChange={(e) => {
                  setYear(+e.target.value);
                  setDate(`${e.target.value}-01-01`);
                  setSensor(0);
                  setFocus(0);
                  setPreview(null);
                  setLocationPreview(null);
                }}
              >
                <option value={2025}>2025</option>
                <option value={2026}>2026 (partial)</option>
              </select>
            </label>
            <label>
              Choose a date
              <input
                aria-label="Choose anomaly date"
                type="date"
                min={`${year}-01-01`}
                max={year === 2026 ? "2026-12-23" : "2025-12-31"}
                value={date}
                onChange={(e) => holdDate(e.target.value)}
              />
            </label>
          </div>
          <div
            className="anomaly-segment"
            role="group"
            aria-label="Screen direction"
          >
            {[
              ["negative", "Below reference"],
              ["positive", "Above reference"],
            ].map(([v, label]) => (
              <button
                key={v}
                aria-pressed={direction === v}
                style={
                  direction === v
                    ? { borderColor: screenColor(v), color: screenColor(v) }
                    : undefined
                }
                onClick={() => {
                  setDirection(v);
                  setPreview(null);
                  setLocationPreview(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <span
            className="anomaly-active-screen"
            style={{ color: screenColor(direction) }}
            data-active-threshold={threshold}
          >
            Active screen: {screen}
          </span>
          {panel === "inspector" && (
            <label className="anomaly-location-control">
              <span>Location view</span>
              <div className="anomaly-select-field">
                <select
                  aria-label="Inspector location view"
                  value={sensor}
                  onChange={(e) => {
                    const id = +e.target.value;
                    setSensor(id);
                    setFocus(id);
                    setLocationPreview(null);
                  }}
                >
                  <option value={0}>All scored locations</option>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {name(id)}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">
                  {sensor ? name(sensor) : "All scored locations"}
                </span>
              </div>
            </label>
          )}
          <details
            className="anomaly-advanced"
            open={advanced}
            onToggle={(e) => setAdvanced(e.currentTarget.open)}
          >
            <summary>Advanced screening</summary>
            <label>
              Screening threshold
              <select
                aria-label="Screening threshold"
                value={threshold}
                title="Strictly below the negative threshold or above the positive threshold. This changes candidate classification, not calendar colors."
                onChange={(e) => {
                  setThreshold(+e.target.value);
                  setPreview(null);
                  setLocationPreview(null);
                }}
              >
                <option value={4}>Score beyond 4</option>
                <option value={5}>Score beyond 5</option>
              </select>
            </label>
            <p>
              Screening sensitivity, not significance. Calendar residual values
              and colors stay fixed.
            </p>
          </details>
          <button onClick={reset}>Reset anomaly exploration</button>
        </div>
      }
      insight={
        <div
          className={`anomaly-insight ${panel === "inspector" ? "inspector" : ""}`}
          aria-live={preview || locationPreview ? "off" : "polite"}
        >
          {panel === "calendar" ? (
            <>
              <span>
                {preview ? "Preview date" : "Held date"} · Network summary
              </span>
              <h4>{humanDate(activeDate, true)}</h4>
              <div className="anomaly-date-metrics">
                <div>
                  <strong
                    style={{
                      color: residualSignColor(
                        selectedDay?.median_z as number | null,
                      ),
                    }}
                    data-date-median={selectedDay?.median_z}
                  >
                    {selectedDay?.median_z === null
                      ? "—"
                      : fmt(selectedDay?.median_z, 2)}
                  </strong>
                  <span>Median residual score</span>
                </div>
                <div>
                  <strong
                    className="readout"
                    style={{ color: screenColor(direction) }}
                    data-flagged={selectedDay?.candidates}
                    data-scored={selectedDay?.scored_count}
                  >
                    {selectedDay?.scored_count === null
                      ? "—"
                      : `${selectedDay?.candidates} / ${selectedDay?.scored_count}`}
                  </strong>
                  <span style={{ color: screenColor(direction) }}>
                    Locations flagged ·{" "}
                    {selectedDay?.candidate_fraction !== null
                      ? `${fmt(Number(selectedDay?.candidate_fraction) * 100, 1)}%`
                      : "unavailable"}
                  </span>
                </div>
              </div>
              {selectedDay?.median_z === null ? (
                <p>
                  Network score unsupported. Missing support is not zero
                  activity.
                </p>
              ) : (
                <p>
                  {selectedDay?.scored_count} supported location scores ·{" "}
                  {direction === "negative" ? "below" : "above"}-reference
                  screen at threshold {threshold}.
                </p>
              )}
            </>
          ) : (
            <>
              <span>Network median residual score</span>
              <strong
                className="anomaly-inspector-median"
                style={{
                  color: residualSignColor(
                    selectedDay?.median_z as number | null,
                  ),
                }}
                data-date-median={selectedDay?.median_z}
              >
                {selectedDay?.median_z === null
                  ? "—"
                  : fmt(selectedDay?.median_z, 2)}
              </strong>
            </>
          )}
          {panel === "inspector" && (
            <div className="anomaly-local-insight">
              <span>
                {locationPreview ? "Preview" : "Highlighted"} location
              </span>
              <h4>
                {Number.isFinite(heldLocation)
                  ? name(heldLocation)
                  : "No supported location"}
              </h4>
              {local ? (
                <>
                  <div className="anomaly-local-values">
                    <span>
                      <b data-local-observed={local.observed_hourly_rate}>
                        {fmt(local.observed_hourly_rate, 2)}
                      </b>
                      Observed / hour
                    </span>
                    <span>
                      <b data-local-reference={local.reference_median}>
                        {fmt(local.reference_median, 2)}
                      </b>
                      Local reference / hour
                    </span>
                  </div>
                  <p>
                    Score{" "}
                    <b
                      style={{
                        color: residualSignColor(num(local, "robust_z")),
                      }}
                      data-local-score={local.robust_z}
                    >
                      {fmt(local.robust_z, 2)}
                    </b>{" "}
                    · {local.reference_count} reference days ·{" "}
                    <b>{local.candidate ? "Flagged" : "Not flagged"}</b>
                  </p>
                </>
              ) : (
                <p>
                  No supported score for this location/date. Never filled with
                  zero.
                </p>
              )}
            </div>
          )}
          <small>
            {panel === "calendar"
              ? SCORE_EXPLANATION
              : "Retrospective screening, not a cause or forecast."}
          </small>
        </div>
      }
      tools={
        <AnomalyDetails
          network={network.data}
          shard={shard.data}
          summary={summary}
          inspected={visible}
          date={date}
          threshold={threshold}
          direction={direction}
        />
      }
    >
      {panel === "calendar" ? (
        <>
          <AnomalyLegend extent={extent} />
          <AnomalyCalendar
            summary={summary}
            selected={date}
            preview={preview}
            onSelect={holdDate}
            onPreview={setPreview}
            extent={extent}
            onInspect={openInspector}
            name={name}
            byDate={byDate}
            threshold={threshold}
            direction={direction}
          />
        </>
      ) : (
        <>
          <div className="anomaly-inspector-heading" tabIndex={-1}>
            <h4>{humanDate(date)}</h4>
            <span
              style={{ color: screenColor(direction) }}
              data-flagged={selectedDay?.candidates}
              data-scored={selectedDay?.scored_count}
            >
              Network ·{" "}
              {selectedDay?.scored_count === null
                ? "No supported location scores"
                : `${selectedDay?.candidates} of ${selectedDay?.scored_count} scored locations flagged (${fmt(Number(selectedDay?.candidate_fraction) * 100, 1)}%)`}{" "}
              · {screen}
            </span>
          </div>
          <AnomalyInspector
            rows={dayRows}
            selected={focus}
            preview={locationPreview}
            onSelect={(id) => {
              setFocus(id);
              setLocationPreview(null);
            }}
            onPreview={setLocationPreview}
            name={name}
            scope={sensor}
          />
        </>
      )}
    </AnomalyFrame>
  );
}
