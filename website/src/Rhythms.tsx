import { ChartFrame } from "./ui";
import { useState } from "react";
import { useAsset, rows, num, type Row } from "./data";
import { Figure, Select, Loading, MultiLocations, useName, COLORS } from "./ui";
import { Lines } from "./charts";
export default function Rhythms() {
  const a = useAsset("rhythm-locations"),
    h = useAsset("history"),
    dist = useAsset("distributions");
  const [mode, setMode] = useState("profile"),
    [day, setDay] = useState("weekday"),
    [measure, setMeasure] = useState("shape"),
    [selected, setSelected] = useState([3, 9]),
    [frequency, setFrequency] = useState("fraction");
  const name = useName();
  if (!a.data || !h.data || !dist.data)
    return (
      <Loading
        error={a.error || h.error || dist.error}
        retry={() => {
          a.retry();
          h.retry();
          dist.retry();
        }}
      />
    );
  const ids = [
    ...new Set(rows(a.data, "hourly").map((r) => num(r, "sensor_id"))),
  ];
  const historical = [2, 3, 9, 24, 41, 54, 58, 62, 67, 72];
  const allowed = mode === "profile" ? ids : historical;
  const active = selected.filter((id) => allowed.includes(id));
  const hourly = rows(a.data, "hourly").filter(
    (r) => r.is_weekend === (day === "weekend"),
  );
  const local = rows(h.data, "local_indices");
  const field =
    mode === "history"
      ? "index_2021_100"
      : measure === "shape"
        ? "profile_percent"
        : "movements_per_hour";
  const source = mode === "history" ? local : hourly;
  const selectedRows = source.filter((r) =>
    active.includes(num(r, "sensor_id")),
  );
  const hist = rows(dist.data, "histograms").filter(
    (r) =>
      active.includes(num(r, "sensor_id")) &&
      r.is_weekend === (day === "weekend"),
  );
  const exposures = rows(dist.data, "exposures");
  const edges = dist.data.parameters.bin_edges as number[];
  const frequencies = hist.map<
    Row & { bin_start: number; bin_end: number; fraction: number }
  >((r) => ({
    ...r,
    bin_start: edges[num(r, "bin_index")],
    bin_end: edges[num(r, "bin_index") + 1],
    fraction:
      num(r, "days") /
      num(
        exposures.find(
          (e) => e.sensor_id === r.sensor_id && e.is_weekend === r.is_weekend,
        )!,
        "eligible_days",
      ),
  }));
  const maxY =
    Math.max(
      ...frequencies.map((r) =>
        frequency === "fraction" ? r.fraction : num(r, "days"),
      ),
    ) || 1;
  const sharedControls = (
    <>
      <div className="chapter-controls">
        <Select
          label="Comparison mode"
          value={mode}
          onChange={(v) => setMode(v)}
          options={["profile", "history"]}
        />
        <MultiLocations ids={allowed} selected={active} set={setSelected} />
        {active.length !== selected.length && (
          <p className="notice">
            A selected location is outside the ten-location historical cohort.
            Choose an eligible replacement; no historical estimate was
            substituted.
          </p>
        )}
        <div className="controls">
          <Select
            label="Clock day (profiles and spread)"
            value={day}
            onChange={setDay}
            options={["weekday", "weekend"]}
          />
          <Select
            label="Profile unit"
            disabled={mode === "history"}
            value={measure}
            onChange={setMeasure}
            options={["shape", "rate"]}
          />
        </div>
      </div>
    </>
  );
  return (
    <>
      <Figure
        id="V06"
        controls={sharedControls}
        title="One average, many local rhythms"
        data={selectedRows}
        caption={
          mode === "history"
            ? "Primary ten-location cohort · calendar-standardized annual local indices, 2021 = 100 · Jan 1–Dec 23; partial 2026."
            : `2025 complete ordinary days · selected locations · ${day} · ${measure === "shape" ? "normalized 24-hour profile (%)" : "mean movements/hour"}. Historical effects are in V05.`
        }
        meta={mode === "history" ? h.data : a.data}
      >
        {active.length ? (
          <Lines
            series={active.map((id) => ({
              label: name(id),
              data: source.filter((r) => num(r, "sensor_id") === id),
            }))}
            xKey={mode === "history" ? "year" : "hour"}
            yKey={field}
            xLabel={
              mode === "history"
                ? "Year · 2026 partial"
                : "Hour / Melbourne local time"
            }
            yLabel={
              mode === "history"
                ? "Index / 2021 = 100"
                : measure === "shape"
                  ? "Profile / %"
                  : "Movements / hour"
            }
            baseline={mode === "history" ? 100 : undefined}
          />
        ) : (
          <p>No selected location belongs to this cohort. Use Add location.</p>
        )}
      </Figure>
      <Figure
        id="V07"
        title="A typical day is a range, not a promise"
        data={frequencies}
        caption={`2025 ${day} complete days · daily mean hourly rate / location annual mean · ${frequency === "fraction" ? "fraction of eligible observed days" : "observed days per bin"} · 40 fixed bins, no fitted density.`}
        meta={dist.data}

        controls={
          <>
            <MultiLocations ids={allowed} selected={active} set={setSelected} />
            <Select
              label="Clock day"
              value={day}
              onChange={setDay}
              options={["weekday", "weekend"]}
            />
            <Select
              label="Frequency unit"
              value={frequency}
              onChange={setFrequency}
              options={["fraction", "count"]}
            />
          </>
        }
        context={
          <>
            <p>
              Zero-height bins mean no observed day in that interval. They do
              not represent unobserved days or a forecast. Empty periods were
              excluded rather than filled.
            </p>
          </>
        }
      >
        <ChartFrame>
          <svg
            viewBox={`0 0 760 ${active.length * 125 + 55}`}
            role="img"
            aria-label="Stepped empirical daily-rate ridgelines"
          >
            {active.map((id, i) => {
              const bins = frequencies
                .filter((r) => num(r, "sensor_id") === id)
                .sort((a, b) => num(a, "bin_index") - num(b, "bin_index"));
              return (
                <g key={id} transform={`translate(0 ${i * 125})`}>
                  <text x="65" y="20" fill={COLORS[i]}>
                    {name(id)}
                  </text>
                  <line
                    className="reference"
                    x1="65"
                    x2="715"
                    y1="110"
                    y2="110"
                  />
                  {bins.map((r) => {
                    const height =
                      ((frequency === "fraction"
                        ? r.fraction
                        : num(r, "days")) /
                        maxY) *
                      75;
                    return (
                      <rect
                        key={num(r, "bin_index")}
                        x={65 + (r.bin_start / 3.4) * 650}
                        y={110 - height}
                        width={((r.bin_end - r.bin_start) / 3.4) * 650}
                        height={height}
                        fill={COLORS[i]}
                        fillOpacity=".7"
                      >
                        <title>
                          {r.bin_start.toFixed(2)}–{r.bin_end.toFixed(2)} ×
                          annual mean: {r.days} observed days (
                          {(r.fraction * 100).toFixed(1)}%)
                        </title>
                      </rect>
                    );
                  })}
                </g>
              );
            })}
            {[0, 1, 2, 3].map((v) => (
              <text
                key={v}
                x={65 + (v / 3.4) * 650}
                y={active.length * 125 + 20}
                textAnchor="middle"
              >
                {v}×
              </text>
            ))}
          </svg>
        </ChartFrame>
      </Figure>
    </>
  );
}
