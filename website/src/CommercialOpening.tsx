import { useEffect, useRef, useState } from "react";
import ChapterLabel from "./ChapterLabel";
import { useAsset } from "./data";
import {
  stocksFor,
  capacityChanges,
  percentageChange,
  signed,
  ALL_AREAS,
} from "./commercial-data";
import "./commercial.css";
export default function CommercialOpening() {
  const ref = useRef<HTMLDivElement>(null),
    [ready, setReady] = useState(false),
    a = useAsset(ready ? "commercial" : null);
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
  const stocks = a.data ? stocksFor(a.data, ALL_AREAS) : [],
    c = capacityChanges(stocks),
    business = percentageChange(
      stocks[0]?.occupied_establishment_records,
      stocks.at(-1)?.occupied_establishment_records,
    );
  return (
    <div ref={ref} className="chapter-lead commercial-opening">
      <div>
        <ChapterLabel
          number="06 /"
          question="Does a busier street mean more business?"
        />
        <h2 id="commercial-heading">Movement and Commercial Context</h2>
        <p>
          Movement, establishments and seating tell different stories. Explore
          how they line up—and where the evidence stops short.
        </p>
      </div>
      <aside>
        <span>Entire CLUE reporting area · annual stocks · 2021–2025</span>
        <strong>
          {c.total !== null ? `${signed(c.total)} seats` : "Different signals."}
        </strong>
        <p>
          Recorded seating grew; occupied establishment records changed{" "}
          {signed(business)}. More capacity does not establish more customers.
        </p>
      </aside>
      <small>
        Annual stocks are not business openings or closures. These records
        measure neither revenue nor actual seat use.
      </small>
    </div>
  );
}
