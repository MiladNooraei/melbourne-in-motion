import { ChartFrame } from "./ui";
import { useRef, useState } from "react";
import { useAsset, rows, num, str, fmt, type Row } from "./data";
import {
  Figure,
  Select,
  Loading,
  LocationSelect,
  usePlayback,
  useName,
} from "./ui";
import { scaleLinear, max } from "./charts";
import ThreeView from "./ThreeView";
export default function City() {
  const geo = useAsset("locations"),
    profiles = useAsset("rhythm-locations");
  const [hour, setHour] = useState(17),
    [day, setDay] = useState("weekday"),
    [selected, setSelected] = useState(41);
  const name = useName();
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayback(ref, () => setHour((h) => (h + 1) % 24));
  if (!geo.data || !profiles.data)
    return (
      <Loading
        error={geo.error || profiles.error}
        retry={() => {
          geo.retry();
          profiles.retry();
        }}
      />
    );
  const all = rows(profiles.data, "hourly");
  const points = rows(geo.data, "locations").map<
    Row & { name: string; east: number; north: number }
  >((g) => {
    const p = all.find(
      (r) =>
        r.sensor_id === g.sensor_id &&
        num(r, "hour") === hour &&
        r.is_weekend === (day === "weekend"),
    )!;
    return {
      ...g,
      ...p,
      name: name(num(g, "sensor_id")),
      east:
        (num(g, "longitude") - 144.96) *
        111195 *
        Math.cos((-37.81 * Math.PI) / 180),
      north: (num(g, "latitude") + 37.81) * 111195,
    };
  });
  const top = max(all, (r) => num(r, "movements_per_hour")) || 1;
  const x = scaleLinear()
    .domain([
      Math.min(...points.map((p) => p.east)) - 150,
      Math.max(...points.map((p) => p.east)) + 150,
    ])
    .range([60, 700]);
  const y = scaleLinear()
    .domain([
      Math.min(...points.map((p) => p.north)) - 150,
      Math.max(...points.map((p) => p.north)) + 150,
    ])
    .range([420, 40]);
  const rank = [...points].sort(
    (a, b) =>
      num(b, "movements_per_hour") - num(a, "movements_per_hour") ||
      num(a, "sensor_id") - num(b, "sensor_id"),
  );
  const current = points.find((p) => num(p, "sensor_id") === selected)!;
  const caption = `2025 ${day} ${hour}:00 · 26 qualifying monitored points · mean movements/hour. Provisional reference coordinates captured 26 December 2026; not certified historical positions. No coverage between points is inferred.`;
  return (
    <div ref={ref}>
      <div className="chapter-controls controls">
        <Select
          label="Clock day"
          value={day}
          onChange={setDay}
          options={["weekday", "weekend"]}
        />
        <LocationSelect
          network={false}
          value={selected}
          onChange={setSelected}
          ids={points.map((p) => num(p, "sensor_id"))}
        />
        <button aria-pressed={play.playing} onClick={play.toggle}>
          {play.playing ? "Pause" : "Play hours"}
        </button>
        <button
          onClick={() => {
            play.pause();
            setHour(17);
            setDay("weekday");
            setSelected(41);
          }}
        >
          Reset
        </button>
      </div>
      <label className="slider">
        Local hour · {String(hour).padStart(2, "0")}:00
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          onChange={(e) => {
            play.pause();
            setHour(+e.target.value);
          }}
        />
      </label>
      <Figure
        id="V04"
        title="Measured points, not an entire city"
        data={points}
        caption={caption}
        meta={geo.data}
      >
        <ThreeView
          id="geography"
          geographic
          zMax={top}
          bins={points.map((p) => ({
            x: p.east,
            y: p.north,
            z: num(p, "movements_per_hour"),
            width: 38,
            depth: 38,
            label: `${p.name} · ${fmt(p.movements_per_hour)} movements/hour`,
          }))}
        >
          <ChartFrame>
            <svg
              viewBox="0 0 760 480"
              role="img"
              aria-label="Monitored-point coordinate diagram; no basemap or interpolated density"
            >
              <g className="axis">
                {x.ticks(5).map((v) => (
                  <g key={v}>
                    <line x1={x(v)} x2={x(v)} y1="30" y2="420" />
                    <text x={x(v)} y="448" textAnchor="middle">
                      {fmt(v, 0)}
                    </text>
                  </g>
                ))}
                {y.ticks(4).map((v) => (
                  <g key={v}>
                    <line x1="60" x2="700" y1={y(v)} y2={y(v)} />
                    <text x="52" y={y(v)} textAnchor="end">
                      {fmt(v, 0)}
                    </text>
                  </g>
                ))}
                <text x="60" y="16">
                  North / metres
                </text>
                <text x="700" y="475" textAnchor="end">
                  East / metres from 144.96°, −37.81°
                </text>
              </g>
              {points.map((p) => (
                <g key={num(p, "sensor_id")}>
                  <circle
                    cx={x(p.east)}
                    cy={y(p.north)}
                    r={4 + 18 * Math.sqrt(num(p, "movements_per_hour") / top)}
                    fill={
                      p.sensor_id === selected ? "var(--amber)" : "var(--blue)"
                    }
                    fillOpacity=".7"
                    stroke="var(--text)"
                    strokeWidth={p.sensor_id === selected ? 2 : 0.5}
                    tabIndex={0}
                    onFocus={() => setSelected(num(p, "sensor_id"))}
                    onClick={() => setSelected(num(p, "sensor_id"))}
                    aria-label={`${p.name}: ${fmt(p.movements_per_hour)} movements/hour`}
                  >
                    <title>
                      {p.name}: {fmt(p.movements_per_hour)} movements/hour
                    </title>
                  </circle>
                  {p.sensor_id === selected && (
                    <text x={x(p.east) + 12} y={y(p.north) - 18}>
                      {num(p, "sensor_id")}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </ChartFrame>
        </ThreeView>
        <p className="readout" aria-live="polite">
          {current.name} · {fmt(current.movements_per_hour)} movements/hour · n
          = {fmt(current.observations, 0)} observed hours in this bin ·{" "}
          {fmt(current.complete_days, 0)} complete days ·{" "}
          {fmt(current.latitude, 8)}, {fmt(current.longitude, 8)}. Circle area
          has a minimum visible marker; use ranks for exact comparison.
        </p>
      </Figure>
      <Figure
        id="V05"
        title="The order changes with the hour"
        data={rank}
        caption={
          caption +
          " Fixed rate scale across all hours and day types; ties use sensor ID."
        }
      >
        <div className="ranking" style={{ height: rank.length * 48 }}>
          {rank.map((p, i) => (
            <button
              key={num(p, "sensor_id")}
              className={`rank-row ${p.sensor_id === selected ? "selected" : ""}`}
              style={{ transform: `translateY(${i * 48}px)` }}
              onClick={() => setSelected(num(p, "sensor_id"))}
            >
              <span className="rank-number">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="rank-name">{str(p, "name")}</span>
              <span className="rank-track">
                <span
                  style={{
                    width: `${(num(p, "movements_per_hour") / top) * 100}%`,
                  }}
                />
              </span>
              <span>{fmt(p.movements_per_hour, 0)}</span>
            </button>
          ))}
        </div>
      </Figure>
    </div>
  );
}
