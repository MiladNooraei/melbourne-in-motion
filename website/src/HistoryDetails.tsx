import { useState } from "react";
import type { EvidenceAsset } from "../contracts/data";
import { fmt, type Row } from "./data";
import { historyDownload } from "./history-data";
export default function HistoryDetails({
  data,
  selection,
  caption,
  ids,
  name,
  kind,
  baseline,
  target,
  n,
}: {
  data: EvidenceAsset;
  selection: Row[];
  caption: string;
  ids: number[];
  name: (id: number) => string;
  kind: "index" | "effects";
  baseline: number;
  target?: number;
  n: number;
}) {
  const [technical, setTechnical] = useState(false);
  function download(all = false) {
    const blob = new Blob(
        [
          JSON.stringify(
            all ? data : historyDownload(data, selection, caption),
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `melbourne-in-motion-${kind}-${all ? "complete-evidence" : "selection"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const columns = Object.keys(selection[0] ?? {}).filter(
    (k) =>
      technical ||
      ![
        "block_signflip_p",
        "bh_q",
        "bh_q_all_location_contrasts",
        "candidate_matched_days",
        "paired_week_slots",
        "day_threshold",
        "annual_threshold",
      ].includes(k),
  );
  const labels: Record<string, string> = {
    sensor_id: "Sensor ID",
    location: "Monitored location",
    year: "Year",
    index_2021_100: "Index · 2021 = 100",
    index_2023_100: "Index · 2023 = 100",
    sensors: "Locations",
    change_percent: "Estimated change (%)",
    ci_low: "Conditional 95% lower (%)",
    ci_high: "Conditional 95% upper (%)",
    target_year: "Compared year",
    baseline_year: "Baseline year",
    matched_days: "Matched days",
  };
  return (
    <>
      <details className="history-data">
        <summary>View data &amp; download</summary>
        <p>{caption}</p>
        <div className="history-download-controls">
          <button onClick={() => download()}>Download this selection</button>
          <button onClick={() => download(true)}>
            Download complete evidence
          </button>
          <label>
            <input
              type="checkbox"
              checked={technical}
              onChange={(e) => setTechnical(e.target.checked)}
            />{" "}
            Show statistical and coverage fields
          </label>
        </div>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Historical evidence table"
        >
          <table>
            <caption>
              {kind === "index"
                ? "Standardized index levels — no confidence intervals"
                : "Matched location changes — conditional 95% intervals"}
            </caption>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{labels[c] ?? c.replaceAll("_", " ")}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selection.map((r, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c}>
                      {c.includes("year") || c === "sensor_id"
                        ? String(r[c] ?? "Unavailable")
                        : fmt(
                            r[c],
                            c.includes("bh_") || c.includes("signflip") ? 8 : 3,
                          )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          <strong>{n} locations in this figure:</strong>{" "}
          {ids.map((id) => `${name(id)} (ID ${id})`).join(" · ")}
        </p>
        <p>
          Displayed values are rounded for reading. Downloads preserve every
          saved numerical value. Complete evidence also includes all thresholds,
          cohort memberships, fixed-cohort sensitivity, reporting-boundary
          diagnostics and recorded-zero diagnostics.
        </p>
      </details>
      <details className="history-guide">
        <summary>How to read this chart</summary>
        <div className="history-guide-grid">
          <div>
            <h4>Understanding the visualization</h4>
            {kind === "index" ? (
              <>
                <p>
                  An index of 100 is the {baseline} benchmark. An index of 200
                  is twice that baseline index level. Each location has equal
                  weight, with fixed 2025 month-by-weekday calendar weights.
                </p>
                <p>
                  The line break separates legacy/transition annual profiles
                  from modern reporting. The 2022 profile spans the November
                  source change; the break is not a claim that those annual
                  observations are missing.
                </p>
                <p>
                  The chapter headline uses the fixed ten-location matched
                  2026/2025 comparison. V04 instead shows an index: six-year
                  membership changes with completeness settings, while the
                  modern-only option uses its separate 14-location cohort and
                  2023 baseline. These are different comparisons.
                </p>
                <p>
                  Index levels have no confidence intervals. Advanced analysis
                  reveals nine saved threshold choices and their descriptive
                  range. That range changes membership as well as thresholds; it
                  is not a confidence interval.
                </p>
              </>
            ) : (
              <>
                <p>
                  Dots are estimated changes; lines are conditional 95%
                  intervals. Blue means a positive estimate, coral a negative
                  estimate and gray exactly zero. Color describes direction, not
                  statistical significance.
                </p>
                <p>
                  The zero line means no estimated change. An interval crossing
                  zero does not prove no change. Select a row or use the
                  location control. The full comparison stays visible, with the
                  selected location highlighted. The cohort estimate always uses
                  the full fixed cohort.
                </p>
                <p>
                  The contextual cohort estimate and the dots use matched weekly
                  rates. They are different from V04’s standardized index. Their
                  uncertainty must never be attached to the index line.
                </p>
              </>
            )}
          </div>
          <div>
            <h4>Data &amp; coverage</h4>
            <p>
              {kind === "index"
                ? `Period: 1 January ${baseline}–23 December 2026.`
                : `Comparison: 1 January–23 December ${baseline} and 1 January–23 December ${target}.`}{" "}
              Every year uses the same 1 January–23 December window. Where
              included, 2026 is partial. Leap day and daylight-saving transition
              days are excluded. Time zone: Melbourne local time.
            </p>
            <p>
              {kind === "index"
                ? `${n} locations qualify for this index selection. This selection requires at least ${Number(selection[0]?.day_threshold ?? 0.95) * 100}% hourly completeness per day and qualifying days on at least ${Number(selection[0]?.annual_threshold ?? 0.9) * 100}% of expected comparison dates in every year. Modern reporting uses its fixed 14-location cohort at 95% / 90%.`
                : `${n} fixed locations. Dates are matched within each location; seven-day calendar slots require at least five jointly observed dates. V04’s sensitivity controls do not change these matched estimates.`}
            </p>
            <p>
              Missing observations remain unavailable, never zero. Original
              source names and membership are listed with the downloadable
              evidence.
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
              A purposive monitored sample, not a citywide census. Movements are
              not unique people or revenue. Reporting changes and different
              recorded-zero prevalence limit early-year interpretation. No
              pre-2021 recovery baseline is provided.
            </p>
            {kind === "effects" && (
              <p>
                Four-week block-bootstrap intervals (1,500 draws) describe
                temporal variation conditional on this sample. Block sign-flip
                tests retain their saved results. Primary adjustment covers all
                30 location/contrast tests; the modern 14-test family is
                separate. Filtering never changes either family. An individual
                interval excluding zero is not a statement about the adjusted
                result.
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
