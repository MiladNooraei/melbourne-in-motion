import type { EvidenceAsset } from "../contracts/data";
import { fmt, type Row } from "./data";
export default function NightDetails({
  id,
  data,
  selection,
  caption,
  name,
}: {
  id: string;
  data: EvidenceAsset;
  selection: Row[];
  caption: string;
  name: (n: number) => string;
}) {
  const rates = id === "V08",
    ids = [
      ...new Set(data.tables.location_nights.rows.map((r) => Number(r[1]))),
    ],
    columns = Object.keys(selection[0] ?? {});
  const labels: Record<string, string> = {
    definition: "Time window",
    year: "Year",
    night_dow: "Evening weekday (1 = Monday)",
    evening: "Evening",
    sensor_id: "Sensor ID",
    rate: "Mean movements / hour",
    movements_per_hour: "Mean movements / hour",
    mean_location_rate: "Equal-location mean movements / hour",
    nights: "Complete observed nights",
    total_sensor_nights: "Complete sensor-nights",
    sensors: "Locations",
    mean_location_night_share: "Night share (proportion)",
    percent: "Nighttime share (%)",
  };
  function download(all: boolean) {
    const b = new Blob(
        [
          JSON.stringify(
            all
              ? data
              : {
                  caption,
                  rows: selection,
                  meta: data.meta,
                  parameters: data.parameters,
                },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(b),
      a = document.createElement("a");
    a.href = url;
    a.download = `melbourne-in-motion-${id.toLowerCase()}-${all ? "evidence" : "selection"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <details>
        <summary>View data &amp; download</summary>
        <p>{caption}</p>
        <div className="night-downloads">
          <button onClick={() => download(false)}>
            Download this selection
          </button>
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
                {columns.map((k) => (
                  <th key={k}>{labels[k] ?? k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {selection.map((r, i) => (
                <tr key={i}>
                  {columns.map((k) => (
                    <td key={k}>
                      {["year", "sensor_id", "night_dow"].includes(k)
                        ? String(r[k])
                        : fmt(r[k], typeof r[k] === "number" ? 2 : 0)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Downloads retain full source precision. Complete evidence includes all
          definitions, location-level rates, observed nights and clock-day
          shares.
        </p>
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="night-guide">
          <section>
            <span className="eyebrow">01 / READ THE PATTERN</span>
            <h4>Understanding the visualization</h4>
            {rates ? (
              <>
                <p>
                  Bar length is mean pedestrian movements per fully observed
                  night hour. Purple marks Friday and Saturday; blue-gray marks
                  other evenings. Hover to preview, click to hold, or use arrow
                  keys and the night selector.
                </p>
                <p>
                  The comparison averages the Friday/Saturday rates and divides
                  by the average Monday–Thursday rate, giving each evening
                  weekday equal weight. In the ten-location view, these are
                  equal-location network means; this ratio is not the chapter’s
                  median-location ratio. Sunday is shown but excluded from that
                  comparison.
                </p>
                <p>
                  Hours after midnight belong to the previous evening. Windows
                  include the start hour and end just before the stated morning
                  time. Different windows contain 6, 10 or 12 hours; rates
                  account for duration, but each window measures different
                  hours.
                </p>
              </>
            ) : (
              <>
                <p>
                  A share tells us when movement happens, not how much movement
                  occurs. A 15% share means about 15 of every 100 recorded
                  movements fall in that clock-day time window—not 15 people,
                  customers or sales.
                </p>
                <p>
                  Each point is the equal-location mean of the ten location
                  shares. Select a year or use Left/Right, Home/End on the
                  chart. Compare trends within a definition: longer windows
                  include more hours.
                </p>
                <p>
                  Legacy/transition (2021–22) and modern (2023–26) series are
                  separated. No connecting segment bridges the reporting change.
                  These shares do not supply absolute movement volume or
                  uncertainty intervals.
                </p>
              </>
            )}
          </section>
          <section>
            <span className="eyebrow">02 / THE SAMPLE</span>
            <h4>Data &amp; coverage</h4>
            <p>
              Ten fixed monitored locations; 2021–2026. Melbourne local time.
              2026 is partial.
            </p>
            <p>
              {rates
                ? "Evening dates: 1 January–22 December each year; following-morning hours must be observed. Only complete nights enter the rates."
                : "Clock-day dates: 1 January–23 December each year; only complete days enter the shares. Clock-day shares are distinct from evening-anchored night rates."}{" "}
              DST transition days and 29 February are excluded.
            </p>
            <p>
              The opening 1.83× is the saved median of ten individual-location
              Friday/Saturday-to-Monday–Thursday rate ratios for 2025,
              20:00–06:00. It does not change with the interactive filters.
            </p>
            <p>
              Fixed cohort: {ids.map((n) => `${name(n)} (${n})`).join(" · ")}.
              Counts and coverage are in complete evidence; individual-location
              shares are not available.
            </p>
          </section>
          <section>
            <span className="eyebrow">03 / KEEP IN MIND</span>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Pedestrian Counting System, official open data;
              acquired 26 December 2026. CC BY per official portal; attribution
              and source links are in{" "}
              <a href="#methods">Methods &amp; sources</a>.
            </p>
            <p>
              Missing observations are excluded, never filled with zero.
              Detection zones and location coverage differ; this monitored
              sample is not a citywide census. Reporting changes limit cross-era
              comparisons.
            </p>
            <p>
              All values are descriptive: no confidence intervals or causal,
              revenue or profitability conclusions. A stable nighttime share
              does not establish stable movement volume.
            </p>
            <p>
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_report.md#3-nighttime-activity">
                Analytical methods
              </a>{" "}
              ·{" "}
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/data_sources.md">
                Official sources &amp; licensing
              </a>
            </p>
          </section>
        </div>
      </details>
    </>
  );
}
