import { useState, type CSSProperties } from "react";
import { movementText, type Place } from "./places-data";
export default function PlacesRankings({
  points,
  selected,
  domain,
  onSelect,
  onPreview,
  hour,
}: {
  points: Place[];
  selected: number;
  domain: number;
  onSelect: (id: number) => void;
  onPreview: (id: number | null) => void;
  hour: number;
}) {
  const [all, setAll] = useState(false),
    chosen = points.find((p) => p.id === selected),
    outside = !all && chosen?.rank && chosen.rank > 10;
  const shown = all
    ? points
    : [...points.slice(0, 10), ...(outside && chosen ? [chosen] : [])];
  const rows = all ? 13 : shown.length;
  return (
    <div className={`places-rankings ${all ? "show-all" : ""}`}>
      <div className="places-rank-options">
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => setAll(e.target.checked)}
          />
          Show all 26 locations
        </label>
        <span>
          {hour
            ? "Δ rank vs previous clock hour"
            : "No previous-hour comparison at midnight"}
        </span>
      </div>
      {outside && (
        <p className="places-outside">
          Selected location: #{chosen.rank}, outside the top 10 — shown below.
        </p>
      )}
      <div
        className={`places-rank-axis ${all ? "all-axis" : ""}`}
        aria-label={`Fixed bar scale, 0 to ${domain} mean movements per hour`}
      >
        {Array.from({ length: all ? 2 : 1 }, (_, i) => (
          <div key={i} className="places-subaxis">
            <span className="places-axis-track">
              {(all ? [0, 1] : [0, 0.25, 0.5, 0.75, 1]).map((v) => (
                <span key={v}>{(v * domain).toLocaleString("en-AU")}</span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div
        className="places-race"
        role="group"
        aria-label="Ranked monitored locations, mean movements per hour"
      >
        {points.map((p) => {
          const i = shown.findIndex((q) => q.id === p.id),
            visible = i >= 0,
            col = all ? Math.floor(i / 13) : 0,
            row = all ? i % 13 : i;
          return (
            <button
              key={p.id}
              data-rank-place={p.id}
              className={`places-race-row ${p.id === selected ? "selected" : ""} ${outside && p.id === selected ? "outside-top" : ""}`}
              aria-hidden={!visible}
              tabIndex={visible ? 0 : -1}
              aria-pressed={p.id === selected}
              aria-label={`${p.name}, rank ${p.rank ?? "unavailable"} of 26, ${movementText(p.value)} mean movements per hour${p.rankChange === null ? "" : ", rank change " + p.rankChange + " versus previous hour"}`}
              title={p.name}
              onClick={() => onSelect(p.id)}
              onFocus={() => onPreview(p.id)}
              onBlur={() => onPreview(null)}
              onPointerEnter={() => onPreview(p.id)}
              onPointerLeave={() => onPreview(null)}
              style={
                {
                  "--rank-index": Math.max(0, i),
                  "--rank-top": `${(Math.max(0, row) * 100) / rows}%`,
                  "--rank-left": `${col * 50}%`,
                  "--rank-width": all ? "calc(50% - 6px)" : "100%",
                  "--rank-height": `${100 / rows}%`,
                  opacity: visible ? 1 : 0,
                  visibility: visible ? "visible" : "hidden",
                } as CSSProperties
              }
            >
              <span className="race-rank">{p.rank ?? "—"}</span>
              <span className="race-name">{p.name}</span>
              <span className="race-track">
                <span
                  style={{
                    width:
                      p.value === null ? "0%" : `${(p.value / domain) * 100}%`,
                  }}
                />
              </span>
              <span className="race-value">{movementText(p.value)}</span>
              <span className="race-change" aria-hidden="true">
                {p.rankChange === null
                  ? "—"
                  : p.rankChange > 0
                    ? "↑" + p.rankChange
                    : p.rankChange < 0
                      ? "↓" + Math.abs(p.rankChange)
                      : "·"}
              </span>
            </button>
          );
        })}
      </div>
      <p className="places-rank-note">
        Mean movements / hour · Ties ordered by sensor ID · Select a row to
        follow its rhythm.
      </p>
    </div>
  );
}
