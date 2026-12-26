import type { EvidenceAsset } from "../contracts/data";
import { rows, num, type Row } from "./data";
export const PRIMARY_IDS = [2, 3, 9, 24, 41, 54, 58, 62, 67, 72];
export const MODERN_IDS = [2, 3, 4, 9, 24, 41, 54, 58, 62, 67, 72, 79, 84, 117];
export type Cohort = {
  day_threshold: number;
  annual_threshold: number;
  sensor_ids: number[];
  n: number;
};
export function historySelection(
  data: EvidenceAsset,
  mode: string,
  threshold: string,
) {
  const modern = mode === "modern",
    [daily, annual] = threshold.split("/").map(Number);
  const cohorts = data.parameters.sensitivity_cohorts as Cohort[];
  const cohort = cohorts.find(
    (c) => c.day_threshold === daily && c.annual_threshold === annual,
  );
  if (!cohort) throw Error("Unsupported history threshold");
  const index = modern
    ? rows(data, "modern_indices")
    : rows(data, "threshold_sensitivity").filter(
        (r) =>
          num(r, "day_threshold") === daily &&
          num(r, "annual_threshold") === annual,
      );
  return {
    modern,
    cohorts,
    cohort,
    index: [...index].sort((a, b) => num(a, "year") - num(b, "year")),
    key: modern ? "index_2023_100" : "index_2021_100",
    baseline: modern ? 2023 : 2021,
    ids: modern ? MODERN_IDS : cohort.sensor_ids,
    n: modern ? 14 : cohort.n,
  };
}
export function matchedSelection(
  data: EvidenceAsset,
  modern: boolean,
  contrast: string,
) {
  const [target, base] = (modern ? "2026/2023" : contrast)
    .split("/")
    .map(Number);
  const effects = rows(data, modern ? "modern_effects" : "effects").filter(
    (r) => num(r, "target_year") === target && num(r, "baseline_year") === base,
  );
  const interval = rows(
    data,
    modern ? "modern_interval" : "change_intervals",
  ).find((r) => num(r, "target") === target && num(r, "baseline") === base);
  if (!interval) throw Error("Unsupported matched comparison");
  return {
    target,
    base,
    effects,
    interval,
    ids: modern ? MODERN_IDS : PRIMARY_IDS,
  };
}
export function orderedEffects(
  data: Row[],
  order: string,
  name: (id: number) => string,
) {
  return [...data].sort((a, b) =>
    order === "name"
      ? name(num(a, "sensor_id")).localeCompare(name(num(b, "sensor_id")))
      : order === "sensor"
        ? num(a, "sensor_id") - num(b, "sensor_id")
        : (order === "ascending" ? 1 : -1) *
            (num(a, "change_percent") - num(b, "change_percent")) ||
          num(a, "sensor_id") - num(b, "sensor_id"),
  );
}
export function directionCounts(effects: Row[]) {
  return {
    positive: effects.filter((r) => num(r, "change_percent") > 0).length,
    negative: effects.filter((r) => num(r, "change_percent") < 0).length,
    zero: effects.filter((r) => num(r, "change_percent") === 0).length,
  };
}
export function thresholdEnvelope(data: EvidenceAsset) {
  return Array.from({ length: 6 }, (_, i) => {
    const v = rows(data, "threshold_sensitivity")
      .filter((r) => num(r, "year") === 2021 + i)
      .map((r) => num(r, "index_2021_100"));
    return { year: 2021 + i, minimum: Math.min(...v), maximum: Math.max(...v) };
  });
}
export const signed = (n: number, digits = 2) =>
  `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toLocaleString("en-AU", { minimumFractionDigits: digits, maximumFractionDigits: digits })}%`;
export function intervalReading(r: Row) {
  const lo = num(r, "ci_low"),
    hi = num(r, "ci_high");
  return lo > 0
    ? "The conditional interval lies above zero."
    : hi < 0
      ? "The conditional interval lies below zero."
      : "The conditional interval includes zero; the direction remains uncertain.";
}
export function historyDownload(
  data: EvidenceAsset,
  selection: Row[],
  caption: string,
) {
  return {
    caption,
    null: "unavailable, never imputed zero",
    rows: selection,
    meta: data.meta,
    parameters: data.parameters,
  };
}
