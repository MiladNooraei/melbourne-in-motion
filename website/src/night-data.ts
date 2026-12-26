import type { EvidenceAsset } from "../contracts/data";
import { rows, num, type Row } from "./data";
export const NIGHT_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const NIGHT_WINDOWS = [
  {
    id: "20–06",
    label: "8 PM – 6 AM",
    start: 20,
    end: 6,
    hours: 10,
    color: "#BBA5FF",
  },
  {
    id: "18–06",
    label: "6 PM – 6 AM",
    start: 18,
    end: 6,
    hours: 12,
    color: "#6EAAFF",
  },
  {
    id: "22–04",
    label: "10 PM – 4 AM",
    start: 22,
    end: 4,
    hours: 6,
    color: "#ECA6DF",
  },
];
export function nightProfile(
  a: EvidenceAsset,
  definition: string,
  year: number,
  location: number,
): Row[] {
  const exposure = rows(a, "location_nights").filter(
    (r) =>
      r.definition === definition &&
      r.year === year &&
      (!location || r.sensor_id === location),
  );
  return rows(a, location ? "location_nights" : "night_of_week")
    .filter(
      (r) =>
        r.definition === definition &&
        r.year === year &&
        (!location || r.sensor_id === location),
    )
    .map((r) => ({
      ...r,
      evening: NIGHT_DAYS[num(r, "night_dow") - 1],
      movements_per_hour: location ? r.rate : r.mean_location_rate,
      total_sensor_nights: exposure
        .filter((s) => s.night_dow === r.night_dow)
        .reduce((sum, s) => sum + num(s, "nights"), 0),
    }))
    .sort((a, b) => num(a, "night_dow") - num(b, "night_dow"));
}
export function nightComparison(profile: Row[]) {
  const average = (days: number[]) => {
    const rs = profile.filter(
      (r) =>
        days.includes(num(r, "night_dow")) &&
        Number.isFinite(num(r, "movements_per_hour")),
    );
    return rs.length === days.length
      ? rs.reduce((s, r) => s + num(r, "movements_per_hour"), 0) / rs.length
      : null;
  };
  const weekend = average([5, 6]),
    weeknight = average([1, 2, 3, 4]);
  const valid = profile.filter((r) =>
      Number.isFinite(num(r, "movements_per_hour")),
    ),
    max = Math.max(...valid.map((r) => num(r, "movements_per_hour")));
  return {
    weekend,
    weeknight,
    ratio:
      weekend !== null && weeknight !== null && weeknight > 0
        ? weekend / weeknight
        : null,
    leaders: valid.filter((r) => num(r, "movements_per_hour") === max),
  };
}
export function nightShares(a: EvidenceAsset, definition: string): Row[] {
  return rows(a, "shares")
    .filter((r) => definition === "all" || r.definition === definition)
    .map((r) => ({
      ...r,
      percent:
        r.mean_location_night_share === null
          ? null
          : num(r, "mean_location_night_share") * 100,
    }));
}
