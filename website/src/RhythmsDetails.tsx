import type { EvidenceAsset } from "../contracts/data";
import { fmt, type Row } from "./data";
import type { CompareLocation, RhythmSummary } from "./rhythms-data";
export default function RhythmsDetails({
  id,
  kind,
  data,
  table,
  caption,
  locations,
  name,
  summary,
  history,
  stats,
}: {
  id: string;
  kind: "daily" | "annual" | "spread";
  data: EvidenceAsset;
  table: Row[];
  caption: string;
  locations: CompareLocation[];
  name: (id: number) => string;
  summary?: RhythmSummary;
  history?: EvidenceAsset;
  stats: Row[];
}) {
  function download(all = false) {
    const content = all
      ? {
          evidence: data,
          ...(history && kind !== "annual" ? { annual_evidence: history } : {}),
          ...(summary ? { exact_daily_summaries: summary } : {}),
        }
      : {
          caption,
          null: "unavailable, never imputed zero",
          rows: table,
          meta: data.meta,
          ...(kind === "spread"
            ? {
                bin_edges: data.parameters.bin_edges,
                exposures: data.tables.exposures,
                exact_daily_summaries: stats,
                quantile_method: summary?.meta.quantile_method,
              }
            : {}),
          locations: locations.map((l) => ({
            sensor_id: l.id,
            name: name(l.id),
          })),
        };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(content, null, 2)], {
          type: "application/json",
        }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = `melbourne-in-motion-${id.toLowerCase()}-${all ? "evidence" : "selection"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const columns = Object.keys(table[0] ?? {}),
    labels: Record<string, string> = {
      location: "Location",
      sensor_id: "Sensor ID",
      is_weekend: "Weekend",
      hour: "Hour (24-hour clock)",
      profile_percent: "Daily activity share (%)",
      movements_per_hour: "Mean movements / hour",
      observations: "Observed hours",
      year: "Year",
      index_2021_100: "Index · 2021 = 100",
      bin_start: "Bin lower (× annual mean)",
      bin_end: "Bin upper (× annual mean)",
      days: "Observed days",
      percent: "Percentage of observed days",
      fraction: "Share of observed days",
      normalizer: "Annual mean movements / hour",
      eligible_days: "Eligible days",
    };
  return (
    <>
      <details>
        <summary>View data &amp; download</summary>
        <p>{caption}</p>
        <div className="rhythm-download-controls">
          <button onClick={() => download()}>Download this selection</button>
          <button onClick={() => download(true)}>
            Download complete evidence
          </button>
        </div>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label={`${id} evidence table`}
        >
          <table>
            <caption>{caption}</caption>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{labels[c] ?? c.replaceAll("_", " ")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c}>
                      {c === "year" || c === "sensor_id"
                        ? String(r[c])
                        : c === "hour"
                          ? `${String(r[c]).padStart(2, "0")}:00`
                          : typeof r[c] === "boolean"
                            ? r[c]
                              ? "Yes"
                              : "No"
                            : fmt(r[c], c.includes("percent") ? 2 : 3)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!table.length && (
          <p>
            No eligible observations for these selections. Missing observations
            are never zero.
          </p>
        )}
        <p>
          Selected:{" "}
          {locations.map((l) => `${name(l.id)} (ID ${l.id})`).join(" · ")}.
          Downloads preserve every saved numerical value and the original
          evidence.
        </p>
        {kind === "spread" && (
          <p>
            Exact quantiles are calculated from individual eligible daily rates,
            with continuous linear interpolation. They are not approximated from
            histogram bins. Q1, median, Q3 and IQR are included in the download.
          </p>
        )}
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="rhythm-guide-grid">
          <div>
            <h4>Understanding the visualization</h4>
            {kind === "spread" ? (
              <>
                <p>
                  Each bar counts days whose daily mean hourly movement rate
                  falls in that interval. The horizontal axis divides the daily
                  rate by the same location’s 2025 mean across all eligible
                  weekdays and weekends. At 1×, a day matches that annual mean;
                  0.5× is half, 2× is double. The dashed vertical line marks 1×.
                </p>
                <p>
                  Percentage of observed days is bin count divided by eligible
                  days, times 100. Number of observed days uses the original bin
                  counts. Every selected location shares the same frequency
                  scale. Counts may differ because sample sizes differ. All 40
                  original bins (0–3.4×) are retained, including empty bins and
                  extreme observations.
                </p>
                <p>
                  Zoom to data changes only the shared horizontal display range.
                  It includes every occupied bin, the 1× annual mean, the
                  median/IQR and the held interval, with padding at an original
                  bin edge. Only empty tails may be outside the view; all
                  original bins and counts remain in the table/download.
                  Inspecting an empty tail may extend the zoom to keep it
                  visible. Reset comparisons restores full range.
                </p>
                <p>
                  The tinted band marks the middle half of observed days
                  (Q1–Q3). Median is the middle observed-day quantile; IQR is Q3
                  minus Q1. These exact empirical summaries come from unbinned
                  daily rates, using continuous linear interpolation. They are
                  spread measures, not confidence intervals or prediction
                  bounds. Hover previews a bin; click to hold it. Arrow keys
                  explore bins and locations.
                </p>
              </>
            ) : kind === "annual" ? (
              <>
                <p>
                  This is unique annual context, not V05’s matched-change
                  estimate. Each eligible location’s calendar-standardized
                  annual index uses its own 2021 = 100 baseline, equal
                  month-by-weekday weighting and the fixed ten-location
                  historical cohort. There are no index confidence intervals.
                </p>
                <p>
                  2022 spans a reporting change. The broken line separates
                  legacy/transition years from modern reporting; it does not
                  mean the annual observations are missing. This context is
                  retained because V05 compares matched changes and does not
                  provide per-location annual traces.
                </p>
              </>
            ) : (
              <>
                <p>
                  Daily activity share shows when each selected location’s
                  day-type activity occurs. Each profile sums to 100%; a higher
                  share does not necessarily mean more movements. Mean movements
                  per hour compares observed rates in the selected hour, using
                  complete ordinary days. It is not a count of unique people.
                </p>
                <p>
                  Each colored line belongs to the same location in both charts.
                  Peak hours and values use the selected measurement; tied peaks
                  are retained. Lines join hourly means for reading, without
                  smoothing or inventing observations. Hover or tap a time,
                  click to hold it, or use the time slider and keyboard arrows.
                </p>
                <p>
                  The secondary Through the years view preserves per-location
                  annual indices. It is not interchangeable with V05’s
                  matched-change forest plot, and has different eligibility and
                  dates.
                </p>
              </>
            )}
          </div>
          <div>
            <h4>Data &amp; coverage</h4>
            <p>
              {kind === "annual"
                ? "1 January–23 December in each year from 2021 to 2026. The final year is partial. Leap day and daylight-saving transition days are excluded. Only the original ten-location historical cohort has annual traces."
                : "1 January–31 December 2025. Twenty-six qualifying locations, with complete ordinary 24-hour days and at least 90% annual day eligibility under the documented stability screen. Daylight-saving transition days are excluded."}{" "}
              Time zone: Melbourne local time.
            </p>
            <p>
              Shared location and day-type controls apply to daily profiles and
              distributions, whose eligible locations and complete-day
              definitions match. Annual context uses all matched dates, so its
              day-type control is disabled; V07 retains the selected day type.
              Ineligible annual locations remain explicitly unavailable, never
              substituted or silently removed from the other chart.
            </p>
            <p>
              Missing observations stay unavailable. Zero-height histogram bars
              are empty bins among observed days, not missing days filled with
              zero activity.
            </p>
          </div>
          <div>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Open Data, Pedestrian Counting System. Acquired
              26 December 2026; filtered and aggregated by Melbourne in Motion.
              CC BY under the source portal licence; no endorsement implied.
            </p>
            <p>
              These are observed movements through monitored points, not unique
              people, customers or revenue. Daily consistency describes reported
              days; it does not establish future predictability or the cause of
              variation. No citywide census, definitive neighbourhood
              classification or event attribution is implied.
            </p>
            {kind === "annual" && (
              <p>
                Reporting changes and different recorded-zero prevalence
                constrain the early-year benchmark. No pre-2021 recovery
                baseline or city-population certainty is established.
              </p>
            )}
            <p>
              <a href="#methods">Methods &amp; sources</a> ·{" "}
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_methods.md">
                Full methodology ↗
              </a>{" "}
              ·{" "}
              <a href="https://data.melbourne.vic.gov.au/">
                Official open data ↗
              </a>
            </p>
          </div>
        </div>
      </details>
    </>
  );
}
