import type { EvidenceAsset } from "../contracts/data";
import { fmt, type Row } from "./data";
export default function CommercialDetails({
  id,
  data,
  selection,
  caption,
  extra,
}: {
  id: string;
  data: EvidenceAsset;
  selection: Row[];
  caption: string;
  extra?: EvidenceAsset;
}) {
  const kind = id === "V10" ? "scatter" : id === "V11" ? "mix" : "seats",
    columns = Object.keys(selection[0] ?? {}),
    labels: Record<string, string> = {
      census_year: "Census year",
      clue_small_area: "CLUE area",
      sensor_id: "Sensor ID",
      occupied: "Occupied records",
      vacant: "Vacant-space records",
      seats: "Recorded seats",
      occupied_density: "Occupied records / km²",
      seats_density: "Recorded seats / km²",
      vacancy_share: "Vacant-space share (proportion)",
      retail_share: "Retail share of occupied (proportion)",
      food_share: "Accommodation/food share of occupied (proportion)",
      movements_per_hour: "Mean movements / hour",
      category: "Category",
      records: "Records",
      industry_code: "Source industry code",
      industry_description: "Source industry description",
      indoor: "Indoor seats",
      outdoor: "Outdoor seats",
      total_seats: "Total recorded seats",
    };
  function download(all: boolean) {
    const content = all
      ? { evidence: data, ...(extra ? { additional_evidence: extra } : {}) }
      : {
          caption,
          rows: selection,
          meta: data.meta,
          parameters: data.parameters,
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
  return (
    <>
      <details className="commercial-data">
        <summary>View data &amp; download</summary>
        <p>{caption}</p>
        <div className="commercial-downloads">
          <button onClick={() => download(false)}>
            Download this selection
          </button>
          <button onClick={() => download(true)}>
            Download complete evidence
          </button>
        </div>
        <div
          className="table-scroll table-access"
          role="region"
          tabIndex={0}
          aria-label={`${id} evidence table`}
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
              {selection.map((r, i) => (
                <tr key={i}>
                  {columns.map((k) => (
                    <td key={k}>
                      {["census_year", "sensor_id", "industry_code"].includes(k)
                        ? String(r[k])
                        : fmt(r[k], 2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          JSON downloads preserve full precision. Complete evidence includes
          association rows, intervals, inventory stocks and source metadata;
          detailed-industry mode also includes every exported industry code.
        </p>
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="commercial-guide">
          <section>
            <span className="eyebrow">01 / READ THE EVIDENCE</span>
            <h4>Understanding the visualization</h4>
            {kind === "scatter" ? (
              <>
                <p>
                  Each bubble is a monitored location's 2025 allocated
                  commercial catchment. Bubble area scales with recorded seating
                  capacity; hollow 4px rings indicate zero seats. Select a
                  location from the chart or control; hover previews without
                  losing the held selection.
                </p>
                <p>
                  Spearman's rank correlation (ρ) asks whether locations with
                  higher values of one measure also tend to rank higher on the
                  other. It ranges from −1 to +1; zero means no consistent
                  monotonic ranking, not proof of independence. Correlation is
                  not causation.
                </p>
                <p>
                  The saved conditional 95% spatial interval resamples groups of
                  nearby locations (1,200 block-bootstrap draws). It is withheld
                  below six spatial blocks or ten sites. An interval spanning
                  zero allows both positive and negative associations. The block
                  size changes uncertainty, not the points or the rank
                  correlation. Null predictors are not plotted or filled with
                  zero.
                </p>
                <p>
                  Advanced analysis preserves raw and natural-log ln(1+x) axes
                  and both 500m/1km block choices. Shares are originally
                  proportions; raw-axis ticks display percentages. Log axes
                  transform the original proportions, not those percentages.
                </p>
              </>
            ) : kind === "mix" ? (
              <>
                <p>
                  Colors identify source-derived groups; gray vacant-space
                  records are not an occupied industry. The strip, bars and
                  selected summary share these colors. Click a strip segment to
                  explore its group; select a bar or source code for details.
                </p>
                <p>
                  Counts describe annual establishment records, not unique
                  enterprises or openings/closures. Percentages divide by the
                  records currently displayed: excluding vacant space changes
                  the denominator. The stock summary still reports all source
                  records before the display filter.
                </p>
                <p>
                  Detailed mode preserves twelve leading occupied source codes
                  fixed from 2025, plus Vacant Space (0000) when included. A
                  selected code outside that set is appended, and all codes
                  remain available in the selector, table and download. Colors
                  follow the same broad classification; full original
                  descriptions/codes are preserved.
                </p>
              </>
            ) : (
              <>
                <p>
                  Blue bars are recorded indoor seats; amber bars are outdoor
                  seats. Choose recorded seats or each year's share of total
                  recorded capacity. Hover previews, click holds; arrow keys or
                  the year slider select a year. Exact counts remain in the
                  summary and downloads in both units.
                </p>
                <p>
                  Percentage changes compare the selected area's 2021 and 2025
                  stocks, separately for total, indoor and outdoor seats. They
                  do not change with the inspected year or display unit. A zero
                  starting value yields an unavailable percentage, not an
                  invented infinite growth rate.
                </p>
                <p>
                  Recorded seating is capacity, not actual occupancy, visits,
                  turnover or profitability. Annual stocks must not be added
                  across years to claim one year's capacity.
                </p>
              </>
            )}
          </section>
          <section>
            <span className="eyebrow">02 / THE SAMPLE</span>
            <h4>Data &amp; coverage</h4>
            {kind === "scatter" ? (
              <>
                <p>
                  2025 cross-section only, 26 qualifying pedestrian locations;
                  available-pair n is shown for each measure. Means use the
                  validated pedestrian completeness rules. Geographic reference
                  positions are provisional, not certified historical positions.
                </p>
                <p>
                  At each selected 150/250/400m cap, each establishment/seating
                  record is allocated once to its nearest eligible sensor; ties
                  go to the lowest sensor ID. Non-overlapping capped
                  nearest-sensor areas use a 10m integration grid with no
                  municipal boundary clipping. These are not overlapping
                  circular counts or travel-time catchments.
                </p>
              </>
            ) : (
              <>
                <p>
                  Annual CLUE source stocks, 2021–2025, across the entire
                  published reporting area or a supplied CLUE small area. These
                  inventories are broader than the sensor cohort. V11 and V12
                  share area selection, with independent year, unit and display
                  controls.
                </p>
                <p>
                  Individual industry codes are exported citywide only. While
                  detailed mode is active V11's area control is disabled; its
                  scope stays all CLUE areas, and V12 can retain a different
                  shared area. Returning to broad groups restores that area. No
                  small-area code counts are inferred.
                </p>
              </>
            )}
            <p>
              Retail uses codes 3900–4399; accommodation/food uses 4400–4599;
              other occupied records use other source codes. Code 0000 is Vacant
              Space. Original source categories and definitions remain available
              in the complete evidence.
            </p>
          </section>
          <section>
            <span className="eyebrow">03 / KEEP IN MIND</span>
            <h4>Source &amp; limitations</h4>
            <p>
              City of Melbourne Open Data: CLUE business establishments and
              café/restaurant/bistro seating, plus the Pedestrian Counting
              System. Acquired 26 December 2026; CC BY per official portals. See{" "}
              <a href="#methods">Methods &amp; sources</a>.
            </p>
            <p>
              Building centroids, unverified historical sensor positions,
              unclipped boundaries, detection-zone differences and spatial
              confounding limit these comparisons. Missing movement is excluded,
              never treated as zero.
            </p>
            {kind === "scatter" && (
              <p>
                The fixed four-feature Ridge model's spatially held-out log-rate
                R² is{" "}
                {fmt(
                  (
                    data.parameters.spatial_model as {
                      spatial_cv_log_rate_r2: number;
                    }
                  ).spatial_cv_log_rate_r2,
                  3,
                )}{" "}
                (25 locations, 5 spatial groups). It performed worse than the
                mean-prediction benchmark on this evaluation. This is an
                unsuccessful prediction result, not a tool for choosing
                profitable sites. It is not recalculated by the chart controls.
              </p>
            )}
            <p>
              Vacant-space records are not a property or retail vacancy rate. No
              dataset here measures spending, commercial demand, financial
              success or actual seat use; no causal or profitability conclusions
              follow.
            </p>
            <p>
              <a href="https://github.com/MiladNooraei/melbourne-in-motion/blob/main/docs/eda_report.md#5-commercial-activity-and-spatial-relationships">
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
