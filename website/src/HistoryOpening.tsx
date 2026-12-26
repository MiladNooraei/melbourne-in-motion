import { useEffect, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset } from "./data";
import { matchedSelection, signed } from "./history-data";
import "./history.css";
export default function HistoryOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    asset = useAsset(ready ? "history" : null);
  useEffect(() => {
    const o = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setReady(true);
          o.disconnect();
        }
      },
      { rootMargin: "500px" },
    );
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  const r = asset.data
    ? matchedSelection(asset.data, false, "2026/2025").interval
    : null;
  return (
    <div ref={ref} className="chapter-lead history-opening">
      <div>
        <ChapterLabel number="03 /" question="Does the rise continue?" />
        <h2 id="plateau-heading">From Rise to Plateau</h2>
        <p>
          Pedestrian activity climbed sharply from its 2021 benchmark. In recent
          years, that momentum appears to have slowed. Is Melbourne settling
          into a new rhythm?
        </p>
      </div>
      <aside className="history-opening-finding">
        <span>Matched 2026 / 2025 · 10 locations · 1 January–23 December</span>
        <strong>
          {r ? signed(Number(r.change_percent)) : "A flatter recent picture."}
        </strong>
        <p>
          {r
            ? `Conditional 95% interval: ${signed(Number(r.ci_low))} to ${signed(Number(r.ci_high))}.`
            : "Conditional uncertainty applies."}
          <br />
          Includes zero. This is not proof of citywide stability.
        </p>
      </aside>
      <small>
        2026 is partial. Reporting changes limit interpretation of the 2021
        benchmark; this is a monitored sample, not a citywide recovery measure.
      </small>
    </div>
  );
}
