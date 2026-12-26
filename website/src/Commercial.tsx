import { ChartFrame } from "./ui";
import { useState } from "react";
import { useAsset, rows, num, str, fmt, type Row } from "./data";
import { Figure, Select, Loading, useName, COLORS } from "./ui";
import { Axes, Bars, scaleLinear, max, W, H, L, R, T, B } from "./charts";
export default function Commercial() {
  const a = useAsset("commercial"),
    geo = useAsset("locations");
  const [radius, setRadius] = useState(250),
    [variable, setVariable] = useState("occupied_density"),
    [block, setBlock] = useState(500),
    [scale, setScale] = useState("raw"),
    [focus, setFocus] = useState(2),
    [year, setYear] = useState(2025),
    [area, setArea] = useState("All CLUE areas"),
    [vacant, setVacant] = useState("include"),
    [detail, setDetail] = useState("broad"),
    [stockUnit, setStockUnit] = useState("count");
  const industry = useAsset(detail === "code" ? "industry-detail" : null);
  const name = useName();
  if (!a.data || !geo.data)
    return (
      <Loading
        error={a.error || geo.error}
        retry={() => {
          a.retry();
          geo.retry();
        }}
      />
    );
  const data = a.data;
  const scatter = rows(data, "catchments_2025")
    .filter((r) => num(r, "radius_m") === radius)
    .map<Row>((r) => ({
      ...r,
      movements_per_hour: rows(geo.data!, "locations").find(
        (g) => g.sensor_id === r.sensor_id,
      )!.movements_per_hour,
      location: name(num(r, "sensor_id")),
    }));
  const association = rows(data, "associations").find(
    (r) =>
      r.variable === variable &&
      num(r, "radius_m") === radius &&
      num(r, "spatial_block_m") === block,
  );
  const transform = (v: number) => (scale === "raw" ? v : Math.log1p(v));
  const x = scaleLinear()
    .domain([0, max(scatter, (r) => transform(num(r, variable))) || 1])
    .nice()
    .range([L, W - R]);
  const y = scaleLinear()
    .domain([
      0,
      max(scatter, (r) => transform(num(r, "movements_per_hour"))) || 1,
    ])
    .nice()
    .range([H - B, T]);
  const biggest = max(scatter, (r) => num(r, "seats")) || 1;
  const active = scatter.find((r) => num(r, "sensor_id") === focus)!;
  const areas = [
    ...new Set(rows(data, "area_stocks").map((r) => str(r, "clue_small_area"))),
  ];
  const sourceRows = rows(data, "composition_groups").filter(
    (r) =>
      num(r, "census_year") === year &&
      (area === "All CLUE areas" || r.clue_small_area === area) &&
      (vacant === "include" || r.category !== "vacant_space"),
  );
  const grouped: Row[] = Array.from(
    new Set(sourceRows.map((r) => str(r, "category"))),
  ).map((category) => ({
    category,
    records: sourceRows
      .filter((r) => r.category === category)
      .reduce((s, r) => s + num(r, "records"), 0),
  }));
  const codeRows = industry.data
    ? rows(industry.data, "industry")
        .filter(
          (r) =>
            num(r, "census_year") === year &&
            (vacant === "include" || r.industry_code !== "0000"),
        )
        .sort((a, b) => num(b, "establishments") - num(a, "establishments"))
    : [];
  const fixedCodes = industry.data
    ? rows(industry.data, "industry")
        .filter(
          (r) => num(r, "census_year") === 2025 && r.industry_code !== "0000",
        )
        .sort((a, b) => num(b, "establishments") - num(a, "establishments"))
        .slice(0, 12)
        .map((r) => r.industry_code)
    : [];
  const codeBars = codeRows
    .filter(
      (r) => fixedCodes.includes(r.industry_code) || r.industry_code === "0000",
    )
    .map((r) => ({
      category: `${r.industry_code} · ${r.industry_description}`,
      records: r.establishments,
    }));
  const composition =
    detail === "broad"
      ? grouped
      : codeRows.map((r) => ({
          category: `${r.industry_code} · ${r.industry_description}`,
          records: r.establishments,
        }));
  const stocks = rows(
    data,
    area === "All CLUE areas" ? "city_stocks" : "area_stocks",
  ).filter((r) => area === "All CLUE areas" || r.clue_small_area === area);
  const stockRows = stocks.map<Row>((r) => ({
    ...r,
    indoor_value:
      stockUnit === "count"
        ? num(r, "indoor")
        : (num(r, "indoor") / num(r, "total_seats")) * 100,
    outdoor_value:
      stockUnit === "count"
        ? num(r, "outdoor")
        : (num(r, "outdoor") / num(r, "total_seats")) * 100,
  }));
  const seatMax =
    max(stockRows, (r) =>
      Math.max(num(r, "indoor_value"), num(r, "outdoor_value")),
    ) || 1;
  const sharedControls = (
    <>
      <div className="chapter-controls controls">
        <Select
          label="Census year (composition)"
          value={year}
          onChange={(v) => setYear(+v)}
          options={[2021, 2022, 2023, 2024, 2025]}
        />
        <Select
          label="CLUE small area"
          disabled={detail === "code"}
          value={area}
          onChange={setArea}
          options={["All CLUE areas", ...areas]}
        />
        <Select
          label="Vacant Space records"
          value={vacant}
          onChange={setVacant}
          options={["include", "exclude"]}
        />
        <Select
          label="Industry detail"
          value={detail}
          onChange={(v) => {
            setDetail(v);
            if (v === "code") setArea("All CLUE areas");
          }}
          options={["broad", "code"]}
        />
      </div>
    </>
  );
  return (
    <>
      <Figure
        id="V10"
        title="Context, not a commercial crystal ball"
        takeaway="The observed associations are modest. Broad spatial uncertainty and a failed held-out prediction limit what they can tell us."
        data={scatter}
        caption={`2025 only · 26 monitored catchments · radius ${radius}m · unique nearest qualifying sensor allocation, ties lowest ID · x: ${variable.replaceAll("_", " ")}; y: movements/hour · bubble area: recorded seats. ${scale === "raw" ? "Raw" : "log1p transformed"} axes.`}
        meta={data}

        controls={
          <>
            <div className="controls">
              <Select
                label="Catchment radius / m"
                value={radius}
                onChange={(v) => setRadius(+v)}
                options={[150, 250, 400]}
              />
              <Select
                label="Inventory measure"
                value={variable}
                onChange={setVariable}
                options={[
                  "occupied_density",
                  "seats_density",
                  "retail_share",
                  "food_share",
                  "vacancy_share",
                ]}
              />
              <Select
                label="Spatial block / m"
                value={block}
                onChange={(v) => setBlock(+v)}
                options={[500, 1000]}
              />
              <Select
                label="Axis scale"
                value={scale}
                onChange={setScale}
                options={["raw", "log1p"]}
              />
            </div>
          </>
        }
        readout={
          <>
            <p className="readout" aria-live="polite">
              {active.location} · {fmt(active[variable], 3)}{" "}
              {variable.endsWith("density") ? "per km²" : "fraction"} ·{" "}
              {fmt(active.movements_per_hour)} movements/hour ·{" "}
              {fmt(active.seats, 0)} seats.
            </p>
            {association ? (
              <p className="notice">
                Spearman ρ = {fmt(association.spearman_rho, 3)} · n ={" "}
                {association.n} · {association.spatial_blocks} spatial blocks ·{" "}
                {association.ci_low === null
                  ? "95% interval withheld: fewer than six spatial blocks."
                  : `conditional spatial 95% interval [${fmt(association.ci_low, 3)}, ${fmt(association.ci_high, 3)}]`}
              </p>
            ) : (
              <p className="notice">
                No association or interval was computed for this predictor.
                Points remain descriptive.
              </p>
            )}
          </>
        }
        context={
          <>
            <details>
              <summary>Why this cannot recommend a business location</summary>
              <p>
                Densities use a 10m integration grid of non-overlapping capped
                nearest-sensor areas, without a municipal boundary clip.
                Building centroids, provisional sensor coordinates and spatial
                confounding limit inference. Vacant Space share is not a retail
                vacancy rate.
              </p>
              <p>
                The spatially held-out log-rate regression scored R² = −0.482
                (n=25, five groups). Its poor generalization offers no supported
                prediction tool. More recorded seats do not demonstrate higher
                revenue or profitability.
              </p>
            </details>
          </>
        }
      >
        <ChartFrame>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            role="img"
            aria-label="Exploratory inventory–movement scatter"
          >
            <Axes
              x={x}
              y={y}
              xLabel={`${scale === "log1p" ? "log1p " : ""}${variable.endsWith("density") ? "Inventory / km²" : "Inventory fraction (0–1)"}`}
              yLabel={`${scale === "log1p" ? "log1p " : ""}Movements / hour`}
            />
            {scatter
              .filter((r) => r[variable] !== null)
              .map((r) => (
                <circle
                  key={num(r, "sensor_id")}
                  cx={x(transform(num(r, variable)))}
                  cy={y(transform(num(r, "movements_per_hour")))}
                  r={
                    num(r, "seats") === 0
                      ? 4
                      : 18 * Math.sqrt(num(r, "seats") / biggest)
                  }
                  fill={
                    num(r, "seats") === 0
                      ? "transparent"
                      : r.sensor_id === focus
                        ? "var(--amber)"
                        : "var(--blue)"
                  }
                  fillOpacity=".6"
                  stroke="var(--text)"
                  tabIndex={0}
                  aria-label={`${r.location}: ${fmt(r[variable], 3)}, ${fmt(r.movements_per_hour)} movements/hour; ${r.seats} seats`}
                  onFocus={() => setFocus(num(r, "sensor_id"))}
                  onMouseEnter={() => setFocus(num(r, "sensor_id"))}
                  onClick={() => setFocus(num(r, "sensor_id"))}
                >
                  <title>
                    {r.location} · {fmt(r[variable], 3)} ·{" "}
                    {fmt(r.movements_per_hour)} movements/hour · {r.seats} seats
                  </title>
                </circle>
              ))}
          </svg>
        </ChartFrame>
      </Figure>

      <Figure
        id="V11"
        controls={sharedControls}
        title="The recorded commercial mix"
        data={composition}
        caption={`${year} · ${detail === "code" ? "Citywide individual source codes; small-area control disabled" : area + " · source-derived broad groups"} · establishment records · Vacant Space ${vacant === "include" ? "included (not an occupied industry)" : "excluded"}.`}
        meta={data}
      >
        {detail === "code" ? (
          industry.data ? (
            <>
              <p>
                Fixed twelve leading occupied source codes (ranked in 2025),
                plus Vacant Space when included. All remaining codes stay in the
                full table and download; the plotted subset is not the full
                inventory.
              </p>
              <Bars
                data={codeBars}
                valueKey="records"
                labelKey="category"
                unit="Establishment records"
              />
            </>
          ) : (
            <Loading error={industry.error} retry={industry.retry} />
          )
        ) : (
          <>
            <div
              className="composition-bar"
              aria-label="Composition of records"
            >
              {grouped.map((r, i) => (
                <span
                  key={str(r, "category")}
                  style={{
                    flex: num(r, "records"),
                    background: COLORS[i % 3],
                    opacity: i === 3 ? 0.5 : 1,
                  }}
                  title={`${r.category}: ${r.records}`}
                />
              ))}
            </div>
            <Bars
              data={grouped}
              valueKey="records"
              labelKey="category"
              unit="Establishment records"
            />
          </>
        )}
      </Figure>
      <Figure
        id="V12"
        title="Indoor capacity rose. Outdoor capacity fell."
        takeaway="Citywide recorded seating increased 2.08% from 2021 to 2025: indoor +3.51%, outdoor −4.61%."
        data={stockRows}
        caption={`${area} · annual CLUE hospitality seating stocks, 2021–2025 · ${stockUnit === "count" ? "recorded seats" : "% of that year’s total seats"}. Stocks are never summed across years.`}
        meta={data}

        controls={
          <>
            <Select
              label="CLUE small area"
              value={area}
              onChange={setArea}
              options={["All CLUE areas", ...areas]}
            />
            <Select
              label="Capacity unit"
              value={stockUnit}
              onChange={setStockUnit}
              options={["count", "share"]}
            />
          </>
        }
        context={
          <>
            <p>
              Annual recorded capacities describe inventory. They do not measure
              seats occupied, customers, business births or financial
              performance.
            </p>
          </>
        }
      >
        <div className="legend">
          <span style={{ color: COLORS[0] }}>■ Indoor</span>
          <span style={{ color: COLORS[2] }}>■ Outdoor</span>
        </div>
        <ChartFrame>
          <svg
            viewBox="0 0 760 360"
            role="img"
            aria-label="Indoor and outdoor annual seating capacities"
          >
            {stockRows.map((r, i) => (
              <g
                key={num(r, "census_year")}
                transform={`translate(${95 + i * 130} 0)`}
              >
                {["indoor_value", "outdoor_value"].map((field, j) => (
                  <rect
                    key={field}
                    x={j * 35}
                    y={295 - (num(r, field) / seatMax) * 245}
                    width="28"
                    height={(num(r, field) / seatMax) * 245}
                    fill={COLORS[j === 0 ? 0 : 2]}
                  >
                    <title>
                      {r.census_year} {field.split("_")[0]}: {fmt(r[field], 2)}{" "}
                      {stockUnit === "count" ? "seats" : "%"}
                    </title>
                  </rect>
                ))}
                <text y="325" x="30" textAnchor="middle">
                  {r.census_year}
                </text>
              </g>
            ))}
          </svg>
        </ChartFrame>
      </Figure>
    </>
  );
}
