import { useEffect, useRef, useState } from "react";
import Plotly from "plotly.js-gl3d-dist-min";
import { cuboids, type Bin } from "./mesh";
import { weeklyColors, type WeekCell } from "./weekly-data";
import { hourLabel } from "./v01-data";
/** Outline only the selected observed bin; its dimensions and height stay unchanged. */
function selectedColumn(b: Bin) {
  const points = [
    [-1, -1, 0],
    [1, -1, 0],
    [1, 1, 0],
    [-1, 1, 0],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ].map(([x, y, z]) => [
    b.x + (x * b.width) / 2,
    b.y + (y * b.depth) / 2,
    z * b.z,
  ]);
  const edges = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  const path = edges.flatMap(([a, c]) => [points[a], points[c], null]);
  return {
    x: [path.map((p) => p?.[0] ?? null)],
    y: [path.map((p) => p?.[1] ?? null)],
    z: [path.map((p) => p?.[2] ?? null)],
  };
}
export default function Plot3D({
  bins,
  geographic,
  zMax,
  onFailure,
  weekly,
}: {
  bins: Bin[];
  geographic?: boolean;
  zMax?: number;
  onFailure: () => void;
  weekly?: {
    selected: WeekCell;
    onPreview: (v: WeekCell | null) => void;
    onSelect: (v: WeekCell) => void;
  };
}) {
  const ref = useRef<HTMLDivElement>(null);
  const weeklyRef = useRef(weekly);
  const dragging = useRef(false);
  const cameraSnapshot = useRef<unknown>(null);
  const resumeHighlightAt = useRef(0);
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markColumn = (el: HTMLElement, b: Bin) => {
    if (dragging.current || performance.now() < resumeHighlightAt.current)
      return;
    const update = selectedColumn(b);
    // Update geometry and the last user camera atomically, without a second redraw.
    void Plotly.update(
      el,
      update,
      cameraSnapshot.current ? { "scene.camera": cameraSnapshot.current } : {},
      [1],
    );
  };
  weeklyRef.current = weekly;
  const [camera, setCamera] = useState("angle");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) onFailure();
  }, [failed, onFailure]);
  useEffect(() => {
    const el = ref.current!;
    cameraSnapshot.current = null;
    let live = true;
    let hit: WeekCell | null = null;
    let down: { x: number; y: number } | null = null;
    let resumePreviewAt = 0;
    const pointerDown = (event: PointerEvent) => {
      if (weeklyRef.current && event.button === 0) {
        down = { x: event.clientX, y: event.clientY };
        dragging.current = true;
        if (highlightTimer.current) clearTimeout(highlightTimer.current);
      }
    };
    const pointerUp = (event: PointerEvent) => {
      // A short pointer click holds the actual hit bin; dragging remains rotation.
      if (
        down &&
        hit &&
        Math.hypot(event.clientX - down.x, event.clientY - down.y) <= 5
      )
        weeklyRef.current?.onSelect(hit);
      if (
        down &&
        Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5
      )
        resumePreviewAt = performance.now() + 250;
      resumeHighlightAt.current = resumePreviewAt;
      down = null;
      dragging.current = false;
    };
    if (weeklyRef.current) {
      el.addEventListener("pointerdown", pointerDown, true);
      el.addEventListener("pointerup", pointerUp, true);
    }
    const axis = (title: string) => ({
      title: { text: title },
      color: "#A4ACBE",
      gridcolor: "#293245",
      zerolinecolor: "#293245",
      showbackground: false,
    });
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      setFailed(true);
      return;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const failure = () => {
      if (live) setFailed(true);
    };
    el.addEventListener("webglcontextlost", failure, true);
    Plotly.newPlot(
      el,
      [
        {
          ...cuboids(bins),
          ...(weeklyRef.current
            ? {
                intensity: bins.flatMap((b) => Array(8).fill(b.z)),
                colorscale: weeklyColors,
                customdata: bins.flatMap((b) =>
                  Array.from({ length: 8 }, () => [b.y, Math.floor(b.x)]),
                ),
              }
            : {}),
          cmin: 0,
          cmax: zMax ?? Math.max(...bins.map((b) => b.z)),
        },
        ...(weeklyRef.current
          ? [
              {
                type: "scatter3d",
                mode: "lines+markers",
                x: [],
                y: [],
                z: [],
                marker: { color: "#F4F5FA", size: 2 },
                line: { color: "#F4F5FA", width: 5 },
                hoverinfo: "skip",
                showlegend: false,
              },
            ]
          : []),
      ],
      {
        paper_bgcolor: "#090C13",
        font: { color: "#F4F5FA", family: "system-ui" },
        margin: { l: 0, r: 0, t: 15, b: 0 },
        scene: {
          xaxis: {
            ...axis(
              geographic
                ? "East / metres"
                : weeklyRef.current
                  ? "Time of day"
                  : "Hour bin",
            ),
            ...(weeklyRef.current
              ? {
                  title: { text: "" },
                  tickvals: [0, 6, 12, 18].map((h) => h + 0.5),
                  ticktext: [0, 6, 12, 18].map(hourLabel),
                  tickfont: { size: 11 },
                  tickangle: 0,
                  range: [-0.4, 24.4],
                }
              : {}),
          },
          yaxis: {
            ...axis(geographic ? "North / metres" : "Weekday"),
            ...(weeklyRef.current
              ? {
                  title: { text: "" },
                  range: [0.3, 7.7],
                  tickfont: { size: 11 },
                  tickangle: 0,
                }
              : {}),
            ...(!geographic
              ? {
                  tickvals: [1, 2, 3, 4, 5, 6, 7],
                  ticktext: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                }
              : {}),
          },
          zaxis: {
            ...axis(
              geographic
                ? "Movements / hour (not metres)"
                : weeklyRef.current
                  ? "Weekly activity share (%)"
                  : "Weekly profile / %",
            ),
            range: [
              0,
              weeklyRef.current
                ? (zMax ?? Math.max(...bins.map((b) => b.z))) * 1.08
                : (zMax ?? Math.max(...bins.map((b) => b.z)) * 1.05),
            ],
            ...(weeklyRef.current
              ? {
                  title: { text: "Share (%)", font: { size: 11 } },
                  tickmode: "array",
                  tickvals: [
                    0,
                    (zMax ?? Math.max(...bins.map((b) => b.z))) / 2,
                    zMax ?? Math.max(...bins.map((b) => b.z)),
                  ],
                  ticktext: [
                    "",
                    ((zMax ?? Math.max(...bins.map((b) => b.z))) / 2).toFixed(
                      2,
                    ),
                    (zMax ?? Math.max(...bins.map((b) => b.z))).toFixed(2),
                  ],
                  tickfont: { size: 11 },
                  tickangle: 0,
                }
              : {}),
          },
          camera: {
            eye:
              camera === "top"
                ? { x: 0, y: 0, z: weeklyRef.current ? 1.8 : 2.5 }
                : camera === "reverse"
                  ? weeklyRef.current
                    ? { x: -0.05, y: -1.45, z: 1.3 }
                    : { x: -1.6, y: -1.6, z: 1.3 }
                  : weeklyRef.current
                    ? { x: 0.05, y: 1.45, z: 1.3 }
                    : { x: 1.6, y: 1.6, z: 1.3 },
            ...(weeklyRef.current ? { center: { x: 0, y: 0, z: -0.12 } } : {}),
            ...(weeklyRef.current && camera === "top"
              ? { up: { x: 0, y: 1, z: 0 } }
              : {}),
          },
          aspectmode: "manual",
          aspectratio: weeklyRef.current
            ? { x: 1.9, y: 1, z: 0.7 }
            : { x: 1.5, y: 1, z: 0.8 },
        },
        uirevision: camera,
      },
      { responsive: true, displayModeBar: false, scrollZoom: false },
    )
      .then(() => {
        if (!live || !weeklyRef.current) return;
        const highlight = () => {
          const c = weeklyRef.current?.selected;
          const b =
            c && bins.find((b) => b.y === c[0] && Math.floor(b.x) === c[1]);
          if (b) markColumn(el, b);
        };
        highlight();
        const chart = el as unknown as HTMLElement & {
          on: (
            event: string,
            callback: (e: {
              points?: { customdata?: number[] }[];
              [key: string]: unknown;
            }) => void,
          ) => void;
        };
        chart.on("plotly_relayout", (e) => {
          if (e["scene.camera"]) cameraSnapshot.current = e["scene.camera"];
        });
        chart.on("plotly_hover", (e) => {
          const v = e.points?.[0]?.customdata;
          hit = v ? [v[0], v[1]] : null;
          if (hit && !down && performance.now() >= resumePreviewAt)
            weeklyRef.current?.onPreview(hit);
        });
        chart.on("plotly_unhover", () => {
          hit = null;
          if (!down && performance.now() >= resumePreviewAt)
            weeklyRef.current?.onPreview(null);
        });
        chart.on("plotly_click", (e) => {
          const v = e.points?.[0]?.customdata;
          if (v && !down && performance.now() >= resumePreviewAt)
            weeklyRef.current?.onSelect([v[0], v[1]]);
        });
      })
      .catch(failure);
    const resize = new ResizeObserver(() => Plotly.Plots.resize(el));
    resize.observe(el);
    return () => {
      live = false;
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
      dragging.current = false;
      resize.disconnect();
      el.removeEventListener("webglcontextlost", failure, true);
      el.removeEventListener("pointerdown", pointerDown, true);
      el.removeEventListener("pointerup", pointerUp, true);
      Plotly.purge(el);
    };
  }, [bins, camera, geographic, zMax]);
  useEffect(() => {
    if (!weekly || !ref.current) return;
    const b = bins.find(
      (b) =>
        b.y === weekly.selected[0] && Math.floor(b.x) === weekly.selected[1],
    );
    if (b && ref.current.querySelector(".gl-container") && !dragging.current) {
      const el = ref.current;
      highlightTimer.current = setTimeout(() => markColumn(el, b), 100);
    }
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, [weekly?.selected[0], weekly?.selected[1], bins]);
  return (
    <div className="plot3d-content">
      {failed ? (
        <div role="alert">
          <p>
            3D is unavailable on this device. The equivalent 2D view and
            numerical table remain available.
          </p>
          <button onClick={onFailure}>Return to 2D</button>
        </div>
      ) : (
        <>
          <div className="controls camera-controls">
            <button onClick={() => setCamera("angle")}>Reset camera</button>
            <button onClick={() => setCamera("reverse")}>Reverse angle</button>
            <button onClick={() => setCamera("top")}>Top view</button>
          </div>
          <p className="instruction">
            Drag to rotate; use camera buttons for keyboard exploration. No
            interpolated surface.
          </p>
          <div
            ref={ref}
            className="plot3d"
            aria-label={
              geographic
                ? "Rotatable monitored-point columns"
                : "Rotatable stepped weekly landscape"
            }
            role="img"
          />
        </>
      )}
    </div>
  );
}
