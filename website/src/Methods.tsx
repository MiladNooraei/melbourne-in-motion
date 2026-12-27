import { useEffect } from "react";
import { useAsset } from "./data";
import { Loading } from "./ui";
import Conclusion from "./Conclusion";
import Methodology from "./Methodology";
import Coverage from "./Coverage";
import { REPO, SNAPSHOT_DATE } from "./methods-data";
import "./methods.css";
export default function Methods() {
  const m = useAsset("methods");
  useEffect(() => {
    const id = location.hash.slice(1);
    if (
      !["sources", "conclusion", "methodology", "V14", "closing"].includes(id)
    )
      return;
    const scroll = () => {
      if (
        document.querySelectorAll(".conclusion-findings>li").length !== 6 ||
        !document.querySelector("#V14 .coverage-annual") ||
        !document.querySelector(".methods-source-grid")
      )
        return;
      observer.disconnect();
      requestAnimationFrame(() =>
        document
          .getElementById(id)
          ?.scrollIntoView({ block: "start", behavior: "instant" }),
      );
    };
    const observer = new MutationObserver(scroll);
    const parent = document.getElementById("methods");
    if (parent) observer.observe(parent, { childList: true, subtree: true });
    scroll();
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <Conclusion />
      <Methodology />
      <Coverage />
      <section
        id="sources"
        className="methods-sources"
        aria-labelledby="sources-title"
      >
        <span className="eyebrow">OFFICIAL DATA / OPEN METHODS</span>
        <div className="sources-intro">
          <h3 id="sources-title">Made from public evidence.</h3>
          <p>
            Frozen snapshot: <strong>{SNAPSHOT_DATE}</strong>. Pedestrian
            observations end 23 December 2026; commercial stocks span 2021–2025.
            This publication makes no live upstream data requests.
          </p>
        </div>
        {m.data ? (
          <div className="methods-source-grid">
            {(
              m.data.parameters.sources as {
                dataset: string;
                url: string;
                publisher: string;
                licence: string;
                accessed: string;
              }[]
            ).map((s, i) => (
              <article key={s.dataset}>
                <span className="eyebrow">
                  0{i + 1} / {s.publisher}
                </span>
                <h4>
                  <a href={s.url}>{s.dataset} ↗</a>
                </h4>
                <p>{s.licence}</p>
                <small>
                  Acquired{" "}
                  {new Date(s.accessed + "T12:00Z").toLocaleDateString(
                    "en-AU",
                    {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    },
                  )}
                </small>
              </article>
            ))}
          </div>
        ) : (
          <Loading error={m.error} retry={m.retry} />
        )}
        <p>
          Cleaning, filtering, normalization and aggregation by Melbourne in
          Motion. No publisher endorsement is implied. Local Vicmap geographical
          context is attributed in the map views and{" "}
          <a href={`${REPO}/blob/main/docs/geography_sources.md`}>
            geographical source notes ↗
          </a>
          .
        </p>
        <div className="methods-repro">
          <div>
            <h4>Reproduce the publication</h4>
            <p>
              Python, Pandas, DuckDB, SciPy and scikit-learn for the saved
              analysis. React, TypeScript, Vite, selected D3 modules and lazy
              Plotly gl3d for the static experience. Local assets, system fonts,
              no backend or paid API keys.
            </p>
          </div>
          <nav aria-label="Reproducibility resources">
            <a href={REPO}>Repository & setup ↗</a>
            <a href={`${REPO}/blob/main/docs/data_sources.md`}>
              Acquisition & licences ↗
            </a>
            <a href={`${REPO}/blob/main/docs/data_cleaning.md`}>
              Cleaning decisions ↗
            </a>
            <a href={`${REPO}/blob/main/docs/eda_methods.md`}>
              Analytical methods ↗
            </a>
            <a href={`${REPO}/blob/main/docs/eda_report.md`}>
              Findings & unsuccessful analyses ↗
            </a>
            <a href={`${import.meta.env.BASE_URL}data/v1/manifest.json`}>
              Frontend data manifest ↗
            </a>
            <a href={`${import.meta.env.BASE_URL}THIRD_PARTY_NOTICES.txt`}>
              Software notices ↗
            </a>
          </nav>
        </div>
      </section>
    </>
  );
}
