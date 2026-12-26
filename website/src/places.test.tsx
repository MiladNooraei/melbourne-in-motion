import { vi } from "vitest";
vi.stubGlobal("location", { origin: "http://localhost:4173" });
import { describe, it, expect } from "vitest";

import type { EvidenceAsset } from "../contracts/data";
import { rows } from "./data";
import {
  placesAt,
  ordered,
  markerRadius,
  weekdayLeaders,
  fixedRateDomain,
  downloadPlaces,
  projectReference,
  medianRate,
} from "./places-data";
import geoData from "../public/data/v1/locations.7600be28792d.json";
import profileData from "../public/data/v1/rhythm-locations.e47fed7d17a6.json";
const geo = geoData as unknown as EvidenceAsset,
  profiles = profileData as unknown as EvidenceAsset;
describe("Places: unchanged evidence and synchronized quantitative definitions", () => {
  it("retains every saved mean and original coordinate across all 48 profiles", () => {
    const source = rows(profiles, "hourly"),
      g = rows(geo, "locations");
    for (const day of [false, true])
      for (let hour = 0; hour < 24; hour++) {
        const places = placesAt(geo, profiles, hour, day);
        expect(places).toHaveLength(26);
        for (const p of places) {
          const r = source.find(
              (r) =>
                r.sensor_id === p.id && r.hour === hour && r.is_weekend === day,
            )!,
            loc = g.find((r) => r.sensor_id === p.id)!;
          expect(p.value).toBe(r.movements_per_hour);
          expect(p.observations).toBe(r.observations);
          expect(p.latitude).toBe(loc.latitude);
          expect(p.longitude).toBe(loc.longitude);
          expect([p.east, p.north]).toEqual(
            projectReference(p.longitude, p.latitude),
          );
        }
      }
  });
  it("preserves deterministic ties and distinguishes unavailable from observed zero", () => {
    expect(
      ordered([
        { id: 3, value: null },
        { id: 2, value: 0 },
        { id: 4, value: 2 },
        { id: 1, value: 2 },
      ]).map((p) => p.id),
    ).toEqual([1, 4, 2, 3]);
    const copy = structuredClone(profiles),
      t = copy.tables.hourly,
      index = t.columns.indexOf("sensor_id");
    t.rows = t.rows.filter(
      (r) =>
        !(
          r[index] === 41 &&
          r[t.columns.indexOf("hour")] === 17 &&
          r[t.columns.indexOf("is_weekend")] === false
        ),
    );
    expect(
      placesAt(geo, copy, 17, false).find((p) => p.id === 41)?.value,
    ).toBeNull();
  });
  it("uses fixed quantitative scale and proportional circle area above the documented visibility floor", () => {
    expect(fixedRateDomain(profiles)).toBe(4000);
    expect(
      markerRadius(4000, 4000) ** 2 / markerRadius(1000, 4000) ** 2,
    ).toBeCloseTo(4);
    expect(markerRadius(0, 4000)).toBe(3.5);
    expect(markerRadius(null, 4000)).toBe(3.5);
  });
  it("derives the chapter finding and time-varying leaders from evidence", () => {
    expect(weekdayLeaders(profiles)).toBe(5);
    expect(placesAt(geo, profiles, 8, false)[0].id).toBe(9);
    expect(placesAt(geo, profiles, 17, false)[0].id).toBe(41);
    expect(placesAt(geo, profiles, 13, true)[0].id).toBe(4);
  });
  it("compares only preceding clock-hour profiles, with no fabricated midnight predecessor", () => {
    const now = placesAt(geo, profiles, 17, false),
      before = placesAt(geo, profiles, 16, false);
    for (const p of now)
      expect(p.rankChange).toBe(
        before.find((q) => q.id === p.id)!.rank! - p.rank!,
      );
    expect(
      placesAt(geo, profiles, 0, false).every((p) => p.rankChange === null),
    ).toBe(true);
    expect(medianRate(now)).toBeGreaterThan(0);
  });
  it("keeps full download precision, source counts and coordinate limitations", () => {
    const points = placesAt(geo, profiles, 17, false),
      download = downloadPlaces(points, 17, false);
    expect(
      download.rows.find((p) => p.sensor_id === 41)?.movements_per_hour,
    ).toBe(
      rows(profiles, "hourly").find(
        (r) => r.sensor_id === 41 && r.hour === 17 && r.is_weekend === false,
      )!.movements_per_hour,
    );
    expect(download.rows[0].latitude).toBe(points[0].latitude);
    expect(download.coordinates).toContain("not certified historical");
    expect(download.rows[0].observations).toBe(points[0].observations);
  });
  it("rejects unsupported geography flags instead of placing unreliable records silently", () => {
    const copy = structuredClone(geo);
    copy.tables.locations.rows[0][
      copy.tables.locations.columns.indexOf("geography_status")
    ] = "unknown";
    expect(() => placesAt(copy, profiles, 17, false)).toThrow(
      "Unsupported sensor coordinate reference",
    );
  });
});
