import type { EvidenceAsset } from "../contracts/data";
import { num, rows, type Row } from "./data";
export type ClockView = "weekday" | "weekend" | "both";
export type ClockMeasure = "share" | "rate";
export type Day = "weekday" | "weekend";
export interface ClockProfile {
  day: Day;
  label: string;
  data: Row[];
  field: string;
}
export function clockProfiles(
  source: EvidenceAsset,
  location: number,
  measure: ClockMeasure,
): ClockProfile[] {
  const field = location
    ? measure === "share"
      ? "profile_percent"
      : "movements_per_hour"
    : measure === "share"
      ? "mean_profile_percent"
      : "median_movements_per_hour";
  const hourly = rows(source, "hourly");
  return (["weekday", "weekend"] as Day[]).map((day) => ({
    day,
    label: day === "weekday" ? "Weekdays" : "Weekends",
    field,
    data: hourly
      .filter(
        (r) =>
          r.is_weekend === (day === "weekend") &&
          (!location || num(r, "sensor_id") === location),
      )
      .sort((a, b) => num(a, "hour") - num(b, "hour")),
  }));
}
export function peakHours(profile: ClockProfile): number[] {
  const valid = profile.data.filter((r) =>
    Number.isFinite(num(r, profile.field)),
  );
  if (!valid.length) return [];
  const highest = Math.max(...valid.map((r) => num(r, profile.field)));
  return valid
    .filter((r) => num(r, profile.field) === highest)
    .map((r) => num(r, "hour"));
}
export function hourLabel(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
}
export function peakLabel(hours: number[]) {
  return hours.length === 24
    ? "all hours tie"
    : hours.length
      ? hours.map(hourLabel).join(" / ")
      : "not available";
}
export function clockInsight(
  profiles: ClockProfile[],
  view: ClockView,
  overall?: ClockProfile[],
): { headline: string; detail: string } {
  const a = peakHours(profiles[0]),
    b = peakHours(profiles[1]);
  if (!a.length || !b.length)
    return {
      headline: "This rhythm is not available yet.",
      detail: "Missing observations are not zero movement.",
    };
  const headline =
    view === "both"
      ? `Weekday peak: ${peakLabel(a)}. Weekend peak: ${peakLabel(b)}.`
      : `${view === "weekday" ? "Weekday" : "Weekend"} peak: ${peakLabel(view === "weekday" ? a : b)}.`;
  if (overall) {
    if (view === "both") {
      const weekday = peakHours(overall[0]),
        weekend = peakHours(overall[1]);
      return {
        headline,
        detail:
          JSON.stringify(a) === JSON.stringify(weekday) &&
          JSON.stringify(b) === JSON.stringify(weekend)
            ? "Both peaks match the overall profile."
            : `Overall peaks: weekdays ${peakLabel(weekday)}; weekends ${peakLabel(weekend)}.`,
      };
    }
    const chosen = view === "weekend" ? 1 : 0;
    return {
      headline,
      detail: `Across all selected locations, the ${chosen === 0 ? "weekday" : "weekend"} peak is ${peakLabel(peakHours(overall[chosen]))}.`,
    };
  }
  const difference = a[0] - b[0];
  const detail =
    view === "both" &&
    a.length === 1 &&
    b.length === 1 &&
    difference !== 0 &&
    Math.abs(difference) <= 12
      ? `The weekend peak is ${Math.abs(difference)} ${Math.abs(difference) === 1 ? "hour" : "hours"} ${difference > 0 ? "earlier" : "later"}.`
      : "Does every location follow the same rhythm?";
  return { headline, detail };
}
