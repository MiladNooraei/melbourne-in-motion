import { useState } from "react";
import { useAsset, rows, num, fmt, type Row } from "./data";
import { Figure, Select, Loading, LocationSelect } from "./ui";
import { Bars, Lines, weekdays } from "./charts";
export default function Night() {
  const a = useAsset("night");
  const [definition, setDefinition] = useState("20–06"),
    [year, setYear] = useState(2025),
    [location, setLocation] = useState(0),
    [shares, setShares] = useState("all");
  if (!a.data) return <Loading error={a.error} retry={a.retry} />;
  const nights = rows(a.data, location ? "location_nights" : "night_of_week")
    .filter(
      (r) =>
        r.definition === definition &&
        num(r, "year") === year &&
        (!location || num(r, "sensor_id") === location),
    )
    .map<Row>((r) => ({
      ...r,
      evening: weekdays[num(r, "night_dow") - 1],
      movements_per_hour: r.rate ?? r.mean_location_rate,
      total_sensor_nights: rows(a.data!, "location_nights")
        .filter(
          (s) =>
            s.definition === definition &&
            num(s, "year") === year &&
            s.night_dow === r.night_dow &&
            (!location || num(s, "sensor_id") === location),
        )
        .reduce((sum, s) => sum + num(s, "nights"), 0),
    }))
    .sort((a, b) => num(a, "night_dow") - num(b, "night_dow"));
  const shareRows = rows(a.data, "shares")
    .map<Row>((r) => ({
      ...r,
      percent: num(r, "mean_location_night_share") * 100,
    }))
    .filter((r) => shares === "all" || r.definition === shares);
  return (
    <>
      <Figure
        id="V08"
        title="Friday night does not end at midnight"
        takeaway="Friday/Saturday nights average 1.83× Monday–Thursday at the median fixed-cohort location in 2025 (20–06 definition)."
        data={nights}
        caption={`${year} · ${location ? "one location" : "10 locations, equal weight"} · evening-anchored ${definition} · mean movements/hour; complete nights only, evening dates Jan 1–Dec 22, excluding DST and Feb 29. 2026 is partial.`}
        meta={a.data}

        controls={
          <>
            <div className="controls">
              <Select
                label="Night definition"
                value={definition}
                onChange={setDefinition}
                options={["20–06", "18–06", "22–04"]}
              />
              <Select
                label="Year"
                value={year}
                onChange={(v) => setYear(+v)}
                options={[2021, 2022, 2023, 2024, 2025, 2026]}
              />
              <LocationSelect
                value={location}
                onChange={setLocation}
                ids={[2, 3, 9, 24, 41, 54, 58, 62, 67, 72]}
              />
            </div>
          </>
        }
        readout={
          <>
            <div className="midnight">
              <span>Friday evening</span>
              <strong>00:00</strong>
              <span>Saturday morning → Friday night</span>
            </div>
          </>
        }
        context={
          <>
            <p>
              Windows contain{" "}
              {definition === "18–06" ? 12 : definition === "22–04" ? 6 : 10}{" "}
              hours. Rates account for the different durations; totals would not
              be comparable.
            </p>
            {location > 0 && (
              <p>
                Observed nights by evening weekday:{" "}
                {nights
                  .map((r) => `${r.evening} ${fmt(r.nights, 0)}`)
                  .join(" · ")}
                .
              </p>
            )}
          </>
        }
      >
        <Bars
          data={nights}
          valueKey="movements_per_hour"
          labelKey="evening"
          unit="Mean movements / hour"
          color="#BBA5FF"
        />
      </Figure>
      <Figure
        id="V09"
        title="A stable share is not a stable volume"
        data={shareRows}
        caption="10 fixed locations · equal-location mean clock-day nighttime share (%) · matched Jan 1–Dec 23, complete days · 2026 partial. Clock-day shares differ from evening-anchored rates. No individual-location shares or CIs are available."
        meta={a.data}

        controls={
          <>
            <Select
              label="Share definition"
              value={shares}
              onChange={setShares}
              options={["all", "20–06", "18–06", "22–04"]}
            />
          </>
        }
        context={
          <>
            <p>
              Under 20–06, the endpoint share is about 15% in both 2021 and
              2026. This is a timing measure, with no spending or revenue
              inference.
            </p>
          </>
        }
      >
        <Lines
          series={(shares === "all"
            ? ["20–06", "18–06", "22–04"]
            : [shares]
          ).map((d) => ({
            label: d,
            data: shareRows.filter((r) => r.definition === d),
          }))}
          xKey="year"
          yKey="percent"
          xLabel="Year · 2026 partial"
          yLabel="Clock-day night share / %"
        />
      </Figure>
    </>
  );
}
