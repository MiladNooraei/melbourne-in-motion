import { useAsset } from "./data";
import { Loading } from "./ui";
import { conclusionFindings } from "./methods-data";
export default function Conclusion() {
  const bootstrap = useAsset("bootstrap"),
    history = useAsset("history"),
    locations = useAsset("rhythm-locations"),
    night = useAsset("night"),
    commercial = useAsset("commercial"),
    anomaly = useAsset("anomaly-network");
  const assets = { bootstrap, history, locations, night, commercial, anomaly };
  const ready = Object.values(assets).every((a) => a.data);
  return (
    <section
      id="conclusion"
      className="publication-conclusion"
      aria-labelledby="conclusion-heading"
    >
      <span className="eyebrow">THE STORY, IN PERSPECTIVE</span>
      <div className="conclusion-intro">
        <h2 id="conclusion-heading">What Melbourne’s Movement Reveals</h2>
        <p>
          One municipality. Many rhythms. The strongest findings come from
          looking at the same places, at comparable times.
        </p>
      </div>
      {ready ? (
        <ol className="conclusion-findings">
          {conclusionFindings(
            Object.fromEntries(
              Object.entries(assets).map(([k, a]) => [k, a.data!]),
            ),
          ).map((f, i) => (
            <li key={f.id} data-finding={f.id}>
              <span className="finding-number">0{i + 1}</span>
              <div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
                <small>{f.limit}</small>
                <a href={f.href}>{f.link} ↗</a>
              </div>
              <strong>{f.emphasis}</strong>
            </li>
          ))}
        </ol>
      ) : (
        <Loading
          error={Object.values(assets).find((a) => a.error)?.error}
          retry={() => Object.values(assets).forEach((a) => a.retry())}
        />
      )}
      <p className="conclusion-close">
        The hidden rhythm is not one citywide beat. It is the changing
        relationship between{" "}
        <em>time, place and what we can actually observe.</em>
      </p>
      <a className="methods-jump" href="#methodology">
        Look behind the findings ↓
      </a>
    </section>
  );
}
