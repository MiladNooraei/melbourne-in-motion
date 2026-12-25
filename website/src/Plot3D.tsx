import { useEffect, useRef, useState } from "react";
import Plotly from "plotly.js-gl3d-dist-min";
import { cuboids, type Bin } from "./mesh";
export default function Plot3D({
  bins,
  geographic,
  zMax,
  onFailure,
}: {
  bins: Bin[];
  geographic?: boolean;
  zMax?: number;
  onFailure: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [camera, setCamera] = useState("angle");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (failed) onFailure();
  }, [failed, onFailure]);
  useEffect(() => {
    const el = ref.current!;
    let live = true;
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
          cmin: 0,
          cmax: zMax ?? Math.max(...bins.map((b) => b.z)),
        },
      ],
      {
        paper_bgcolor: "#090C13",
        font: { color: "#F4F5FA", family: "system-ui" },
        margin: { l: 0, r: 0, t: 15, b: 0 },
        scene: {
          xaxis: axis(geographic ? "East / metres" : "Hour bin"),
          yaxis: {
            ...axis(geographic ? "North / metres" : "Weekday"),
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
                : "Weekly profile / %",
            ),
            range: [0, zMax ?? Math.max(...bins.map((b) => b.z)) * 1.05],
          },
          camera: {
            eye:
              camera === "top"
                ? { x: 0, y: 0, z: 2.5 }
                : camera === "reverse"
                  ? { x: -1.6, y: -1.6, z: 1.3 }
                  : { x: 1.6, y: 1.6, z: 1.3 },
          },
          aspectmode: "manual",
          aspectratio: { x: 1.5, y: 1, z: 0.8 },
        },
        uirevision: camera,
      },
      { responsive: true, displayModeBar: false, scrollZoom: false },
    ).catch(failure);
    const resize = new ResizeObserver(() => Plotly.Plots.resize(el));
    resize.observe(el);
    return () => {
      live = false;
      resize.disconnect();
      el.removeEventListener("webglcontextlost", failure, true);
      Plotly.purge(el);
    };
  }, [bins, camera, geographic, zMax]);
  return (
    <>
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
          <div className="controls">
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
    </>
  );
}
