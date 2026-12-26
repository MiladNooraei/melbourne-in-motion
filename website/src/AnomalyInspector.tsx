import { fmt, num, type Row } from "./data";
import { SCORE_EXPLANATION, residualSignColor } from "./anomaly-data";
export default function AnomalyInspector({
  rows,
  selected,
  preview,
  onSelect,
  onPreview,
  name,
  scope,
}: {
  rows: Row[];
  selected: number;
  preview: number | null;
  onSelect: (id: number) => void;
  onPreview: (id: number | null) => void;
  name: (id: number) => string;
  scope: number;
}) {
  const max = Math.max(
      1,
      ...rows
        .flatMap((r) => [
          num(r, "observed_hourly_rate"),
          num(r, "reference_median"),
        ])
        .filter(Number.isFinite),
    ),
    visible = scope ? rows.filter((r) => r.sensor_id === scope) : rows,
    active = preview ?? (selected || num(visible[0] ?? {}, "sensor_id"));
  return (
    <>
      <div className="anomaly-inspector-key">
        <span>
          <i className="observed" />
          Observed (blue below / amber above)
        </span>
        <span>
          <i className="reference" />
          Local reference
        </span>
        <span>Colored rule: flagged by the active screen</span>
      </div>
      <div className="anomaly-inspector-axis">
        0–{fmt(max, 2)} mean movements/hour · common linear rate scale. Markers
        show observed and reference; the number is the residual score. Select a
        row for exact rates.
      </div>
      {visible.length ? (
        <div
          className={`anomaly-location-grid ${scope ? "single" : ""}`}
          role="group"
          aria-label="Location-level observed and reference evidence"
        >
          {visible.map((r) => {
            const id = num(r, "sensor_id"),
              obs = num(r, "observed_hourly_rate"),
              ref = num(r, "reference_median"),
              score = num(r, "robust_z"),
              color = residualSignColor(score),
              x = (v: number) => 7 + (v / max) * 206;
            return (
              <button
                key={id}
                className="anomaly-location-row"
                data-inspector-id={id}
                data-observed={r.observed_hourly_rate}
                data-reference={r.reference_median}
                data-score={r.robust_z}
                data-flagged={r.candidate}
                aria-pressed={id === selected || (!selected && id === active)}
                aria-label={`${name(id)}: ${fmt(obs, 2)} observed mean movements per hour; ${fmt(ref, 2)} local reference; score ${fmt(score, 2)}; ${r.candidate ? "flagged" : "not flagged"}; ${r.reference_count} reference days`}
                title={`${name(id)} · ${fmt(obs, 2)} observed / ${fmt(ref, 2)} reference movements/hour · score ${fmt(score, 2)} · ${r.candidate ? "Flagged" : "Not flagged"} · ${r.reference_count} reference days`}
                style={{
                  borderLeftColor: r.candidate ? color : "transparent",
                  background: id === active ? "#1D2534" : undefined,
                }}
                onFocus={() => onPreview(id === selected ? null : id)}
                onBlur={() => onPreview(null)}
                onKeyDown={(e) => {
                  if (
                    [
                      "ArrowLeft",
                      "ArrowRight",
                      "ArrowUp",
                      "ArrowDown",
                      "Home",
                      "End",
                    ].includes(e.key)
                  ) {
                    e.preventDefault();
                    const index = visible.findIndex((v) => v.sensor_id === id),
                      columns = window.matchMedia("(min-width:1024px)").matches
                        ? 2
                        : 1,
                      next =
                        e.key === "Home"
                          ? 0
                          : e.key === "End"
                            ? visible.length - 1
                            : Math.max(
                                0,
                                Math.min(
                                  visible.length - 1,
                                  index +
                                    (e.key === "ArrowLeft"
                                      ? -1
                                      : e.key === "ArrowRight"
                                        ? 1
                                        : e.key === "ArrowUp"
                                          ? -columns
                                          : columns),
                                ),
                              );
                    document
                      .querySelector<HTMLButtonElement>(
                        `#V13 [data-inspector-id="${visible[next].sensor_id}"]`,
                      )
                      ?.focus();
                  }
                }}
                onPointerEnter={() => onPreview(id === selected ? null : id)}
                onPointerLeave={() => onPreview(null)}
                onClick={() => onSelect(id)}
              >
                <span className="anomaly-row-name">{name(id)}</span>
                <span className="anomaly-row-plot">
                  <svg
                    viewBox="0 0 220 12"
                    height="10"
                    width="100%"
                    aria-hidden="true"
                  >
                    <line
                      x1={x(Math.min(obs, ref))}
                      x2={x(Math.max(obs, ref))}
                      y1="6"
                      y2="6"
                      stroke="#A4ACBE"
                    />
                    <circle
                      cx={x(ref)}
                      cy="6"
                      r="3.8"
                      fill="none"
                      stroke="#F4F5FA"
                    />
                    <circle cx={x(obs)} cy="6" r="3.2" fill={color} />
                  </svg>
                  <strong style={{ color }}>{fmt(score, 2)}</strong>
                </span>
                <span className="anomaly-row-exact">
                  {fmt(obs, 2)} observed / {fmt(ref, 2)} reference ·{" "}
                  {r.candidate ? "Flagged" : "Not flagged"}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="anomaly-empty" role="status">
          <strong>No supported location-day scores.</strong>
          <p>
            The selected date or location cannot be evaluated here. This is not
            zero pedestrian activity.
          </p>
        </div>
      )}
      <p className="anomaly-chart-note">{SCORE_EXPLANATION}</p>
    </>
  );
}
