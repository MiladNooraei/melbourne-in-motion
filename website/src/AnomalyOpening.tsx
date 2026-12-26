import { useEffect, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset, rows, fmt } from "./data";
import { INITIAL_ANOMALY_DATE, humanDate } from "./anomaly-data";
import "./anomaly.css";
export default function AnomalyOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    a = useAsset(ready ? "anomaly-network" : null);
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
  const r = a.data
    ? rows(a.data, "calendar").find(
        (r) => r.observation_date === INITIAL_ANOMALY_DATE,
      )
    : null;
  return (
    <div ref={ref} className="chapter-lead anomaly-opening">
      <div>
        <ChapterLabel
          number="07 /"
          question="When does Melbourne break its usual rhythm?"
        />
        <h2 id="extraordinary-heading">Days Outside the Usual Rhythm</h2>
        <p>
          Some days look different from nearby days of the same weekday. Compare
          each location with its local rhythm—and investigate what stands out.
        </p>
      </div>
      <aside>
        <span>
          {humanDate(INITIAL_ANOMALY_DATE)} · below-reference screen · score
          &lt; −4
        </span>
        <strong>
          {r
            ? `${fmt(r.negative_candidates, 0)} of ${fmt(r.scored_sensors, 0)}`
            : "Days that stand out."}
        </strong>
        <p>
          Scored locations flagged for unusually low activity. This fixed
          finding is a screening lead, not an event explanation.
        </p>
      </aside>
      <small>
        The reference looks both before and after each date: retrospective
        screening, not real-time detection or forecasting.
      </small>
    </div>
  );
}
