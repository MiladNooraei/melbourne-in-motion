import { useState } from "react";
import { useAsset, rows, num, fmt } from "./data";
import { Loading, useName } from "./ui";
import RhythmsFrame from "./RhythmsFrame";
import RhythmControls from "./RhythmControls";
import RhythmProfile from "./RhythmProfile";
import RhythmDistribution, { type BinSelection } from "./RhythmDistribution";
import RhythmsDetails from "./RhythmsDetails";
import useRhythmSummary from "./useRhythmSummary";
import {
  DEFAULT_LOCATIONS,
  addComparison,
  changeComparison,
  profileFor,
  histogramFor,
  summaryRows,
  time24,
} from "./rhythms-data";
import "./rhythms.css";
export default function Rhythms() {
  const profile = useAsset("rhythm-locations"),
    history = useAsset("history"),
    distribution = useAsset("distributions"),
    summary = useRhythmSummary(),
    name = useName();
  const [locations, setLocations] = useState(DEFAULT_LOCATIONS),
    [weekend, setWeekend] = useState(false),
    [mode, setMode] = useState("daily"),
    [metric, setMetric] = useState("share"),
    [frequency, setFrequency] = useState("percent"),
    [zoom, setZoom] = useState(false),
    [hour, setHour] = useState(8),
    [year, setYear] = useState(2026),
    [bin, setBin] = useState<BinSelection | null>(null),
    [preview, setPreview] = useState<BinSelection | null>(null);
  if (!profile.data || !history.data || !distribution.data)
    return (
      <Loading
        error={profile.error || history.error || distribution.error}
        retry={() => {
          profile.retry();
          history.retry();
          distribution.retry();
        }}
      />
    );
  const a = profile.data,
    h = history.data,
    d = distribution.data,
    ids = [...new Set(rows(a, "hourly").map((r) => num(r, "sensor_id")))].sort(
      (a, b) => name(a).localeCompare(name(b)),
    ),
    distIDs = [
      ...new Set(rows(d, "exposures").map((r) => num(r, "sensor_id"))),
    ];
  if (ids.length !== distIDs.length || !ids.every((id) => distIDs.includes(id)))
    throw Error("Incompatible daily profile and distribution cohorts");
  const annual = mode === "annual",
    field = annual
      ? "index_2021_100"
      : metric === "share"
        ? "profile_percent"
        : "movements_per_hour",
    historical = rows(h, "local_indices"),
    eligible = new Set(historical.map((r) => num(r, "sensor_id"))),
    unsupported = locations.filter((l) => annual && !eligible.has(l.id));
  const series = locations.map((location) => ({
      location,
      data: annual
        ? historical
            .filter((r) => r.sensor_id === location.id)
            .sort((a, b) => num(a, "year") - num(b, "year"))
        : profileFor(a, location.id, weekend),
    })),
    selectedRows = series.flatMap((s) =>
      s.data.map((r) => ({ ...r, location: name(s.location.id) })),
    ),
    bins = locations.flatMap((l) => histogramFor(d, l.id, weekend)),
    stats = summary.data
      ? summaryRows(summary.data).filter(
          (r) =>
            r.is_weekend === weekend &&
            locations.some((l) => l.id === r.sensor_id),
        )
      : [],
    edges = d.parameters.bin_edges as number[];
  const selectedBin =
      bin && locations.some((l) => l.id === bin.id)
        ? bin
        : {
            id: locations[0].id,
            bin: Math.max(
              0,
              edges.findIndex((v, i) => v <= 1 && edges[i + 1] > 1),
            ),
          },
    inspected =
      preview && locations.some((l) => l.id === preview.id)
        ? preview
        : selectedBin,
    active = bins.find(
      (r) => r.sensor_id === inspected.id && r.bin_index === inspected.bin,
    );
  function reset() {
    setLocations(DEFAULT_LOCATIONS);
    setWeekend(false);
    setMode("daily");
    setMetric("share");
    setFrequency("percent");
    setZoom(false);
    setHour(8);
    setYear(2026);
    setBin(null);
    setPreview(null);
  }
  function replace(i: number, id: number) {
    setLocations((v) => changeComparison(v, i, id));
    setPreview(null);
  }
  function remove(id: number) {
    setLocations((v) => (v.length > 1 ? v.filter((l) => l.id !== id) : v));
    setPreview(null);
  }
  const shared = (id: string) => (
    <RhythmControls
      id={id}
      locations={locations}
      ids={ids}
      weekend={weekend}
      name={name}
      onReplace={replace}
      onRemove={remove}
      onAdd={() => setLocations((v) => addComparison(v, ids))}
      onDay={(v) => {
        setWeekend(v);
        setPreview(null);
      }}
      onReset={reset}
      dayDisabled={id === "V06" && annual}
    />
  );
  const profileCaption = annual
    ? `Primary ten-location annual cohort · ${locations.length - unsupported.length} selected eligible locations · 2021 = 100 · 1 January–23 December each year; 2026 partial. No index confidence intervals.`
    : `2025 · ${weekend ? "Weekends" : "Weekdays"} · ${locations.length} of 26 qualifying locations · Complete ordinary 24-hour days · ${metric === "share" ? "Daily activity share (%)" : "Mean movements per observed hour"}.`;
  const distributionCaption = `2025 · ${weekend ? "Weekends" : "Weekdays"} · ${locations.length} of 26 qualifying locations · Daily mean hourly rate ÷ location annual mean · ${frequency === "percent" ? "Percentage of observed days" : "Number of observed days"} · Original 40 bins, no smoothing.`;
  return (
    <>
      <RhythmsFrame
        id="V06"
        title="Same city. Different clocks."
        caption={profileCaption}
        controls={
          <div className="rhythm-controls">
            <div
              className="rhythm-view-mode rhythm-segment"
              role="group"
              aria-label="Activity view"
            >
              {[
                ["daily", "Daily rhythms"],
                ["annual", "Through the years"],
              ].map(([v, label]) => (
                <button
                  key={v}
                  aria-pressed={mode === v}
                  onClick={() => setMode(v)}
                >
                  {label}
                </button>
              ))}
            </div>
            {shared("V06")}
            {!annual && (
              <div
                className="rhythm-metric rhythm-segment"
                role="group"
                aria-label="Activity measurement"
              >
                {[
                  ["share", "Daily activity share"],
                  ["rate", "Movements per hour"],
                ].map(([v, label]) => (
                  <button
                    key={v}
                    aria-pressed={metric === v}
                    onClick={() => setMetric(v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        }
        insight={
          <div className="rhythm-profile-insight">
            <p>
              {annual
                ? "Annual indices show the path between years; V05 compares matched changes."
                : metric === "share"
                  ? "Compare when each location’s daily activity happens—not how many movements it records."
                  : "Compare mean movements recorded in each hour. A higher daily share need not mean a higher movement rate."}
            </p>
            <label className="slider">
              <span>
                {annual
                  ? `Explore a year · ${year}${year === 2026 ? " (partial)" : ""}`
                  : `Explore the time · ${time24(hour)}–${time24(hour + 1)}`}
              </span>
              <input
                type="range"
                min={annual ? 2021 : 0}
                max={annual ? 2026 : 23}
                value={annual ? year : hour}
                aria-label={annual ? "Explore a year" : "Explore the time"}
                aria-valuetext={
                  annual
                    ? String(year)
                    : `${time24(hour)} to ${time24(hour + 1)}`
                }
                onChange={(e) =>
                  annual ? setYear(+e.target.value) : setHour(+e.target.value)
                }
              />
            </label>
          </div>
        }
        tools={
          <RhythmsDetails
            id="V06"
            kind={annual ? "annual" : "daily"}
            data={annual ? h : a}
            table={selectedRows}
            caption={profileCaption}
            locations={locations}
            name={name}
            history={h}
            stats={[]}
          />
        }
      >
        {series.some((s) => s.data.length) ? (
          <RhythmProfile
            series={series}
            field={field}
            annual={annual}
            selected={annual ? year : hour}
            onSelect={annual ? setYear : setHour}
            name={name}
          />
        ) : (
          <p className="rhythm-unavailable" role="status">
            No annual histories for the selected locations. Choose a location in
            the original historical cohort or return to Daily rhythms.
          </p>
        )}
      </RhythmsFrame>
      <p className="rhythms-connection">
        A daily pattern tells us when. The spread of days tells us how much it
        varies.
      </p>
      <RhythmsFrame
        id="V07"
        title="How much does a typical day vary?"
        caption={distributionCaption}
        controls={
          <div className="rhythm-controls">
            {shared("V07")}
            <div
              className="rhythm-frequency rhythm-segment"
              role="group"
              aria-label="Frequency measurement"
            >
              {[
                ["percent", "Percentage of observed days"],
                ["count", "Number of observed days"],
              ].map(([v, label]) => (
                <button
                  key={v}
                  aria-pressed={frequency === v}
                  onClick={() => setFrequency(v)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        }
        insight={
          <div
            className="rhythm-bin-insight"
            aria-live={preview ? "off" : "polite"}
          >
            <span>
              {preview ? "Preview" : "Selected interval"} ·{" "}
              {weekend ? "Weekends" : "Weekdays"}
            </span>
            <h4
              style={{
                color: locations.find((l) => l.id === inspected.id)?.color,
              }}
            >
              {name(inspected.id)}
            </h4>
            {active ? (
              <>
                <strong>
                  {active.days} <span>observed days</span>
                </strong>
                <p>
                  {fmt(active.percent, 2)}% of {active.eligible_days} eligible
                  days fall between{" "}
                  <b>
                    {fmt(active.bin_start, 3)}× and {fmt(active.bin_end, 3)}×
                  </b>{" "}
                  the annual mean.
                </p>
              </>
            ) : (
              <p>
                Observation unavailable; never interpreted as zero activity.
              </p>
            )}
            <small>
              Hover to preview · Click to hold · Arrow keys explore.
            </small>
            {summary.error && (
              <p role="alert">
                Exact summaries unavailable. Histograms still show the validated
                bins. <button onClick={summary.retry}>Retry summaries</button>
              </p>
            )}
            {!summary.data && !summary.error && (
              <p role="status">Loading exact daily summaries…</p>
            )}
          </div>
        }
        tools={
          <RhythmsDetails
            id="V07"
            kind="spread"
            data={d}
            table={bins.map((r) => ({
              ...r,
              location: name(num(r, "sensor_id")),
            }))}
            caption={distributionCaption}
            locations={locations}
            name={name}
            summary={summary.data}
            stats={stats}
          />
        }
      >
        {" "}
        <RhythmDistribution
          locations={locations}
          bins={bins}
          stats={stats}
          frequency={frequency}
          zoom={zoom}
          onZoom={() => {
            setPreview(null);
            setZoom((v) => !v);
          }}
          selected={selectedBin}
          preview={preview}
          onSelect={(s) => {
            setBin(s);
            setPreview(null);
          }}
          onInspect={setPreview}
          name={name}
        />
      </RhythmsFrame>
    </>
  );
}
