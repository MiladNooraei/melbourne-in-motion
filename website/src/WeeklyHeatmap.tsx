import { num, type Row } from "./data";
import { hourLabel } from "./v01-data";
import { days, weeklyColor, type WeekCell } from "./weekly-data";
export default function WeeklyHeatmap({
  data,
  cell,
  max,
  onPreview,
  onSelect,
}: {
  data: Row[];
  cell: WeekCell;
  max: number;
  onPreview: (v: WeekCell | null) => void;
  onSelect: (v: WeekCell) => void;
}) {
  return (
    <svg
      className="weekly-heatmap"
      viewBox="0 0 900 410"
      role="group"
      aria-label="Weekly activity share: seven days by 24 hourly bins"
      onPointerLeave={() => onPreview(null)}
    >
      {days.map((d, i) => (
        <text key={d} x="0" y={50 + i * 46}>
          {d.slice(0, 3)}
        </text>
      ))}
      {Array.from({ length: 24 }, (_, h) => (
        <text key={h} x={78 + h * 34} y={h % 2 ? 388 : 368} textAnchor="middle">
          {hourLabel(h)}
        </text>
      ))}
      {Array.from({ length: 168 }, (_, i) => {
        const day = Math.floor(i / 24) + 1,
          h = i % 24,
          r = data.find((r) => num(r, "dow") === day && num(r, "hour") === h),
          v = r ? num(r, "profile_percent") : NaN,
          selected = cell[0] === day && cell[1] === h;
        return (
          <rect
            key={i}
            data-cell={`${day}-${h}`}
            x={62 + h * 34}
            y={25 + (day - 1) * 46}
            width="32"
            height="42"
            rx="0"
            fill={
              Number.isFinite(v) ? weeklyColor(v, max) : "url(#weekly-missing)"
            }
            stroke={selected ? "#F4F5FA" : "transparent"}
            strokeWidth={selected ? 3 : 0}
            role="button"
            tabIndex={selected ? 0 : -1}
            aria-pressed={selected}
            aria-label={`${days[day - 1]}, ${hourLabel(h)} to ${hourLabel(h + 1)}: ${Number.isFinite(v) ? v.toFixed(3) + "%" : "not available"}`}
            onPointerEnter={() => onPreview([day, h])}
            onFocus={() => onPreview([day, h])}
            onClick={() => onSelect([day, h])}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect([day, h]);
              } else if (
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
                const n =
                  e.key === "Home"
                    ? 0
                    : e.key === "End"
                      ? 167
                      : (i +
                          ({
                            ArrowLeft: -1,
                            ArrowRight: 1,
                            ArrowUp: -24,
                            ArrowDown: 24,
                          }[e.key] ?? 0) +
                          168) %
                        168;
                const target =
                  e.currentTarget.ownerSVGElement?.querySelector<SVGRectElement>(
                    `[data-cell="${Math.floor(n / 24) + 1}-${n % 24}"]`,
                  );
                onSelect([Math.floor(n / 24) + 1, n % 24]);
                target?.focus();
              }
            }}
          >
            <title>
              {days[day - 1]} {hourLabel(h)} ·{" "}
              {Number.isFinite(v) ? v.toFixed(3) + "%" : "not available"}
            </title>
          </rect>
        );
      })}
      <defs>
        <pattern
          id="weekly-missing"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 0L6 6" stroke="#A4ACBE" />
        </pattern>
      </defs>
    </svg>
  );
}
