import { useState } from "react";
import { useAsset, rows, num, str, fmt, type Row } from "./data";
import { Loading, useName } from "./ui";
import CommercialFrame from "./CommercialFrame";
import CommercialScatter from "./CommercialScatter";
import CommercialMix from "./CommercialMix";
import CommercialCapacity from "./CommercialCapacity";
import CommercialDetails from "./CommercialDetails";
import {
  ALL_AREAS,
  CATEGORIES,
  MEASURES,
  category,
  codeCategory,
  broadComposition,
  compositionTotals,
  industryRows,
  leadingCodes,
  stocksFor,
  capacityChanges,
  capacityStory,
  scatterRows,
  signed,
} from "./commercial-data";
import { commercialInterpretation } from "./commercial-story";
import "./commercial.css";
function Segment({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (s: string) => void;
}) {
  return (
    <div className="commercial-segment" role="group" aria-label={label}>
      {options.map(([v, label]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}
function AreaControl({
  area,
  areas,
  id,
  onChange,
  disabled = false,
}: {
  area: string;
  areas: string[];
  id: string;
  onChange: (s: string) => void;
  disabled?: boolean;
}) {
  return (
    <label className="commercial-full-control">
      <span>CLUE area</span>
      <div className="commercial-select-field">
        <select
          aria-label={`${id} CLUE area`}
          value={area}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          {[ALL_AREAS, ...areas].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <span aria-hidden="true">{area}</span>
      </div>
      <small className="commercial-area-link">
        {disabled
          ? "Citywide detail pauses the area link; V12 keeps its area."
          : id === "V11"
            ? "Area linked with V12’s capacity view."
            : "Area linked with V11’s broad groups."}
      </small>
    </label>
  );
}
export default function Commercial() {
  const a = useAsset("commercial"),
    g = useAsset("locations"),
    name = useName(),
    [radius, setRadius] = useState(250),
    [variable, setVariable] = useState("occupied_density"),
    [block, setBlock] = useState(500),
    [scale, setScale] = useState("raw"),
    [focus, setFocus] = useState(2),
    [scatterPreview, setScatterPreview] = useState<number | null>(null),
    [mixYear, setMixYear] = useState(2025),
    [area, setArea] = useState(ALL_AREAS),
    [vacant, setVacant] = useState("include"),
    [detail, setDetail] = useState("broad"),
    [group, setGroup] = useState("retail"),
    [code, setCode] = useState(""),
    [mixPreview, setMixPreview] = useState<string | null>(null),
    [stockUnit, setStockUnit] = useState("count"),
    [stockYear, setStockYear] = useState(2025),
    [stockPreview, setStockPreview] = useState<number | null>(null);
  const industry = useAsset(detail === "code" ? "industry-detail" : null);
  if (!a.data || !g.data)
    return (
      <Loading
        error={a.error || g.error}
        retry={() => {
          a.retry();
          g.retry();
        }}
      />
    );
  const data = a.data,
    scatter = scatterRows(data, g.data, radius).map<Row>((r) => ({
      ...r,
      location: name(num(r, "sensor_id")),
    })),
    ids = scatter
      .map((r) => num(r, "sensor_id"))
      .sort((a, b) => name(a).localeCompare(name(b))),
    measure = MEASURES.find((m) => m.id === variable)!,
    active = scatter.find((r) => r.sensor_id === (scatterPreview ?? focus)),
    association = rows(data, "associations").find(
      (r) =>
        r.variable === variable &&
        r.radius_m === radius &&
        r.spatial_block_m === block,
    ),
    areas = [
      ...new Set(
        rows(data, "area_stocks").map((r) => str(r, "clue_small_area")),
      ),
    ].sort(),
    mixArea = detail === "code" ? ALL_AREAS : area,
    groups = broadComposition(data, mixYear, mixArea),
    totals = compositionTotals(groups),
    displayGroups = groups.filter(
      (r) => vacant === "include" || r.category !== "vacant_space",
    ),
    displayTotal = displayGroups.reduce((s, r) => s + num(r, "records"), 0),
    codes = industry.data
      ? industryRows(industry.data, mixYear, vacant === "include")
      : [],
    fixed = industry.data ? leadingCodes(industry.data) : [],
    selectedCode =
      code && !(vacant === "exclude" && code === "0000")
        ? code
        : str(
            codes.find((r) => fixed.includes(str(r, "industry_code"))) ??
              codes[0] ??
              {},
            "industry_code",
          ),
    selectedGroup = displayGroups.some((r) => r.category === group)
      ? group
      : str(displayGroups[0] ?? {}, "category"),
    selected = detail === "code" ? selectedCode : selectedGroup;
  const composition: Row[] =
      detail === "broad"
        ? displayGroups.map((r) => ({
            ...r,
            key: r.category,
            label: category(str(r, "category")).label,
          }))
        : codes.map((r) => ({
            ...r,
            key: r.industry_code,
            label: `${r.industry_description} · ${r.industry_code}`,
          })),
    bars =
      detail === "broad"
        ? composition
        : composition.filter(
            (r) =>
              fixed.includes(str(r, "industry_code")) ||
              r.industry_code === "0000" ||
              r.industry_code === selectedCode,
          ),
    mixActive =
      composition.find((r) => r.key === (mixPreview ?? selected)) ??
      displayGroups.find((r) => r.category === mixPreview),
    mixLabel = mixActive
      ? (mixActive.label ?? category(str(mixActive, "category")).label)
      : detail === "code" && industry.data
        ? (rows(industry.data, "industry").find(
            (r) => r.industry_code === selectedCode,
          )?.industry_description ?? "Select an industry")
        : "Select a category",
    mixColor = mixActive
      ? category(str(mixActive, "category")).color
      : detail === "code"
        ? category(codeCategory(selectedCode)).color
        : "#6EAAFF",
    stocks = stocksFor(data, area),
    changes = capacityChanges(stocks),
    activeStock = stocks.find(
      (r) => r.census_year === (stockPreview ?? stockYear),
    ),
    scatterCaption = `2025 · 26 reference catchments · ${radius}m cap · Unique nearest-sensor allocation · ${measure.label} · ${scale === "raw" ? "Raw axes" : "ln(1+x) axes"}.`,
    mixCaption = `${mixYear} · ${mixArea} · ${detail === "code" ? "Source industry codes, citywide only" : "Source-derived broad groups"} · Vacant-space records ${vacant === "include" ? "included" : "excluded from display"}. Annual stocks, not business openings or closures.`,
    stockCaption = `${area} · Annual CLUE hospitality capacity, 2021–2025 · ${stockUnit === "count" ? "Recorded seats" : "Share of each year’s recorded total (%)"} · Stock changes are not utilization.`;
  function holdSite(id: number) {
    setFocus(id);
    setScatterPreview(null);
  }
  function holdIndustry(id: string) {
    setMixPreview(null);
    if (detail === "broad") {
      setGroup(id);
    } else if (CATEGORIES.some((c) => c.id === id)) {
      const row = codes.find((r) => r.category === id);
      if (row) setCode(str(row, "industry_code"));
    } else setCode(id);
  }
  function changeArea(v: string) {
    setArea(v);
    setMixPreview(null);
    setStockPreview(null);
  }
  return (
    <>
      <CommercialFrame
        id="V10"
        title="Do busier streets have more businesses?"
        caption={scatterCaption}
        controls={
          <div className="commercial-controls">
            <label>
              Compare with
              <select
                aria-label="Inventory measure"
                value={variable}
                onChange={(e) => {
                  setVariable(e.target.value);
                  setScatterPreview(null);
                }}
              >
                {MEASURES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nearby inventory boundary
              <select
                aria-label="Catchment radius"
                value={radius}
                onChange={(e) => {
                  setRadius(+e.target.value);
                  setScatterPreview(null);
                }}
              >
                {[150, 250, 400].map((v) => (
                  <option key={v} value={v}>
                    {v} m cap
                  </option>
                ))}
              </select>
            </label>
            <label className="commercial-full-control">
              <span>Explore a location</span>
              <div className="commercial-select-field">
                <select
                  aria-label="Explore a commercial location"
                  value={focus}
                  onChange={(e) => holdSite(+e.target.value)}
                >
                  {ids.map((id) => (
                    <option key={id} value={id}>
                      {name(id)}
                    </option>
                  ))}
                </select>
                <span aria-hidden="true">{name(focus)}</span>
              </div>
            </label>
            <details className="commercial-advanced">
              <summary>Advanced analysis</summary>
              <label>
                Spatial block size
                <select
                  aria-label="Spatial block size"
                  title="Resample nearby locations together; fewer than six spatial blocks withholds the saved interval."
                  value={block}
                  onChange={(e) => setBlock(+e.target.value)}
                >
                  {[500, 1000].map((v) => (
                    <option key={v} value={v}>
                      {v} m blocks
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Axis transformation
                <select
                  aria-label="Axis transformation"
                  title="Natural log of one plus each original value; share inputs remain proportions."
                  value={scale}
                  onChange={(e) => setScale(e.target.value)}
                >
                  <option value="raw">Original units</option>
                  <option value="log1p">Natural log · ln(1 + value)</option>
                </select>
              </label>
            </details>
            <button
              onClick={() => {
                setRadius(250);
                setVariable("occupied_density");
                setBlock(500);
                setScale("raw");
                holdSite(2);
              }}
            >
              Reset relationships
            </button>
          </div>
        }
        insight={
          <div
            className="commercial-insight"
            aria-live={scatterPreview ? "off" : "polite"}
          >
            <span>
              {scatterPreview ? "Preview" : "Selected location"} · 2025
            </span>
            <h4>{active?.location}</h4>
            <strong data-selected-movement={active?.movements_per_hour}>
              {fmt(active?.movements_per_hour, 1)}
            </strong>
            <small>Mean movements / hour</small>
            <p>
              <b data-selected-inventory={active?.[variable]}>
                {fmt(
                  active
                    ? measure.share
                      ? num(active, variable) * 100
                      : active[variable]
                    : null,
                  2,
                )}
              </b>{" "}
              {measure.unit}
            </p>
            <p>
              {fmt(active?.seats, 0)} recorded seats ·{" "}
              {fmt(active?.occupied, 0)} occupied records
            </p>
            {active?.[variable] === null && (
              <p>This measure is unavailable here; no bubble is plotted.</p>
            )}
            <small>
              Reference coordinates are provisional. This is commercial context,
              not a location recommendation.
            </small>
          </div>
        }
        tools={
          <CommercialDetails
            id="V10"
            data={data}
            extra={g.data}
            selection={scatter}
            caption={scatterCaption}
          />
        }
      >
        {" "}
        <div className="commercial-association">
          <div>
            <span>Do the two rankings move together?</span>
            <strong data-rho={association?.spearman_rho}>
              ρ {fmt(association?.spearman_rho, 3)}
            </strong>
            <small>
              Spearman correlation · {association?.n} available locations
            </small>
          </div>
          <div className="notice">
            {association?.ci_low === null ? (
              <>
                <strong>Uncertainty withheld</strong>
                <span>
                  Fewer than six spatial blocks; a 95% interval is withheld.
                </span>
              </>
            ) : association ? (
              <>
                <strong>
                  {fmt(association.ci_low, 3)} to {fmt(association.ci_high, 3)}
                </strong>
                <span>
                  Conditional spatial 95% interval ·{" "}
                  {association.spatial_blocks} blocks
                </span>
              </>
            ) : (
              <span>No saved association for this measure.</span>
            )}
          </div>
          <p
            className="commercial-interpretation"
            data-commercial-interpretation
          >
            {commercialInterpretation(association)}
          </p>
        </div>
        <CommercialScatter
          data={scatter}
          variable={variable}
          scale={scale}
          focus={focus}
          preview={scatterPreview}
          onFocus={holdSite}
          onPreview={setScatterPreview}
          name={name}
        />
      </CommercialFrame>
      <p className="commercial-connection">
        A street-level relationship is only one view. The commercial mix tells
        us what is recorded across the city.
      </p>
      <CommercialFrame
        id="V11"
        title="The recorded commercial mix"
        caption={mixCaption}
        controls={
          <div className="commercial-controls">
            <Segment
              label="Industry detail"
              value={detail}
              options={[
                ["broad", "Broad groups"],
                ["code", "Detailed industries"],
              ]}
              onChange={(v) => {
                setDetail(v);
                setMixPreview(null);
              }}
            />
            <label>
              Census year
              <select
                aria-label="Composition year"
                value={mixYear}
                onChange={(e) => {
                  setMixYear(+e.target.value);
                  setMixPreview(null);
                }}
              >
                {[2021, 2022, 2023, 2024, 2025].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>
            <AreaControl
              id="V11"
              area={mixArea}
              areas={areas}
              onChange={changeArea}
              disabled={detail === "code"}
            />
            <Segment
              label="Vacant-space display"
              value={vacant}
              options={[
                ["include", "Include vacant space"],
                ["exclude", "Occupied only"],
              ]}
              onChange={(v) => {
                setVacant(v);
                setMixPreview(null);
              }}
            />
            {detail === "code" && (
              <>
                <label>
                  Explore an industry
                  <select
                    aria-label="Explore an industry"
                    value={selectedCode}
                    onChange={(e) => holdIndustry(e.target.value)}
                  >
                    {!codes.some((r) => r.industry_code === selectedCode) &&
                      code && (
                        <option value={selectedCode}>
                          {mixLabel} · {selectedCode} (no record this year)
                        </option>
                      )}
                    {composition.map((r) => (
                      <option key={str(r, "key")} value={str(r, "key")}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <button
              onClick={() => {
                changeArea(ALL_AREAS);
                setMixYear(2025);
                setVacant("include");
                setDetail("broad");
                setGroup("retail");
                setCode("");
              }}
            >
              Reset commercial mix
            </button>
          </div>
        }
        insight={
          <div
            className="commercial-insight"
            aria-live={mixPreview ? "off" : "polite"}
          >
            <span>All source records · before the display filter</span>
            <dl className="commercial-stock-summary">
              <div>
                <dt>Total records</dt>
                <dd data-total-records={totals.total}>
                  {fmt(totals.total, 0)}
                </dd>
              </div>
              <div>
                <dt>Occupied</dt>
                <dd data-occupied-records={totals.occupied}>
                  {fmt(totals.occupied, 0)}
                </dd>
              </div>
              <div>
                <dt>Vacant space</dt>
                <dd data-vacant-records={totals.vacant}>
                  {fmt(totals.vacant, 0)}
                </dd>
              </div>
            </dl>
            <h4 style={{ color: mixColor }}>{mixLabel}</h4>
            {!mixActive && (
              <p>
                No record for this selection in {mixYear}; missing is not
                treated as zero.
              </p>
            )}
            {mixActive && (
              <p>
                <b data-selected-records={mixActive.records}>
                  {fmt(mixActive?.records, 0)}
                </b>{" "}
                records ·{" "}
                {displayTotal && mixActive
                  ? fmt((num(mixActive, "records") / displayTotal) * 100, 2)
                  : "Not available"}
                % of displayed records
              </p>
            )}
            <small>
              Vacant space is a source record category, not an occupied industry
              or property vacancy rate.
            </small>
          </div>
        }
        tools={
          <CommercialDetails
            id="V11"
            data={data}
            selection={composition}
            caption={mixCaption}
            extra={industry.data}
          />
        }
      >
        {detail === "code" && !industry.data ? (
          <Loading error={industry.error} retry={industry.retry} />
        ) : (
          <CommercialMix
            groups={displayGroups}
            bars={bars}
            total={displayTotal}
            detail={detail === "code"}
            selected={selected}
            onSelect={holdIndustry}
            preview={mixPreview}
            onPreview={setMixPreview}
          />
        )}
      </CommercialFrame>
      <p className="commercial-connection">
        The mix describes establishments. Recorded seats add another
        dimension—capacity, not customers.
      </p>
      <CommercialFrame
        id="V12"
        title="Hospitality capacity, year by year"
        caption={stockCaption}
        controls={
          <div className="commercial-controls">
            <AreaControl
              id="V12"
              area={area}
              areas={areas}
              onChange={changeArea}
            />
            <Segment
              label="Capacity unit"
              value={stockUnit}
              options={[
                ["count", "Recorded seats"],
                ["share", "Share of annual total"],
              ]}
              onChange={setStockUnit}
            />
            <label className="slider">
              <span>Explore a year · {stockYear}</span>
              <input
                type="range"
                min={2021}
                max={2025}
                value={stockYear}
                aria-label="Explore seating year"
                onChange={(e) => {
                  setStockYear(+e.target.value);
                  setStockPreview(null);
                }}
              />
            </label>
            <button
              onClick={() => {
                changeArea(ALL_AREAS);
                setStockUnit("count");
                setStockYear(2025);
                setStockPreview(null);
              }}
            >
              Reset capacity
            </button>
          </div>
        }
        insight={
          <div
            className="commercial-insight"
            aria-live={stockPreview ? "off" : "polite"}
          >
            <span>
              {stockPreview ? "Preview" : "Selected year"} ·{" "}
              {stockPreview ?? stockYear} · {area}
            </span>
            <strong data-selected-seats={activeStock?.total_seats}>
              {fmt(activeStock?.total_seats, 0)}
            </strong>
            <small>Total recorded seats</small>
            <dl className="commercial-stock-summary two">
              <div>
                <dt>Indoor</dt>
                <dd data-selected-indoor={activeStock?.indoor}>
                  {fmt(activeStock?.indoor, 0)}
                </dd>
              </div>
              <div>
                <dt>Outdoor</dt>
                <dd data-selected-outdoor={activeStock?.outdoor}>
                  {fmt(activeStock?.outdoor, 0)}
                </dd>
              </div>
            </dl>
            <p>
              Capacity on record, not the number of seats used. Changes shown
              compare 2021 and 2025, independently of the selected year.
            </p>
          </div>
        }
        tools={
          <CommercialDetails
            id="V12"
            data={data}
            selection={stocks}
            caption={stockCaption}
          />
        }
      >
        {" "}
        <div className="commercial-capacity-story">
          <h4>{capacityStory(stocks)}</h4>
          <div>
            {(["total", "indoor", "outdoor"] as const).map((k) => (
              <span key={k}>
                <b data-capacity-change={k} data-change={changes[k]}>
                  {signed(changes[k])}
                </b>
                {k === "total"
                  ? "Total capacity"
                  : k === "indoor"
                    ? "Indoor"
                    : "Outdoor"}{" "}
                · 2021–2025
              </span>
            ))}
          </div>
        </div>
        <CommercialCapacity
          data={stocks}
          unit={stockUnit}
          year={stockYear}
          preview={stockPreview}
          onSelect={(v) => {
            setStockYear(v);
            setStockPreview(null);
          }}
          onPreview={setStockPreview}
        />
      </CommercialFrame>
    </>
  );
}
