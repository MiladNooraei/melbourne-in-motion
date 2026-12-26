import { useRef } from "react";
import type { CompareLocation } from "./rhythms-data";
export default function RhythmControls({
  locations,
  ids,
  weekend,
  name,
  onReplace,
  onRemove,
  onAdd,
  onDay,
  onReset,
  id,
  dayDisabled = false,
}: {
  locations: CompareLocation[];
  ids: number[];
  weekend: boolean;
  name: (id: number) => string;
  onReplace: (i: number, id: number) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
  onDay: (v: boolean) => void;
  onReset: () => void;
  id: string;
  dayDisabled?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  function removeLocation(i: number, location: number) {
    onRemove(location);
    requestAnimationFrame(() =>
      root.current
        ?.querySelectorAll<HTMLSelectElement>(".rhythm-location-control select")
        [Math.max(0, Math.min(i, locations.length - 2))]?.focus(),
    );
  }
  function addLocation() {
    onAdd();
    requestAnimationFrame(() =>
      root.current
        ?.querySelectorAll<HTMLSelectElement>(".rhythm-location-control select")
        [locations.length]?.focus(),
    );
  }
  return (
    <div className="rhythm-shared-controls" ref={root}>
      <div role="group" aria-label="Day type" className="rhythm-segment">
        {[false, true].map((w) => (
          <button
            key={String(w)}
            disabled={dayDisabled}
            aria-pressed={weekend === w}
            onClick={() => onDay(w)}
          >
            {w ? "Weekends" : "Weekdays"}
          </button>
        ))}
      </div>
      <fieldset className="rhythm-locations">
        <legend>Compare locations</legend>
        {locations.map((l, i) => (
          <div className="rhythm-location-row" key={i}>
            <label
              className="rhythm-location-control"
              style={{ borderLeftColor: l.color }}
            >
              <span className="sr-only">
                {id} location {i + 1}
              </span>
              <select
                aria-label={`${id} location ${i + 1}`}
                value={l.id}
                onChange={(e) => onReplace(i, +e.target.value)}
              >
                {ids
                  .filter(
                    (n) => n === l.id || !locations.some((s) => s.id === n),
                  )
                  .map((n) => (
                    <option value={n} key={n}>
                      {name(n)}
                    </option>
                  ))}
              </select>
              <span className="rhythm-location-name" aria-hidden="true">
                {name(l.id)}
              </span>
            </label>
            {locations.length > 1 && (
              <button
                className="rhythm-remove"
                aria-label={`Remove ${name(l.id)}`}
                title={`Remove ${name(l.id)} from both comparisons`}
                onClick={() => removeLocation(i, l.id)}
              >
                ×
              </button>
            )}
          </div>
        ))}
      </fieldset>
      <div className="rhythm-add-reset">
        <button onClick={addLocation} disabled={locations.length >= 3}>
          Add location
        </button>
        <button onClick={onReset}>Reset comparisons</button>
      </div>
      <small className="rhythm-shared-note">
        {dayDisabled
          ? "Annual context uses all matched dates. V07 keeps its day type."
          : "Locations and day type stay linked between both charts."}
      </small>
    </div>
  );
}
