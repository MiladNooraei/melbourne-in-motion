import { useRef, type ReactNode } from "react";
import { arc, line } from "d3-shape";
import { scaleLinear } from "d3-scale";
import { fmt, num, type Row } from "./data";
import { Axes, W, H, L, R, T, B } from "./charts";
import { hourLabel, type ClockProfile } from "./v01-data";
const color = (day: string) =>
  day === "weekday" ? "var(--blue)" : "var(--violet)";
interface Props {
  toolbar?: ReactNode;
  cohortLabel?: string;
  profiles: ClockProfile[];
  allProfiles: ClockProfile[];
  hour: number;
  pinned: boolean;
  linear: boolean;
  share: boolean;
  onPreview: (hour: number | null) => void;
  onSelect: (hour: number, pin: boolean) => void;
}
export default function V01Clock({
  profiles,
  toolbar,
  cohortLabel = "2025 · 26 selected locations",
  allProfiles,
  hour,
  pinned,
  linear,
  share,
  onPreview,
  onSelect,
}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const highest = Math.max(
    0,
    ...allProfiles
      .flatMap((p) => p.data.map((r) => num(r, p.field)))
      .filter(Number.isFinite),
  );
  const radial = scaleLinear()
    .domain([0, highest || 1])
    .nice(4)
    .range([0, 275]);
  const top = radial.domain()[1];
  const wedge = arc<unknown>().innerRadius(0);
  const x = scaleLinear()
      .domain([0, 23])
      .range([L, W - R]),
    y = scaleLinear()
      .domain([0, top])
      .range([H - B, T]);
  const path = (p: ClockProfile) =>
    line<Row>()
      .defined((r) => Number.isFinite(num(r, p.field)))
      .x((r) => x(num(r, "hour")))
      .y((r) => y(num(r, p.field)))(p.data);
  function description(h: number) {
    return `${hourLabel(h)} to ${hourLabel(h + 1)}: ${profiles.map((p) => `${p.label} ${fmt(p.data.find((r) => num(r, "hour") === h)?.[p.field], share ? 2 : 1)} ${share ? "percent of daily profile" : "movements per hour"}`).join("; ")}. ${pinned && h === hour ? "Held selection." : "Press Enter to hold this hour."}`;
  }
  function keyboard(event: React.KeyboardEvent<SVGGElement>, h: number) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(h, true);
    }
    if (
      [
        "ArrowRight",
        "ArrowDown",
        "ArrowLeft",
        "ArrowUp",
        "Home",
        "End",
      ].includes(event.key)
    ) {
      event.preventDefault();
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? 23
            : (h + (["ArrowLeft", "ArrowUp"].includes(event.key) ? 23 : 1)) %
              24;
      onSelect(next, false);
      svg.current?.querySelector<SVGGElement>(`[data-hour="${next}"]`)?.focus();
    }
  }
  return (
    <div className={`v01-experience ${linear ? "is-linear" : "is-radial"}`}>
      <div className="v01-plot-key">
        <div className="v01-legend" aria-label="Profile legend">
          {profiles.map((p) => (
            <span key={p.day} style={{ color: color(p.day) }}>
              <span aria-hidden="true">{p.day === "weekday" ? "●" : "◆"}</span>{" "}
              {p.label}
            </span>
          ))}
        </div>
        <span className="v01-scale-unit">
          {cohortLabel} ·{share ? "Daily profile (%)" : "Movements / hour"} ·
          zero-based scale
        </span>
        {toolbar}
      </div>
      <div className="v01-plot">
        <svg
          ref={svg}
          className="v01-clock"
          viewBox={linear ? `0 0 ${W} ${H}` : "0 0 640 640"}
          role="group"
          aria-label={
            linear
              ? "Hourly profile lines; same values as the radial clock"
              : "24-hour activity clock. Comparison bars sit beside each other on a common radial scale."
          }
          onPointerLeave={() => onPreview(null)}
        >
          {linear ? (
            <>
              <Axes
                x={x}
                y={y}
                xLabel="Hour · Melbourne local time"
                yLabel={share ? "Daily profile / %" : "Movements / hour"}
                xTicks={[0, 6, 12, 18, 23]}
              />
              {profiles.map((p) => (
                <path
                  key={p.day}
                  d={path(p) ?? ""}
                  stroke={color(p.day)}
                  fill="none"
                  strokeWidth="3"
                  strokeDasharray={p.day === "weekend" ? "8 4" : undefined}
                />
              ))}
            </>
          ) : (
            <g transform="translate(320 320)" className="v01-radial-grid">
              {radial
                .ticks(4)
                .filter((v) => v > 0)
                .map((v) => (
                  <circle
                    key={v}
                    r={radial(v)}
                    fill="none"
                    stroke="var(--rule)"
                    strokeWidth="1"
                  />
                ))}
              {Array.from({ length: 24 }, (_, h) => (
                <g key={h}>
                  <line
                    x1={Math.sin((h / 24) * Math.PI * 2) * 281}
                    y1={-Math.cos((h / 24) * Math.PI * 2) * 281}
                    x2={Math.sin((h / 24) * Math.PI * 2) * 287}
                    y2={-Math.cos((h / 24) * Math.PI * 2) * 287}
                    stroke="var(--muted)"
                  />
                  <text
                    x={Math.sin(((h + 0.5) / 24) * Math.PI * 2) * 307}
                    y={-Math.cos(((h + 0.5) / 24) * Math.PI * 2) * 307 + 6}
                    textAnchor="middle"
                    className={h === hour ? "selected-label" : ""}
                  >
                    {hourLabel(h).replace(" ", "").toLowerCase()}
                  </text>
                </g>
              ))}
            </g>
          )}
          {Array.from({ length: 24 }, (_, h) => (
            <g
              key={h}
              data-hour={h}
              role="button"
              tabIndex={h === hour ? 0 : -1}
              aria-label={description(h)}
              aria-pressed={pinned && h === hour}
              onPointerEnter={() => onPreview(h)}
              onFocus={() => onSelect(h, false)}
              onClick={() => onSelect(h, true)}
              onKeyDown={(e) => keyboard(e, h)}
              transform={linear ? undefined : "translate(320 320)"}
            >
              <title>{description(h)}</title>
              {/* Large transparent hit areas select the hour; only coloured sectors encode values. */}
              {linear ? (
                <rect
                  x={x(h) - 12}
                  y={T}
                  width="24"
                  height={H - B - T}
                  fill="transparent"
                />
              ) : (
                <path
                  d={
                    wedge({
                      startAngle: (h / 24) * Math.PI * 2,
                      endAngle: ((h + 1) / 24) * Math.PI * 2,
                      outerRadius: 296,
                    }) ?? ""
                  }
                  fill="transparent"
                />
              )}
              {profiles.map((p, index) => {
                const row = p.data.find((r) => num(r, "hour") === h),
                  value = row ? num(row, p.field) : NaN;
                if (!Number.isFinite(value)) return null;
                if (linear)
                  return (
                    <circle
                      key={p.day}
                      cx={x(h)}
                      cy={y(value)}
                      r={h === hour ? 6 : 3}
                      fill={color(p.day)}
                      stroke={h === hour ? "var(--amber)" : "var(--background)"}
                      strokeWidth="2"
                    />
                  );
                const span = (2 * Math.PI) / 24,
                  split = profiles.length;
                return (
                  <path
                    key={p.day}
                    className="v01-sector"
                    d={
                      wedge({
                        startAngle: h * span + (index * span) / split + 0.009,
                        endAngle:
                          h * span + ((index + 1) * span) / split - 0.009,
                        outerRadius: radial(value),
                      }) ?? ""
                    }
                    fill={color(p.day)}
                    fillOpacity={h === hour ? 1 : 0.82}
                    stroke={h === hour ? "var(--amber)" : "var(--background)"}
                    strokeWidth={h === hour ? 2 : 1}
                  />
                );
              })}
              {!linear && h === hour && (
                <path
                  d={
                    arc<unknown>().innerRadius(289).outerRadius(293)({
                      startAngle: (h / 24) * Math.PI * 2 + 0.012,
                      endAngle: ((h + 1) / 24) * Math.PI * 2 - 0.012,
                    }) ?? ""
                  }
                  fill="var(--amber)"
                />
              )}
            </g>
          ))}
          {!linear && (
            <g
              transform="translate(320 320)"
              className="v01-scale-labels"
              aria-label="Radial scale labels"
            >
              {[0, ...radial.ticks(4).filter((v) => v > 0)].map((v) => (
                <text key={v} x="8" y={-radial(v) + 5}>
                  {fmt(v, share ? 1 : 0)}
                  {share ? "%" : ""}
                </text>
              ))}
            </g>
          )}
        </svg>
      </div>
      <p className="v01-gesture">
        Hover to explore. Click to hold an hour.{" "}
        <span>Keyboard: arrows to move; Enter to hold.</span>
      </p>
    </div>
  );
}
