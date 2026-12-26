import type { EvidenceAsset } from "../contracts/data";
import { rows, num, fmt, type Row } from "./data";
import { humanDate, residualExtent, SCORE_EXPLANATION } from "./anomaly-data";
function EvidenceTable({ data, caption }: { data: Row[]; caption: string }) {
  const columns = Object.keys(data[0] ?? {}).filter((k) => k !== "date_index"),
    labels: Record<string, string> = {
      sensor_id: "Sensor ID",
      observation_date: "Date",
      observed_hourly_rate: "Observed mean movements / hour",
      reference_median: "Local reference movements / hour",
      robust_z: "Residual score",
      reference_count: "Reference days",
      candidate: "Flagged by active screen",
      pedestrian_count: "Observed hourly movements",
      hour: "Hour (Melbourne time)",
      dow: "Weekday",
      abs_z: "Absolute residual score",
      median_z: "Network median residual score",
      scored_count: "Scored locations",
      candidates: "Flagged locations",
      candidate_fraction: "Active flagged proportion (0–1)",
      model_status: "Network support status",
      scored_sensors: "Scored locations (source)",
      positive_candidates: "Above +4 locations (original screen)",
      negative_candidates: "Below −4 locations (original screen)",
      positive_fraction: "Above +4 proportion (original)",
      negative_fraction: "Below −4 proportion (original)",
      extreme_fraction: "Larger directional proportion (original)",
    };
  return (
    <div
      className="table-scroll"
      role="region"
      tabIndex={0}
      aria-label={caption}
    >
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {columns.map((k) => (
              <th key={k}>{labels[k] ?? k.replaceAll("_", " ")}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((r, i) => (
            <tr key={i}>
              {columns.map((k) => (
                <td key={k}>
                  {k === "observation_date"
                    ? humanDate(String(r[k]))
                    : k === "dow"
                      ? [
                          "Monday",
                          "Tuesday",
                          "Wednesday",
                          "Thursday",
                          "Friday",
                          "Saturday",
                          "Sunday",
                        ][Number(r[k]) - 1]
                      : k === "hour"
                        ? `${String(r[k]).padStart(2, "0")}:00–${String((Number(r[k]) + 1) % 24).padStart(2, "0")}:00`
                        : k === "model_status"
                          ? r[k] === "scored_network"
                            ? "Network score available"
                            : "Network score unsupported"
                          : k === "direction"
                            ? r[k] === "negative"
                              ? "Below reference"
                              : "Above reference"
                            : typeof r[k] === "boolean"
                              ? r[k]
                                ? "Flagged"
                                : "Not flagged"
                              : [
                                    "sensor_id",
                                    "hour",
                                    "dow",
                                    "date_index",
                                  ].includes(k)
                                ? String(r[k])
                                : fmt(r[k], 2)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function AnomalyDetails({
  network,
  shard,
  summary,
  inspected,
  date,
  threshold,
  direction,
}: {
  network: EvidenceAsset;
  shard: EvidenceAsset;
  summary: Row[];
  inspected: Row[];
  date: string;
  threshold: number;
  direction: string;
}) {
  function download(kind: "selection" | "evidence" | "hours") {
    const content =
      kind === "evidence"
        ? { network_evidence: network, loaded_year_evidence: shard }
        : kind === "hours"
          ? {
              scope: network.parameters.top_hour_scope,
              rows: rows(network, "top_sensor_hours"),
              meta: network.meta,
            }
          : {
              date,
              threshold,
              direction,
              calendar: summary,
              location_rows: inspected,
              meta: network.meta,
              model_parameters: network.parameters,
            };
    const url = URL.createObjectURL(
        new Blob([JSON.stringify(content, null, 2)], {
          type: "application/json",
        }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = `melbourne-in-motion-v13-${kind}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <details>
        <summary>View data &amp; download</summary>
        <p>
          {humanDate(date)} ·{" "}
          {direction === "negative" ? "Below-reference" : "Above-reference"}{" "}
          screen · {direction === "negative" ? "score < −" : "score > "}
          {threshold}. JSON downloads preserve full precision.
        </p>
        <div className="anomaly-downloads">
          <button onClick={() => download("selection")}>
            Download this selection
          </button>
          <button onClick={() => download("evidence")}>
            Download complete evidence
          </button>
          <button onClick={() => download("hours")}>
            Download unusual-hour extract
          </button>
        </div>
        <EvidenceTable
          data={inspected}
          caption="Selected-date location evidence · mean movements/hour, local reference and screening result"
        />
        <EvidenceTable
          data={summary}
          caption="Loaded year network calendar · unsupported values remain unavailable"
        />
        <h4>Limited unusual-hour evidence</h4>
        <p>
          These are the 40 preselected greatest absolute hourly residuals across
          2025–2026, not a complete hourly inspector or a complete list for the
          selected date. Hourly movements are counts for those specific observed
          hours; daily evidence above is a mean hourly rate. No event cause has
          been established.
        </p>
        <EvidenceTable
          data={rows(network, "top_sensor_hours")}
          caption="Top 40 absolute hourly residuals · original source extract"
        />
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="anomaly-guide">
          <section>
            <span className="eyebrow">01 / READ THE PATTERN</span>
            <h4>Understanding the visualization</h4>
            <p>
              Blue means below the local reference, amber above, and neutral
              near the reference. Calendar colors always show the saved median
              residual score across supported locations. The numeric scale is
              shared across both years. Stripes mean an unsupported network
              score—not a low or zero movement count. A zero residual means near
              the reference, not no pedestrians.
            </p>
            <p>
              Calendar colors are clamped: scores at or below −
              {residualExtent(network)} use the same full blue, and scores at or
              above +{residualExtent(network)} the same full amber. Numerical
              values are never capped or discarded. Current network medians lie
              within this range; individual-location scores can exceed it.
              Inspector colors indicate direction, not the calendar gradient’s
              magnitude.
            </p>
            <p>
              {SCORE_EXPLANATION} These are departures under a retrospective
              screening model, not probabilities or verified event effects.
            </p>
            <p>
              Hover previews a date without moving the held month. Click or tap
              holds the date and synchronizes the month, date control and
              inspector. Arrow keys move one day or one week; Home/End reach the
              first/last available calendar date. The large month buttons offer
              an alternative to the annual cells.
            </p>
            <p>
              The active screening threshold and direction classify individual
              location-day scores. Changing them updates flagged counts and
              investigation leads, never the calendar median or its colors. The
              proportion divides flagged locations by all scored locations on
              that date, not all installed sensors.
            </p>
            <p>
              Date inspector compares observed mean movements/hour with a local
              reference rate. Filled markers are observed; open markers are
              reference. Rows use one shared linear rate scale, with exact
              values and residual scores shown. A colored rule marks a candidate
              under the current screen, not an established event.
            </p>
          </section>
          <section>
            <span className="eyebrow">02 / THE REFERENCE</span>
            <h4>Data &amp; coverage</h4>
            <p>
              Calendar period: {humanDate(String(network.meta.period.start))}–
              {humanDate(String(network.meta.period.end))}. Loaded daily scores:{" "}
              {humanDate(String(shard.meta.period.start))}–
              {humanDate(String(shard.meta.period.end))}. 2026 is partial.
              Melbourne local dates are displayed using UTC only for date
              arithmetic, without shifting their calendar day.
            </p>
            <p>
              The reference uses the same weekday at the same location within ±
              {num(network.parameters as Row, "reference_window_days")} days,
              excluding the nearest ±
              {num(network.parameters as Row, "excluded_near_days")} days. At
              least {String(network.parameters.min_references)} references and a
              reference rate of at least 20 movements/hour are required.
              Complete ordinary 24-hour observation days only; DST transition
              days are excluded.
            </p>
            <p>
              Daily residuals are calculated from log(1+rate), relative to the
              local log median, divided by max(1.4826 × median absolute
              deviation, 0.05). The exported reference is transformed back into
              movements/hour; the residual is not a raw-count z-score or
              calibrated probability.
            </p>
            <p>
              A network median requires at least{" "}
              {String(network.parameters.min_network_sensors)} location scores.
              Location filters apply only to the inspector; the network summary
              and calendar retain the full scored-date denominator. Daily totals
              are not exported, so exact total daily movements are not invented
              by multiplying rounded rates.
            </p>
          </section>
          <section>
            <span className="eyebrow">03 / KEEP IN MIND</span>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Pedestrian Counting System, official open data;
              acquired 26 December 2026, CC BY per official portal. These are
              monitored movements, not unique people, customers or revenue. See{" "}
              <a href="#methods">Methods &amp; sources</a>.
            </p>
            <p>
              The model uses future as well as prior reference days: this is
              retrospective anomaly screening, not real-time detection,
              forecasting or causal explanation. Thresholds are sensitivity
              choices, not multiple-testing-calibrated significance levels. No
              confidence intervals or event explanations were computed.
            </p>
            <p>
              Weather, holidays, calendar effects and silent device faults
              remain unresolved. Even reported zeros on complete days can
              reflect device problems. Missing or unsupported observations are
              never filled with zero.
            </p>
            <p>
              The fixed chapter opening is{" "}
              {String(
                rows(network, "calendar").find(
                  (r) => r.observation_date === "2026-10-25",
                )?.negative_candidates,
              )}{" "}
              of{" "}
              {String(
                rows(network, "calendar").find(
                  (r) => r.observation_date === "2026-10-25",
                )?.scored_sensors,
              )}{" "}
              scored locations below the −4 screen on 25 October 2026; it is
              separate from your current filters. The unusual-hour table is a
              truncated 40-row extract, not an hourly time series.
            </p>
            <p>
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_report.md#7-unusual-days-and-hours">
                Analytical evidence
              </a>{" "}
              ·{" "}
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/data_sources.md">
                Official sources
              </a>
            </p>
          </section>
        </div>
      </details>
    </>
  );
}
