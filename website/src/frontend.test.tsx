import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { decode, fmt } from "./data";
import { Table, Select } from "./ui";
import { cuboids } from "./mesh";
import type { EvidenceTable } from "../contracts/data";
describe("Evidence contract", () => {
  const t: EvidenceTable = {
    columns: ["hour", "count", "code"],
    types: ["integer", "number", "string"],
    units: ["h", "movements", "code"],
    nullable: [false, true, false],
    rows: [
      [1, null, "0000"],
      [2, 0, "0400"],
    ],
  };
  it("keeps missing observations separate from observed zero and source codes", () => {
    expect(decode(t)).toEqual([
      { hour: 1, count: null, code: "0000" },
      { hour: 2, count: 0, code: "0400" },
    ]);
    expect(fmt(null)).toBe("Not available");
    expect(fmt(0)).toBe("0");
  });
  it("rejects malformed and nonfinite input", () => {
    expect(() => decode({ ...t, rows: [[1, Infinity, "0000"]] })).toThrow();
    expect(() => decode({ ...t, rows: [[1, 0]] })).toThrow();
    expect(() => decode({ ...t, rows: [[1.5, 0, "0000"]] })).toThrow();
    expect(() => decode({ ...t, rows: [[1, 0, 0]] })).toThrow();
  });
  it("gives missing values a readable table alternative", () => {
    const html = renderToStaticMarkup(
      <Table data={decode(t)} caption="2025 complete days; movements/hour" />,
    );
    expect(html).toContain("Not available");
    expect(html).toContain("0000");
    expect(html).toContain("<caption>");
    expect(html).toContain("Download this selection");
  });
  it("provides labelled native controls and scope restrictions", () => {
    const html = renderToStaticMarkup(
      <Select
        label="Historical cohort"
        value="modern"
        onChange={() => {}}
        disabled
        options={["modern"]}
      />,
    );
    expect(html).toContain("<label");
    expect(html).toContain("disabled");
    expect(html).toContain("Historical cohort");
  });
  it("keeps the zero-height cell and has no inferred geometry between bins", () => {
    const m = cuboids([
      { x: 0, y: 1, z: 0, width: 0.9, depth: 0.9, label: "Observed zero" },
      { x: 2, y: 1, z: 10, width: 0.9, depth: 0.9, label: "Observed ten" },
    ]);
    expect(m.x).toHaveLength(16);
    expect(m.i).toHaveLength(24);
    expect(m.z.slice(0, 8)).toEqual(Array(8).fill(0));
    expect(
      Math.max(...m.i.slice(0, 12), ...m.j.slice(0, 12), ...m.k.slice(0, 12)),
    ).toBe(7);
  });
  it("bounds the full weekly mesh and refuses fabricated null heights", () => {
    const bins = Array.from({ length: 168 }, (_, i) => ({
      x: i % 24,
      y: Math.floor(i / 24) + 1,
      z: i / 168,
      width: 0.9,
      depth: 0.9,
      label: String(i),
    }));
    const m = cuboids(bins);
    expect(m.x).toHaveLength(1344);
    expect(m.i).toHaveLength(2016);
    expect(() => cuboids([{ ...bins[0], z: NaN }])).toThrow();
  });
});
