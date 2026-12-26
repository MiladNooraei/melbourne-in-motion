/** Display extent only. Original bins, frequencies and summaries are never changed. */
import { num, type Row } from "./data";
export function histogramExtent(
  bins: Row[],
  zoom: boolean,
  heldBin: number,
  summaries: Row[] = [],
): [number, number] {
  const ends = [
      ...new Set(bins.map((r) => num(r, "bin_end")).filter(Number.isFinite)),
    ].sort((a, b) => a - b),
    full = ends.at(-1) ?? 3.4;
  if (!zoom) return [0, full];
  const required = Math.max(
    1,
    ...bins
      .filter((r) => num(r, "days") > 0 || num(r, "bin_index") === heldBin)
      .map((r) => num(r, "bin_end")),
    ...summaries
      .flatMap((r) => [num(r, "q1"), num(r, "median"), num(r, "q3")])
      .filter(Number.isFinite),
  );
  const edge = ends.findIndex((v) => v >= required);
  // One original empty bin of breathing room, where the original extent permits it.
  return [0, edge < 0 ? full : ends[Math.min(ends.length - 1, edge + 1)]];
}
