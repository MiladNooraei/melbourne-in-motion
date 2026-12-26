import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAsset } from "./data";
import { Loading, Select, Three, usePlayback } from "./ui";
import { hourLabel } from "./v01-data";
import {
  fixedRateDomain,
  medianRate,
  movementText,
  placesAt,
  type Place,
} from "./places-data";
import PlacesFrame from "./PlacesFrame";
import PlacesMap from "./PlacesMap";
import PlacesRankings from "./PlacesRankings";
import PlacesDetails from "./PlacesDetails";
import useLocalMap from "./useLocalMap";
import "./places.css";
const Map3D = lazy(() => import("./Places3D"));
const presets = [
  ["Morning commute", 8],
  ["Midday", 12],
  ["Evening rush", 17],
  ["Late night", 23],
] as const;
export default function City() {
  const geo = useAsset("locations"),
    profiles = useAsset("rhythm-locations"),
    context = useLocalMap();
  const [hour, setHour] = useState(17),
    [weekend, setWeekend] = useState(false),
    [selected, setSelected] = useState(41),
    [preview, setPreview] = useState<number | null>(null),
    [view, setView] = useState<"map" | "3d" | "rank">("map"),
    [revision, setRevision] = useState(0),
    [failed, setFailed] = useState(false);
  const ref = useRef<HTMLDivElement>(null),
    play = usePlayback(ref, () => setHour((h) => (h + 1) % 24)),
    three = useContext(Three);
  const points = useMemo(
    () =>
      geo.data && profiles.data
        ? placesAt(geo.data, profiles.data, hour, weekend)
        : [],
    [geo.data, profiles.data, hour, weekend],
  );
  const domain = useMemo(
    () => (profiles.data ? fixedRateDomain(profiles.data) : 4000),
    [profiles.data],
  );
  useEffect(() => {
    if (view === "3d" && three.active !== "places-geography") setView("map");
  }, [view, three.active]);
  useEffect(() => {
    if (view !== "3d") return;
    const o = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) {
        three.set("");
        setView("map");
      }
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, [view, three.set]);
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
  const current =
      points.find((p) => p.id === (preview ?? selected)) ??
      points.find((p) => p.id === selected)!,
    leading = points.find((p) => p.value !== null)!,
    median = medianRate(points),
    ratio =
      current.value !== null && median && median > 0
        ? current.value / median
        : null;
  function choose(id: number) {
    setSelected(id);
    setPreview(null);
  }
  function changeHour(h: number) {
    play.pause();
    setPreview(null);
    setHour(h);
  }
  function changeView(v: "map" | "3d" | "rank") {
    setPreview(null);
    setView(v);
    setFailed(false);
    three.set(v === "3d" ? "places-geography" : "");
  }
  function reset() {
    play.pause();
    setHour(17);
    setWeekend(false);
    setSelected(41);
    setPreview(null);
    setRevision((r) => r + 1);
    changeView("map");
  }
  function observation(p: Place) {
    if (p.value === null)
      return "This location has no observation for the selected profile.";
    if (p.value === leading.value)
      return "The highest mean rate in this monitored sample at this time.";
    if (p.rankChange !== null && p.rankChange !== 0)
      return `${Math.abs(p.rankChange)} ${Math.abs(p.rankChange) === 1 ? "place" : "places"} ${p.rankChange > 0 ? "higher" : "lower"} than the ${hourLabel(hour - 1)} profile.`;
    return "Explore the same location at another hour.";
  }
  const controls = (
    <div className="places-controls">
      <div className="places-daytype" role="group" aria-label="Day type">
        {[false, true].map((v) => (
          <button
            key={String(v)}
            aria-pressed={weekend === v}
            onClick={() => {
              play.pause();
              setPreview(null);
              setWeekend(v);
            }}
          >
            {v ? "Weekends" : "Weekdays"}
          </button>
        ))}
      </div>
      <Select
        label="Explore a location"
        value={selected}
        onChange={(v) => choose(+v)}
        options={[...points]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((p) => [p.id, p.name])}
      />
      <div className="places-playback">
        <button aria-pressed={play.playing} onClick={play.toggle}>
          {play.playing ? "Pause" : "Watch the city move"}
        </button>
        <button onClick={reset}>Reset</button>
      </div>
      <label className="slider">
        <span>
          {hourLabel(hour)} – {hourLabel(hour + 1)} · Melbourne time
        </span>
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          aria-label="Hour of day"
          aria-valuetext={`${hourLabel(hour)} to ${hourLabel(hour + 1)}`}
          onChange={(e) => changeHour(+e.target.value)}
        />
      </label>
      <div
        className="places-presets"
        role="group"
        aria-label="Explore a time of day"
      >
        {presets.map(([label, h]) => (
          <button
            key={h}
            title={`${label}: ${hourLabel(h)} to ${hourLabel(h + 1)}. An exploration preset, not a universal peak.`}
            aria-pressed={hour === h}
            onClick={() => changeHour(h)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
  const insight = (
    <div className="places-insight" aria-live="polite" aria-atomic="true">
      <span className="places-insight-scope">
        {preview !== null && preview !== selected
          ? "Preview · "
          : "Selected location · "}
        {weekend ? "Weekends" : "Weekdays"} · {hourLabel(hour)} –{" "}
        {hourLabel(hour + 1)}
      </span>
      <h4>{current.name}</h4>
      <div className="places-insight-numbers">
        <div>
          <strong>{movementText(current.value)}</strong>
          <span>Mean movements / hour</span>
        </div>
        <p>
          <b>#{current.rank ?? "—"}</b>
          <span>
            of {points.length}
            <br />
            qualifying locations
          </span>
        </p>
      </div>
      <p className="places-comparison">
        {ratio !== null ? (
          <>
            <strong>{ratio.toFixed(1)}×</strong> the median monitored rate at
            this hour.
          </>
        ) : (
          "No median comparison available."
        )}
      </p>
      <p className="places-observation">{observation(current)}</p>
    </div>
  );
  const caption =
    "2025 · 26 qualifying monitored locations · Mean movements / hour. Provisional reference coordinates, not certified historical positions.";
  return (
    <div ref={ref} className="places-explorer">
      <PlacesFrame
        controls={controls}
        insight={insight}
        caption={caption}
        tools={
          <PlacesDetails
            points={points}
            hour={hour}
            weekend={weekend}
            domain={domain}
          />
        }
      >
        <div className="places-viewbar">
          <div
            className="places-view-toggle"
            role="group"
            aria-label="Places view"
          >
            {[
              ["map", "2D map"],
              ["3d", "3D activity map"],
              ["rank", "Animated rankings"],
            ].map(([v, label]) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => changeView(v as "map" | "3d" | "rank")}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="places-live-headline" aria-live="polite">
            <span>
              {hourLabel(hour)} · {weekend ? "Weekends" : "Weekdays"}
            </span>
            <strong title={leading.name}>{leading.name} leads.</strong>
          </div>
        </div>
        {failed && (
          <p className="places-fallback" role="status">
            3D is unavailable on this device. The same profile remains available
            in the 2D map and rankings.
          </p>
        )}
        <div className="places-primary">
          {view === "rank" ? (
            <PlacesRankings
              points={points}
              selected={selected}
              domain={domain}
              hour={hour}
              onSelect={choose}
              onPreview={setPreview}
            />
          ) : !context.data ? (
            <Loading error={context.error} retry={context.retry} />
          ) : view === "3d" && three.active === "places-geography" ? (
            <Suspense fallback={<Loading />}>
              <Map3D
                context={context.data}
                points={points}
                selected={selected}
                domain={domain}
                onSelect={choose}
                onPreview={setPreview}
                onFailure={() => {
                  setFailed(true);
                  setView("map");
                  three.set("");
                }}
              />
            </Suspense>
          ) : (
            <PlacesMap
              context={context.data}
              points={points}
              selected={selected}
              preview={preview}
              domain={domain}
              onSelect={choose}
              onPreview={setPreview}
              revision={revision}
            />
          )}
        </div>
        {view !== "rank" && (
          <p className="places-map-credit">
            <a href="https://www.land.vic.gov.au/maps-and-spatial/spatial-data/vicmap-catalogue">
              © State of Victoria · Vicmap
            </a>{" "}
            ·{" "}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>{" "}
            · Locally hosted, simplified map context. No activity is inferred
            between points.
          </p>
        )}
      </PlacesFrame>
    </div>
  );
}
