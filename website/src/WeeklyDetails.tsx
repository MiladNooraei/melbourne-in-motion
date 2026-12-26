import { useState } from "react";
import { num, type Row } from "./data";
import { days } from "./weekly-data";
import { hourLabel } from "./v01-data";
export default function WeeklyDetails({
  data,
  location,
}: {
  data: Row[];
  location: string;
}) {
  const [page, setPage] = useState(0);
  const start = Math.min(page, 6) * 24;
  function download() {
    const payload = {
      location,
      period: "1 January – 31 December 2025",
      time_zone: "Australia/Melbourne",
      measure: "Normalized 168-hour weekly profile (%)",
      aggregation:
        "Location weekday/hour mean rates normalized to 100%; equal-location mean of these normalized profiles for all selected locations.",
      missing: "null means unavailable, never imputed zero",
      rows: data,
    };
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "melbourne-in-motion-weekly-profile.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <details className="weekly-data">
        <summary>View data &amp; download</summary>
        <p>
          {location} · 2025 · Melbourne local time. Display rounded; download
          retains saved precision.
        </p>
        <button onClick={download} disabled={!data.length}>
          Download data (JSON)
        </button>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Weekly activity data"
        >
          <table>
            <caption>Normalized weekly activity profile · {location}</caption>
            <thead>
              <tr>
                <th scope="col">Day</th>
                <th scope="col">Time</th>
                <th scope="col">Weekly activity share (%)</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(start, start + 24).map((r) => (
                <tr key={`${r.dow}-${r.hour}`}>
                  <th scope="row">{days[num(r, "dow") - 1]}</th>
                  <td>
                    {hourLabel(num(r, "hour"))} –{" "}
                    {hourLabel(num(r, "hour") + 1)}
                  </td>
                  <td>
                    {Number.isFinite(num(r, "profile_percent"))
                      ? num(r, "profile_percent").toFixed(3)
                      : "Not available"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="controls">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}>
            Previous day
          </button>
          <span>Day {page + 1} of 7</span>
          <button disabled={page === 6} onClick={() => setPage(page + 1)}>
            Next day
          </button>
        </div>
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="weekly-guide-grid">
          <div>
            <h4>Understanding the chart</h4>
            <p>
              Brighter colors and taller columns mean a larger share of the same
              168-hour weekly profile. Both views share a zero-based scale.
              Every cell is one separate hour; nothing is interpolated.
            </p>
            <p>
              <strong>2×</strong> means twice the average hour’s share in this
              profile. The comparison uses the arithmetic mean of all 168 shares
              (about 0.595%), not a movement count. V01’s daily shares have a
              different denominator.
            </p>
            <p>
              Hover to preview; click to hold. Use arrow keys and Enter in 2D,
              or the day/time selectors in either view. Drag to rotate in 3D, or
              use camera presets. Release resumes preview; 2D and the table work
              without WebGL.
            </p>
            <p>
              Shortcut tooltips define the morning and weekend windows. Ties
              choose the first chronological bin.
            </p>
          </div>
          <div>
            <h4>Data &amp; coverage</h4>
            <p>
              <strong>1 January – 31 December 2025</strong> is the latest full
              calendar year in this snapshot; 2026 is partial. Times are
              Melbourne local time.
            </p>
            <p>
              The <strong>26 qualifying locations</strong> passed
              metadata/stability checks and have complete 24-hour observations
              on at least 90% of 2025’s 363 ordinary days. Known
              location/identifier changes and unresolved metadata were screened
              out.
            </p>
            <p>
              Each location’s weekday/hour mean rates are normalized over 168
              hours. “All selected locations” averages those shares equally.
              This represents a typical weekly profile, not a calendar-weighted
              annual total.
            </p>
          </div>
          <div>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Open Data, Pedestrian Counting System; accessed
              26 December 2026. Cleaned and aggregated by Melbourne in Motion.
              CC BY per source portal; no endorsement implied.
            </p>
            <p>
              Missing observations are never zero-filled. These descriptive
              profiles have no estimated confidence intervals. Monitored
              locations are not a representative census of the municipality.
              Shares are relative timing, not absolute counts, unique people,
              customers or revenue.
            </p>
            <p>
              <a href="https://data.melbourne.vic.gov.au/explore/dataset/pedestrian-counting-system-monthly-counts-per-hour/">
                Official pedestrian data ↗
              </a>{" "}
              · <a href="#methods">Methodology &amp; sources</a> ·{" "}
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_methods.md">
                Full methodology ↗
              </a>
            </p>
          </div>
        </div>
      </details>
    </>
  );
}
