import { useEffect, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset, fmt } from "./data";
import "./night.css";
export default function NightOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    a = useAsset(ready ? "night" : null);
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
  const ratio =
    a.data?.parameters.friday_saturday_vs_mon_thu_median_location_ratio_2025;
  return (
    <div ref={ref} className="chapter-lead night-opening">
      <div>
        <ChapterLabel
          number="05 /"
          question="What happens after the sun goes down?"
        />
        <h2 id="night-heading">Melbourne After Dark</h2>
        <p>
          A Friday night includes Saturday morning. Follow the evening across
          midnight, and another rhythm comes into view.
        </p>
      </div>
      <aside>
        <span>2025 · 10 fixed monitored locations · 8 PM–6 AM</span>
        <strong>
          {typeof ratio === "number"
            ? `${fmt(ratio, 2)}×`
            : "After the evening rush."}
        </strong>
        <p>
          Friday and Saturday night rates versus Monday–Thursday,
          <br />
          at the median location—not a citywide total.
        </p>
      </aside>
      <small>
        Matched evening dates: 1 January–22 December. Complete nights only;
        movements are not unique people or spending.
      </small>
    </div>
  );
}
