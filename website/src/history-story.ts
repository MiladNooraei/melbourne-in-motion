/** Presentation-only descriptions of saved values; no fitted estimates or tests. */
import { num, type Row } from "./data";
export function trendHeadline(index: Row[], field: string) {
  const valid = [...index]
    .filter((r) => Number.isFinite(num(r, field)))
    .sort((a, b) => num(a, "year") - num(b, "year"));
  const recent = valid.filter((r) => num(r, "year") >= 2023),
    early = valid.filter((r) => num(r, "year") <= 2023);
  const changes = (rs: Row[]) =>
    rs.slice(1).map((r, i) => num(r, field) - num(rs[i], field));
  const before = changes(early),
    after = changes(recent);
  if (recent.length < 2) return "Explore the longer view.";
  if (
    before.length >= 2 &&
    before.every((v) => v > 0) &&
    after.length &&
    Math.max(...after.map(Math.abs)) < Math.min(...before)
  )
    return "After the rise, smaller shifts.";
  const years = recent.length === 4 ? "Four years" : `${recent.length} years`,
    difference = num(recent[recent.length - 1], field) - num(recent[0], field);
  return `${years}. ${difference < 0 ? "A lower finish." : difference > 0 ? "A higher finish." : "Back at the starting level."}`;
}
export function changeStory(r: Row, baseline: number) {
  const estimate = num(r, "change_percent"),
    crosses = num(r, "ci_low") <= 0 && num(r, "ci_high") >= 0;
  if (estimate === 0)
    return `The point estimate matches ${baseline}, for this monitored sample.`;
  return `The estimate is ${estimate > 0 ? "higher" : "lower"} than in ${baseline}${crosses ? "; the interval includes no change." : ", for this monitored sample."}`;
}
