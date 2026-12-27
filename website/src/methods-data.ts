import type { EvidenceAsset } from "../contracts/data";
import { rows, num, fmt, type Row } from "./data";
import { weekdayLeaders } from "./places-data";
export const INTEGRATED_OBSERVATIONS = 4196823; // docs/data_cleaning.md, final pedestrian_hourly dimensions.
export const SNAPSHOT_DATE = "26 December 2026";
export const REPO = "https://github.com/MiladNooraei/melbourne-in-motion";
export const COVERAGE_IDS = [2, 3, 9, 24, 41, 54, 58, 62, 67, 72];
export const COVERAGE_STATUSES: Record<
  string,
  { label: string; color: string }
> = {
  complete: { label: "Complete", color: "#6EAAFF" },
  incomplete: { label: "Incomplete", color: "#F5B85A" },
  dst_excluded: { label: "DST excluded", color: "#BBA5FF" },
  no_eligible_observations: { label: "No eligible hours", color: "#68768E" },
  outside_observed_span: { label: "Outside observed span", color: "#252D3E" },
};
export function coverageRows(a: EvidenceAsset, sensor: number): Row[] {
  const dates = a.parameters.dates as string[];
  return rows(a, "coverage")
    .filter((r) => r.sensor_id === sensor)
    .map((r) => ({ ...r, date: dates[num(r, "date_index")] }));
}
export function coverageCounts(rs: Row[]) {
  return {
    complete: rs.filter((r) => r.status === "complete").length,
    incomplete: rs.filter((r) => r.status === "incomplete").length,
    excluded: rs.filter((r) => r.eligible_primary === false).length,
    eligible: rs.filter((r) => r.eligible_primary === true).length,
    total: rs.length,
  };
}
export function coverageLabel(r: Row | undefined): string {
  if (!r) return "No record in this matched calendar. No activity estimate.";
  const status = COVERAGE_STATUSES[String(r.status)]?.label ?? "Unknown status";
  return `${status}; ${r.completeness_ratio === null ? "completeness unavailable" : fmt(num(r, "completeness_ratio") * 100, 2) + "% completeness"}; ${r.observed_hour_labels === null ? "hour count unavailable" : fmt(r.observed_hour_labels, 0) + " observed hour labels"}; ${r.eligible_primary ? "eligible" : "excluded"} from the primary historical comparison. Coverage, not movement.`;
}
export interface Finding {
  id: string;
  title: string;
  emphasis: string;
  body: string;
  limit: string;
  href: string;
  link: string;
}
export function conclusionFindings(
  a: Record<string, EvidenceAsset>,
): Finding[] {
  const change = rows(a.history, "change_intervals").find(
    (r) => r.target === 2026 && r.baseline === 2025,
  )!;
  const indices = rows(a.history, "indices");
  const index = indices.find((r) => r.year === 2026)!;
  const claims = a.bootstrap.parameters.intro_claims as Record<string, unknown>;
  const assoc = rows(a.commercial, "associations").find(
    (r) =>
      r.radius_m === 250 &&
      r.spatial_block_m === 500 &&
      r.variable === "occupied_density",
  )!;
  const anomaly = rows(a.anomaly, "calendar").find(
    (r) => r.observation_date === "2026-10-25",
  )!;
  return [
    {
      id: "change",
      title: "A sharp rise gives way to a flatter recent pattern.",
      emphasis: `${num(change, "change_percent").toFixed(2)}%`,
      body: `Matched 2026 versus 2025 movement in ${change.sensors} locations. The activity index reaches ${fmt(index.index_2021_100, 1)} (2021 = 100), but recent change is much smaller.`,
      limit: `Conditional 95% interval: ${fmt(change.ci_low, 2)}% to +${fmt(change.ci_high, 2)}%. Source changes limit long-run comparisons; this does not establish citywide recovery or stability.`,
      href: "#plateau",
      link: "Revisit change",
    },
    {
      id: "places",
      title: "The busiest monitored place changes with the hour.",
      emphasis: `${weekdayLeaders(a.locations)} hourly leaders`,
      body: "These are distinct weekday hourly leaders within the 26-location 2025 sample, not a citywide league table. Where movement concentrates depends on when you look.",
      limit:
        "Reference coordinates are provisional, not certified historical positions. Unmonitored streets remain unknown.",
      href: "#city",
      link: "Explore the places",
    },
    {
      id: "rhythms",
      title: "Weekends run on a different clock.",
      emphasis: `${Number(claims.weekday_peak_hour) - 12} PM → ${Number(claims.weekend_crest_max_hour) - 12} PM`,
      body: "The 2025 equal-location weekday profile peaks later than the weekend profile. Similar daily volume can conceal very different timing—and individual locations follow different patterns.",
      limit:
        "26 qualifying locations, complete ordinary 24-hour days. Normalized activity shares describe timing, not absolute volume.",
      href: "#pulse",
      link: "Return to the rhythm",
    },
    {
      id: "night",
      title: "A Friday night carries into the next morning.",
      emphasis: `${Number(a.night.parameters.friday_saturday_vs_mon_thu_median_location_ratio_2025).toFixed(2)}×`,
      body: "The median location’s Friday/Saturday night movement rate exceeds its Monday–Thursday rate in 2025. The evening-anchored 20:00–06:00 window includes the following morning.",
      limit:
        "Ten fixed locations; this median-location ratio differs from a ratio of network means. Nighttime share is separate from volume, spending and revenue.",
      href: "#night",
      link: "Explore after dark",
    },
    {
      id: "commercial",
      title: "Movement and business density are different signals.",
      emphasis: `ρ ${num(assoc, "spearman_rho").toFixed(2)}`,
      body: `A modest positive rank association in the 2025 250 m catchments (${assoc.n} locations), with substantial uncertainty. These observations do not measure business success.`,
      limit: `500 m block interval: ${fmt(assoc.ci_low, 2)} to +${fmt(assoc.ci_high, 2)}. Held-out prediction failed (R² ${Number((a.commercial.parameters.spatial_model as Record<string, unknown>).spatial_cv_log_rate_r2).toFixed(3)}). Annual business records are stocks, not openings or closures.`,
      href: "#commercial",
      link: "Read the commercial context",
    },
    {
      id: "unusual",
      title: "An unusual day is a question, not an explanation.",
      emphasis: `${anomaly.negative_candidates} of ${anomaly.scored_sensors}`,
      body: "On 25 October 2026, these scored locations fell below their nearby same-weekday reference under the strict score < −4 screen. The signal invites investigation.",
      limit:
        "Retrospective screening includes future reference days. Scores are not statistical significance, and no event or weather cause is established.",
      href: "#extraordinary",
      link: "Follow the evidence",
    },
  ];
}
