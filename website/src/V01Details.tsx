import { useState } from "react";
import type { EvidenceAsset } from "../contracts/data";
import { fmt, num, type Row } from "./data";
import { hourLabel } from "./v01-data";
export function profilePeriod(source: EvidenceAsset): string {
  const { start, end } = source.meta.period;
  if (typeof start !== "string" || typeof end !== "string")
    return "Not available";
  const a = new Date(start + "T12:00:00Z"),
    b = new Date(end + "T12:00:00Z");
  if (!Number.isFinite(a.getTime()) || !Number.isFinite(b.getTime()))
    return "Not available";
  const first = new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "long",
    ...(a.getUTCFullYear() === b.getUTCFullYear() ? {} : { year: "numeric" }),
    timeZone: "UTC",
  }).format(a);
  const last = new Intl.DateTimeFormat("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(b);
  return `${first} – ${last}`;
}
export function displayFixed(value: unknown, digits: number, suffix = "") {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toLocaleString("en-AU", {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }) + suffix
    : "Not available";
}
export function V01DataTable({
  data,
  location,
  caption,
  source,
}: {
  data: Row[];
  location: number;
  caption: string;
  source: EvidenceAsset;
}) {
  const [page, setPage] = useState(0),
    size = 24;
  const start = Math.min(
    page * size,
    Math.max(0, Math.floor((data.length - 1) / size) * size),
  );
  const share = location ? "profile_percent" : "mean_profile_percent",
    rate = location ? "movements_per_hour" : "median_movements_per_hour";
  function download() {
    const payload = {
      caption,
      period: source.meta.period,
      time_zone: "Australia/Melbourne",
      aggregation: {
        daily_share:
          "Equal-location mean of normalized daily shares for all locations; selected location normalized share otherwise.",
        hourly_rate: location
          ? "Selected location mean movements/hour"
          : "Median of location mean movements/hour",
      },
      missing: "null is unavailable, never imputed zero",
      precision:
        "Original saved values; display rounding is not applied to this download.",
      rows: data,
    };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(payload, null, 2)], {
          type: "application/json",
        }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = "melbourne-in-motion-hourly-rhythm.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <details className="table-access v01-data">
      <summary>View data &amp; download</summary>
      <p>{caption}</p>
      <p>
        Share describes timing; rate describes observed movement per hour.
        Display values are rounded. The download keeps the original numerical
        precision.
      </p>
      <button onClick={download} disabled={!data.length}>
        Download data (JSON)
      </button>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Hourly rhythm data table"
      >
        <table>
          <caption>
            {location ? "Selected location" : "All 26 selected locations"} ·{" "}
            {profilePeriod(source)} · Melbourne local time
          </caption>
          <thead>
            <tr>
              <th scope="col">Day type</th>
              <th scope="col">Time</th>
              <th scope="col">Daily activity share (%)</th>
              <th scope="col">
                {location
                  ? "Mean hourly movement rate"
                  : "Median hourly movement rate"}
                <small> (movements/hour)</small>
              </th>
              <th scope="col">Sample</th>
            </tr>
          </thead>
          <tbody>
            {data.slice(start, start + size).map((r) => (
              <tr key={`${r.day_type}-${r.hour}`}>
                <th scope="row">{String(r.day_type)}</th>
                <td>
                  {hourLabel(num(r, "hour"))} – {hourLabel(num(r, "hour") + 1)}
                </td>
                <td>{displayFixed(r[share], 2, "%")}</td>
                <td>{displayFixed(r[rate], 1)}</td>
                <td>
                  {location
                    ? `${fmt(r.observations, 0)} observed hourly records`
                    : `${fmt(r.sensors, 0)} locations`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.length && (
        <p>
          No supported data for this selection. Missing observations are not
          zero movement.
        </p>
      )}
      <div className="controls">
        <button
          disabled={start === 0}
          onClick={() => setPage(Math.max(0, start / size - 1))}
        >
          Previous rows
        </button>
        <span>
          {data.length ? start + 1 : 0}–{Math.min(start + size, data.length)} of{" "}
          {data.length}
        </span>
        <button
          disabled={start + size >= data.length}
          onClick={() => setPage(start / size + 1)}
        >
          Next rows
        </button>
      </div>
    </details>
  );
}
export function V01ReadingGuide({ source }: { source: EvidenceAsset }) {
  return (
    <details className="v01-guide">
      <summary>How to read this chart</summary>
      <div className="v01-guide-grid">
        <div>
          <h4>Timing or movement rate?</h4>
          <p>
            <strong>Daily share (%)</strong> shows when movement occurs within
            each weekday or weekend profile. Each location’s 24 hourly shares
            sum to 100%; the all-location view averages those shares equally. A
            higher share does not necessarily mean more movements.
          </p>
          <p>
            <strong>Hourly rate</strong> uses observed movements per hour: the
            median of location mean rates for all selected locations, or the
            selected location’s own mean rate. These are not citywide totals.
          </p>
          <p>
            Both profiles use the same zero-based scale. Adjacent bars avoid
            hiding either profile; the linear view shows the same values. Each
            time label represents a one-hour interval.
          </p>
        </div>
        <div>
          <h4>Why 2025 and 26 locations?</h4>
          <p>
            The documented contemporary analysis uses 2025 for a full
            calendar-year view; 2026 is partial. Of the 113 IDs observed across
            the study, 26 qualified for these 2025 profiles.
          </p>
          <p>
            Qualifying locations passed the conservative metadata/stability
            screen and had complete 24-hour observations on at least 90% of
            2025’s 363 ordinary days. Known relocation, replacement, upgrade,
            name or coordinate mismatches and missing metadata exclude a
            location. DST transition days are excluded.
          </p>
          <p>
            This is a selected monitoring sample, not every street in Melbourne.
            Current reference coordinates are not certified historical
            positions. Missing observations stay unavailable; movements are not
            unique people, customers or revenue. Profiles and peaks are
            descriptive, and tied peaks are retained.
          </p>
        </div>
        <div>
          <h4>Period &amp; source</h4>
          <p>
            Period: {profilePeriod(source)}
            <br />
            Based on complete ordinary 24-hour observation days.
            <br />
            Time zone: Melbourne local time.
          </p>
          <p>
            Source: City of Melbourne Open Data, Pedestrian Counting System;
            acquired 26 December 2026. Cleaned and aggregated by Melbourne in
            Motion. CC BY per source portal; no endorsement implied.
          </p>
          <p>
            <a href="https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/">
              Official pedestrian data ↗
            </a>{" "}
            ·{" "}
            <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_methods.md">
              Full methodology ↗
            </a>
          </p>
        </div>
      </div>
    </details>
  );
}
