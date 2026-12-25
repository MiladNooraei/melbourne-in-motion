import { ChartFrame } from "./ui";
import { useState } from "react";
import { useAsset, rows, num, fmt, type Row } from "./data";
import { Figure, Select, Loading, useName } from "./ui";
import { Lines, scaleLinear } from "./charts";
export default function History() {
  const a = useAsset("history");
  const [mode, setMode] = useState("six-year"),
    [threshold, setThreshold] = useState("0.95/0.9"),
    [sensitivity, setSensitivity] = useState(false),
    [contrast, setContrast] = useState("2026/2025"),
    [sort, setSort] = useState("sensor"),
    [location, setLocation] = useState(0);
  const name = useName();
  if (!a.data) return <Loading error={a.error} retry={a.retry} />;
  const data = a.data;
  const [daily, annual] = threshold.split("/").map(Number);
  const modern = mode === "modern";
  const index = modern
    ? rows(data, "modern_indices")
    : rows(data, "threshold_sensitivity").filter(
        (r) =>
          num(r, "day_threshold") === daily &&
          num(r, "annual_threshold") === annual,
      );
  const key = modern ? "index_2023_100" : "index_2021_100";
  const cohorts = data.parameters.sensitivity_cohorts as {
    day_threshold: number;
    annual_threshold: number;
    sensor_ids: number[];
    n: number;
  }[];
  const cohort = cohorts.find(
    (c) => c.day_threshold === daily && c.annual_threshold === annual,
  )!;
  const modernIDs = [2, 3, 4, 9, 24, 41, 54, 58, 62, 67, 72, 79, 84, 117];
  const [target, base] = (modern ? "2026/2023" : contrast)
    .split("/")
    .map(Number);
  const effects = rows(data, modern ? "modern_effects" : "effects")
    .filter(
      (r) =>
        num(r, "target_year") === target &&
        num(r, "baseline_year") === base &&
        (!location || num(r, "sensor_id") === location),
    )
    .map<Row>((r) => ({ ...r, location: name(num(r, "sensor_id")) }))
    .sort((a, b) =>
      sort === "effect"
        ? num(a, "change_percent") - num(b, "change_percent")
        : num(a, "sensor_id") - num(b, "sensor_id"),
    );
  const interval = rows(
    data,
    modern ? "modern_interval" : "change_intervals",
  ).find((r) => num(r, "target") === target && num(r, "baseline") === base)!;
  // Keep one scale within a contrast, even when the displayed location is filtered.
  const allEffects = rows(data, modern ? "modern_effects" : "effects").filter(
    (r) => num(r, "target_year") === target && num(r, "baseline_year") === base,
  );
  const lo = Math.min(0, ...allEffects.map((r) => num(r, "ci_low"))),
    hi = Math.max(0, ...allEffects.map((r) => num(r, "ci_high")));
  const x = scaleLinear()
    .domain([lo - 5, hi + 5])
    .range([285, 700]);
  const envelope: Row[] = Array.from({ length: 6 }, (_, i) => {
    const values = rows(data, "threshold_sensitivity")
      .filter((r) => num(r, "year") === 2021 + i)
      .map((r) => num(r, "index_2021_100"));
    return {
      year: 2021 + i,
      minimum: Math.min(...values),
      maximum: Math.max(...values),
    };
  });
  return (
    <>
      <Figure
        id="V06"
        title="A higher level. Then, a plateau."
        takeaway="The modern-source check is consistent with stability: −1.23% from 2023 to 2026, with a conditional interval spanning zero."
        data={index}
        caption={`${modern ? "14-location modern source; 2023 = 100" : `${cohort.n}-location sensitivity cohort; 2021 = 100`} · equal-location calendar-standardized index · Jan 1–Dec 23 every year, no Feb 29 or DST transition days · 2026 is partial. No confidence intervals on index levels.`}
        meta={data}
      >
        <div className="controls">
          <Select
            label="Comparison cohort"
            value={mode}
            onChange={(v) => {
              setMode(v);
              setLocation(0);
            }}
            options={["six-year", "modern"]}
          />
          <Select
            label="Daily / annual completeness"
            value={threshold}
            onChange={setThreshold}
            disabled={modern}
            options={cohorts.map(
              (c) => `${c.day_threshold}/${c.annual_threshold}`,
            )}
          />
          <button
            disabled={modern}
            aria-pressed={sensitivity && !modern}
            onClick={() => setSensitivity((v) => !v)}
          >
            Threshold sensitivity range
          </button>
          <button
            onClick={() => {
              setMode("six-year");
              setThreshold("0.95/0.9");
              setSensitivity(false);
            }}
          >
            Reset
          </button>
        </div>
        <Lines
          series={[
            {
              label: modern
                ? "Modern source · baseline 2023"
                : "Selected cohort · baseline 2021",
              data: index,
            },
          ]}
          xKey="year"
          yKey={key}
          xLabel="Year · 2026 partial to 23 Dec"
          yLabel="Standardized movement index"
          baseline={100}
          xTicks={index.map((r) => num(r, "year"))}
          lastLabel="2026 · partial to 23 Dec"
        />
        {sensitivity && !modern && (
          <>
            <p className="notice">
              Sensitivity range across nine choices of threshold and membership;
              this is not a confidence interval.
            </p>
            <Lines
              series={[
                { label: "Minimum across nine choices", data: envelope },
                {
                  label: "Maximum across nine choices",
                  data: envelope.map((r) => ({ ...r, minimum: r.maximum })),
                },
              ]}
              xKey="year"
              yKey="minimum"
              xLabel="Year · Jan 1–Dec 23"
              yLabel="Sensitivity index / 2021 = 100"
            />
          </>
        )}
        <details>
          <summary>See this cohort’s membership</summary>
          <p>
            {(modern ? modernIDs : cohort.sensor_ids).map(name).join(" · ")}
          </p>
        </details>
        <p className="notice">
          The legacy/modern reporting boundary and different recorded-zero
          prevalence limit six-year comparisons. This is not a pre-2021 recovery
          baseline.
        </p>
      </Figure>
      <Figure
        id="V07"
        title="A level average can hide local change"
        data={effects}
        caption={`${target} versus ${base} · ${modern ? 14 : 10} fixed locations · matched weekly-rate change (%) with conditional four-week block-bootstrap 95% intervals · global 30-test q family for primary effects, separate 14-test modern family. These are not index intervals.`}
        meta={data}
      >
        <div className="controls">
          <Select
            label="Matched contrast"
            value={modern ? "2026/2023" : contrast}
            disabled={modern}
            onChange={setContrast}
            options={
              modern ? ["2026/2023"] : ["2026/2025", "2025/2021", "2026/2021"]
            }
          />
          <Select
            label="Display location"
            value={location}
            onChange={(v) => setLocation(+v)}
            options={[
              [0, "All cohort locations"],
              ...(modern
                ? modernIDs
                : [2, 3, 9, 24, 41, 54, 58, 62, 67, 72]
              ).map((id) => [id, name(id)] as [number, string]),
            ]}
          />
          <Select
            label="Order"
            value={sort}
            onChange={setSort}
            options={["sensor", "effect"]}
          />
        </div>
        <p className="stat-line">
          Cohort estimate <strong>{fmt(interval.change_percent, 2)}%</strong> ·
          conditional 95% interval [{fmt(interval.ci_low, 2)}%,{" "}
          {fmt(interval.ci_high, 2)}%]
        </p>
        <ChartFrame>
          <svg
            viewBox={`0 0 760 ${effects.length * 34 + 60}`}
            role="img"
            aria-label="Location matched changes and conditional intervals"
          >
            <line
              className="reference"
              x1={x(0)}
              x2={x(0)}
              y1="10"
              y2={effects.length * 34 + 15}
            />
            {effects.map((r, i) => (
              <g
                key={num(r, "sensor_id")}
                transform={`translate(0 ${i * 34 + 25})`}
              >
                <text x="0">{String(r.location).slice(0, 35)}</text>
                <line
                  x1={x(num(r, "ci_low"))}
                  x2={x(num(r, "ci_high"))}
                  stroke="var(--violet)"
                  strokeWidth="3"
                />
                <circle
                  cx={x(num(r, "change_percent"))}
                  r="5"
                  fill="var(--amber)"
                  tabIndex={0}
                  aria-label={`${r.location}: ${fmt(r.change_percent, 2)}%, interval ${fmt(r.ci_low, 2)} to ${fmt(r.ci_high, 2)}, ${r.matched_days} analysed matched days`}
                >
                  <title>
                    {r.location}: {fmt(r.change_percent, 2)}% [
                    {fmt(r.ci_low, 2)}, {fmt(r.ci_high, 2)}] · {r.matched_days}{" "}
                    matched days; {r.candidate_matched_days} candidate days; q{" "}
                    {fmt(r.bh_q_all_location_contrasts ?? r.bh_q, 5)}
                  </title>
                </circle>
              </g>
            ))}
            {x.ticks(5).map((v) => (
              <text
                key={v}
                x={x(v)}
                y={effects.length * 34 + 48}
                textAnchor="middle"
              >
                {fmt(v, 0)}%
              </text>
            ))}
          </svg>
        </ChartFrame>
        <p>
          Intervals reflect temporal variation conditional on this sample.
          Crossing zero does not prove no change. Filtering the display does not
          alter the testing family.
        </p>
      </Figure>
    </>
  );
}
