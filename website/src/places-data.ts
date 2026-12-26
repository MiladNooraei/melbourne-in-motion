import { num, rows, type Row } from "./data";
import type { EvidenceAsset } from "../contracts/data";
export interface Place {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  east: number;
  north: number;
  value: number | null;
  observations: number | null;
  completeDays: number;
  geographyStatus: string;
  rank: number | null;
  rankChange: number | null;
  previousValue: number | null;
}
export interface MapRoad {
  name: string;
  kind: string;
  class: number;
  paths: number[][][];
}
export interface MapPolygon {
  kind: "water" | "parks";
  name: string;
  rings: number[][][];
  source_id: number;
}
export interface MapLabel {
  name: string;
  kind: "street" | "park" | "station" | "landmark" | "water";
  point: [number, number];
  priority: number;
  angle: number;
  source_id: number | null;
}
export interface FlatMesh {
  x: number[];
  y: number[];
  z: number[];
  i: number[];
  j: number[];
  k: number[];
}
export interface LocalMap {
  schema_version: string;
  title: string;
  bbox_wgs84: number[];
  bounds: [number, number, number, number];
  roads: MapRoad[];
  polygons: MapPolygon[];
  labels: MapLabel[];
  mesh: { water: FlatMesh; parks: FlatMesh };
  attribution: string;
  license: string;
  limitations: string;
}
export const projectReference = (
  longitude: number,
  latitude: number,
): [number, number] => [
  (longitude - 144.96) * 111195 * Math.cos((-37.81 * Math.PI) / 180),
  (latitude + 37.81) * 111195,
];
export function ordered<T extends { id: number; value: number | null }>(
  data: T[],
): T[] {
  return [...data].sort(
    (a, b) => (b.value ?? -Infinity) - (a.value ?? -Infinity) || a.id - b.id,
  );
}
export function placesAt(
  geo: EvidenceAsset,
  profiles: EvidenceAsset,
  hour: number,
  weekend: boolean,
): Place[] {
  const all = rows(profiles, "hourly");
  const base = rows(geo, "locations").map((g) => {
    if (
      g.geography_status !== "current_reference_not_historical_proof" ||
      g.geography_display_year !== 2025
    )
      throw Error("Unsupported sensor coordinate reference");
    const r = all.find(
      (r) =>
        r.sensor_id === g.sensor_id &&
        r.hour === hour &&
        r.is_weekend === weekend,
    );
    const prev = hour
      ? all.find(
          (r) =>
            r.sensor_id === g.sensor_id &&
            r.hour === hour - 1 &&
            r.is_weekend === weekend,
        )
      : undefined;
    const longitude = num(g, "longitude"),
      latitude = num(g, "latitude"),
      [east, north] = projectReference(longitude, latitude);
    const value =
      r && typeof r.movements_per_hour === "number"
        ? r.movements_per_hour
        : null;
    if (value !== null && value < 0)
      throw Error("Invalid negative movement rate");
    return {
      id: num(g, "sensor_id"),
      name: String(g.sensor_description),
      latitude,
      longitude,
      east,
      north,
      value,
      observations:
        r && typeof r.observations === "number" ? r.observations : null,
      completeDays: num(g, "complete_days"),
      geographyStatus: String(g.geography_status),
      rank: null,
      rankChange: null,
      previousValue:
        prev && typeof prev.movements_per_hour === "number"
          ? prev.movements_per_hour
          : null,
    } as Place;
  });
  const previous = ordered(
    base.map((p) => ({ id: p.id, value: p.previousValue })),
  ).filter((p) => p.value !== null);
  return ordered(base).map((p, i) => ({
    ...p,
    rank: p.value === null ? null : i + 1,
    rankChange:
      hour && p.value !== null && p.previousValue !== null
        ? previous.findIndex((x) => x.id === p.id) + 1 - (i + 1)
        : null,
  }));
}
export function fixedRateDomain(profiles: EvidenceAsset) {
  const values = rows(profiles, "hourly")
    .map((r) => num(r, "movements_per_hour"))
    .filter(Number.isFinite);
  return Math.max(500, Math.ceil(Math.max(...values) / 500) * 500);
}
export function markerRadius(value: number | null, domain: number) {
  return value === null ? 3.5 : Math.max(3.5, 23 * Math.sqrt(value / domain));
}
export function medianRate(points: Place[]) {
  const values = points
    .map((p) => p.value)
    .filter((v): v is number => v !== null)
    .sort((a, b) => a - b);
  const n = values.length;
  return n
    ? (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2
    : null;
}
export function weekdayLeaders(profiles: EvidenceAsset) {
  const data = rows(profiles, "hourly");
  return new Set(
    Array.from(
      { length: 24 },
      (_, h) =>
        data
          .filter((r) => r.hour === h && r.is_weekend === false)
          .sort(
            (a, b) =>
              num(b, "movements_per_hour") - num(a, "movements_per_hour") ||
              num(a, "sensor_id") - num(b, "sensor_id"),
          )[0]?.sensor_id,
    ).filter((v) => typeof v === "number"),
  ).size;
}
export function downloadPlaces(
  points: Place[],
  hour: number,
  weekend: boolean,
) {
  return {
    period: { start: "2025-01-01", end: "2025-12-31" },
    hour,
    day_type: weekend ? "Weekends" : "Weekdays",
    time_zone: "Australia/Melbourne",
    unit: "mean pedestrian movements per observed hour",
    aggregation:
      "Source mean movement rates from complete ordinary 24-hour observation days; no reweighting or zero filling.",
    rank_method:
      "Descending mean rate, sensor ID ascending for ties; previous clock-hour comparison absent at midnight.",
    coordinates:
      "Provisional reference snapshot captured 26 December 2026, not certified historical positions. Display coordinates are derived; original WGS84 coordinates retained.",
    rows: points.map((p) => ({
      sensor_id: p.id,
      sensor_description: p.name,
      latitude: p.latitude,
      longitude: p.longitude,
      movements_per_hour: p.value,
      observations: p.observations,
      complete_days: p.completeDays,
      geography_status: p.geographyStatus,
      rank: p.rank,
      rank_change: p.rankChange,
      previous_hour_movements: p.previousValue,
    })),
  };
}
export const movementText = (value: number | null) =>
  value === null
    ? "Not available"
    : value.toLocaleString("en-AU", { maximumFractionDigits: 0 });
export function sourceLocationRows(geo: EvidenceAsset): Row[] {
  return rows(geo, "locations");
}
