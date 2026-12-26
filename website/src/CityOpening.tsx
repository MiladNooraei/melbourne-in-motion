import { useEffect, useMemo, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset } from "./data";
import { weekdayLeaders } from "./places-data";
import "./places.css";
export default function CityOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    profiles = useAsset(ready ? "rhythm-locations" : null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px" },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const leaders = useMemo(
    () => (profiles.data ? weekdayLeaders(profiles.data) : null),
    [profiles.data],
  );
  return (
    <div ref={ref} className="chapter-lead city-opening">
      <div className="city-opening-title">
        <ChapterLabel number="02 /" question="Where does Melbourne move?" />
        <h2 id="city-heading">A City in Motion</h2>
        <p>Same city. Different streets. Different rhythms.</p>
      </div>
      <div
        className="city-opening-finding"
        aria-label="Fixed chapter finding: 2025 weekday profiles"
      >
        <span>2025 · 26 qualifying monitored locations</span>
        <strong>
          {leaders !== null ? (
            <>
              {[
                "Zero",
                "One",
                "Two",
                "Three",
                "Four",
                "Five",
                "Six",
                "Seven",
                "Eight",
                "Nine",
                "Ten",
              ][leaders] ?? leaders}{" "}
              locations. One changing leader.
            </>
          ) : (
            <>A different perspective at every hour.</>
          )}
        </strong>
        <p>
          {leaders !== null
            ? `Across a typical weekday, ${["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][leaders] ?? leaders} monitored locations take turns being the busiest.`
            : "Explore the city’s recorded rhythms."}
        </p>
      </div>
    </div>
  );
}
