import { useRef, useState } from "react";
import type { EvidenceAsset } from "../contracts/data";
import { rows, num, fmt, useAsset } from "./data";
import { Figure, Select, LocationSelect, Loading, usePlayback } from "./ui";
import { Clock, Heatmap, Lines, weekdays } from "./charts";
import ThreeView from "./ThreeView";
export function ActivityClock({
  bootstrap,
  hero = false,
}: {
  bootstrap: EvidenceAsset;
  hero?: boolean;
}) {
  const [weekend, setWeekend] = useState("weekday"),
    [location, setLocation] = useState(0),
    [metric, setMetric] = useState("shape"),
    [hour, setHour] = useState(17),
    [linear, setLinear] = useState(false);
  const detail = useAsset(location ? "rhythm-locations" : null);
  const ref = useRef<HTMLDivElement>(null);
  const play = usePlayback(ref, () => setHour((h) => (h + 1) % 24));
  const source = location ? detail.data : bootstrap;
  const data = source
    ? rows(source, "hourly")
        .filter(
          (r) =>
            r.is_weekend === (weekend === "weekend") &&
            (!location || num(r, "sensor_id") === location),
        )
        .sort((a, b) => num(a, "hour") - num(b, "hour"))
    : [];
  const field = location
    ? metric === "shape"
      ? "profile_percent"
      : "movements_per_hour"
    : metric === "shape"
      ? "mean_profile_percent"
      : "median_movements_per_hour";
  const caption = `2025 · ${location ? "one monitored location" : "26 qualifying locations"} · complete ordinary days, ≥90% annual coverage · ${metric === "shape" ? "24-hour profile (%)" : location ? "mean movements/hour" : "median of location mean movements/hour"} · ${weekend}. Radius starts at zero.`;
  const body = (
    <div ref={ref}>
      <div className="controls">
        <Select
          label="Clock day"
          value={weekend}
          onChange={setWeekend}
          options={["weekday", "weekend"]}
        />
        {!hero && (
          <>
            <LocationSelect
              value={location}
              onChange={setLocation}
              ids={
                (
                  bootstrap.parameters.cohorts as {
                    contemporary: { sensor_ids: number[] };
                  }
                ).contemporary.sensor_ids
              }
            />
            <Select
              label="Measure"
              value={metric}
              onChange={setMetric}
              options={["shape", "rate"]}
            />
            <button onClick={() => setLinear((v) => !v)}>
              {linear ? "Radial clock" : "Linear alternative"}
            </button>
          </>
        )}
        <button aria-pressed={play.playing} onClick={play.toggle}>
          {play.playing ? "Pause clock" : "Play hourly highlights"}
        </button>
      </div>
      {source ? (
        <>
          {linear ? (
            <Lines
              series={[{ label: weekend, data }]}
              xKey="hour"
              yKey={field}
              xLabel="Hour / Melbourne local time"
              yLabel={metric === "shape" ? "Profile / %" : "Movements / hour"}
            />
          ) : (
            <Clock
              data={data}
              field={field}
              selected={hour}
              onSelect={setHour}
            />
          )}
          <label className="slider">
            Inspect hour · {String(hour).padStart(2, "0")}:00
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
        </>
      ) : (
        <Loading error={detail.error} retry={detail.retry} />
      )}
    </div>
  );
  if (hero)
    return (
      <div className="hero-clock">
        {body}
        <p className="hero-caption">
          2025 / equal-location hourly profile / n = 26
          <br />
          Measured movements, not unique people.
        </p>
      </div>
    );
  return (
    <Figure
      id="V01"
      title="Same city. A different clock."
      takeaway="The weekday crest arrives at 17:00. Weekends spread their peak across the afternoon."
      data={data}
      caption={caption}
      meta={source}
    >
      {body}
    </Figure>
  );
}
export default function Pulse({ bootstrap }: { bootstrap: EvidenceAsset }) {
  const network = useAsset("rhythm-network");
  const [loc, setLoc] = useState(0),
    [cell, setCell] = useState<[number, number]>([5, 17]);
  const detail = useAsset(loc ? "rhythm-locations" : null);
  const source = loc ? detail.data : network.data;
  const weekly = source
    ? rows(source, "weekly").filter((r) => !loc || num(r, "sensor_id") === loc)
    : [];
  const ids = (
    bootstrap.parameters.cohorts as { contemporary: { sensor_ids: number[] } }
  ).contemporary.sensor_ids;
  const controls = (
    <div className="controls">
      <LocationSelect value={loc} onChange={setLoc} ids={ids} />
      <Select
        label="Weekday"
        value={cell[0]}
        onChange={(v) => setCell([+v, cell[1]])}
        options={weekdays.map((d, i) => [i + 1, d])}
      />
      <Select
        label="Hour"
        value={cell[1]}
        onChange={(v) => setCell([cell[0], +v])}
        options={Array.from({ length: 24 }, (_, i) => i)}
      />
    </div>
  );
  return (
    <>
      <ActivityClock bootstrap={bootstrap} />
      <Figure
        id="V02"
        title="A week, hour by hour"
        data={weekly}
        caption={`2025 · ${loc ? "one location" : "26 locations, equal weight"} · share of normalized 168-hour weekly profile (%) · complete ordinary days.`}
        meta={source}
      >
        {controls}
        {source ? (
          <Heatmap data={weekly} selected={cell} onSelect={setCell} />
        ) : (
          <Loading
            error={network.error || detail.error}
            retry={loc ? detail.retry : network.retry}
          />
        )}
      </Figure>
      <Figure
        id="V03"
        title="The week has a shape"
        takeaway="Each flat-topped column is one observed hour-of-week aggregate. Nothing is smoothed between bins."
        data={weekly}
        caption="Same selected 2025 weekly profile as V02. Height: % of the 168-hour profile; 168 discrete bins. 2D is the default."
        meta={source}
      >
        {source ? (
          <ThreeView
            id="weekly"
            bins={weekly.map((r) => ({
              x: num(r, "hour") + 0.5,
              y: num(r, "dow"),
              z: num(r, "profile_percent"),
              width: 0.9,
              depth: 0.9,
              label: `${weekdays[num(r, "dow") - 1]} ${num(r, "hour")}:00 · ${fmt(r.profile_percent, 3)}%`,
            }))}
          >
            <Heatmap data={weekly} selected={cell} onSelect={setCell} />
          </ThreeView>
        ) : (
          <Loading />
        )}
      </Figure>
    </>
  );
}
