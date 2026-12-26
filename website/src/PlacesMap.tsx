import { useEffect, useMemo, useRef, useState } from "react";
import {
  markerRadius,
  movementText,
  type LocalMap,
  type Place,
} from "./places-data";
const polygonPath = (
  rings: number[][][],
  xy: (p: number[]) => [number, number],
) =>
  rings
    .map((r) => "M" + r.map((p) => xy(p).join(",")).join("L") + "Z")
    .join("");
export default function PlacesMap({
  context,
  points,
  selected,
  preview,
  domain,
  onSelect,
  onPreview,
  revision,
}: {
  context: LocalMap;
  points: Place[];
  selected: number;
  preview: number | null;
  domain: number;
  onSelect: (id: number) => void;
  onPreview: (id: number | null) => void;
  revision: number;
}) {
  const ref = useRef<HTMLDivElement>(null),
    svg = useRef<SVGSVGElement>(null),
    [size, setSize] = useState<[number, number]>([800, 430]),
    [view, setView] = useState({ k: 1, x: 0, y: 0 }),
    [nearby, setNearby] = useState<Place[]>([]),
    drag = useRef<{
      x: number;
      y: number;
      px: number;
      py: number;
      moved: boolean;
    } | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(() => {
      if (ref.current)
        setSize([ref.current.clientWidth, ref.current.clientHeight]);
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    setView({ k: 1, x: 0, y: 0 });
    setNearby([]);
  }, [revision]);
  const [w, h] = size,
    sensorBounds = [
      Math.min(...points.map((p) => p.east)) - 170,
      Math.min(...points.map((p) => p.north)) - 170,
      Math.max(...points.map((p) => p.east)) + 170,
      Math.max(...points.map((p) => p.north)) + 170,
    ],
    scale = Math.min(
      (w - 40) / (sensorBounds[2] - sensorBounds[0]),
      (h - 30) / (sensorBounds[3] - sensorBounds[1]),
    );
  const base = (p: number[]): [number, number] => [
    w / 2 + (p[0] - (sensorBounds[0] + sensorBounds[2]) / 2) * scale,
    h / 2 - (p[1] - (sensorBounds[1] + sensorBounds[3]) / 2) * scale,
  ];
  const xy = (p: number[]): [number, number] => {
    const q = base(p);
    return [
      (q[0] - w / 2) * view.k + w / 2 + view.x,
      (q[1] - h / 2) * view.k + h / 2 + view.y,
    ];
  };
  const paths = useMemo(
    () => ({
      roads: context.roads.map((r) => ({
        ...r,
        d: r.paths
          .map(
            (path) =>
              "M" +
              path
                .map(base)
                .map((p) => p.join(","))
                .join("L"),
          )
          .join(""),
      })),
      polygons: context.polygons.map((p) => ({
        ...p,
        d: polygonPath(p.rings, base),
      })),
    }),
    [context, w, h],
  );
  function pan(x: number, y: number, k = view.k) {
    return {
      k,
      x: Math.max((-w * (k - 0.7)) / 2, Math.min((w * (k - 0.7)) / 2, x)),
      y: Math.max((-h * (k - 0.7)) / 2, Math.min((h * (k - 0.7)) / 2, y)),
    };
  }
  function zoom(factor: number) {
    setView((v) => pan(v.x, v.y, Math.max(1, Math.min(6, v.k * factor))));
    setNearby([]);
  }
  function choose(p: Place) {
    onSelect(p.id);
    const pxy = xy([p.east, p.north]);
    const hits = points.filter((q) => {
      const a = xy([q.east, q.north]);
      return (
        Math.hypot(a[0] - pxy[0], a[1] - pxy[1]) <
        markerRadius(p.value, domain) + markerRadius(q.value, domain) + 3
      );
    });
    setNearby(hits.length > 1 ? hits : []);
  }
  function reveal(p: Place) {
    const q = xy([p.east, p.north]);
    if (q[0] < 32 || q[0] > w - 32 || q[1] < 32 || q[1] > h - 32)
      setView((v) => pan(v.x + w / 2 - q[0], v.y + h / 2 - q[1]));
  }
  useEffect(() => {
    const p = points.find((p) => p.id === selected);
    if (p) reveal(p);
  }, [selected, w, h]);
  const accepted: { x: number; y: number; w: number; h: number }[] = [
    { x: w - 152, y: 0, w: 152, h: 43 },
    { x: 0, y: 0, w: 34, h: 40 },
  ];
  const labelPositions: {
    label: LocalMap["labels"][number];
    anchor: [number, number];
    position: [number, number];
  }[] = [];
  for (const l of context.labels) {
    const anchor = xy(l.point);
    if (
      anchor[0] < 15 ||
      anchor[0] > w - 15 ||
      anchor[1] < 15 ||
      anchor[1] > h - 15
    )
      continue;
    const width = Math.min(
        205,
        l.name.length * (l.kind === "water" ? 6.8 : 5.6),
      ),
      angle = l.kind === "street" ? (l.angle * Math.PI) / 180 : 0;
    const bw =
        Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * 18,
      bh = Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * 18;
    const offsets =
      l.kind === "street"
        ? [
            [0, 0],
            [0, -12],
            [0, 12],
          ]
        : [
            [0, -12],
            [0, 15],
            [65, -12],
            [-65, -12],
            [0, -30],
            [0, 32],
          ];
    for (const [dx, dy] of offsets) {
      const position: [number, number] = [anchor[0] + dx, anchor[1] + dy],
        box = {
          x: position[0] - bw / 2,
          y: position[1] - bh / 2,
          w: bw,
          h: bh,
        };
      if (box.x < 3 || box.x + bw > w - 3 || box.y < 3 || box.y + bh > h - 3)
        continue;
      if (
        accepted.some(
          (a) =>
            box.x < a.x + a.w &&
            box.x + box.w > a.x &&
            box.y < a.y + a.h &&
            box.y + box.h > a.y,
        )
      )
        continue;
      if (
        points.some((p) => {
          const q = xy([p.east, p.north]),
            r = markerRadius(p.value, domain) + 3;
          return (
            q[0] + r > box.x &&
            q[0] - r < box.x + bw &&
            q[1] + r > box.y &&
            q[1] - r < box.y + bh
          );
        })
      )
        continue;
      accepted.push(box);
      labelPositions.push({ label: l, anchor, position });
      break;
    }
  }
  const ordered = [
    ...points.filter((p) => p.id !== selected),
    ...points.filter((p) => p.id === selected),
  ];
  return (
    <div className="places-map-wrap">
      <div ref={ref} className="places-map">
        <svg
          ref={svg}
          width="100%"
          height="100%"
          viewBox={`0 0 ${w} ${h}`}
          role="group"
          aria-label="Central Melbourne map. Arrow keys pan; plus and minus zoom. Tab to monitored locations; Enter selects."
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return;
            if (
              ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(
                e.key,
              )
            ) {
              e.preventDefault();
              setView((v) =>
                pan(
                  v.x +
                    (e.key === "ArrowLeft"
                      ? 35
                      : e.key === "ArrowRight"
                        ? -35
                        : 0),
                  v.y +
                    (e.key === "ArrowUp"
                      ? 35
                      : e.key === "ArrowDown"
                        ? -35
                        : 0),
                ),
              );
            }
            if (e.key === "+" || e.key === "=") {
              e.preventDefault();
              zoom(1.35);
            }
            if (e.key === "-") {
              e.preventDefault();
              zoom(1 / 1.35);
            }
          }}
          onPointerLeave={() => {
            onPreview(null);
          }}
          onPointerDown={(e) => {
            if ((e.target as Element).closest("[data-place]")) return;
            drag.current = {
              x: e.clientX,
              y: e.clientY,
              px: view.x,
              py: view.y,
              moved: false,
            };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d) {
              const dx = e.clientX - d.x,
                dy = e.clientY - d.y;
              if (Math.hypot(dx, dy) > 3) d.moved = true;
              if (d.moved) setView(pan(d.px + dx, d.py + dy));
            }
          }}
          onPointerUp={(e) => {
            if (drag.current && !drag.current.moved) setNearby([]);
            drag.current = null;
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              e.currentTarget.releasePointerCapture(e.pointerId);
          }}
        >
          <rect width={w} height={h} fill="#101622" />
          <g
            transform={`translate(${w / 2 + view.x} ${h / 2 + view.y}) scale(${view.k}) translate(${-w / 2} ${-h / 2})`}
          >
            {paths.polygons.map((p, i) => (
              <path
                key={i}
                d={p.d}
                fill={p.kind === "water" ? "#172D43" : "#1C2633"}
                fillRule="evenodd"
                stroke={p.kind === "water" ? "#2A4969" : "#293748"}
                strokeWidth={0.6 / view.k}
              />
            ))}
            {paths.roads.map((r, i) => (
              <path
                key={i}
                d={r.d}
                fill="none"
                stroke={r.class <= 4 && r.class > 0 ? "#414E66" : "#263144"}
                strokeWidth={(r.class <= 4 && r.class > 0 ? 1 : 0.6) / view.k}
                opacity={
                  r.kind.includes("track")
                    ? 0.4
                    : r.class > 0 && r.class <= 4
                      ? 0.85
                      : 0.65
                }
              />
            ))}
          </g>
          <g className="places-map-labels" pointerEvents="none">
            {labelPositions.map(({ label: l, anchor, position }) => (
              <g key={`${l.kind}-${l.name}`}>
                {Math.hypot(position[0] - anchor[0], position[1] - anchor[1]) >
                  16 && (
                  <line
                    x1={anchor[0]}
                    y1={anchor[1]}
                    x2={position[0]}
                    y2={position[1]}
                    stroke="#60708A"
                    strokeWidth=".5"
                  />
                )}
                {l.kind === "station" && (
                  <rect
                    x={anchor[0] - 2.5}
                    y={anchor[1] - 2.5}
                    width="5"
                    height="5"
                    fill="var(--violet)"
                  />
                )}
                <text
                  transform={`translate(${position[0]} ${position[1]}) rotate(${l.kind === "street" ? l.angle : 0})`}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`map-label-${l.kind}`}
                >
                  {l.name}
                </text>
              </g>
            ))}
          </g>
          {ordered.map((p) => {
            const [x, y] = xy([p.east, p.north]),
              picked = p.id === selected,
              hover = p.id === preview;
            return (
              <circle
                key={p.id}
                data-place={p.id}
                cx={x}
                cy={y}
                r={markerRadius(p.value, domain)}
                fill={
                  p.value === null
                    ? "none"
                    : picked
                      ? "var(--amber)"
                      : "var(--blue)"
                }
                fillOpacity={picked ? 0.95 : 0.68}
                stroke={picked || hover ? "var(--text)" : "#4B6B95"}
                strokeWidth={picked || hover ? 2.5 : 1}
                role="button"
                tabIndex={0}
                aria-pressed={picked}
                aria-label={`${p.name}: ${movementText(p.value)} mean movements per hour. ${p.rank ? "Rank " + p.rank + " of 26." : "No observation."}`}
                onPointerEnter={() => onPreview(p.id)}
                onPointerLeave={() => onPreview(null)}
                onFocus={() => {
                  reveal(p);
                  onPreview(p.id);
                }}
                onBlur={() => onPreview(null)}
                onClick={() => choose(p)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(p);
                  }
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    const ids = points.map((p) => p.id).sort((a, b) => a - b),
                      i = ids.indexOf(p.id),
                      next =
                        ids[
                          (i + (e.key === "ArrowRight" ? 1 : -1) + ids.length) %
                            ids.length
                        ];
                    svg.current
                      ?.querySelector<SVGCircleElement>(
                        `[data-place="${next}"]`,
                      )
                      ?.focus();
                  }
                }}
              >
                <title>
                  {p.name}: {movementText(p.value)} mean movements/hour
                </title>
              </circle>
            );
          })}
          <g transform="translate(18 25)" aria-hidden="true">
            <path
              d="M0 16V-3M-4 2L0 -4L4 2"
              fill="none"
              stroke="var(--muted)"
            />
            <text
              x="0"
              y="-9"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="10"
            >
              N
            </text>
          </g>
        </svg>
        <div
          className="places-map-actions"
          role="group"
          aria-label="Map navigation"
        >
          <button aria-label="Zoom map in" onClick={() => zoom(1.35)}>
            +
          </button>
          <button aria-label="Zoom map out" onClick={() => zoom(1 / 1.35)}>
            −
          </button>
          <button
            onClick={() => {
              setView({ k: 1, x: 0, y: 0 });
              setNearby([]);
            }}
          >
            Reset map
          </button>
        </div>
        {nearby.length > 1 && (
          <div
            className="places-nearby"
            role="group"
            aria-label="Overlapping monitored locations"
          >
            <div>
              Nearby monitored locations{" "}
              <button
                aria-label="Close nearby locations"
                onClick={() => setNearby([])}
              >
                ×
              </button>
            </div>
            {nearby.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onSelect(p.id);
                  setNearby([]);
                }}
              >
                {p.name}
                <span>{movementText(p.value)} / hour</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div
        className="places-size-key"
        aria-label="Circle area represents mean movements per hour; minimum radius 3.5 pixels"
      >
        <span>Mean movements / hour</span>
        {[500, 2000, domain].map((v) => (
          <span className="places-size-item" key={v}>
            <svg width="50" height="48" aria-hidden="true">
              <circle
                cx="25"
                cy="24"
                r={markerRadius(v, domain)}
                fill="var(--blue)"
                fillOpacity=".68"
              />
            </svg>
            <span>{v.toLocaleString("en-AU")}</span>
          </span>
        ))}
        <small>Fixed scale · 3.5px minimum radius</small>
      </div>
    </div>
  );
}
