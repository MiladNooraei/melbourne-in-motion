import { describe, it, expect } from "vitest";
import { extreme, weeklySummary, weeklyColor } from "./weekly-data";
import { renderToStaticMarkup } from "react-dom/server";
import WeeklyHeatmap from "./WeeklyHeatmap";
const data = Array.from({ length: 168 }, (_, i) => ({
  dow: Math.floor(i / 24) + 1,
  hour: i % 24,
  profile_percent: (i + 1) / 100,
}));
describe("Weekly explorer definitions", () => {
  it("selects extrema within precisely defined windows", () => {
    expect(extreme(data, "busy")?.hour).toBe(23);
    expect(extreme(data, "busy")?.dow).toBe(7);
    expect(extreme(data, "quiet")?.hour).toBe(0);
    expect(extreme(data, "quiet")?.dow).toBe(1);
    expect(extreme(data, "morning")?.dow).toBe(5);
    expect(extreme(data, "morning")?.hour).toBe(9);
    expect(extreme(data, "evening")?.dow).toBe(7);
    expect(extreme(data, "evening")?.hour).toBe(23);
  });
  it("compares to the same profile mean, keeps zero and ignores null without zero filling", () => {
    const s = weeklySummary(
      [
        { dow: 1, hour: 0, profile_percent: 0 },
        { dow: 1, hour: 1, profile_percent: 2 },
        { dow: 1, hour: 2, profile_percent: null },
      ],
      [1, 0],
    );
    expect(s.mean).toBe(1);
    expect(s.share).toBe(0);
    expect(s.ratio).toBe(0);
    expect(Number.isNaN(weeklySummary(data, [8, 0]).share)).toBe(true);
  });
  it("resolves tied extrema chronologically and handles empty windows", () => {
    expect(
      extreme(
        [
          { dow: 1, hour: 7, profile_percent: 2 },
          { dow: 1, hour: 8, profile_percent: 2 },
        ],
        "morning",
      )?.hour,
    ).toBe(7);
    expect(extreme([], "busy")).toBeUndefined();
  });
  it("provides 168 discrete keyboard-addressable bins and 12-hour labels", () => {
    const html = renderToStaticMarkup(
      <WeeklyHeatmap
        data={data}
        cell={[1, 0]}
        max={1.68}
        onPreview={() => {}}
        onSelect={() => {}}
      />,
    );
    expect((html.match(/data-cell=/g) || []).length).toBe(168);
    expect(html).toContain("12 AM");
    expect(html).toContain("12 PM");
    expect(html).toContain('aria-pressed="true"');
    expect(weeklyColor(0, 2)).toBe("rgb(37,51,78)");
  });
});
