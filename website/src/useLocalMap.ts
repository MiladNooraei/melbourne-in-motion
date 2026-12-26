import { useEffect, useState } from "react";
import type { LocalMap } from "./places-data";
let saved: Promise<LocalMap> | undefined;
export default function useLocalMap() {
  const [data, setData] = useState<LocalMap>(),
    [error, setError] = useState(""),
    [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    saved ??= fetch(
      `${import.meta.env.BASE_URL}geography/melbourne-context.json`,
    )
      .then((r) => {
        if (!r.ok) throw Error("Local map data is unavailable.");
        return r.json();
      })
      .then((d: LocalMap) => {
        if (
          d.schema_version !== "1.0.0" ||
          d.bounds.length !== 4 ||
          !d.roads.length ||
          !d.polygons.length
        )
          throw Error("Unsupported local map contract.");
        return d;
      })
      .catch((e) => {
        saved = undefined;
        throw e;
      });
    saved
      .then((d) => {
        if (live) {
          setData(d);
          setError("");
        }
      })
      .catch((e) => {
        if (live) setError(String(e.message));
      });
    return () => {
      live = false;
    };
  }, [attempt]);
  return { data, error, retry: () => setAttempt((a) => a + 1) };
}
