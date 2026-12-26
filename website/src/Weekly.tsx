import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { EvidenceAsset } from "../contracts/data";
import { rows, num, useAsset } from "./data";
import { Figure, Select, Loading, Three, useName } from "./ui";
import { hourLabel } from "./v01-data";
import {
  days,
  extreme,
  cellOf,
  weeklySummary,
  weeklyColors,
  type WeekCell,
} from "./weekly-data";
import WeeklyHeatmap from "./WeeklyHeatmap";
import WeeklyDetails from "./WeeklyDetails";
import "./weekly.css";
const Plot = lazy(() => import("./Plot3D"));
const shortcutHelp: Record<string, string> = {
  busy: "Find the largest activity share across all 168 hours of this profile.",
  quiet: "Find the smallest observed activity share across all 168 hours.",
  morning:
    "Find the highest-share hour on Monday–Friday, between 7 AM and 10 AM.",
  evening:
    "Find the highest-share hour on Saturday–Sunday, between 6 PM and midnight.",
};
function DiscoveryShortcut({
  mode,
  label,
  pressed,
  disabled,
  onSelect,
}: {
  mode: string;
  label: string;
  pressed: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <span
      className="weekly-shortcut"
      onPointerEnter={() => setShow(true)}
      onPointerLeave={() => setShow(false)}
    >
      <button
        aria-pressed={pressed}
        aria-describedby={`weekly-tip-${mode}`}
        disabled={disabled}
        onClick={() => {
          setShow(false);
          onSelect();
        }}
        onFocus={() => setShow(true)}
        onBlur={() => setShow(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setShow(false);
        }}
      >
        {label}
      </button>
      <span id={`weekly-tip-${mode}`} role="tooltip" hidden={!show}>
        {shortcutHelp[mode]}
      </span>
    </span>
  );
}
export default function Weekly({ bootstrap }: { bootstrap: EvidenceAsset }) {
  const network = useAsset("rhythm-network"),
    [loc, setLoc] = useState(0),
    [cell, setCell] = useState<WeekCell>([5, 17]),
    [preview, setPreview] = useState<WeekCell | null>(null),
    [pinned, setPinned] = useState(false),
    [failed, setFailed] = useState(false),
    [shortcut, setShortcut] = useState("");
  const detail = useAsset(loc ? "rhythm-locations" : null),
    source = loc ? detail.data : network.data;
  const data = useMemo(
    () =>
      source
        ? rows(source, "weekly").filter(
            (r) => !loc || num(r, "sensor_id") === loc,
          )
        : [],
    [source, loc],
  );
  const ids = (
    bootstrap.parameters.cohorts as { contemporary: { sensor_ids: number[] } }
  ).contemporary.sensor_ids;
  const name = useName(),
    location = loc ? name(loc) : "All selected locations";
  const { active, set } = useContext(Three),
    is3D = active === "weekly",
    ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!is3D) return;
    const o = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) set("");
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, [is3D, set]);
  const selected = pinned ? cell : (preview ?? cell),
    summary = weeklySummary(data, selected);
  const peak = extreme(data, "busy");
  const jointPeak =
    peak &&
    data.filter(
      (r) => num(r, "profile_percent") === num(peak, "profile_percent"),
    ).length > 1;
  const bins = useMemo(
    () =>
      data
        .filter((r) => Number.isFinite(num(r, "profile_percent")))
        .map((r) => ({
          x: num(r, "hour") + 0.5,
          y: num(r, "dow"),
          z: num(r, "profile_percent"),
          width: 0.92,
          depth: 0.92,
          label: `${days[num(r, "dow") - 1]} ${hourLabel(num(r, "hour"))} – ${hourLabel(num(r, "hour") + 1)} · ${num(r, "profile_percent").toFixed(3)}%`,
        })),
    [data],
  );
  function hold(v: WeekCell) {
    setCell(v);
    setPreview(null);
    setPinned(true);
    setShortcut("");
  }
  function discover(mode: string) {
    const r = extreme(data, mode);
    if (r) {
      hold(cellOf(r));
      setShortcut(mode);
    }
  }
  const controls = (
    <div className="weekly-controls">
      <Select
        label="Explore a location"
        value={loc}
        onChange={(v) => {
          setLoc(+v);
          setPreview(null);
          setShortcut("");
        }}
        options={[
          [0, "All selected locations"],
          ...ids.map((id) => [id, name(id)] as [number, string]),
        ]}
      />
      <div className="weekly-day-time">
        <Select
          label="Day"
          value={cell[0]}
          onChange={(v) => hold([+v, cell[1]])}
          options={days.map((d, i) => [i + 1, d])}
        />
        <Select
          label="Explore the time"
          value={cell[1]}
          onChange={(v) => hold([cell[0], +v])}
          options={Array.from({ length: 24 }, (_, h) => [
            h,
            `${hourLabel(h)} – ${hourLabel(h + 1)}`,
          ])}
        />
      </div>
      <div
        className="weekly-shortcuts"
        role="group"
        aria-label="Discover the week"
      >
        {[
          ["busy", "Busiest hour"],
          ["quiet", "Quietest hour"],
          ["morning", "Morning rush"],
          ["evening", "Weekend evenings"],
        ].map(([key, label]) => (
          <DiscoveryShortcut
            key={key}
            mode={key}
            label={label}
            pressed={shortcut === key}
            disabled={!data.length}
            onSelect={() => discover(key)}
          />
        ))}
      </div>
    </div>
  );
  const readout = (
    <div className="weekly-insight" aria-live="polite" aria-atomic="true">
      <span>{location}</span>
      <strong className="weekly-selected-time">
        {days[selected[0] - 1]} · {hourLabel(selected[1])} –{" "}
        {hourLabel(selected[1] + 1)}
      </strong>
      <div className="weekly-comparison">
        <b>
          {Number.isFinite(summary.ratio)
            ? `${summary.ratio.toFixed(2)}×`
            : "—"}
        </b>
        <span>the average hour’s activity share</span>
      </div>
      <p className="weekly-share-context">
        {Number.isFinite(summary.share)
          ? `This hour accounts for ${summary.share.toFixed(2)}% of the typical weekly movement profile.`
          : "No share available for this hour."}
      </p>
      {shortcut === "morning" && (
        <small>Highest share, Mon–Fri · 7–10 AM.</small>
      )}
      {shortcut === "evening" && (
        <small>Highest share, Sat–Sun · 6 PM–midnight.</small>
      )}
      {shortcut === "busy" && (
        <small>Highest share across all 168 hours.</small>
      )}
      {shortcut === "quiet" && (
        <small>Lowest observed share across all 168 hours.</small>
      )}
      {pinned && (
        <button
          onClick={() => {
            setPinned(false);
            setPreview(null);
            setShortcut("");
          }}
        >
          Release selection
        </button>
      )}
    </div>
  );
  const caption = `2025 · ${loc ? "one of 26 qualifying locations" : "26 qualifying locations, equal weight"} · Normalized weekly activity share, not total citywide movements · Melbourne local time.`;
  return (
    <Figure
      id="V02"
      title="The Shape of a Week"
      takeaway="Seven days. 168 hours. When does Melbourne really come alive?"
      data={data}
      controls={controls}
      readout={readout}
      caption={caption}
      tools={<WeeklyDetails data={data} location={location} />}
    >
      {" "}
      <div className="weekly-experience" ref={ref}>
        <div className="weekly-topline">
          <div
            className="weekly-view-toggle"
            role="group"
            aria-label="Weekly view"
          >
            <button aria-pressed={!is3D} onClick={() => set("")}>
              2D heatmap
            </button>
            <button
              aria-pressed={is3D}
              onClick={() => {
                setFailed(false);
                set("weekly");
              }}
            >
              3D landscape ↗
            </button>
          </div>
          {peak && (
            <div className="weekly-finding" aria-live="polite">
              <span>
                {loc
                  ? "This location’s weekly rhythm"
                  : "2025 · All selected locations"}
              </span>
              <strong>
                {days[num(peak, "dow") - 1]} at {hourLabel(num(peak, "hour"))}{" "}
                {jointPeak ? "shares the weekly peak." : "leads the week."}
              </strong>
            </div>
          )}
        </div>
        {failed && (
          <p className="weekly-fallback" role="status">
            3D is unavailable on this device. Explore the same profile in 2D or
            the data table.
          </p>
        )}
        <div
          className="weekly-plot"
          tabIndex={0}
          role="region"
          aria-label="Weekly profile chart; scroll sideways on small screens"
        >
          {!source ? (
            <Loading
              error={network.error || detail.error}
              retry={loc ? detail.retry : network.retry}
            />
          ) : is3D ? (
            <Suspense fallback={<Loading />}>
              <Plot
                bins={bins}
                zMax={summary.max}
                weekly={{
                  selected,
                  onPreview: (v) => {
                    if (!pinned) setPreview(v);
                  },
                  onSelect: hold,
                }}
                onFailure={() => {
                  setFailed(true);
                  set("");
                }}
              />
            </Suspense>
          ) : (
            <WeeklyHeatmap
              data={data}
              cell={selected}
              max={summary.max}
              onPreview={(v) => {
                if (!pinned) setPreview(v);
              }}
              onSelect={hold}
            />
          )}
        </div>
        <div
          className="weekly-color-key"
          aria-label={`Weekly activity share from 0 to ${summary.max.toFixed(3)} percent`}
        >
          <span>Weekly activity share (%)</span>
          <div
            className="weekly-gradient"
            style={{
              background: `linear-gradient(90deg,${weeklyColors.map(([p, c]) => `${c} ${p * 100}%`).join(",")})`,
            }}
          />
          <div className="weekly-ticks">
            {[0, 0.25, 0.5, 0.75, 1].map((n) => (
              <span key={n}>{(summary.max * n).toFixed(2)}%</span>
            ))}
          </div>
        </div>
        <p className="weekly-instruction">
          Hover to preview · Click to hold · Arrow keys explore the heatmap ·
          Both views show the same 168 bins.
        </p>
      </div>
    </Figure>
  );
}
