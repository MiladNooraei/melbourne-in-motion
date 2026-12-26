import { useRef, useState } from "react";
import type { EvidenceAsset } from "../contracts/data";
import { fmt, num, useAsset } from "./data";
import { Loading, Select, useName, usePlayback } from "./ui";
import V01Frame from "./V01Frame";
import { V01DataTable, V01ReadingGuide } from "./V01Details";
import V01Clock from "./V01Clock";
import ChapterLabel from "./ChapterLabel";
import {
  clockProfiles,
  clockInsight,
  hourLabel,
  peakHours,
  peakLabel,
  type ClockView,
  type ClockMeasure,
} from "./v01-data";
/** Fixed chapter finding always uses the approved all-location daily-share profile. */
export function PulseOpening({ bootstrap }: { bootstrap?: EvidenceAsset }) {
  const profiles = bootstrap ? clockProfiles(bootstrap, 0, "share") : null;
  const a = profiles ? peakHours(profiles[0]) : [],
    b = profiles ? peakHours(profiles[1]) : [];
  const difference = a.length === 1 && b.length === 1 ? a[0] - b[0] : null;
  const supporting =
    difference === 3
      ? "The weekend peak arrives three hours earlier."
      : difference !== null && difference > 0 && difference <= 12
        ? `The weekend peak arrives ${difference} hours earlier.`
        : "Compare the observed weekday and weekend profiles.";
  return (
    <div className="chapter-lead pulse-opening">
      <div className="pulse-opening-title">
        <ChapterLabel number="01" question="When does the city come alive?" />
        <h2 id="pulse-heading">The City Has a Pulse</h2>
        <p>One city. Two different clocks.</p>
      </div>
      <div
        className="pulse-fixed-finding"
        aria-label="Fixed chapter finding: 2025 daily-share profiles, 26 selected locations"
      >
        <div className="pulse-peaks">
          <p className="weekday">
            Weekday peak: <strong>{profiles ? peakLabel(a) : "—"}</strong>
          </p>
          <p className="weekend">
            Weekend peak: <strong>{profiles ? peakLabel(b) : "—"}</strong>
          </p>
        </div>
        <div className="pulse-fixed-context">
          <span>
            2025 chapter finding · 26 selected locations · daily share
          </span>
          {profiles && <p>{supporting}</p>}
        </div>
      </div>
    </div>
  );
}
function Segments<T extends string>({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: T;
  options: [T, string][];
  set: (v: T) => void;
}) {
  return (
    <div className="v01-segment-group">
      <span className="v01-control-label">{label}</span>
      <div className="v01-segments" role="group" aria-label={label}>
        {options.map(([key, text]) => (
          <button
            key={key}
            aria-pressed={value === key}
            onClick={() => set(key)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
export default function ActivityClock({
  bootstrap,
}: {
  bootstrap: EvidenceAsset;
}) {
  const [view, setView] = useState<ClockView>("both"),
    [location, setLocation] = useState(0),
    [measure, setMeasure] = useState<ClockMeasure>("share"),
    [hour, setHour] = useState(17),
    [preview, setPreview] = useState<number | null>(null),
    [pinned, setPinned] = useState(false),
    [linear, setLinear] = useState(false);
  const detail = useAsset(location ? "rhythm-locations" : null),
    source = location ? detail.data : bootstrap,
    name = useName();
  const ref = useRef<HTMLDivElement>(null),
    play = usePlayback(ref, () => setHour((h) => (h + 1) % 24));
  const profiles = source ? clockProfiles(source, location, measure) : [],
    visible = profiles.filter((p) => view === "both" || p.day === view),
    overall = clockProfiles(bootstrap, 0, measure);
  const active = preview ?? hour,
    insight = profiles.length
      ? clockInsight(profiles, view, location ? overall : undefined)
      : null;
  const ids = (
    bootstrap.parameters.cohorts as { contemporary: { sensor_ids: number[] } }
  ).contemporary.sensor_ids;
  const caption = `2025 · ${location ? name(location) + " · 1 selected location" : "26 selected locations"} · ${measure === "share" ? "Daily profile (%)" : location ? "Mean movements/hour" : "Median location rate (movements/hour)"} · ${view === "both" ? "Weekdays & weekends" : view === "weekday" ? "Weekdays" : "Weekends"} · Melbourne local time.`;
  function select(h: number, pin: boolean) {
    play.pause();
    setPreview(null);
    setHour(h);
    setPinned(pin);
  }
  const actions = (
    <div className="v01-actions">
      <button aria-pressed={linear} onClick={() => setLinear((v) => !v)}>
        {linear ? "Radial clock" : "Linear alternative"}
      </button>
      <button
        aria-pressed={play.playing}
        onClick={() => {
          setPreview(null);
          setPinned(false);
          if (!play.playing) setHour(4);
          play.toggle();
        }}
      >
        {play.playing ? "Pause the story" : "Watch the city wake up"}
      </button>
    </div>
  );
  const controls = (
    <div className="v01-controls">
      <Segments
        label="Day type"
        value={view}
        options={[
          ["weekday", "Weekdays"],
          ["weekend", "Weekends"],
          ["both", "Compare both"],
        ]}
        set={setView}
      />
      <Select
        label="Explore a location"
        value={location}
        onChange={(v) => {
          setLocation(+v);
          setPreview(null);
        }}
        options={[
          [0, "All selected locations"],
          ...ids.map((id) => [id, name(id)] as [number, string]),
        ]}
      />
      <Segments
        label="See the rhythm as"
        value={measure}
        options={[
          ["share", "Daily share (%)"],
          ["rate", "Hourly rate"],
        ]}
        set={setMeasure}
      />
      <p className="v01-measure-help" aria-live="polite">
        {measure === "share" ? (
          <>
            <span>Timing within each day-type profile.</span>
            <span>Higher share need not mean more movements.</span>
          </>
        ) : (
          <>
            <span>Observed movement per hour.</span>
            <span>
              {location
                ? "This location’s mean rate."
                : "Median of location mean rates."}
            </span>
          </>
        )}
      </p>

      <label className="slider">
        <span>Explore the time</span>
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          aria-valuetext={`${hourLabel(hour)} to ${hourLabel(hour + 1)}`}
          onChange={(e) => select(+e.target.value, true)}
        />
      </label>
    </div>
  );
  const readout = (
    <>
      <div className="v01-selection" aria-live="polite" aria-atomic="true">
        <div className="v01-selected-hour">
          <strong>
            {hourLabel(active)} <span>– {hourLabel(active + 1)}</span>
          </strong>
          {pinned && (
            <button onClick={() => setPinned(false)}>Release hour</button>
          )}
        </div>
        <div className="v01-values">
          {visible.map((p) => {
            const row = p.data.find((r) => num(r, "hour") === active);
            return (
              <div key={p.day} className={`v01-value ${p.day}`}>
                <span>{p.label}</span>
                <strong>
                  {fmt(row?.[p.field], measure === "share" ? 2 : 1)}
                  {measure === "share" ? "%" : ""}
                </strong>
              </div>
            );
          })}
        </div>
        <span className="v01-value-unit">
          {measure === "share"
            ? "of the daily profile"
            : location
              ? "mean movements / hour"
              : "median location rate · movements / hour"}
        </span>
      </div>
      {insight && location !== 0 && (
        <div className="v01-insight" aria-live="polite">
          <span className="v01-insight-scope">
            {location ? "Selected location" : "All selected locations"} ·{" "}
            {measure === "rate" ? "hourly rate" : "daily share"}
          </span>
          <p>{insight.headline}</p>
          <span>{insight.detail}</span>
        </div>
      )}
      {location === 0 && (
        <p className="v01-explore-prompt">
          Does every location follow the same rhythm? Choose a location to
          explore.
        </p>
      )}
    </>
  );
  const data = visible.flatMap((p) =>
    p.data.map((r) => ({ ...r, day_type: p.label })),
  );
  return (
    <div ref={ref} className="v01-root">
      <V01Frame
        title="Explore Melbourne’s 24-hour rhythm."
        controls={controls}
        readout={readout}
        caption={caption}
        tools={
          <>
            <V01DataTable
              data={data}
              location={location}
              caption={caption}
              source={source ?? bootstrap}
            />
            <V01ReadingGuide source={source ?? bootstrap} />
          </>
        }
      >
        {source ? (
          <V01Clock
            toolbar={actions}
            cohortLabel={`2025 · ${location ? "1 selected location" : "26 selected locations"}`}
            profiles={visible}
            allProfiles={profiles}
            hour={active}
            pinned={pinned}
            linear={linear}
            share={measure === "share"}
            onPreview={(h) => {
              if (!pinned && !play.playing) setPreview(h);
            }}
            onSelect={select}
          />
        ) : (
          <Loading error={detail.error} retry={detail.retry} />
        )}
      </V01Frame>
    </div>
  );
}
