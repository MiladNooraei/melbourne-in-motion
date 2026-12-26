import {
  residualSignColor,
  screenColor,
  SCORE_EXPLANATION,
} from "./anomaly-data";
import { describe, it, expect, vi } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import source from "../public/data/v1/anomaly-network.1e2e16a5c8a7.json";
import y2025 from "../public/data/v1/anomalies-2025.fa2c26691c8a.json";
import y2026 from "../public/data/v1/anomalies-2026.0314c1ef264f.json";
import type { EvidenceAsset } from "../contracts/data";
import { rows, num } from "./data";
import {
  scoreRows,
  groupScores,
  calendarSummary,
  isCandidate,
  residualExtent,
  residualColor,
  moveDate,
  humanDate,
} from "./anomaly-data";
const network = source as unknown as EvidenceAsset,
  shards = [y2025, y2026] as unknown as EvidenceAsset[];
describe("Anomaly evidence and retrospective screening safeguards", () => {
  it("retains all 18,091 daily source rows and exact date-index mappings", () => {
    let total = 0;
    for (const a of shards) {
      const decoded = scoreRows(a),
        raw = rows(a, "scores"),
        dates = a.parameters.dates as string[];
      expect(decoded).toHaveLength(raw.length);
      for (let i = 0; i < raw.length; i++) {
        for (const k of Object.keys(raw[i]))
          expect(decoded[i][k]).toBe(raw[i][k]);
        expect(decoded[i].observation_date).toBe(
          dates[num(raw[i], "date_index")],
        );
        expect(num(decoded[i], "reference_count")).toBeGreaterThanOrEqual(8);
      }
      total += decoded.length;
    }
    expect(total).toBe(18091);
  });
  it("reproduces all original threshold-four network counts and keeps unsupported values null", () => {
    for (const a of shards) {
      const byDate = groupScores(scoreRows(a)),
        year = String(a.meta.period.year),
        cal = rows(network, "calendar").filter((r) =>
          String(r.observation_date).startsWith(year),
        );
      for (const direction of ["negative", "positive"]) {
        const summary = calendarSummary(cal, byDate, 4, direction);
        expect(summary).toHaveLength(cal.length);
        for (let i = 0; i < cal.length; i++) {
          expect(summary[i].median_z).toBe(cal[i].median_z);
          expect(summary[i].candidates).toBe(cal[i][direction + "_candidates"]);
          expect(summary[i].scored_count).toBe(cal[i].scored_sensors);
          if (cal[i].median_z === null) {
            expect(summary[i].candidate_fraction).toBeNull();
            expect(summary[i].scored_count).toBeNull();
          } else
            expect(Number(summary[i].candidate_fraction)).toBeCloseTo(
              num(cal[i], direction + "_fraction"),
              7,
            );
        }
      }
    }
  });
  it("computes threshold five from the full shards, never a preselected list, without recoloring residuals", () => {
    for (const a of shards) {
      const ss = scoreRows(a),
        grouped = groupScores(ss),
        cal = rows(network, "calendar").filter((r) =>
          String(r.observation_date).startsWith(String(a.meta.period.year)),
        );
      for (const direction of ["positive", "negative"]) {
        const low = calendarSummary(cal, grouped, 4, direction),
          high = calendarSummary(cal, grouped, 5, direction);
        for (let i = 0; i < low.length; i++) {
          expect(high[i].median_z).toBe(low[i].median_z);
          expect(residualColor(high[i].median_z as number | null, 6)).toBe(
            residualColor(low[i].median_z as number | null, 6),
          );
          if (high[i].candidates !== null) {
            const expected = ss.filter(
              (r) =>
                r.observation_date === high[i].observation_date &&
                (direction === "positive"
                  ? num(r, "robust_z") > 5
                  : num(r, "robust_z") < -5),
            ).length;
            expect(high[i].candidates).toBe(expected);
            expect(num(high[i], "candidates")).toBeLessThanOrEqual(
              num(low[i], "candidates"),
            );
          }
        }
      }
    }
  });
  it("preserves the fixed 23-of-26 finding and strict threshold boundaries", () => {
    const a = shards[1],
      cal = rows(network, "calendar").filter(
        (r) => r.observation_date === "2026-10-25",
      ),
      r = calendarSummary(cal, groupScores(scoreRows(a)), 4, "negative")[0];
    expect(r.candidates).toBe(23);
    expect(r.scored_count).toBe(26);
    expect(r.candidate_fraction).toBe(23 / 26);
    for (const t of [4, 5]) {
      expect(isCandidate({ robust_z: -t }, t, "negative")).toBe(false);
      expect(isCandidate({ robust_z: t }, t, "positive")).toBe(false);
      expect(isCandidate({ robust_z: null }, t, "positive")).toBe(false);
    }
    expect(isCandidate({ robust_z: 0 }, 4, "negative")).toBe(false);
  });
  it("uses a fixed symmetric quantitative color scale and distinguishes neutral from unsupported", () => {
    const extent = residualExtent(network);
    expect(extent).toBe(6);
    for (const r of rows(network, "calendar"))
      if (r.median_z !== null)
        expect(Math.abs(num(r, "median_z"))).toBeLessThanOrEqual(extent);
    expect(residualColor(0, extent)).not.toBe(residualColor(null, extent));
    expect(residualColor(-6, extent)).not.toBe(residualColor(6, extent));
  });
  it("moves calendar dates without Melbourne-day shifts or fabricated out-of-period dates", () => {
    const dates = rows(network, "calendar")
      .map((r) => String(r.observation_date))
      .filter((d) => d.startsWith("2026"));
    expect(moveDate(dates, "2026-10-25", "ArrowRight")).toBe("2026-10-26");
    expect(moveDate(dates, "2026-10-25", "ArrowUp")).toBe("2026-10-18");
    expect(moveDate(dates, "2026-10-25", "End")).toBe("2026-12-23");
    expect(moveDate(dates, "2026-12-23", "ArrowRight")).toBe("2026-12-23");
    expect(humanDate("2026-10-25")).toBe("25 October 2026");
    expect(rows(network, "top_sensor_hours")).toHaveLength(40);
  });
});

describe("Final anomaly presentation safeguards", () => {
  it("saturates colors beyond the displayed bounds without capping source scores", () => {
    const extent = residualExtent(network);
    expect(residualColor(-100, extent)).toBe(residualColor(-extent, extent));
    expect(residualColor(100, extent)).toBe(residualColor(extent, extent));
    const original = scoreRows(shards[0]).find(
      (r) => num(r, "robust_z") < -extent,
    )!;
    const value = original.robust_z;
    residualColor(num(original, "robust_z"), extent);
    expect(original.robust_z).toBe(value);
    expect(num(original, "robust_z")).toBeLessThan(-extent);
  });
  it("uses consistent below/above colors while explaining magnitude without significance", () => {
    expect(screenColor("negative")).toBe("#6EAAFF");
    expect(screenColor("positive")).toBe("#F5B85A");
    expect(residualSignColor(-12)).toBe(screenColor("negative"));
    expect(residualSignColor(12)).toBe(screenColor("positive"));
    expect(residualSignColor(null)).toBe("#A4ACBE");
    expect(residualSignColor(0)).toBe("#A4ACBE");
    expect(SCORE_EXPLANATION).toContain(
      "relative to local log-scale variation",
    );
    expect(SCORE_EXPLANATION).toContain("not statistical significance");
  });
});
