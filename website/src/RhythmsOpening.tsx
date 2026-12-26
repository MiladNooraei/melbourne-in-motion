import { useEffect, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset } from "./data";
import { time24, weekdayPeakGap } from "./rhythms-data";
import "./rhythms.css";
export default function RhythmsOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    asset = useAsset(ready ? "rhythm-locations" : null);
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
  const gap = asset.data ? weekdayPeakGap(asset.data) : null;
  return (
    <div ref={ref} className="chapter-lead rhythms-opening">
      <div>
        <ChapterLabel
          number="04 /"
          question="Does every street keep the same time?"
        />
        <h2 id="rhythms-heading">One City, Many Rhythms</h2>
        <p>
          Morning rushes, afternoon crowds and evening slowdowns. Melbourne’s
          monitored locations follow different daily rhythms—and their
          day-to-day consistency differs, too.
        </p>
      </div>
      <aside>
        <span>2025 weekday profiles · two of 26 qualifying locations</span>
        <strong>
          {gap ? `${gap.hours} hours apart.` : "Read the city’s daily rhythm."}
        </strong>
        {gap && (
          <p>
            Southern Cross peaks at {time24(gap.station)}.<br />
            Melbourne Central peaks at {time24(gap.central)}.
          </p>
        )}
      </aside>
      <small>
        Observed movements, not unique people. Day-to-day spread describes the
        past; it does not predict the next day.
      </small>
    </div>
  );
}
