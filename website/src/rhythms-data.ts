import type { EvidenceAsset } from "../contracts/data";
import { num, rows, type Row } from "./data";
export type CompareLocation = { id: number; color: string };
export const RHYTHM_COLORS = ["#6EAAFF", "#BBA5FF", "#F5B85A"];
export const DEFAULT_LOCATIONS: CompareLocation[] = [
  { id: 3, color: RHYTHM_COLORS[0] },
  { id: 9, color: RHYTHM_COLORS[1] },
];
export const time24 = (h: number) =>
  `${String(((h % 24) + 24) % 24).padStart(2, "0")}:00`;
export function profileFor(asset: EvidenceAsset, id: number, weekend: boolean) {
  return rows(asset, "hourly")
    .filter((r) => r.sensor_id === id && r.is_weekend === weekend)
    .sort((a, b) => num(a, "hour") - num(b, "hour"));
}
export function peakRows(data: Row[], field: string) {
  const valid = data.filter((r) => Number.isFinite(num(r, field)));
  if (!valid.length) return [];
  const top = Math.max(...valid.map((r) => num(r, field)));
  return valid.filter((r) => num(r, field) === top);
}
export function histogramFor(
  asset: EvidenceAsset,
  id: number,
  weekend: boolean,
): Row[] {
  const e = rows(asset, "exposures").find(
      (r) => r.sensor_id === id && r.is_weekend === weekend,
    ),
    edges = asset.parameters.bin_edges as number[];
  if (!e) return [];
  const n = num(e, "eligible_days");
  return rows(asset, "histograms")
    .filter((r) => r.sensor_id === id && r.is_weekend === weekend)
    .sort((a, b) => num(a, "bin_index") - num(b, "bin_index"))
    .map((r) => ({
      ...r,
      bin_start: edges[num(r, "bin_index")],
      bin_end: edges[num(r, "bin_index") + 1],
      eligible_days: n,
      normalizer: e.normalizer,
      fraction: num(r, "days") / n,
      percent: (num(r, "days") / n) * 100,
    }));
}
export function addComparison(locations: CompareLocation[], ids: number[]) {
  if (locations.length >= 3) return locations;
  const id = [41, ...ids].find(
    (id) => ids.includes(id) && !locations.some((l) => l.id === id),
  );
  if (id === undefined) return locations;
  const color = RHYTHM_COLORS.find(
    (c) => !locations.some((l) => l.color === c),
  )!;
  return [...locations, { id, color }];
}
export function changeComparison(
  locations: CompareLocation[],
  index: number,
  id: number,
) {
  if (locations.some((l, i) => l.id === id && i !== index)) return locations;
  return locations.map((l, i) => (i === index ? { ...l, id } : l));
}
export interface RhythmSummary {
  schema_version: string;
  id: string;
  meta: Record<string, unknown>;
  columns: string[];
  rows: (number | boolean)[][];
}
export function summaryRows(s: RhythmSummary): Row[] {
  if (
    s.id !== "rhythms-summary" ||
    s.schema_version !== "1.0.0" ||
    s.rows.length !== 52
  )
    throw Error("Incompatible observed-day summaries");
  return s.rows.map((row) => {
    if (row.length !== s.columns.length)
      throw Error("Incompatible summary row");
    const r = Object.fromEntries(s.columns.map((c, i) => [c, row[i]]));
    if (
      !["q1", "median", "q3", "iqr", "eligible_days"].every(
        (k) => typeof r[k] === "number" && Number.isFinite(r[k]),
      )
    )
      throw Error("Missing exact daily summary");
    if (!(r.q1 <= r.median && r.median <= r.q3))
      throw Error("Invalid quantile ordering");
    return r;
  });
}
export function weekdayPeakGap(asset: EvidenceAsset) {
  const a = peakRows(profileFor(asset, 3, false), "movements_per_hour"),
    b = peakRows(profileFor(asset, 9, false), "movements_per_hour");
  return a.length === 1 && b.length === 1
    ? {
        central: num(a[0], "hour"),
        station: num(b[0], "hour"),
        hours: Math.abs(num(a[0], "hour") - num(b[0], "hour")),
      }
    : null;
}
