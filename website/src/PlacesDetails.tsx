import { useState } from "react";
import { downloadPlaces, movementText, type Place } from "./places-data";
import { hourLabel } from "./v01-data";
export default function PlacesDetails({
  points,
  hour,
  weekend,
  domain,
}: {
  points: Place[];
  hour: number;
  weekend: boolean;
  domain: number;
}) {
  const [technical, setTechnical] = useState(false);
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [JSON.stringify(downloadPlaces(points, hour, weekend), null, 2)],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "melbourne-in-motion-places.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <details className="places-data">
        <summary>View data &amp; download</summary>
        <p>
          2025 · {weekend ? "Weekends" : "Weekdays"} · {hourLabel(hour)} –{" "}
          {hourLabel(hour + 1)} · Melbourne local time. The display is rounded;
          the download retains saved precision.
        </p>
        <div className="controls">
          <button onClick={download}>Download data (JSON)</button>
          <label>
            <input
              type="checkbox"
              checked={technical}
              onChange={(e) => setTechnical(e.target.checked)}
            />
            Show observation and coordinate details
          </label>
        </div>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Monitored location rates and source references"
        >
          <table>
            <caption>
              26 qualifying monitored locations · 2025 mean movements per
              observed hour
            </caption>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Location</th>
                <th scope="col">Mean movements / hour</th>
                <th scope="col">Rank change</th>
                {technical && (
                  <>
                    <th scope="col">Observed hours in bin</th>
                    <th scope="col">Complete days</th>
                    <th scope="col">Latitude</th>
                    <th scope="col">Longitude</th>
                    <th scope="col">Sensor reference</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.id}>
                  <td>{p.rank ?? "—"}</td>
                  <th scope="row">{p.name}</th>
                  <td>
                    {p.value === null ? "Not available" : p.value.toFixed(1)}
                  </td>
                  <td>
                    {p.rankChange === null
                      ? "—"
                      : p.rankChange > 0
                        ? "↑ " + p.rankChange
                        : p.rankChange < 0
                          ? "↓ " + Math.abs(p.rankChange)
                          : "Unchanged"}
                  </td>
                  {technical && (
                    <>
                      <td>{p.observations ?? "Not available"}</td>
                      <td>{p.completeDays}</td>
                      <td>{p.latitude}</td>
                      <td>{p.longitude}</td>
                      <td>{p.id}</td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <details>
        <summary>How to read this chart</summary>
        <div className="places-guide-grid">
          <div>
            <h4>Understanding the visualization</h4>
            <p>
              All three views use the same mean movement rates and a fixed 0–
              {movementText(domain)} scale across the 48 weekday/weekend hourly
              profiles. Blue is an ordinary location; gold is the selected
              location. Hover previews; click or press Enter to select.
            </p>
            <p>
              Circle area is proportional to the rate above a 3.5-pixel minimum
              radius. Smaller values (including an observed zero) retain that
              minimum for visibility; exact values are in the insight and table.
              Zooming changes geography, not marker size or the rate scale.
            </p>
            <p>
              3D columns use their exact reference centers. Their 76-metre-wide
              bases are visual glyphs, not building footprints or demand areas.
              Height is movements/hour, not physical elevation. Street, river
              and park geometry is context, never interpolated pedestrian
              activity.
            </p>
            <p>
              Rankings are top 10 by default, plus the selected location if
              outside that group. Show all displays all 26. Ties use ascending
              sensor ID. Δ rank compares the previous clock-hour profile in the
              same day type; no preceding-hour comparison is made at midnight.
              The insight compares with the median of location mean rates at the
              same selected time.
            </p>
            <p>
              Morning commute (8 AM), Midday (12 PM), Evening rush (5 PM) and
              Late night (11 PM) are exploration presets, not universal peaks.
              Playback advances saved hourly profiles; it does not show
              individual journeys. It pauses offscreen or when the page is
              hidden. Reduced motion removes the ranking transitions.
            </p>
          </div>
          <div>
            <h4>Data &amp; coverage</h4>
            <p>
              <strong>1 January – 31 December 2025</strong> is the latest full
              calendar year in the validated snapshot; 2026 is partial. All
              times are Melbourne local time.
            </p>
            <p>
              The 26 qualifying locations passed the conservative
              metadata/stability screen and complete 24-hour observation
              coverage on at least 90% of 2025’s 363 ordinary days. The rates
              are the existing saved per-location/day-type/hour means, not a
              recalculated city total.
            </p>
            <p>
              <strong>
                Coordinates are provisional reference positions captured 26
                December 2026, not certified historical locations.
              </strong>{" "}
              No sensor is moved, snapped to a road or geographically jittered.
              Zoom, the nearby-location picker, the location selector and
              rankings make overlapping points discoverable.
            </p>
            <p>
              Missing observations remain unavailable, never zero-filled. Exact
              observed-hour counts, complete-day counts, source sensor
              references and original coordinates are in the supporting table
              and download.
            </p>
          </div>
          <div>
            <h4>Source &amp; limitations</h4>
            <p>
              Pedestrian data: City of Melbourne Open Data, Pedestrian Counting
              System; acquired 26 December 2026. Cleaned and aggregated by
              Melbourne in Motion. CC BY per source portal; no endorsement
              implied.
            </p>
            <p>
              Map context: © State of Victoria (Department of Transport and
              Planning), Vicmap Transport, Hydro and Features of Interest, CC BY
              4.0. Downloaded as a bounded extract on 26 December 2026; clipped,
              simplified and labelled for this publication. It is contemporary
              context, not a certified 2025 basemap. All geographical assets are
              hosted locally. Adjoining streets provide orientation; the map
              extent is not the municipal boundary or sensor coverage area.
            </p>
            <p>
              These monitored points are a purposive sample, not a census of
              every Melbourne street. No activity is inferred between sensors,
              and descriptive rates have no estimated confidence intervals.
              Movements are not unique people, customers, commercial demand or
              revenue.
            </p>
            <p>
              <a href="https://www.land.vic.gov.au/maps-and-spatial/spatial-data/vicmap-catalogue">
                Official Vicmap sources ↗
              </a>{" "}
              ·{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0 ↗
              </a>{" "}
              · <a href="#methods">Methodology &amp; sources</a>
            </p>
          </div>
        </div>
      </details>
    </>
  );
}
