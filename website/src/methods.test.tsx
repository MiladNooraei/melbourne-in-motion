import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import type { EvidenceAsset } from "../contracts/data";
import { rows, num } from "./data";
import {
  coverageRows,
  coverageCounts,
  coverageLabel,
  conclusionFindings,
  COVERAGE_IDS,
  INTEGRATED_OBSERVATIONS,
} from "./methods-data";
const catalog = import.meta.glob("../public/data/v1/*.json", {
  eager: true,
  import: "default",
});
const load = (id: string): EvidenceAsset =>
  Object.values(catalog).find(
    (a) => (a as EvidenceAsset).id === id,
  ) as EvidenceAsset;
describe("Methods coverage contracts and conclusion evidence", () => {
  it("preserves every original field and date mapping in six year shards", () => {
    let n = 0;
    for (let year = 2021; year <= 2026; year++) {
      const a = load(`coverage-${year}`),
        before = JSON.stringify(a);
      for (const id of COVERAGE_IDS) {
        const r = coverageRows(a, id),
          original = rows(a, "coverage").filter((r) => r.sensor_id === id);
        expect(r).toHaveLength(357);
        for (let i = 0; i < r.length; i++) {
          for (const k of Object.keys(original[i]))
            expect(r[i][k]).toBe(original[i][k]);
          expect(r[i].date).toBe(
            (a.parameters.dates as string[])[num(r[i], "date_index")],
          );
          expect(String(r[i].date).slice(5)).not.toBe("02-29");
        }
        n += r.length;
      }
      expect(JSON.stringify(a)).toBe(before);
    }
    expect(n).toBe(21420);
  });
  it("counts status and eligibility separately instead of treating them as exclusive buckets", () => {
    for (let year = 2021; year <= 2026; year++) {
      const a = load(`coverage-${year}`);
      for (const id of COVERAGE_IDS) {
        const r = coverageRows(a, id),
          c = coverageCounts(r);
        expect(c.complete).toBe(
          r.filter((r) => r.status === "complete").length,
        );
        expect(c.incomplete).toBe(
          r.filter((r) => r.status === "incomplete").length,
        );
        expect(c.excluded + c.eligible).toBe(c.total);
        expect(
          r
            .filter((r) => r.status === "dst_excluded")
            .every((r) => r.eligible_primary === false),
        ).toBe(true);
      }
    }
  });
  it("retains incomplete-but-eligible, zero-coverage, DST and unavailable states", () => {
    const all = [2024, 2025, 2026].flatMap((y) =>
      rows(load(`coverage-${y}`), "coverage"),
    );
    const partial = all.find(
      (r) => r.status === "incomplete" && r.eligible_primary === true,
    )!;
    expect(coverageLabel(partial)).toContain("95.83%");
    expect(coverageLabel(partial)).toContain("23 observed hour labels");
    expect(coverageLabel(partial)).toContain("eligible from");
    const missing = all.find((r) => r.status === "outside_observed_span")!;
    expect(missing.completeness_ratio).toBeNull();
    expect(coverageLabel(missing)).toContain("unavailable");
    expect(
      coverageLabel(all.find((r) => r.status === "no_eligible_observations")),
    ).toContain("0% completeness");
    expect(coverageLabel(undefined)).toContain("No activity estimate");
  });
  it("derives all six editorial findings from frozen evidence with correct cohort and uncertainty scope", () => {
    const a = {
      bootstrap: load("bootstrap"),
      history: load("history"),
      locations: load("rhythm-locations"),
      night: load("night"),
      commercial: load("commercial"),
      anomaly: load("anomaly-network"),
    };
    const f = conclusionFindings(a);
    expect(f).toHaveLength(6);
    expect(f.map((f) => f.emphasis)).toEqual([
      "-0.66%",
      "5 hourly leaders",
      "5 PM → 2 PM",
      "1.83×",
      "ρ 0.34",
      "23 of 26",
    ]);
    expect(f[0].limit).toContain("-3.19% to +2.34%");
    expect(f[4].limit).toContain("R² -0.482");
    expect(f[5].body).toContain("25 October 2026");
    expect(f.every((f) => f.limit.length > 40 && f.href.startsWith("#"))).toBe(
      true,
    );
  });
  it("uses the audited integrated record count, without a new analytical calculation", () => {
    expect(INTEGRATED_OBSERVATIONS).toBe(4196823);
  });
});
