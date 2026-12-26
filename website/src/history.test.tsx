import { vi, describe, it, expect } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import type { EvidenceAsset } from "../contracts/data";
import source from "../public/data/v1/history.f904c80b3f5f.json";
import { rows, num } from "./data";
import {
  historySelection,
  matchedSelection,
  orderedEffects,
  directionCounts,
  thresholdEnvelope,
  historyDownload,
} from "./history-data";
const data = source as unknown as EvidenceAsset;
describe("History presentation preserves frozen estimands and uncertainty", () => {
  it("retains all nine index threshold selections and exact cohort membership", () => {
    for (const c of data.parameters.sensitivity_cohorts as {
      day_threshold: number;
      annual_threshold: number;
      sensor_ids: number[];
      n: number;
    }[]) {
      const s = historySelection(
        data,
        "six-year",
        `${c.day_threshold}/${c.annual_threshold}`,
      );
      expect(s.ids).toEqual(c.sensor_ids);
      expect(s.n).toBe(c.n);
      expect(s.index).toEqual(
        rows(data, "threshold_sensitivity").filter(
          (r) =>
            r.day_threshold === c.day_threshold &&
            r.annual_threshold === c.annual_threshold,
        ),
      );
      expect(s.baseline).toBe(2021);
    }
  });
  it("keeps modern indices separate with their own unchanged baseline", () => {
    const s = historySelection(data, "modern", "1/0.95");
    expect(s.n).toBe(14);
    expect(s.baseline).toBe(2023);
    expect(s.index).toEqual(rows(data, "modern_indices"));
  });
  it("returns exact intervals, adjusted results and full fixed cohorts for every supported contrast", () => {
    for (const contrast of [
      "2026/2025",
      "2025/2021",
      "2026/2021",
      "2026/2023",
    ]) {
      const modern = contrast === "2026/2023",
        m = matchedSelection(data, modern, contrast);
      expect(m.effects).toHaveLength(modern ? 14 : 10);
      expect(m.effects).toEqual(
        rows(data, modern ? "modern_effects" : "effects").filter(
          (r) => r.target_year === m.target && r.baseline_year === m.base,
        ),
      );
      expect(m.interval).toEqual(
        rows(data, modern ? "modern_interval" : "change_intervals").find(
          (r) => r.target === m.target && r.baseline === m.base,
        ),
      );
    }
  });
  it("sorts descending by default without mutating source, counts direction without interpreting significance", () => {
    const m = matchedSelection(data, false, "2026/2025"),
      snapshot = JSON.stringify(m.effects),
      s = orderedEffects(m.effects, "effect", String);
    expect(s.map((r) => num(r, "change_percent"))).toEqual(
      s.map((r) => num(r, "change_percent")).sort((a, b) => b - a),
    );
    const c = directionCounts(s);
    expect(c.positive + c.negative + c.zero).toBe(10);
    expect(c).toEqual({ positive: 5, negative: 5, zero: 0 });
    expect(JSON.stringify(m.effects)).toBe(snapshot);
  });
  it("retains the existing descriptive nine-choice envelope without creating a CI", () => {
    const e = thresholdEnvelope(data);
    for (const r of e) {
      const v = rows(data, "threshold_sensitivity")
        .filter((s) => s.year === r.year)
        .map((s) => num(s, "index_2021_100"));
      expect(r.minimum).toBe(Math.min(...v));
      expect(r.maximum).toBe(Math.max(...v));
    }
    expect(data.parameters.sensitivity_ci_available).toBe(false);
  });
  it("downloads exact saved precision, original test fields and memberships", () => {
    const m = matchedSelection(data, false, "2026/2025"),
      download = historyDownload(data, m.effects, "selection"),
      copy = JSON.parse(JSON.stringify(download));
    expect(copy.rows).toEqual(m.effects);
    expect(copy.meta).toEqual(data.meta);
    expect(copy.parameters).toEqual(data.parameters);
    expect(
      copy.rows.every(
        (r: Record<string, unknown>) =>
          r.bh_q_all_location_contrasts !== undefined,
      ),
    ).toBe(true);
  });
});

// Narrative rules describe saved values; they introduce no statistical test or threshold.
import { trendHeadline, changeStory } from "./history-story";
describe("Final history storytelling safeguards", () => {
  it("uses smaller-shift wording only when each later step is smaller than both early rises", () => {
    for (const c of data.parameters.sensitivity_cohorts as {
      day_threshold: number;
      annual_threshold: number;
    }[]) {
      const s = historySelection(
        data,
        "six-year",
        `${c.day_threshold}/${c.annual_threshold}`,
      );
      expect(trendHeadline(s.index, s.key)).toBe(
        "After the rise, smaller shifts.",
      );
    }
    const larger = [100, 120, 130, 170, 180, 200].map((value, i) => ({
      year: 2021 + i,
      value,
    }));
    expect(trendHeadline(larger, "value")).not.toContain("smaller");
    expect(
      trendHeadline(
        [
          { year: 2023, value: 100 },
          { year: 2024, value: 99 },
          { year: 2025, value: 101 },
          { year: 2026, value: 98 },
        ],
        "value",
      ),
    ).toBe("Four years. A lower finish.");
    expect(
      trendHeadline(
        [
          { year: 2023, value: 100 },
          { year: 2024, value: 105 },
        ],
        "value",
      ),
    ).toBe("2 years. A higher finish.");
  });
  it("describes direction and zero-crossing without claiming significance", () => {
    expect(
      changeStory({ change_percent: 4, ci_low: -1, ci_high: 8 }, 2025),
    ).toContain("higher than in 2025; the interval includes no change");
    expect(
      changeStory({ change_percent: -4, ci_low: -8, ci_high: -1 }, 2025),
    ).toBe("The estimate is lower than in 2025, for this monitored sample.");
    expect(
      changeStory({ change_percent: 0, ci_low: -1, ci_high: 1 }, 2025),
    ).toContain("point estimate matches 2025");
  });
});
