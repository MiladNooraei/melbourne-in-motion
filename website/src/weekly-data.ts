import { num, type Row } from "./data";
export type WeekCell = [number, number];
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const weeklyColors: [number, string][] = [
  [0, "#25334E"],
  [0.4, "#6EAAFF"],
  [0.72, "#BBA5FF"],
  [1, "#F5B85A"],
];
export function weeklyColor(value: number, max: number) {
  const t = Math.max(0, Math.min(1, value / max));
  let i = 1;
  while (i < weeklyColors.length - 1 && t > weeklyColors[i][0]) i++;
  const [a, c] = weeklyColors[i - 1],
    [b, d] = weeklyColors[i];
  const channel = (hex: string, n: number) => parseInt(hex.slice(n, n + 2), 16);
  const f = (t - a) / (b - a);
  return `rgb(${[1, 3, 5].map((n) => Math.round(channel(c, n) + (channel(d, n) - channel(c, n)) * f)).join(",")})`;
}
export function extreme(data: Row[], mode: string): Row | undefined {
  const candidates = data.filter(
    (r) =>
      Number.isFinite(num(r, "profile_percent")) &&
      (mode === "morning"
        ? num(r, "dow") <= 5 && num(r, "hour") >= 7 && num(r, "hour") < 10
        : mode === "evening"
          ? num(r, "dow") >= 6 && num(r, "hour") >= 18 && num(r, "hour") < 24
          : true),
  );
  return candidates.reduce<Row | undefined>(
    (a, b) =>
      !a ||
      (mode === "quiet"
        ? num(b, "profile_percent") < num(a, "profile_percent")
        : num(b, "profile_percent") > num(a, "profile_percent"))
        ? b
        : a,
    undefined,
  );
}
export const cellOf = (r: Row): WeekCell => [num(r, "dow"), num(r, "hour")];
export function weeklySummary(data: Row[], cell: WeekCell) {
  const valid = data
    .map((r) => num(r, "profile_percent"))
    .filter(Number.isFinite);
  const value = data.find(
    (r) => num(r, "dow") === cell[0] && num(r, "hour") === cell[1],
  );
  const mean = valid.length
    ? valid.reduce((a, b) => a + b, 0) / valid.length
    : NaN;
  const share = value ? num(value, "profile_percent") : NaN;
  return {
    share,
    mean,
    ratio: mean > 0 ? share / mean : NaN,
    max: valid.length ? Math.max(...valid) : 1,
  };
}
