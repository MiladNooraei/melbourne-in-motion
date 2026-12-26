import { useEffect, useRef, useState } from "react";
import Plotly from "plotly.js-gl3d-dist-min";
import { cuboids } from "./mesh";
import { movementText, type LocalMap, type Place } from "./places-data";
const DEFAULT_CAMERA = {
  eye: { x: 0.36, y: -0.66, z: 0.76 },
  up: { x: 0, y: 0, z: 1 },
  center: { x: 0, y: 0, z: -0.3 },
};
type Camera = typeof DEFAULT_CAMERA;
function activity(points: Place[], selected: number) {
  const valid = points.filter((p) => p.value !== null);
  const {
    type,
    x,
    y,
    z,
    i,
    j,
    k,
    text,
    flatshading,
    showscale,
    hovertemplate,
  } = cuboids(
    valid.map((p) => ({
      x: p.east,
      y: p.north,
      z: p.value!,
      width: 76,
      depth: 76,
      label: `${p.name} · ${movementText(p.value)} mean movements/hour`,
    })),
  );
  return {
    type,
    x,
    y,
    z,
    i,
    j,
    k,
    text,
    flatshading,
    showscale,
    hovertemplate,
    facecolor: valid.flatMap((p) =>
      Array(12).fill(p.id === selected ? "#F5B85A" : "#6EAAFF"),
    ),
    customdata: valid.flatMap((p) => Array(8).fill(p.id)),
    opacity: 0.96,
    lighting: { ambient: 0.75, diffuse: 0.65, roughness: 0.8 },
  };
}
function outline(points: Place[], selected: number) {
  const b = points.find((p) => p.id === selected && p.value !== null);
  if (!b) return { x: [], y: [], z: [] };
  const p = [
    [-1, -1, 0],
    [1, -1, 0],
    [1, 1, 0],
    [-1, 1, 0],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ].map(([x, y, z]) => [b.east + x * 38, b.north + y * 38, z * b.value!]);
  const path = [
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
  ].flatMap(([a, c]) => [p[a], p[c], null]);
  return {
    x: path.map((p) => p?.[0] ?? null),
    y: path.map((p) => p?.[1] ?? null),
    z: path.map((p) => p?.[2] ?? null),
  };
}
function roadTrace(context: LocalMap, major: boolean) {
  const x: (number | null)[] = [],
    y: (number | null)[] = [],
    z: (number | null)[] = [];
  for (const r of context.roads) {
    if ((r.class > 0 && r.class <= 4) !== major) continue;
    for (const path of r.paths) {
      for (const p of path) {
        x.push(p[0]);
        y.push(p[1]);
        z.push(1);
      }
      x.push(null);
      y.push(null);
      z.push(null);
    }
  }
  return {
    type: "scatter3d",
    mode: "lines",
    x,
    y,
    z,
    line: { color: major ? "#586780" : "#293649", width: major ? 2.5 : 1 },
    hoverinfo: "skip",
    showlegend: false,
  };
}
export default function Places3D({
  context,
  points,
  selected,
  domain,
  onSelect,
  onPreview,
  onFailure,
}: {
  context: LocalMap;
  points: Place[];
  selected: number;
  domain: number;
  onSelect: (id: number) => void;
  onPreview: (id: number | null) => void;
  onFailure: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null),
    ready = useRef(false),
    camera = useRef<Camera>(DEFAULT_CAMERA),
    current = useRef({ points, selected, onSelect, onPreview, onFailure }),
    [failed, setFailed] = useState(false);
  current.current = { points, selected, onSelect, onPreview, onFailure };
  useEffect(() => {
    if (failed) current.current.onFailure();
  }, [failed]);
  useEffect(() => {
    const el = ref.current!;
    let live = true;
    let hit: number | null = null,
      down: { x: number; y: number } | null = null,
      ignoreUntil = 0;
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) {
      setFailed(true);
      return;
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    const fail = () => {
      if (live) setFailed(true);
    };
    const pointerDown = (e: PointerEvent) => {
      if (e.button === 0) down = { x: e.clientX, y: e.clientY };
    };
    const pointerUp = (e: PointerEvent) => {
      if (down) {
        if (Math.hypot(e.clientX - down.x, e.clientY - down.y) <= 5) {
          if (hit !== null) current.current.onSelect(hit);
        } else ignoreUntil = performance.now() + 200;
      }
      down = null;
    };
    el.addEventListener("pointerdown", pointerDown, true);
    el.addEventListener("pointerup", pointerUp, true);
    el.addEventListener("webglcontextlost", fail, true);
    const labels = context.labels.filter((l) =>
      [
        "Southern Cross Station",
        "Flinders Street Station",
        "Melbourne Central Station",
        "Flagstaff Gardens",
        "Yarra River",
      ].includes(l.name),
    );
    const reference = current.current.points;
    const initialSelected = current.current.selected;
    const focusBounds = [
      Math.min(...reference.map((p) => p.east)) - 260,
      Math.min(...reference.map((p) => p.north)) - 180,
      Math.max(...reference.map((p) => p.east)) + 260,
      Math.max(...reference.map((p) => p.north)) + 180,
    ];
    Plotly.newPlot(
      el,
      [
        activity(current.current.points, current.current.selected),
        {
          type: "scatter3d",
          mode: "lines",
          ...outline(current.current.points, current.current.selected),
          line: { color: "#F4F5FA", width: 4 },
          hoverinfo: "skip",
          showlegend: false,
        },
        ...(["water", "parks"] as const).map((kind) => ({
          type: "mesh3d",
          ...context.mesh[kind],
          color: kind === "water" ? "#193A55" : "#243240",
          flatshading: true,
          hoverinfo: "skip",
          showscale: false,
          lighting: { ambient: 1, diffuse: 0 },
        })),
        roadTrace(context, true),
        roadTrace(context, false),
        {
          type: "scatter3d",
          mode: "text",
          x: labels.map((l) => l.point[0]),
          y: labels.map((l) => l.point[1]),
          z: labels.map(() => 3),
          text: labels.map((l) => l.name.replace(/ Station$/, "")),
          textposition: labels.map((l) =>
            l.name === "Melbourne Central Station"
              ? "top right"
              : l.name === "Flagstaff Gardens"
                ? "top left"
                : l.name === "Flinders Street Station"
                  ? "bottom right"
                  : "bottom center",
          ),
          textfont: { size: 12, color: "#C4CCDC" },
          hoverinfo: "skip",
          showlegend: false,
        },
      ],
      {
        paper_bgcolor: "#090C13",
        font: { family: "system-ui", color: "#F4F5FA" },
        margin: { l: 0, r: 6, t: 0, b: 0 },
        scene: {
          xaxis: {
            visible: false,
            range: [focusBounds[0], focusBounds[2]],
            showbackground: false,
          },
          yaxis: {
            visible: false,
            range: [focusBounds[1], focusBounds[3]],
            showbackground: false,
          },
          zaxis: {
            visible: false,
            title: { text: "Mean movements / hour", font: { size: 10 } },
            range: [0, domain * 1.05],
            tickvals: [0, domain / 4, domain / 2, (3 * domain) / 4, domain],
            tickfont: { size: 10 },
            tickangle: 0,
            color: "#A4ACBE",
            showgrid: false,
            gridcolor: "#1B2332",
            zerolinecolor: "#273044",
            gridwidth: 1,
            showbackground: false,
          },
          camera: DEFAULT_CAMERA,
          dragmode: "turntable",
          aspectmode: "manual",
          aspectratio: {
            x:
              (focusBounds[2] - focusBounds[0]) /
              (focusBounds[3] - focusBounds[1]),
            y: 1,
            z: 0.55,
          },
        },
        uirevision: "places-geography",
      },
      { responsive: true, displayModeBar: false, scrollZoom: false },
    )
      .then(() => {
        if (!live) return;
        ready.current = true;
        if (
          reference !== current.current.points ||
          initialSelected !== current.current.selected
        )
          applyLatest(el);
        const chart = el as unknown as {
          on: (
            event: string,
            cb: (e: {
              points?: { customdata?: number }[];
              [key: string]: unknown;
            }) => void,
          ) => void;
        };
        chart.on("plotly_relayout", (e) => {
          if (e["scene.camera"]) camera.current = e["scene.camera"] as Camera;
        });
        chart.on("plotly_hover", (e) => {
          hit =
            typeof e.points?.[0]?.customdata === "number"
              ? e.points[0].customdata
              : null;
          if (!down && performance.now() >= ignoreUntil)
            current.current.onPreview(hit);
        });
        chart.on("plotly_unhover", () => {
          hit = null;
          if (!down && performance.now() >= ignoreUntil)
            current.current.onPreview(null);
        });
        chart.on("plotly_click", (e) => {
          const id = e.points?.[0]?.customdata;
          if (
            typeof id === "number" &&
            !down &&
            performance.now() >= ignoreUntil
          )
            current.current.onSelect(id);
        });
      })
      .catch(fail);
    const resize = new ResizeObserver(() => {
      if (ready.current) void Plotly.Plots.resize(el);
    });
    resize.observe(el);
    return () => {
      live = false;
      ready.current = false;
      resize.disconnect();
      el.removeEventListener("pointerdown", pointerDown, true);
      el.removeEventListener("pointerup", pointerUp, true);
      el.removeEventListener("webglcontextlost", fail, true);
      Plotly.purge(el);
    };
  }, [context, domain]);
  function applyLatest(el: HTMLDivElement) {
    const snapshot = current.current;
    const a = activity(snapshot.points, snapshot.selected);
    const update = {
      x: [a.x],
      y: [a.y],
      z: [a.z],
      i: [a.i],
      j: [a.j],
      k: [a.k],
      text: [a.text],
      facecolor: [a.facecolor],
      customdata: [a.customdata],
    };
    void Plotly.update(
      el,
      update,
      { "scene.camera": camera.current },
      [0],
    ).then(() => {
      if (ready.current) {
        const o = outline(current.current.points, current.current.selected);
        void Plotly.restyle(el, { x: [o.x], y: [o.y], z: [o.z] }, [1]);
      }
    });
  }
  useEffect(() => {
    if (ref.current && ready.current) applyLatest(ref.current);
  }, [points, selected]);
  function changeCamera(mode: string) {
    if (!ref.current || !ready.current) return;
    const prior = camera.current;
    const next: Camera =
      mode === "reset"
        ? DEFAULT_CAMERA
        : mode === "reverse"
          ? { ...DEFAULT_CAMERA, eye: { x: -0.36, y: 0.66, z: 0.76 } }
          : mode === "top"
            ? {
                eye: { x: 0, y: 0, z: 2.15 },
                up: { x: 0, y: 1, z: 0 },
                center: { x: 0, y: 0, z: 0 },
              }
            : {
                ...prior,
                eye: {
                  x: prior.eye.x * (mode === "in" ? 0.84 : 1.19),
                  y: prior.eye.y * (mode === "in" ? 0.84 : 1.19),
                  z: prior.eye.z * (mode === "in" ? 0.84 : 1.19),
                },
              };
    const distance = Math.hypot(next.eye.x, next.eye.y, next.eye.z);
    if (distance < 0.72 || distance > 6) return;
    camera.current = next;
    void Plotly.relayout(ref.current, { "scene.camera": next });
  }
  return (
    <div className="places-3d">
      <div
        className="places-camera-controls"
        role="group"
        aria-label="3D camera controls"
      >
        <button onClick={() => changeCamera("reset")}>Reset camera</button>
        <button onClick={() => changeCamera("reverse")}>Reverse angle</button>
        <button onClick={() => changeCamera("top")}>Top view</button>
        <button aria-label="Zoom 3D map in" onClick={() => changeCamera("in")}>
          +
        </button>
        <button
          aria-label="Zoom 3D map out"
          onClick={() => changeCamera("out")}
        >
          −
        </button>
      </div>
      <div
        className="places-height-key"
        aria-label={`Fixed column height scale: 0 to ${domain.toLocaleString("en-AU")} mean movements per hour`}
      >
        <strong>Column height</strong>
        <span>Mean movements / hour</span>
        <div className="places-height-ticks">
          {[1, 0.75, 0.5, 0.25, 0].map((f) => (
            <span key={f}>{(domain * f).toLocaleString("en-AU")}</span>
          ))}
        </div>
      </div>
      {failed ? (
        <p role="alert">3D unavailable; returning to the same profile in 2D.</p>
      ) : (
        <div
          ref={ref}
          className="places-plot3d"
          role="img"
          aria-label="Rotatable geographical activity columns on the local Melbourne basemap. Column heights are mean movements per hour, not building heights."
        />
      )}
      <p className="places-3d-instruction">
        Drag to rotate · Camera buttons zoom and reset · Columns are activity
        glyphs, not buildings or coverage areas.
      </p>
    </div>
  );
}
