import type { EvidenceAsset } from "../contracts/data";
import { num, rows, str, type Row } from "./data";
export const ALL_AREAS = "All CLUE areas";
export const MEASURES = [
  {
    id: "occupied_density",
    label: "Occupied establishment density",
    unit: "records / km²",
    share: false,
  },
  {
    id: "seats_density",
    label: "Recorded seating density",
    unit: "seats / km²",
    share: false,
  },
  {
    id: "retail_share",
    label: "Retail share of occupied records",
    unit: "% of occupied records",
    share: true,
  },
  {
    id: "food_share",
    label: "Accommodation & food share",
    unit: "% of occupied records",
    share: true,
  },
  {
    id: "vacancy_share",
    label: "Vacant-space share of all records",
    unit: "% of all records",
    share: true,
  },
];
export const CATEGORIES = [
  { id: "retail", label: "Retail", color: "#6EAAFF" },
  {
    id: "accommodation_food",
    label: "Accommodation & food services",
    color: "#BBA5FF",
  },
  {
    id: "other_occupied",
    label: "Other occupied industries",
    color: "#F5B85A",
  },
  { id: "vacant_space", label: "Vacant-space records", color: "#8993A8" },
];
export const category = (id: string) => CATEGORIES.find((c) => c.id === id)!;
export function codeCategory(code: string) {
  return code === "0000"
    ? "vacant_space"
    : code >= "3900" && code <= "4399"
      ? "retail"
      : code >= "4400" && code <= "4599"
        ? "accommodation_food"
        : "other_occupied";
}
export function broadComposition(
  a: EvidenceAsset,
  year: number,
  area: string,
): Row[] {
  const rs = rows(a, "composition_groups").filter(
    (r) =>
      r.census_year === year &&
      (area === ALL_AREAS || r.clue_small_area === area),
  );
  return CATEGORIES.map((c) => ({
    category: c.id,
    records: rs
      .filter((r) => r.category === c.id)
      .reduce((s, r) => s + num(r, "records"), 0),
  }));
}
export function compositionTotals(composition: Row[]) {
  const vacant = composition
      .filter((r) => r.category === "vacant_space")
      .reduce((s, r) => s + num(r, "records"), 0),
    total = composition.reduce((s, r) => s + num(r, "records"), 0);
  return { total, vacant, occupied: total - vacant };
}
export function industryRows(
  a: EvidenceAsset,
  year: number,
  vacant: boolean,
): Row[] {
  return rows(a, "industry")
    .filter(
      (r) => r.census_year === year && (vacant || r.industry_code !== "0000"),
    )
    .map((r) => ({
      ...r,
      category: codeCategory(str(r, "industry_code")),
      records: r.establishments,
    }))
    .sort(
      (a, b) =>
        num(b, "records") - num(a, "records") ||
        str(a, "industry_code").localeCompare(str(b, "industry_code")),
    );
}
export function leadingCodes(a: EvidenceAsset) {
  return industryRows(a, 2025, false)
    .slice(0, 12)
    .map((r) => str(r, "industry_code"));
}
export function stocksFor(a: EvidenceAsset, area: string): Row[] {
  return rows(a, area === ALL_AREAS ? "city_stocks" : "area_stocks")
    .filter((r) => area === ALL_AREAS || r.clue_small_area === area)
    .sort((a, b) => num(a, "census_year") - num(b, "census_year"));
}
export function percentageChange(first: unknown, last: unknown): number | null {
  return typeof first === "number" &&
    typeof last === "number" &&
    Number.isFinite(first) &&
    Number.isFinite(last) &&
    first > 0
    ? (last / first - 1) * 100
    : null;
}
export function capacityChanges(rs: Row[]) {
  const first = rs.find((r) => r.census_year === 2021),
    last = rs.find((r) => r.census_year === 2025);
  return {
    total: percentageChange(first?.total_seats, last?.total_seats),
    indoor: percentageChange(first?.indoor, last?.indoor),
    outdoor: percentageChange(first?.outdoor, last?.outdoor),
  };
}
export function capacityStory(rs: Row[]) {
  const c = capacityChanges(rs),
    first = rs.find((r) => r.census_year === 2021),
    last = rs.find((r) => r.census_year === 2025);
  if (!first || !last) return "No matched capacity endpoints available.";
  const total = num(last, "total_seats") - num(first, "total_seats"),
    i = num(last, "indoor") - num(first, "indoor"),
    o = num(last, "outdoor") - num(first, "outdoor");
  if (total === 0) return "The total held steady. The mix may have changed.";
  if (i > 0 && o < 0)
    return total > 0
      ? "More seats overall. A shift indoors."
      : "Fewer seats overall, despite an indoor rise.";
  if (i < 0 && o > 0)
    return total > 0
      ? "More seats overall. A shift outdoors."
      : "Fewer seats overall, despite an outdoor rise.";
  if (i >= 0 && o >= 0) return "Recorded capacity grew.";
  if (i <= 0 && o <= 0) return "Recorded capacity declined.";
  return c.total === null
    ? "Compare the recorded capacity stocks."
    : "The capacity mix changed.";
}
export function scatterRows(
  a: EvidenceAsset,
  g: EvidenceAsset,
  radius: number,
): Row[] {
  const locations = rows(g, "locations");
  return rows(a, "catchments_2025")
    .filter((r) => r.radius_m === radius)
    .map((r) => ({
      ...r,
      movements_per_hour:
        locations.find((v) => v.sensor_id === r.sensor_id)
          ?.movements_per_hour ?? null,
    }));
}
export function signed(v: number | null, digits = 2) {
  return v === null
    ? "Not available"
    : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toLocaleString("en-AU", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
}
