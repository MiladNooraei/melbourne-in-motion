import { useEffect, useState } from "react";
import { manifest } from "./data";
import { summaryRows, type RhythmSummary } from "./rhythms-data";
let cached: Promise<RhythmSummary> | undefined;
export default function useRhythmSummary() {
  const [state, setState] = useState<{ data?: RhythmSummary; error?: string }>(
      {},
    ),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let live = true;
    if (!cached)
      cached = fetch(
        `${import.meta.env.BASE_URL}data/rhythms/variability-summary.json`,
      )
        .then((r) => {
          if (!r.ok) throw Error("Exact daily summaries are unavailable.");
          return r.json() as Promise<RhythmSummary>;
        })
        .then(async (d) => {
          summaryRows(d);
          const m = await manifest();
          if (
            d.meta.frozen_distribution_sha256 !==
            m.assets.find((a) => a.id === "distributions")?.sha256
          )
            throw Error("Exact summaries do not match the histogram evidence.");
          return d;
        })
        .catch((e) => {
          cached = undefined;
          throw e;
        });
    cached
      .then((data) => {
        if (live) setState({ data });
      })
      .catch((e) => {
        if (live) setState({ error: String(e.message) });
      });
    return () => {
      live = false;
    };
  }, [retry]);
  return {
    ...state,
    retry: () => {
      cached = undefined;
      setState({});
      setRetry((v) => v + 1);
    },
  };
}
