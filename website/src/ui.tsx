import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { EvidenceAsset } from "../contracts/data";
import { fmt, type Row } from "./data";
export const Names = createContext(new Map<number, string>());
export const Three = createContext<{
  active: string;
  set: (id: string) => void;
}>({
  active: "",
  set: () => {
    /* replaced by provider */
  },
});
export const useName = () => {
  const n = useContext(Names);
  return (id: number) => n.get(id) ?? `Sensor ${id}`;
};
export const COLORS = ["#6EAAFF", "#BBA5FF", "#F5B85A"];
/** A bounded horizontal viewport plus a tap/focus readout for native SVG titles. */
export function ChartFrame({ children }: { children: ReactNode }) {
  const [tip, setTip] = useState("");
  function inspect(event: React.SyntheticEvent) {
    const target = event.target;
    if (target instanceof Element && target.matches("circle,rect,path")) {
      const text = target.querySelector("title")?.textContent;
      if (text) setTip(text);
    }
  }
  return (
    <>
      <div
        className="chart-scroll"
        tabIndex={0}
        role="group"
        aria-label="Chart; scroll horizontally on narrow screens"
        onPointerOver={inspect}
        onClick={inspect}
        onFocus={inspect}
      >
        {children}
      </div>
      {tip && (
        <p className="chart-tip" aria-live="polite">
          {tip}
        </p>
      )}
    </>
  );
}
export function Select({
  label,
  value,
  onChange,
  options,
  disabled = false,
}: {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  options: (string | number | [string | number, string])[];
  disabled?: boolean;
}) {
  return (
    <label className="control">
      <span>{label}</span>
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => {
          const [v, text] = Array.isArray(o) ? o : [o, o];
          return (
            <option key={v} value={v}>
              {text}
            </option>
          );
        })}
      </select>
    </label>
  );
}
export function Table({
  data,
  caption,
  units,
}: {
  data: Row[];
  caption: string;
  units?: Record<string, string>;
}) {
  const [page, setPage] = useState(0);
  const size = 30;
  const start = Math.min(
    page * size,
    Math.max(0, Math.floor((data.length - 1) / size) * size),
  );
  const columns = Object.keys(data[0] ?? {});
  function download() {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            caption,
            null: "unavailable, never imputed zero",
            units,
            rows: data,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "melbourne-in-motion-table.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <details className="table-access">
      <summary>
        Explore the numbers <span>Table & download ↗</span>
      </summary>
      <p>
        {caption}. Null = unavailable. {data.length.toLocaleString()} rows.
      </p>
      <button onClick={download}>Download this selection</button>
      <div
        className="table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Scrollable data table"
      >
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>
                  {c.replaceAll("_", " ")}
                  {units?.[c] && <small> ({units[c]})</small>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.slice(start, start + size).map((r, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c}>{fmt(r[c], 6)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.length && <p>No supported observations for this selection.</p>}
      <div className="controls">
        <button
          disabled={!start}
          onClick={() => setPage(Math.max(0, start / size - 1))}
        >
          Previous rows
        </button>
        <span>
          {data.length ? start + 1 : 0}–{Math.min(start + size, data.length)} of{" "}
          {data.length}
        </span>
        <button
          disabled={start + size >= data.length}
          onClick={() => setPage(start / size + 1)}
        >
          Next rows
        </button>
      </div>
    </details>
  );
}
export function Figure({
  id,
  title,
  takeaway,
  caption,
  children,
  data,
  meta,
  controls,
  readout,
  context,
  tools: customTools,
}: {
  id: string;
  title: string;
  takeaway?: string;
  caption: string;
  children: ReactNode;
  data: Row[];
  meta?: EvidenceAsset;
  controls?: ReactNode;
  readout?: ReactNode;
  context?: ReactNode;
  tools?: ReactNode;
}) {
  const figure = useRef<HTMLElement>(null);
  const captionElement = useRef<HTMLElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const update = () => {
      const captionHeight =
        captionElement.current?.getBoundingClientRect().height ?? 0;
      const summaries = Array.from(
        tools.current?.querySelectorAll(":scope > details > summary") ?? [],
      );
      const summaryHeight = Math.max(
        32,
        ...summaries.map((el) => el.getBoundingClientRect().height),
      );
      figure.current?.style.setProperty(
        "--figure-footer",
        `${captionHeight + summaryHeight + 24}px`,
      );
    };
    const observer = new ResizeObserver(update);
    if (captionElement.current) observer.observe(captionElement.current);
    tools.current
      ?.querySelectorAll(":scope > details > summary")
      .forEach((el) => observer.observe(el));
    update();
    return () => observer.disconnect();
  }, []);
  return (
    <figure
      ref={figure}
      id={id}
      className="figure"
      aria-labelledby={`${id}-title`}
    >
      <div className="figure-stage">
        <aside className="figure-rail">
          <div className="figure-heading">
            <span className="eyebrow">{id} / EXPLORE THE EVIDENCE</span>
            <h3 id={`${id}-title`}>{title}</h3>
            {takeaway && <p>{takeaway}</p>}
          </div>
          {controls && <div className="figure-controls">{controls}</div>}
          {readout && <div className="figure-readout">{readout}</div>}
        </aside>
        <div className="figure-visual">{children}</div>
      </div>
      <figcaption ref={captionElement}>{caption}</figcaption>
      <div ref={tools} className="figure-tools">
        {customTools ?? <Table data={data} caption={caption} />}
        {context && (
          <details className="chart-context">
            <summary>Chart context</summary>
            {context}
          </details>
        )}
        {meta && (
          <details className="method-note">
            <summary>Definitions & limitations</summary>
            <p>{meta.meta.aggregation}</p>
            <p>
              Period: {JSON.stringify(meta.meta.period)} · Time zone:
              Australia/Melbourne
            </p>
            <ul>
              {meta.meta.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            <p>
              Source: City of Melbourne; accessed 26 December 2026. Modified and
              aggregated; CC BY per source portal.
            </p>
          </details>
        )}
      </div>
    </figure>
  );
}
export function Loading({
  error,
  retry,
}: {
  error?: string;
  retry?: () => void;
}) {
  return (
    <div role={error ? "alert" : "status"} className="loading">
      {error ?? "Loading the measured rhythm…"}
      {error && <button onClick={retry}>Retry data</button>}
    </div>
  );
}
export function Deferred({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, set] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          set(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className="deferred">
      {ready ? (
        children
      ) : (
        <p className="loading">The next chapter is ready when you are.</p>
      )}
    </div>
  );
}
export function usePlayback(
  ref: React.RefObject<HTMLElement | null>,
  step: () => void,
) {
  const [playing, set] = useState(false);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      if (!document.hidden) stepRef.current();
      else set(false);
    }, 1100);
    const observer = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) set(false);
    });
    if (ref.current) observer.observe(ref.current);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [playing, ref]);
  return { playing, toggle: () => set((v) => !v), pause: () => set(false) };
}
export function LocationSelect({
  value,
  onChange,
  ids,
  network = true,
}: {
  value: number;
  onChange: (v: number) => void;
  ids: number[];
  network?: boolean;
}) {
  const name = useName();
  return (
    <Select
      label="Monitored location"
      value={value}
      onChange={(v) => onChange(+v)}
      options={[
        ...(network ? [[0, "Equal-location network"] as [number, string]] : []),
        ...ids.map((id) => [id, name(id)] as [number, string]),
      ]}
    />
  );
}
export function MultiLocations({
  ids,
  selected,
  set,
}: {
  ids: number[];
  selected: number[];
  set: (v: number[]) => void;
}) {
  const name = useName();
  return (
    <fieldset className="location-picker">
      <legend>Compare up to three locations</legend>
      {selected.map((id, i) => (
        <Select
          key={i}
          label={`Location ${i + 1}`}
          value={id}
          onChange={(v) => set(selected.map((n, j) => (j === i ? +v : n)))}
          options={ids
            .filter((n) => n === id || !selected.includes(n))
            .map((n) => [n, name(n)])}
        />
      ))}
      <button
        disabled={selected.length >= 3}
        onClick={() =>
          set([...selected, ids.find((id) => !selected.includes(id))!])
        }
      >
        Add location
      </button>
      <button
        disabled={selected.length <= 1}
        onClick={() => set(selected.slice(0, -1))}
      >
        Remove last
      </button>
    </fieldset>
  );
}
