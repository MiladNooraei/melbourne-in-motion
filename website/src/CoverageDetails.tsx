import type { EvidenceAsset } from "../contracts/data";
import { type Row, fmt } from "./data";
import { coverageLabel, REPO } from "./methods-data";
import { humanDate } from "./anomaly-data";
export default function CoverageDetails({
  asset,
  records,
  date,
  filter,
  name,
}: {
  asset: EvidenceAsset;
  records: Row[];
  date: string;
  filter: string;
  name: string;
}) {
  const displayed = records.filter(
    (r) => filter === "all statuses" || r.eligible_primary === true,
  );
  function download(full: boolean) {
    const blob = new Blob(
        [
          JSON.stringify(
            full
              ? asset
              : {
                  year: asset.meta.period,
                  location: name,
                  held_date: date,
                  display_filter: filter,
                  rows: displayed,
                },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = `melbourne-in-motion-v14-${full ? "evidence" : "selection"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <details>
        <summary>View data &amp; download</summary>
        <p>
          {name} · {humanDate(String(asset.meta.period.start))}–
          {humanDate(String(asset.meta.period.end))}. JSON preserves original
          values and full precision.
        </p>
        <div className="coverage-downloads">
          <button onClick={() => download(false)}>
            Download coverage selection
          </button>
          <button onClick={() => download(true)}>
            Download complete year evidence
          </button>
        </div>
        <div
          className="coverage-table"
          tabIndex={0}
          role="region"
          aria-label="Scrollable observation coverage table"
        >
          <table>
            <caption>
              Coverage records · {displayed.length} displayed days · not
              pedestrian activity
            </caption>
            <thead>
              <tr>
                {[
                  "Date",
                  "Coverage status",
                  "Completeness",
                  "Observed hour labels",
                  "Historical eligibility",
                ].map((t) => (
                  <th key={t} scope="col">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayed.map((r) => (
                <tr key={String(r.date)}>
                  <th scope="row">{humanDate(String(r.date))}</th>
                  <td>{coverageLabel(r).split(";")[0]}</td>
                  <td>
                    {r.completeness_ratio === null
                      ? "Unavailable"
                      : fmt(Number(r.completeness_ratio) * 100, 2) + "%"}
                  </td>
                  <td>{fmt(r.observed_hour_labels, 0)}</td>
                  <td>{r.eligible_primary ? "Eligible" : "Excluded"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="methods-reading-guide">
          <section>
            <span className="eyebrow">01 / INTERPRETATION</span>
            <h4>Understanding the visualization</h4>
            <p>
              Colors describe observation status, not footfall. Complete means
              the stored completeness ratio is 1; incomplete is a partial day.
              Purple marks DST exclusions; gray marks no eligible hours, and
              dark cells mean outside the observed span. Those last two states
              are different: a zero coverage ratio is not zero pedestrian
              movement.
            </p>
            <p>
              Gold holds a date; white previews it. The annual view and larger
              month buttons share dates. Use arrows, Home/End and Enter. The
              table supplies the same evidence without color.
            </p>
          </section>
          <section>
            <span className="eyebrow">02 / COMPARABILITY</span>
            <h4>Data &amp; coverage</h4>
            <p>
              Ten fixed historical locations, 2021–2026. Each calendar spans 1
              January–23 December, omits 29 February, and retains DST rows as
              exclusions. 2026 is partial. Melbourne local calendar dates are
              used; UTC is only used for date arithmetic.
            </p>
            <p>
              The historical rule needs ≥95% daily completeness and ≥90% annual
              eligible-day coverage. A 23-hour ordinary day can qualify. Status
              counts and excluded-day counts overlap; excluded means the stored
              primary eligibility flag is false. Counts always use all
              matched-calendar rows for the selected location before display
              filtering.
            </p>
          </section>
          <section>
            <span className="eyebrow">03 / LIMITATIONS</span>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Pedestrian Counting System; acquired 26 December
              2026, CC BY per official portal. Coverage is derived from the
              unchanged completeness output. Observed hour labels and
              completeness are source fields; no activity values exist in this
              asset.
            </p>
            <p>
              High coverage does not establish device accuracy or geographic
              reliability. Known relocation and metadata problems are screened
              out of the cohort, but reference coordinates remain provisional.
              Null coverage stays unavailable. Missing observations are never
              converted to zero movement.
            </p>
            <p>
              <a href={`${REPO}/blob/main/docs/data_cleaning.md`}>
                Cleaning decisions ↗
              </a>{" "}
              ·{" "}
              <a href={`${REPO}/blob/main/docs/eda_methods.md`}>
                Analytical definitions ↗
              </a>
            </p>
          </section>
        </div>
      </details>
    </>
  );
}
