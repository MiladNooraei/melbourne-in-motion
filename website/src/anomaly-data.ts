import { scaleLinear } from "d3-scale";
import type { EvidenceAsset } from "../contracts/data";
import { num, rows, type Row } from "./data";
export const INITIAL_ANOMALY_DATE = "2026-10-25";
export function humanDate(date: string, weekday = false) {
  return new Date(date + "T12:00:00Z").toLocaleDateString("en-AU", {
    ...(weekday ? { weekday: "long" as const } : {}),
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
export function scoreRows(a: EvidenceAsset): Row[] {
  const dates = a.parameters.dates as string[];
  return rows(a, "scores").map((r) => ({
    ...r,
    observation_date: dates[num(r, "date_index")],
  }));
}
export function isCandidate(r: Row, threshold: number, direction: string) {
  const z = num(r, "robust_z");
  return (
    Number.isFinite(z) &&
    (direction === "negative" ? z < -threshold : z > threshold)
  );
}
export function groupScores(scores: Row[]) {
  const map = new Map<string, Row[]>();
  for (const r of scores) {
    const date = String(r.observation_date);
    if (!map.has(date)) map.set(date, []);
    map.get(date)!.push(r);
  }
  return map;
}
export function calendarSummary(
  calendar: Row[],
  byDate: Map<string, Row[]>,
  threshold: number,
  direction: string,
): Row[] {
  return calendar.map((r) => {
    const day = byDate.get(String(r.observation_date)) ?? [],
      candidates = day.length
        ? day.filter((s) => isCandidate(s, threshold, direction)).length
        : null;
    return {
      ...r,
      candidates,
      scored_count: day.length || null,
      candidate_fraction:
        day.length && candidates !== null ? candidates / day.length : null,
      threshold,
      direction,
    };
  });
}
export function residualExtent(network: EvidenceAsset) {
  return Math.max(
    1,
    Math.ceil(
      Math.max(
        ...rows(network, "calendar")
          .map((r) => Math.abs(num(r, "median_z")))
          .filter(Number.isFinite),
      ),
    ),
  );
}
export function residualColor(z: number | null, extent: number) {
  return z === null || !Number.isFinite(z)
    ? "#1A2231"
    : scaleLinear<string>()
        .domain([-extent, 0, extent])
        .range(["#6EAAFF", "#2A3040", "#F5B85A"])
        .clamp(true)(z);
}
export function moveDate(dates: string[], date: string, key: string) {
  const i = dates.indexOf(date),
    n =
      key === "Home"
        ? 0
        : key === "End"
          ? dates.length - 1
          : i +
            (key === "ArrowLeft"
              ? -1
              : key === "ArrowRight"
                ? 1
                : key === "ArrowUp"
                  ? -7
                  : key === "ArrowDown"
                    ? 7
                    : 0);
  return dates[Math.max(0, Math.min(dates.length - 1, n))] ?? date;
}
export const SCORE_EXPLANATION =
  "Negative means below the local reference; positive means above. Farther from zero means a larger departure relative to local log-scale variation—not statistical significance.";
export function residualSignColor(z: number | null | undefined) {
  return typeof z !== "number" || !Number.isFinite(z) || z === 0
    ? "#A4ACBE"
    : z < 0
      ? "#6EAAFF"
      : "#F5B85A";
}
export function screenColor(direction: string) {
  return direction === "negative" ? "#6EAAFF" : "#F5B85A";
}
