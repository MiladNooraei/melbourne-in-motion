import { fmt, num, str, type Row } from "./data";
import { category, CATEGORIES } from "./commercial-data";
export default function CommercialMix({
  groups,
  bars,
  total,
  detail,
  selected,
  onSelect,
  preview,
  onPreview,
}: {
  groups: Row[];
  bars: Row[];
  total: number;
  detail: boolean;
  selected: string;
  onSelect: (id: string) => void;
  preview: string | null;
  onPreview: (id: string | null) => void;
}) {
  const largest = Math.max(0, ...bars.map((r) => num(r, "records"))),
    max = Math.max(1, largest),
    active = preview ?? selected;
  return (
    <>
      <div
        className="commercial-composition"
        role="group"
        aria-label="Composition of displayed establishment records"
      >
        {groups
          .filter((r) => num(r, "records") > 0)
          .map((r) => {
            const c = category(str(r, "category"));
            return (
              <button
                key={c.id}
                data-composition-category={c.id}
                data-count={r.records}
                aria-label={`${c.label}, ${fmt(r.records, 0)} records, ${fmt((num(r, "records") / total) * 100, 2)} percent of displayed records`}
                aria-pressed={
                  bars.find((r) => r.key === selected)?.category === c.id ||
                  selected === c.id
                }
                style={{ flex: num(r, "records"), background: c.color }}
                onClick={() => onSelect(c.id)}
                onPointerEnter={() => onPreview(c.id)}
                onPointerLeave={() => onPreview(null)}
              >
                <span className="commercial-sr-only">{c.label}</span>
              </button>
            );
          })}
      </div>
      <div className="commercial-category-legend">
        {CATEGORIES.filter((c) => groups.some((r) => r.category === c.id)).map(
          (c) => (
            <span key={c.id}>
              <i style={{ background: c.color }} />
              {c.label}
            </span>
          ),
        )}
      </div>
      {detail && (
        <p className="commercial-chart-note">
          Twelve leading occupied codes fixed from 2025, plus vacant-space
          records when included. A selected code outside this set is also shown.
          All codes remain in data &amp; downloads.
        </p>
      )}
      <div
        className={`commercial-mix-bars ${detail ? "detail" : "broad"}`}
        aria-label="Recorded industry counts"
      >
        <span className="commercial-count-axis">
          Bar lengths share a scale: the largest displayed category ={" "}
          {fmt(largest, 0)} records.
        </span>
        {bars.map((r) => {
          const key = str(r, "key"),
            c = category(str(r, "category")),
            hot = active === key || active === c.id,
            count = num(r, "records");
          return (
            <button
              key={key}
              className="commercial-mix-row"
              data-industry-key={key}
              data-category={c.id}
              data-count={count}
              data-percent={total ? (count / total) * 100 : null}
              aria-pressed={selected === key}
              onPointerEnter={() => onPreview(key)}
              onPointerLeave={() => onPreview(null)}
              onClick={() => onSelect(key)}
              style={{
                borderLeftColor: c.color,
                background: hot ? "#1D2534" : undefined,
              }}
            >
              <span className="commercial-mix-label" title={str(r, "label")}>
                {r.label}
              </span>
              <span className="commercial-mix-value">
                {fmt(count, 0)}{" "}
                <small>
                  {total
                    ? `${fmt((count / total) * 100, 1)}%`
                    : "Not available"}
                </small>
              </span>
              <span className="commercial-mix-track">
                <i
                  style={{
                    width: `${(count / max) * 100}%`,
                    background: c.color,
                  }}
                />
              </span>
            </button>
          );
        })}
      </div>
      <p className="commercial-chart-note">
        Percentages use {fmt(total, 0)} displayed records,{" "}
        {groups.some((r) => r.category === "vacant_space")
          ? "including"
          : "excluding"}{" "}
        vacant-space records. This is not a property vacancy rate.
      </p>
    </>
  );
}
