import { commercialInterpretation } from "./commercial-story";
import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import aSource from "../public/data/v1/commercial.17d144a76fed.json";
import gSource from "../public/data/v1/locations.7600be28792d.json";
import industrySource from "../public/data/v1/industry-detail.9e15ec71c473.json";
import type { EvidenceAsset } from "../contracts/data";
import { rows, num, str } from "./data";
import {
  ALL_AREAS,
  MEASURES,
  CATEGORIES,
  broadComposition,
  compositionTotals,
  stocksFor,
  capacityChanges,
  capacityStory,
  percentageChange,
  industryRows,
  leadingCodes,
  codeCategory,
  scatterRows,
} from "./commercial-data";
const a = aSource as unknown as EvidenceAsset,
  g = gSource as unknown as EvidenceAsset,
  industry = industrySource as unknown as EvidenceAsset;
describe("Commercial presentation and frozen analytical safeguards", () => {
  it("retains exact scatter values and pedestrian joins for all three radii", () => {
    for (const radius of [150, 250, 400]) {
      const rs = scatterRows(a, g, radius);
      expect(rs).toHaveLength(26);
      for (const r of rs) {
        const raw = rows(a, "catchments_2025").find(
          (v) => v.radius_m === radius && v.sensor_id === r.sensor_id,
        )!;
        for (const k of Object.keys(raw)) expect(r[k]).toBe(raw[k]);
        expect(r.movements_per_hour).toBe(
          rows(g, "locations").find((v) => v.sensor_id === r.sensor_id)!
            .movements_per_hour,
        );
      }
    }
  });
  it("conserves every area/year stock and broad category, with an explicit vacant denominator", () => {
    const areas = [
      ALL_AREAS,
      ...new Set(rows(a, "area_stocks").map((r) => str(r, "clue_small_area"))),
    ];
    for (const area of areas)
      for (let year = 2021; year <= 2025; year++) {
        const gs = broadComposition(a, year, area),
          t = compositionTotals(gs),
          stock = stocksFor(a, area).find((r) => r.census_year === year)!;
        expect(t.occupied).toBe(stock.occupied_establishment_records);
        expect(t.vacant).toBe(stock.vacant_records);
        expect(t.total).toBe(t.occupied + t.vacant);
        expect(gs.map((r) => r.category)).toEqual(CATEGORIES.map((c) => c.id));
        for (const c of CATEGORIES) {
          expect(gs.find((r) => r.category === c.id)!.records).toBe(
            rows(a, "composition_groups")
              .filter(
                (r) =>
                  r.census_year === year &&
                  r.category === c.id &&
                  (area === ALL_AREAS || r.clue_small_area === area),
              )
              .reduce((s, r) => s + num(r, "records"), 0),
          );
        }
      }
  });
  it("preserves all detailed codes, fixed twelve leading occupied codes, and source group definitions", () => {
    const fixed = leadingCodes(industry);
    expect(fixed).toHaveLength(12);
    expect(fixed).not.toContain("0000");
    for (let y = 2021; y <= 2025; y++) {
      const rs = industryRows(industry, y, true),
        original = rows(industry, "industry").filter(
          (r) => r.census_year === y,
        );
      expect(rs).toHaveLength(original.length);
      expect(rs.reduce((s, r) => s + num(r, "records"), 0)).toBe(
        compositionTotals(broadComposition(a, y, ALL_AREAS)).total,
      );
      for (const c of CATEGORIES) {
        expect(
          rs
            .filter((r) => r.category === c.id)
            .reduce((s, r) => s + num(r, "records"), 0),
        ).toBe(
          broadComposition(a, y, ALL_AREAS).find((r) => r.category === c.id)!
            .records,
        );
      }
      expect(
        industryRows(industry, y, false).some(
          (r) => r.industry_code === "0000",
        ),
      ).toBe(false);
    }
    expect(codeCategory("0000")).toBe("vacant_space");
    expect(codeCategory("4399")).toBe("retail");
    expect(codeCategory("4400")).toBe("accommodation_food");
    expect(codeCategory("4600")).toBe("other_occupied");
  });
  it("calculates stock endpoint changes without using inspected year/unit or changing original values", () => {
    for (const area of [
      ALL_AREAS,
      ...new Set(rows(a, "area_stocks").map((r) => str(r, "clue_small_area"))),
    ]) {
      const rs = stocksFor(a, area),
        c = capacityChanges(rs);
      expect(rs.map((r) => r.census_year)).toEqual([
        2021, 2022, 2023, 2024, 2025,
      ]);
      for (const [key, column] of [
        ["total", "total_seats"],
        ["indoor", "indoor"],
        ["outdoor", "outdoor"],
      ] as const) {
        const first = num(rs[0], column),
          last = num(rs[4], column);
        if (first > 0)
          expect(c[key]).toBeCloseTo(((last - first) / first) * 100, 10);
        else expect(c[key]).toBeNull();
      }
      expect(
        rs.every((r) => num(r, "indoor") + num(r, "outdoor") === r.total_seats),
      ).toBe(true);
    }
    expect(capacityChanges(stocksFor(a, ALL_AREAS)).total).toBeCloseTo(
      2.0751,
      3,
    );
    expect(percentageChange(0, 3)).toBeNull();
    expect(percentageChange(null, 3)).toBeNull();
    expect(percentageChange(3, 3)).toBe(0);
  });
  it("uses honest capacity narratives for mixed, falling, rising, unchanged and missing endpoints", () => {
    const rs = (i: number, o: number) => [
      { census_year: 2021, indoor: 100, outdoor: 100, total_seats: 200 },
      { census_year: 2025, indoor: i, outdoor: o, total_seats: i + o },
    ];
    expect(capacityStory(rs(120, 90))).toContain("More seats overall");
    expect(capacityStory(rs(105, 80))).toContain("Fewer seats overall");
    expect(capacityStory(rs(80, 105))).toContain("Fewer seats overall");
    expect(capacityStory(rs(110, 110))).toContain("grew");
    expect(capacityStory(rs(90, 90))).toContain("declined");
    expect(capacityStory(rs(120, 80))).toContain("held steady");
    expect(capacityStory([])).toContain("No matched");
  });
  it("preserves withheld spatial uncertainty, original predictor scopes and failed held-out model", () => {
    const associations = rows(a, "associations");
    expect(associations).toHaveLength(30);
    for (const r of associations.filter((r) => r.spatial_block_m === 1000)) {
      expect(r.ci_low).toBeNull();
      expect(r.ci_high).toBeNull();
      expect(num(r, "spatial_blocks")).toBeLessThan(6);
    }
    expect(MEASURES.map((m) => m.id).sort()).toEqual(
      [...new Set(associations.map((r) => str(r, "variable")))].sort(),
    );
    expect(
      (a.parameters.spatial_model as { spatial_cv_log_rate_r2: number })
        .spatial_cv_log_rate_r2,
    ).toBe(-0.4820251191338605);
  });
});

describe("Saved commercial correlation narratives", () => {
  it("follows every saved estimate and interval without statistical strength thresholds", () => {
    for (const r of rows(a, "associations")) {
      const t = commercialInterpretation(r);
      expect(t).toContain(
        num(r, "spearman_rho") > 0
          ? "with higher movement"
          : "with lower movement",
      );
      if (r.ci_low === null || r.ci_high === null)
        expect(t).toContain("interval is withheld");
      else if (num(r, "ci_low") <= 0 && num(r, "ci_high") >= 0)
        expect(t).toContain("direction remains uncertain");
      else
        expect(t).toContain(
          num(r, "ci_low") > 0
            ? "interval is above zero"
            : "interval is below zero",
        );
      expect(t).toContain("neither cause nor useful prediction");
    }
  });
  it("does not turn zero, unavailable or withheld uncertainty into a directional claim", () => {
    expect(commercialInterpretation(undefined)).toContain("No saved");
    expect(commercialInterpretation({ spearman_rho: null })).toContain(
      "No saved",
    );
    expect(
      commercialInterpretation({ spearman_rho: 0, ci_low: -0.2, ci_high: 0.2 }),
    ).toContain("no monotonic rank association");
    expect(
      commercialInterpretation({
        spearman_rho: 0.01,
        ci_low: null,
        ci_high: null,
      }),
    ).toContain("uncertainty cannot be assessed");
  });
});
