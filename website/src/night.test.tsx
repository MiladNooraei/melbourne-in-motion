import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import source from "../public/data/v1/night.4049c5e0bd83.json";
import type { EvidenceAsset } from "../contracts/data";
import { rows, num } from "./data";
import {
  NIGHT_WINDOWS,
  NIGHT_DAYS,
  nightProfile,
  nightComparison,
  nightShares,
} from "./night-data";
const a = source as unknown as EvidenceAsset;
describe("After Dark frozen evidence and presentation", () => {
  it("retains every original network/location value and exposure across all years and definitions", () => {
    const ids = [
      0,
      ...new Set(rows(a, "location_nights").map((r) => num(r, "sensor_id"))),
    ];
    for (const d of NIGHT_WINDOWS)
      for (let year = 2021; year <= 2026; year++)
        for (const id of ids) {
          const p = nightProfile(a, d.id, year, id);
          expect(p).toHaveLength(7);
          for (const r of p) {
            const original = rows(
              a,
              id ? "location_nights" : "night_of_week",
            ).find(
              (v) =>
                v.definition === d.id &&
                v.year === year &&
                v.night_dow === r.night_dow &&
                (!id || v.sensor_id === id),
            )!;
            expect(r.movements_per_hour).toBe(
              original[id ? "rate" : "mean_location_rate"],
            );
            expect(r.evening).toBe(NIGHT_DAYS[num(r, "night_dow") - 1]);
            expect(num(r, "total_sensor_nights")).toBe(
              rows(a, "location_nights")
                .filter(
                  (v) =>
                    v.definition === d.id &&
                    v.year === year &&
                    v.night_dow === r.night_dow &&
                    (!id || v.sensor_id === id),
                )
                .reduce((s, v) => s + num(v, "nights"), 0),
            );
          }
          const c = nightComparison(p),
            v = p.map((r) => num(r, "movements_per_hour"));
          expect(c.ratio).toBe(
            (v[4] + v[5]) / 2 / ((v[0] + v[1] + v[2] + v[3]) / 4),
          );
          expect(c.leaders.map((r) => r.movements_per_hour)).toEqual(
            v.filter(
              (v) =>
                v === Math.max(...p.map((r) => num(r, "movements_per_hour"))),
            ),
          );
        }
  });
  it("distinguishes the median-location headline from the network ratio", () => {
    const ids = [
      ...new Set(rows(a, "location_nights").map((r) => num(r, "sensor_id"))),
    ];
    const ratios = ids
        .map((id) => nightComparison(nightProfile(a, "20–06", 2025, id)).ratio!)
        .sort((a, b) => a - b),
      median = (ratios[4] + ratios[5]) / 2;
    expect(median).toBeCloseTo(
      Number(
        a.parameters.friday_saturday_vs_mon_thu_median_location_ratio_2025,
      ),
      8,
    );
    expect(median.toFixed(2)).toBe("1.83");
    expect(
      nightComparison(nightProfile(a, "20–06", 2025, 0)).ratio,
    ).not.toBeCloseTo(median, 3);
  });
  it("preserves ties and withholds comparisons when an evening rate is missing", () => {
    const p = nightProfile(a, "20–06", 2025, 0);
    expect(
      nightComparison(p.filter((r) => r.night_dow !== 1)).ratio,
    ).toBeNull();
    expect(nightComparison([]).leaders).toEqual([]);
    const tied = p.map((r) => ({ ...r, movements_per_hour: 1 }));
    expect(nightComparison(tied).leaders).toHaveLength(7);
    expect(
      nightComparison(
        p.map((r) => ({
          ...r,
          movements_per_hour: r.night_dow === 5 ? null : r.movements_per_hour,
        })),
      ).ratio,
    ).toBeNull();
  });
  it("retains original clock-day proportions, all three modes and 18 exact percentage conversions", () => {
    expect(
      NIGHT_WINDOWS.map((d) => ({
        id: d.id,
        start_hour: d.start,
        end_hour_exclusive: d.end,
        required_hours: d.hours,
      })),
    ).toEqual(a.parameters.definitions);
    const all = nightShares(a, "all");
    expect(all).toHaveLength(18);
    for (const d of NIGHT_WINDOWS) {
      expect(d.hours).toBe(24 - d.start + d.end);
      const rs = nightShares(a, d.id);
      expect(rs).toHaveLength(6);
      for (const r of rs) {
        expect(r.percent).toBe(
          num(
            rows(a, "shares").find(
              (v) => v.definition === d.id && v.year === r.year,
            )!,
            "mean_location_night_share",
          ) * 100,
        );
        expect(r.sensors).toBe(10);
      }
    }
    expect(NIGHT_DAYS[6]).toBe("Sunday");
  });
});
