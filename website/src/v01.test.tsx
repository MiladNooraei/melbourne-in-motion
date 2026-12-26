import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { EvidenceAsset } from "../contracts/data";
import bootstrapData from "../public/data/v1/bootstrap.0421804fc764.json";
import locationData from "../public/data/v1/rhythm-locations.e47fed7d17a6.json";
import {
  clockProfiles,
  peakHours,
  clockInsight,
  hourLabel,
  type ClockProfile,
} from "./v01-data";
import V01Clock from "./V01Clock";
import { PulseOpening } from "./V01";
import {
  V01DataTable,
  V01ReadingGuide,
  profilePeriod,
  displayFixed,
} from "./V01Details";
describe("V01 validated exploration", () => {
  const bootstrap = bootstrapData as unknown as EvidenceAsset,
    location = locationData as unknown as EvidenceAsset;
  it("renders the fixed chapter finding from the approved daily-share profiles", () => {
    const html = renderToStaticMarkup(<PulseOpening bootstrap={bootstrap} />);
    expect(html).toContain("5 PM");
    expect(html).toContain("2 PM");
    expect(html).toContain("The weekend peak arrives three hours earlier.");
    expect(html).toContain("chapter finding");
  });
  it("formats period and values without exposing raw metadata or replacing unknowns with zero", () => {
    expect(profilePeriod(bootstrap)).toBe("1 January – 31 December 2025");
    expect(displayFixed(9.5, 2, "%")).toBe("9.50%");
    expect(displayFixed(0, 1)).toBe("0.0");
    expect(displayFixed(null, 1)).toBe("Not available");
  });
  it("provides friendly table headings, intervals and context-specific rate aggregation", () => {
    const a = clockProfiles(bootstrap, 0, "share").flatMap((p) =>
        p.data.map((r) => ({ ...r, day_type: p.label })),
      ),
      b = clockProfiles(location, 9, "share").flatMap((p) =>
        p.data.map((r) => ({ ...r, day_type: p.label })),
      );
    const network = renderToStaticMarkup(
        <V01DataTable
          data={a}
          location={0}
          caption="2025 · 26 locations"
          source={bootstrap}
        />,
      ),
      local = renderToStaticMarkup(
        <V01DataTable
          data={b}
          location={9}
          caption="2025 · Southern Cross"
          source={location}
        />,
      );
    expect(network).toContain("View data &amp; download");
    expect(network).toContain("Daily activity share (%)");
    expect(network).toContain("Median hourly movement rate");
    expect(local).toContain("Mean hourly movement rate");
    expect(network).toContain("5 PM");
    expect(network).toContain("6 PM");
    expect(network).toContain("9.54%");
    expect(network).not.toContain("Is Weekend");
    expect(network).not.toContain("mean_profile_percent");
  });
  it("combines definitions, provenance and limitations in one readable guide", () => {
    const html = renderToStaticMarkup(<V01ReadingGuide source={bootstrap} />);
    expect((html.match(/<details/g) ?? []).length).toBe(1);
    expect(html).toContain("How to read this chart");
    expect(html).toContain("Period: 1 January");
    expect(html).toContain("31 December 2025");
    expect(html).toContain("Time zone: Melbourne local time");
    expect(html).toContain("363 ordinary days");
    expect(html).toContain("at least 90%");
    expect(html).toContain("2026 is partial");
    expect(html).not.toContain("&quot;start&quot;");
  });
  it("preserves all 24 hours and the approved two peak times", () => {
    const p = clockProfiles(bootstrap, 0, "share");
    expect(p.map((v) => v.data.length)).toEqual([24, 24]);
    expect(p.map(peakHours)).toEqual([[17], [14]]);
    for (const profile of p)
      expect(
        profile.data.reduce((s, r) => s + Number(r[profile.field]), 0),
      ).toBeCloseTo(100, 5);
  });
  it("distinguishes network median rates from local mean rates", () => {
    expect(clockProfiles(bootstrap, 0, "rate")[0].field).toBe(
      "median_movements_per_hour",
    );
    expect(clockProfiles(location, 9, "rate")[0].field).toBe(
      "movements_per_hour",
    );
    expect(
      clockProfiles(location, 9, "share")[0].data.every(
        (r) => r.sensor_id === 9,
      ),
    ).toBe(true);
  });
  it("derives every insight from the supplied profiles", () => {
    const p = clockProfiles(bootstrap, 0, "share");
    expect(clockInsight(p, "both")).toEqual({
      headline: "Weekday peak: 5 PM. Weekend peak: 2 PM.",
      detail: "The weekend peak is 3 hours earlier.",
    });
    const local = clockProfiles(location, 9, "share");
    expect(clockInsight(local, "weekday", p).headline).toContain(
      peakHours(local[0]).map(hourLabel).join(" / "),
    );
  });
  it("retains ties and does not turn missing values into zero", () => {
    const p: ClockProfile = {
      day: "weekday",
      label: "Weekdays",
      field: "value",
      data: [
        { hour: 0, value: null },
        { hour: 1, value: 0 },
        { hour: 2, value: 2 },
        { hour: 3, value: 2 },
      ],
    };
    expect(peakHours(p)).toEqual([2, 3]);
    expect(peakHours({ ...p, data: [{ hour: 0, value: null }] })).toEqual([]);
    expect(peakHours({ ...p, data: [{ hour: 1, value: 0 }] })).toEqual([1]);
  });
  it("uses one scale with adjacent comparison bars and a single keyboard entry", () => {
    const p = clockProfiles(bootstrap, 0, "share");
    const props = {
      allProfiles: p,
      hour: 17,
      pinned: false,
      linear: false,
      share: true,
      onPreview: () => {},
      onSelect: () => {},
    };
    const both = renderToStaticMarkup(<V01Clock {...props} profiles={p} />),
      single = renderToStaticMarkup(<V01Clock {...props} profiles={[p[0]]} />);
    expect((both.match(/class="v01-sector"/g) ?? []).length).toBe(48);
    expect((single.match(/class="v01-sector"/g) ?? []).length).toBe(24);
    expect((both.match(/tabindex="0"/g) ?? []).length).toBe(1);
    const labels = (html: string) =>
      html.match(/class="v01-scale-labels"[^]*?<\/g>/)?.[0];
    expect(labels(both)).toBe(labels(single));
    expect(both).toContain("Weekdays");
    expect(both).toContain("Weekends");
  });
});
