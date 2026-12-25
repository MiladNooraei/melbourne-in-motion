import { useEffect, useState } from "react";
import type {
  Cell,
  EvidenceAsset,
  EvidenceManifest,
  EvidenceTable,
} from "../contracts/data";
export type Row = Record<string, Cell>;
export const num = (r: Row, k: string): number =>
  typeof r[k] === "number" ? r[k] : NaN;
export const str = (r: Row, k: string) => String(r[k] ?? "Not available");
export const fmt = (v: unknown, digits = 1): string =>
  v === null ||
  v === undefined ||
  (typeof v === "number" && !Number.isFinite(v))
    ? "Not available"
    : typeof v === "number"
      ? v.toLocaleString("en-AU", { maximumFractionDigits: digits })
      : String(v);
export function decode(t: EvidenceTable): Row[] {
  if (
    !t ||
    t.columns.length !== t.types.length ||
    t.columns.length !== t.nullable.length ||
    t.columns.length !== t.units.length
  )
    throw Error("Incompatible table contract");
  return t.rows.map((row) => {
    if (row.length !== t.columns.length) throw Error("Incompatible row width");
    row.forEach((value, i) => {
      if (
        value === null
          ? !t.nullable[i]
          : typeof value !==
              (t.types[i] === "integer" ? "number" : t.types[i]) ||
            (typeof value === "number" &&
              (!Number.isFinite(value) ||
                (t.types[i] === "integer" && !Number.isInteger(value))))
      )
        throw Error("Incompatible cell type");
    });
    return Object.fromEntries(t.columns.map((c, i) => [c, row[i]]));
  });
}
export const rows = (a: EvidenceAsset, table: string) =>
  decode(a.tables[table]);
const manifestURL = new URL(
  `${import.meta.env.BASE_URL}data/v1/manifest.json`,
  location.origin,
);
let manifestPromise: Promise<EvidenceManifest> | undefined;
const cache = new Map<string, Promise<EvidenceAsset>>();
async function json(url: URL, reload = false) {
  const r = await fetch(url, { cache: reload ? "reload" : "default" });
  if (!r.ok) throw Error(`Data unavailable (${r.status}). Please retry.`);
  return r.json();
}
export function manifest(reload = false): Promise<EvidenceManifest> {
  if (!manifestPromise || reload)
    manifestPromise = json(manifestURL, true)
      .then((d) => {
        if (d.schema_version !== "1.0.0" || !Array.isArray(d.assets))
          throw Error("Incompatible data version");
        return d as EvidenceManifest;
      })
      .catch((e) => {
        manifestPromise = undefined;
        throw e;
      });
  return manifestPromise;
}
export function asset(id: string): Promise<EvidenceAsset> {
  if (!cache.has(id))
    cache.set(
      id,
      (async () => {
        for (let attempt = 0; attempt < 2; attempt++) {
          const m = await manifest(attempt > 0);
          const entry = m.assets.find((a) => a.id === id);
          if (!entry || !/^[\w.-]+\.json$/.test(entry.path))
            throw Error("Unsupported data asset");
          try {
            const d = (await json(
              new URL(entry.path, manifestURL),
              attempt > 0,
            )) as EvidenceAsset;
            if (d.schema_version !== "1.0.0" || d.id !== id)
              throw Error("Incompatible data version");
            Object.values(d.tables).forEach(decode);
            return d;
          } catch (e) {
            if (attempt) throw e;
          }
        }
        throw Error("Data unavailable");
      })().catch((e) => {
        cache.delete(id);
        throw e;
      }),
    );
  return cache.get(id)!;
}
export function useAsset(id: string | null) {
  const [state, set] = useState<{
    id?: string;
    data?: EvidenceAsset;
    error?: string;
  }>({});
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    if (id)
      asset(id)
        .then((data) => {
          if (live) set({ id, data });
        })
        .catch((e) => {
          if (live) set({ id, error: String(e.message) });
        });
    return () => {
      live = false;
    };
  }, [id, retry]);
  return {
    data: state.id === id ? state.data : undefined,
    error: state.id === id ? state.error : undefined,
    retry: () => setRetry((v) => v + 1),
  };
}
export function names(a: EvidenceAsset) {
  return new Map(
    rows(a, "names").map((r) => [
      num(r, "sensor_id"),
      str(r, "sensor_description"),
    ]),
  );
}
