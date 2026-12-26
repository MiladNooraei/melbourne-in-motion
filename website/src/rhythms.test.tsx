import { histogramExtent } from "./rhythms-zoom";
import { vi, describe, it, expect } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import type { EvidenceAsset } from "../contracts/data";
import profileSource from "../public/data/v1/rhythm-locations.e47fed7d17a6.json";
import histSource from "../public/data/v1/distributions.79e893fe201a.json";
import summarySource from "../public/data/rhythms/variability-summary.json";
import { rows, num } from "./data";
import {
  profileFor,
  peakRows,
  histogramFor,
  DEFAULT_LOCATIONS,
  addComparison,
  changeComparison,
  summaryRows,
  weekdayPeakGap,
  time24,
  type RhythmSummary,
} from "./rhythms-data";
const profiles = profileSource as unknown as EvidenceAsset,
  hist = histSource as unknown as EvidenceAsset,
  summary = summarySource as RhythmSummary;
describe("Rhythms frozen evidence and linked eligibility", () => {
  it("keeps every selected hourly row and original normalized value, including all 52 peak searches", () => {
    for (const e of rows(hist, "exposures")) {
      const p = profileFor(
        profiles,
        num(e, "sensor_id"),
        Boolean(e.is_weekend),
      );
      expect(p).toHaveLength(24);
      for (const r of p)
        expect(r).toEqual(
          rows(profiles, "hourly").find(
            (s) =>
              s.sensor_id === r.sensor_id &&
              s.is_weekend === r.is_weekend &&
              s.hour === r.hour,
          ),
        );
      for (const field of ["profile_percent", "movements_per_hour"]) {
        const peaks = peakRows(p, field);
        expect(
          peaks.every(
            (r) => num(r, field) === Math.max(...p.map((s) => num(s, field))),
          ),
        ).toBe(true);
      }
      expect(
        p.reduce((sum, r) => sum + num(r, "profile_percent"), 0),
      ).toBeCloseTo(100, 5);
    }
  });
  it("preserves all 2080 original bins/counts and the exact original denominator", () => {
    for (const e of rows(hist, "exposures")) {
      const bins = histogramFor(
        hist,
        num(e, "sensor_id"),
        Boolean(e.is_weekend),
      );
      expect(bins).toHaveLength(40);
      expect(bins.reduce((s, r) => s + num(r, "days"), 0)).toBe(
        e.eligible_days,
      );
      for (const b of bins) {
        expect(b.days).toBe(
          rows(hist, "histograms").find(
            (s) =>
              s.sensor_id === b.sensor_id &&
              s.is_weekend === b.is_weekend &&
              s.bin_index === b.bin_index,
          )?.days,
        );
        expect(b.fraction).toBe(num(b, "days") / num(e, "eligible_days"));
        expect(b.percent).toBe(num(b, "fraction") * 100);
        const edges = hist.parameters.bin_edges as number[];
        expect(b.bin_start).toBe(edges[num(b, "bin_index")]);
        expect(b.bin_end).toBe(edges[num(b, "bin_index") + 1]);
      }
      expect(bins.reduce((s, r) => s + num(r, "percent"), 0)).toBeCloseTo(
        100,
        10,
      );
    }
  });
  it("uses the same 26 IDs for daily profiles and distributions and preserves the default nine-hour contrast", () => {
    expect(
      [...new Set(rows(profiles, "hourly").map((r) => r.sensor_id))].sort(),
    ).toEqual(
      [...new Set(rows(hist, "exposures").map((r) => r.sensor_id))].sort(),
    );
    expect(weekdayPeakGap(profiles)).toEqual({
      central: 17,
      station: 8,
      hours: 9,
    });
    expect(time24(0)).toBe("00:00");
    expect(time24(23)).toBe("23:00");
    expect(time24(24)).toBe("00:00");
  });
  it("retains ties and never manufactures a missing observation as a zero", () => {
    expect(
      peakRows(
        [
          { hour: 1, value: 4 },
          { hour: 2, value: 4 },
          { hour: 3, value: null },
        ],
        "value",
      ).map((r) => r.hour),
    ).toEqual([1, 2]);
    expect(profileFor(profiles, -1, false)).toEqual([]);
    expect(histogramFor(hist, -1, false)).toEqual([]);
  });
  it("keeps existing colors and unique selections while adding/replacing up to three locations", () => {
    const ids = [3, 9, 41, 117],
      three = addComparison(DEFAULT_LOCATIONS, ids);
    expect(three.map((l) => l.id)).toEqual([3, 9, 41]);
    expect(new Set(three.map((l) => l.color)).size).toBe(3);
    expect(addComparison(three, ids)).toEqual(three);
    const retained = three.filter((l) => l.id !== 3);
    expect(retained[0].color).toBe(DEFAULT_LOCATIONS[1].color);
    const changed = changeComparison(three, 0, 117);
    expect(changed[0].color).toBe(three[0].color);
    expect(changeComparison(three, 0, 9)).toEqual(three);
  });
  it("keeps exact unbinned summaries distinct from bin approximations and matches every exposure", () => {
    const rs = summaryRows(summary);
    expect(rs).toHaveLength(52);
    expect(summary.meta.verified_histogram_bins).toBe(2080);
    for (const r of rs) {
      const e = rows(hist, "exposures").find(
        (s) => s.sensor_id === r.sensor_id && s.is_weekend === r.is_weekend,
      )!;
      expect(r.eligible_days).toBe(e.eligible_days);
      expect(num(r, "q1")).toBeLessThanOrEqual(num(r, "median"));
      expect(num(r, "median")).toBeLessThanOrEqual(num(r, "q3"));
      expect(r.iqr).toBe(num(r, "q3") - num(r, "q1"));
    }
    expect(String(summary.meta.quantile_method)).toContain(
      "Not estimated from histogram bins",
    );
  });
});

it("zoom retains every occupied bin, summaries and held tails on one shared scale", () => {
  for (const weekend of [false, true]) {
    const groups = rows(hist, "exposures")
      .filter((r) => r.is_weekend === weekend)
      .map((e) => histogramFor(hist, num(e, "sensor_id"), weekend));
    for (const b of groups) {
      const original = JSON.stringify(b),
        stats = summaryRows(summary).filter(
          (r) => r.sensor_id === b[0].sensor_id && r.is_weekend === weekend,
        );
      expect(histogramExtent(b, false, 0, stats)).toEqual([0, 3.4]);
      const [lo, hi] = histogramExtent(b, true, 0, stats);
      expect(lo).toBe(0);
      expect(hi).toBeGreaterThanOrEqual(1);
      expect(hi).toBeLessThanOrEqual(3.4);
      for (const r of b.filter((r) => num(r, "days") > 0))
        expect(num(r, "bin_end")).toBeLessThanOrEqual(hi);
      for (const r of stats)
        for (const k of ["q1", "median", "q3"])
          expect(num(r, k)).toBeLessThanOrEqual(hi);
      expect(histogramExtent(b, true, 39, stats)).toEqual([0, 3.4]);
      expect(JSON.stringify(b)).toBe(original);
      expect(histogramExtent(groups.flat(), true, 0)[1]).toBeGreaterThanOrEqual(
        histogramExtent(b, true, 0)[1],
      );
    }
  }
});
