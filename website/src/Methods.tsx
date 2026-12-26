import { useState } from "react";
import { useAsset, rows, num, str, fmt, type Row } from "./data";
import { Figure, Select, Loading, LocationSelect, useName } from "./ui";
import { Calendar } from "./Calendars";
export default function Methods() {
  const m = useAsset("methods");
  const [year, setYear] = useState(2025),
    [sensor, setSensor] = useState(2),
    [date, setDate] = useState("2025-01-01"),
    [filter, setFilter] = useState("all statuses");
  const coverage = useAsset(`coverage-${year}`);
  const name = useName();
  const dates = coverage.data?.parameters.dates as string[] | undefined;
  const cov = coverage.data
    ? rows(coverage.data, "coverage")
        .filter((r) => num(r, "sensor_id") === sensor)
        .map<Row>((r) => ({ ...r, date: dates![num(r, "date_index")] }))
    : [];
  const visible = cov.filter(
    (r) => filter === "all statuses" || r.eligible_primary === true,
  );
  const chosen = cov.find((r) => r.date === date);
  return (
    <>
      <div className="method-grid">
        <div>
          <h3>Measured movement</h3>
          <p>
            4,196,823 integrated hourly observations from 113 sensor IDs, 1
            January 2021–23 December 2026. These records are movements through
            detection zones. They cannot count distinct people, customers or
            revenue.
          </p>
        </div>
        <div>
          <h3>Comparable samples</h3>
          <p>
            Ten stable locations for matched 2021–2026 comparisons; fourteen for
            the modern-source 2023–2026 check; twenty-six for 2025 daily and
            weekly shapes. The expanding sensor network is never mistaken for
            growth.
          </p>
        </div>
        <div>
          <h3>Missing means unknown</h3>
          <p>
            Historical days require ≥95% eligible-hour completeness and
            locations ≥90% annual coverage. Contemporary profiles use complete
            ordinary 24-hour days. Missing observations are never zero-filled.
            February 29 and DST transition days are excluded from historical
            comparisons.
          </p>
        </div>
        <div>
          <h3>A partial final year</h3>
          <p>
            Historical windows end 23 December in every year. Anchored nights
            end on the 22nd to observe the following morning. 2026 is partial.
            CLUE stocks span 2021–2025; the spatial cross-section is 2025 only.
          </p>
        </div>
      </div>
      <details className="method-note">
        <summary>Cleaning, source boundaries & geographic trust</summary>
        <p>
          Three pedestrian archives were reconciled. The 17,436 identical
          December 2024 overlap keys retain the current export with full
          lineage; 139 nonexistent spring-forward hour rows were quarantined.
          Ambiguous autumn hours were not assigned an invented UTC timestamp.
        </p>
        <p>
          Known relocation, replacement, upgrade, metadata mismatch and
          missing-reference records are excluded from display cohorts. Reference
          coordinates captured 26 December 2026 remain provisional rather than
          certified historical positions. No geographic interpolation is shown.
          Legacy versus modern reporting and recorded-zero prevalence differ.
        </p>
        <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/data_cleaning.md">
          Read the cleaning decisions ↗
        </a>
      </details>
      <details className="method-note">
        <summary>Statistical uncertainty & unsuccessful analyses</summary>
        <p>
          Index series use fixed 2025 month × weekday weights and equal location
          weights. Matched change intervals use shared four-week circular block
          resampling (1,500 draws), with ≥5 matched dates per weekly slot. The
          primary 30 location/contrast tests use a global BH correction;
          modern-source tests form a separate family. These intervals are
          conditional temporal intervals, not city-population uncertainty.
          Threshold ranges are sensitivity ranges, not confidence intervals.
        </p>
        <p>
          Commercial spatial intervals use block bootstrap; intervals are
          withheld with fewer than six blocks. Unique nearest-sensor capped
          catchments avoid double-counting. No correlation is causal or a
          profitability recommendation. Spatially held-out prediction failed (R²
          −0.482). Clustering was algorithm-sensitive (KMeans/Ward ARI ≈0.306);
          no definitive neighbourhood labels are assigned. Weather is deferred.
        </p>
        <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_methods.md">
          Read the analytical methods ↗
        </a>
      </details>
      <Figure
        id="V14"
        title="The observations behind the story"
        data={visible}
        caption={`${year} · ${name(sensor)} · ten-location historical cohort · Jan 1–Dec 23, no Feb 29 · hour completeness/status only, not pedestrian activity. Blue complete; amber incomplete; violet DST excluded; dark no eligible/outside source span.`}
        meta={coverage.data}

        controls={
          <>
            <div className="controls">
              <Select
                label="Coverage year"
                value={year}
                onChange={(v) => {
                  setYear(+v);
                  setDate(`${v}-01-01`);
                }}
                options={[2021, 2022, 2023, 2024, 2025, 2026]}
              />
              <LocationSelect
                network={false}
                value={sensor}
                onChange={setSensor}
                ids={[2, 3, 9, 24, 41, 54, 58, 62, 67, 72]}
              />
              <Select
                label="Coverage rows"
                value={filter}
                onChange={setFilter}
                options={["all statuses", "eligible only"]}
              />
            </div>
            <label className="control">
              <span>Inspect coverage date</span>
              <input
                type="date"
                min={`${year}-01-01`}
                max={`${year}-12-23`}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          </>
        }
        readout={
          <>
            <div className="legend">
              <span>Blue / complete</span>
              <span>Amber / incomplete</span>
              <span>Violet / DST excluded</span>
              <span>Dark / no eligible or outside span</span>
            </div>
            <p className="readout" aria-live="polite">
              {chosen
                ? `${date} · ${chosen.status} · ${fmt(chosen.completeness_ratio, 3)} completeness · ${chosen.observed_hour_labels} observed hour labels · ${chosen.eligible_primary ? "eligible" : "excluded"}`
                : "No calendar record for this selection (February 29 is omitted). No activity estimate."}
            </p>
          </>
        }
      >
        {coverage.data ? (
          <>
            <Calendar
              dates={visible.map((r) => str(r, "date"))}
              selected={date}
              onSelect={setDate}
              value={(d) => {
                const r = visible.find((r) => r.date === d);
                return r ? num(r, "completeness_ratio") : null;
              }}
              status={(d) =>
                str(
                  visible.find((r) => r.date === d)!,
                  "status",
                )
              }
              label={(d) => {
                const r = visible.find((r) => r.date === d)!;
                return `${d}: ${r.status}; ${fmt(r.completeness_ratio, 3)} completeness, ${r.observed_hour_labels} reported hour labels`;
              }}
            />
          </>
        ) : (
          <Loading error={coverage.error} retry={coverage.retry} />
        )}
      </Figure>
      <div id="sources" className="sources">
        <span className="eyebrow">OFFICIAL DATA / OPEN METHODS</span>
        <h3>Made from public evidence.</h3>
        {m.data ? (
          (
            m.data.parameters.sources as {
              dataset: string;
              url: string;
              publisher: string;
              licence: string;
              accessed: string;
            }[]
          ).map((s) => (
            <div className="source-row" key={s.dataset}>
              <a href={s.url}>{s.dataset} ↗</a>
              <p>
                {s.publisher} · {s.licence} · acquired {s.accessed}
              </p>
            </div>
          ))
        ) : (
          <Loading error={m.error} retry={m.retry} />
        )}
        <p>
          Source: City of Melbourne Open Data. Cleaning, filtering,
          normalization and aggregation by Melbourne in Motion. No publisher
          endorsement is implied. All browser data is a frozen local snapshot;
          the site makes no live upstream requests.
        </p>
        <p>
          Built with React, TypeScript, Vite, selected D3 modules and optional
          Plotly gl3d. System fonts, local assets, no paid API keys or
          application backend.
        </p>
        <div className="controls">
          <a href="https://github.com/MiladNooraei/melbourne-in-motion">
            Explore the repository ↗
          </a>
          <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/data_sources.md">
            Source acquisition & licences ↗
          </a>
          <a href={`${import.meta.env.BASE_URL}data/v1/manifest.json`}>
            Frontend data manifest ↗
          </a>
          <a href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`}>
            Software notices ↗
          </a>
        </div>
      </div>
    </>
  );
}
