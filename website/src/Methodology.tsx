import ChapterLabel from "./ChapterLabel";
import { INTEGRATED_OBSERVATIONS, REPO } from "./methods-data";
import { fmt } from "./data";
export default function Methodology() {
  return (
    <section id="methodology" aria-labelledby="methods-heading">
      <div className="methods-opening">
        <div>
          <ChapterLabel
            number="08 /"
            question="What makes these comparisons credible?"
          />
          <h2 id="methods-heading">How This Was Measured</h2>
          <p>
            The network is not the city. Comparable places, honest gaps and
            visible uncertainty make the story possible.
          </p>
        </div>
        <aside>
          <span>THE INTEGRATED EVIDENCE</span>
          <strong>{fmt(INTEGRATED_OBSERVATIONS, 0)}</strong>
          <p>
            hourly observations · 113 sensor IDs across 2021–2026, not
            necessarily operating at once.
          </p>
        </aside>
      </div>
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

      <div className="methods-technical-extra">
        <details className="method-note">
          <summary>
            Profiles, nights, commercial records & anomaly screening
          </summary>
          <div className="methods-tech-grid">
            <section>
              <h4>Rhythms & nights</h4>
              <p>
                2025 profiles average location-normalized shapes equally. Daily
                shares describe timing, not absolute movement. Contemporary
                locations require ≥90% annual coverage on complete ordinary
                24-hour days. Evening-anchored nights require all selected night
                hours, including the next morning; clock-day shares are a
                different measure. Median-location ratios and ratios of network
                means are different aggregations.
              </p>
            </section>
            <section>
              <h4>Commercial stocks & geography</h4>
              <p>
                CLUE annual records and recorded seating are stocks, not
                openings, closures, utilization or revenue. Vacant-space records
                are not a property vacancy rate. The 2025 cross-section
                allocates each record to one nearest eligible sensor per radius,
                with deterministic ties. Capped catchments use a 10 m
                integration grid without municipal clipping; barriers and
                centroid positions limit interpretation.
              </p>
            </section>
            <section>
              <h4>Unusual observations</h4>
              <p>
                Same sensor and weekday within ±84 days, excluding the nearest
                ±7; ≥8 reference days and ≥20 reference movements/hour. Complete
                ordinary days only. Log(1+rate) deviations use the local median
                and max(1.4826 × MAD, 0.05). Network medians need ten scores.
                Future references make this retrospective; thresholds 4/5 screen
                candidates, not significance. Full hourly evidence is not
                exported.
              </p>
            </section>
          </div>
          <a href={`${REPO}/blob/main/docs/eda_methods.md`}>
            Full definitions, estimands and testing families ↗
          </a>
        </details>
      </div>
    </section>
  );
}
