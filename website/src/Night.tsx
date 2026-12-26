import { useState } from "react";
import { useAsset, rows, num, fmt } from "./data";
import { Loading, useName } from "./ui";
import NightFrame from "./NightFrame";
import NightDetails from "./NightDetails";
import { NightBars, NightShareChart } from "./NightCharts";
import {
  NIGHT_DAYS,
  NIGHT_WINDOWS,
  nightProfile,
  nightComparison,
  nightShares,
} from "./night-data";
import "./night.css";
function WindowButtons({
  value,
  onChange,
  all = false,
}: {
  value: string;
  onChange: (v: string) => void;
  all?: boolean;
}) {
  return (
    <div
      className="night-window-buttons"
      role="group"
      aria-label={all ? "Share time window" : "Night time window"}
    >
      {[
        ...(all ? [{ id: "all", label: "Compare all windows" }] : []),
        ...NIGHT_WINDOWS,
      ].map((d) => (
        <button
          key={d.id}
          aria-pressed={value === d.id}
          onClick={() => onChange(d.id)}
        >
          {d.label}
        </button>
      ))}
    </div>
  );
}
function NightTimeline({
  definition,
  day,
}: {
  definition: string;
  day: number;
}) {
  const d = NIGHT_WINDOWS.find((v) => v.id === definition)!;
  return (
    <div
      className="night-timeline"
      aria-label={`${NIGHT_DAYS[day - 1]} night starts at ${d.label.split(" – ")[0]} and ends the following morning at ${d.label.split(" – ")[1]}`}
    >
      <div>
        <span>{NIGHT_DAYS[day - 1]} evening</span>
        <span>{NIGHT_DAYS[day % 7]} morning</span>
      </div>
      <div className="night-timeline-track">
        <b>{d.label.split(" – ")[0]}</b>
        <span style={{ left: `${((24 - d.start) / d.hours) * 100}%` }}>
          Midnight
        </span>
        <b>{d.label.split(" – ")[1]}</b>
      </div>
      <small>
        One {d.hours}-hour night · anchored to {NIGHT_DAYS[day - 1]}
      </small>
    </div>
  );
}
export default function Night() {
  const a = useAsset("night"),
    name = useName(),
    [definition, setDefinition] = useState("20–06"),
    [year, setYear] = useState(2025),
    [location, setLocation] = useState(0),
    [shares, setShares] = useState("all"),
    [day, setDay] = useState(5),
    [preview, setPreview] = useState<number | null>(null),
    [shareYear, setShareYear] = useState(2026),
    [sharePreview, setSharePreview] = useState<number | null>(null);
  if (!a.data) return <Loading error={a.error} retry={a.retry} />;
  const data = a.data,
    ids = [
      ...new Set(rows(data, "location_nights").map((r) => num(r, "sensor_id"))),
    ].sort((a, b) => name(a).localeCompare(name(b))),
    nights = nightProfile(data, definition, year, location),
    comparison = nightComparison(nights),
    activeDay = preview ?? day,
    active = nights.find((r) => r.night_dow === activeDay),
    shareRows = nightShares(data, shares),
    allShares = nightShares(data, "all"),
    activeYear = sharePreview ?? shareYear,
    currentShares = shareRows.filter((r) => r.year === activeYear),
    window = NIGHT_WINDOWS.find((d) => d.id === definition)!,
    scope = location ? name(location) : "All 10 selected locations",
    caption = `${year}${year === 2026 ? " (partial)" : ""} · ${location ? "One location" : "10 locations, equal weight"} · evening-anchored ${definition} (${window.label}) · Mean movements/hour · Complete nights · Evening dates 1 January–22 December; no DST or 29 February.`,
    shareCaption =
      "10 fixed locations · Equal-location mean clock-day nighttime share (%) · 1 January–23 December each year, complete days; no DST or 29 February · 2026 partial. Reporting changes limit cross-era comparisons.";
  function hold(v: number) {
    setPreview(null);
    setDay(v);
  }
  function reset() {
    setDefinition("20–06");
    setYear(2025);
    setLocation(0);
    setDay(5);
    setPreview(null);
  }
  return (
    <>
      <NightFrame
        id="V08"
        title="Friday night does not end at midnight"
        caption={caption}
        controls={
          <div className="night-controls">
            <span className="night-control-label">Explore the night</span>
            <WindowButtons
              value={definition}
              onChange={(v) => {
                setDefinition(v);
                setPreview(null);
              }}
            />
            <div className="night-control-pair">
              <label>
                Year
                <select
                  aria-label="Year"
                  value={year}
                  onChange={(e) => {
                    setYear(+e.target.value);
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
                Evening
                <select
                  aria-label="Evening"
                  value={day}
                  onChange={(e) => hold(+e.target.value)}
                >
                  {NIGHT_DAYS.map((d, i) => (
                    <option key={d} value={i + 1}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="night-location-control">
              <span>Explore a location</span>
              <div className="night-location-field">
                <select
                  aria-label="Explore a location"
                  value={location}
                  onChange={(e) => {
                    setLocation(+e.target.value);
                    setPreview(null);
                  }}
                >
                  <option value={0}>All 10 selected locations</option>
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {name(id)}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">{scope}</span>
              </div>
            </label>
            <button onClick={reset}>Reset night exploration</button>
          </div>
        }
        insight={
          <div className="night-insight" aria-live={preview ? "off" : "polite"}>
            <span>
              {preview ? "Preview" : "Selected night"} · {year}
              {year === 2026 ? " (partial)" : ""}
            </span>
            <h4>
              {NIGHT_DAYS[activeDay - 1]} · {window.label}
            </h4>
            <strong data-selected-rate={active?.movements_per_hour}>
              {fmt(active?.movements_per_hour, 1)}
            </strong>
            <small>
              Mean movements / hour{location ? "" : " · equal-location mean"}
            </small>
            <p className="night-scope">{scope}</p>
            <p>Hover to preview · Click to hold · Arrow keys explore.</p>
            <NightTimeline definition={definition} day={activeDay} />
          </div>
        }
        tools={
          <NightDetails
            id="V08"
            data={data}
            selection={nights}
            caption={caption}
            name={name}
          />
        }
      >
        {" "}
        <div className="night-discovery">
          <div>
            <span>Busiest night on average</span>
            <strong
              data-leading-night={comparison.leaders
                .map((r) => r.night_dow)
                .join(",")}
            >
              {comparison.leaders.map((r) => r.evening).join(" & ")}
              {comparison.leaders.length ? "" : "Not available"}
            </strong>
            <small>
              {scope} · {year}
            </small>
          </div>
          <div>
            <span>Friday &amp; Saturday / Monday–Thursday</span>
            <strong data-night-ratio={comparison.ratio}>
              {comparison.ratio !== null
                ? `${fmt(comparison.ratio, 2)}×`
                : "Not available"}
            </strong>
            <small>
              {location ? "Selected-location" : "Network-level"} profile
              comparison · equal evening-day weights
            </small>
          </div>
          <p
            className="night-ratio-explainer"
            data-ratio-scope={location ? "location" : "network"}
          >
            The opening uses the median of 10 location ratios (2025, 8 PM–6 AM).
            Here:{" "}
            {location
              ? "this location’s rate ratio"
              : "the ratio of equal-location network mean rates"}
            , {year} · {window.label}.
          </p>
        </div>
        <NightBars
          data={nights}
          selected={day}
          preview={preview}
          onSelect={hold}
          onPreview={setPreview}
        />
        <p className="night-chart-note">
          Purple: Friday &amp; Saturday · Blue-gray: other nights · Comparison
          excludes Sunday.
        </p>
      </NightFrame>
      <p className="night-connection">
        The evening’s rhythm changes. Its share of the day tells a different
        story.
      </p>
      <NightFrame
        id="V09"
        title="A stable share is not a stable volume"
        caption={shareCaption}
        controls={
          <div className="night-controls">
            <span className="night-control-label">
              Hours included in the share
            </span>
            <WindowButtons
              value={shares}
              onChange={(v) => {
                setShares(v);
                setSharePreview(null);
              }}
              all
            />
            <label className="slider">
              <span>
                Explore a year · {shareYear}
                {shareYear === 2026 ? " (partial)" : ""}
              </span>
              <input
                aria-label="Explore a share year"
                type="range"
                min={2021}
                max={2026}
                value={shareYear}
                onChange={(e) => {
                  setSharePreview(null);
                  setShareYear(+e.target.value);
                }}
              />
            </label>
            <button
              onClick={() => {
                setShares("all");
                setShareYear(2026);
                setSharePreview(null);
              }}
            >
              Reset share exploration
            </button>
          </div>
        }
        insight={
          <div
            className="night-insight night-share-insight"
            aria-live={sharePreview ? "off" : "polite"}
          >
            <span>
              {sharePreview ? "Preview" : "Selected year"} · {activeYear}
              {activeYear === 2026 ? " (partial)" : ""}
            </span>
            {currentShares.map((r) => {
              const d = NIGHT_WINDOWS.find((v) => v.id === r.definition)!;
              return (
                <div
                  className="night-share-summary"
                  key={d.id}
                  style={{ borderLeftColor: d.color }}
                >
                  <span>{d.label}</span>
                  <strong
                    style={{ color: d.color }}
                    data-summary-definition={d.id}
                    data-summary-percent={r.percent}
                  >
                    {fmt(r.percent, 2)}
                    <em>%</em>
                  </strong>
                </div>
              );
            })}
            <p>
              Nighttime’s share of recorded daily movement, averaged equally
              across 10 locations.
            </p>
            <p>
              A similar percentage can accompany very different movement
              volumes. It says nothing about spending.
            </p>
          </div>
        }
        tools={
          <NightDetails
            id="V09"
            data={data}
            selection={shareRows}
            caption={shareCaption}
            name={name}
          />
        }
      >
        {" "}
        <NightShareChart
          data={shareRows}
          all={allShares}
          year={shareYear}
          preview={sharePreview}
          onYear={(v) => {
            setShareYear(v);
            setSharePreview(null);
          }}
          onPreview={setSharePreview}
        />
      </NightFrame>
    </>
  );
}
