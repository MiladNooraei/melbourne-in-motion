import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { useAsset, names } from "./data";
import { Names, Three, Loading, Deferred } from "./ui";
import Pulse from "./Pulse";
import { PulseOpening } from "./V01";
import CityOpening from "./CityOpening";
import HistoryOpening from "./HistoryOpening";
import RhythmsOpening from "./RhythmsOpening";
import NightOpening from "./NightOpening";
import CommercialOpening from "./CommercialOpening";
import AnomalyOpening from "./AnomalyOpening";
import ChapterLabel from "./ChapterLabel";
import "./styles.css";
import "./layout.css";
import "./begin-clock.css";
import "./v01-final.css";
import "./chapter-label.css";
const City = lazy(() => import("./City")),
  History = lazy(() => import("./History")),
  Rhythms = lazy(() => import("./Rhythms")),
  Night = lazy(() => import("./Night")),
  Commercial = lazy(() => import("./Commercial")),
  Anomalies = lazy(() => import("./Anomalies")),
  Methods = lazy(() => import("./Methods"));
const chapters = [
  { id: "intro", number: "00", title: "Introduction", short: "Begin" },
  {
    id: "pulse",
    number: "01",
    title: "The City Has a Pulse",
    short: "Pulse",
    question: "One city. Two different clocks.",
    intro:
      "On weekdays, activity peaks at 5 PM. On weekends, the city finds its rhythm around 2 PM.",
    transition: "Before we compare years, find the places behind the pattern.",
  },
  {
    id: "city",
    number: "02",
    title: "A City in Motion",
    short: "Places",
    question: "Where does Melbourne move?",
    intro: "Same city. Different streets. Different rhythms.",
    transition:
      "The city’s busiest places change with the hour. But how has that movement changed over the years?",
  },
  {
    id: "plateau",
    number: "03",
    title: "From Rise to Plateau",
    short: "Change",
    question: "Does the rise continue when the comparison is fair?",
    intro:
      "Pedestrian activity climbed sharply from its 2021 benchmark. In recent years, that momentum appears to have slowed. Is Melbourne settling into a new rhythm?",
    transition:
      "The overall picture may be steady, but every street has a rhythm of its own.",
  },
  {
    id: "rhythms",
    number: "04",
    title: "One City, Many Rhythms",
    short: "Rhythms",
    question: "What disappears inside an average?",
    intro:
      "Morning rushes, afternoon crowds and evening slowdowns. Melbourne’s monitored locations follow different daily rhythms—and their day-to-day consistency differs, too.",
    transition:
      "The daily rhythm changes again after sunset. Follow the city into the night.",
  },
  {
    id: "night",
    number: "05",
    title: "Melbourne After Dark",
    short: "After dark",
    question: "What changes when the evening crosses midnight?",
    intro:
      "A Friday night includes Saturday morning. Once the clock is anchored to its evening, the contrast with an ordinary weeknight becomes clear.",
    takeaway: "1.83×",
    detail:
      "median location Friday/Saturday versus Mon–Thu night rate · 2025 · 20–06",
    transition:
      "Movement offers commercial context. It cannot tell us what was spent.",
  },
  {
    id: "commercial",
    number: "06",
    title: "Movement and Commercial Context",
    short: "Context",
    question: "How much can the inventory around a sensor explain?",
    intro:
      "Establishments, industry mix and seating capacity describe commercial places. Their relationship with measured movement is exploratory—and less conclusive than a simple “busy means successful” story.",
    takeaway: "Context ≠ cause.",
    detail: "2021–2025 stocks · spatial comparison fixed to 2025",
    transition:
      "Not every deviation has an explanation. Some observations simply deserve another look.",
  },
  {
    id: "extraordinary",
    number: "07",
    title: "Days Outside the Usual Rhythm",
    short: "Unusual days",
    question: "Which days depart from their local pattern?",
    intro:
      "A nearby same-weekday reference helps separate ordinary variation from unusual observations. It does not explain why they happened.",
    takeaway: "23 of 26",
    detail: "scored locations unusually low on 25 October 2026 · threshold 4",
    transition:
      "The story is only as strong as the observations and decisions behind it.",
  },
  {
    id: "methods",
    number: "08",
    title: "How This Was Measured",
    short: "Methods",
    question: "What makes these comparisons credible?",
    intro:
      "The network is not the city. Cohorts, missingness, source boundaries and uncertainty are part of every finding—not an afterthought.",
  },
];
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div role="alert" className="loading">
        <p>
          This interactive view could not load. The chapter text and repository
          findings remain available.
        </p>
        <button onClick={() => location.reload()}>Reload this snapshot</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const bootstrap = useAsset("bootstrap");
  const [active, setActive] = useState("intro"),
    [progress, setProgress] = useState(0),
    [active3d, setActive3d] = useState(""),
    [reduce, setReduce] = useState(false);
  const three = useMemo(
    () => ({ active: active3d, set: setActive3d }),
    [active3d],
  );
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(media.matches);
    const listener = () => setReduce(media.matches);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.motion = reduce ? "reduce" : "full";
  }, [reduce]);
  useEffect(() => {
    // Static anchor targets exist before their deferred charts are mounted.
    const id = location.hash.slice(1);
    if (id)
      requestAnimationFrame(() =>
        document
          .getElementById(id === "sources" ? "methods" : id)
          ?.scrollIntoView({ behavior: "instant", block: "start" }),
      );
  }, []);
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".nav nav");
    const link = nav?.querySelector<HTMLElement>('[aria-current="location"]');
    if (nav && link)
      nav.scrollTo({
        left: Math.max(
          0,
          link.offsetLeft - nav.clientWidth / 2 + link.clientWidth / 2,
        ),
        behavior: reduce ? "instant" : "smooth",
      });
  }, [active, reduce]);
  useEffect(() => {
    let scheduled = false;
    const read = () => {
      scheduled = false;
      const y = scrollY + innerHeight * 0.35;
      let id = "intro";
      for (const c of chapters) {
        const e = document.getElementById(c.id);
        if (e && e.offsetTop <= y) id = c.id;
      }
      setActive(id);
      setProgress(
        Math.min(
          1,
          scrollY /
            Math.max(1, document.documentElement.scrollHeight - innerHeight),
        ),
      );
    };
    const listener = () => {
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(read);
      }
    };
    read();
    addEventListener("scroll", listener, { passive: true });
    addEventListener("resize", listener);
    return () => {
      removeEventListener("scroll", listener);
      removeEventListener("resize", listener);
    };
  }, []);
  const lookup = useMemo(
    () => (bootstrap.data ? names(bootstrap.data) : new Map<number, string>()),
    [bootstrap.data],
  );
  return (
    <Names.Provider value={lookup}>
      <Three.Provider value={three}>
        <a className="skip" href="#pulse">
          Skip to the story
        </a>
        <header className="nav">
          <a
            className="wordmark"
            href="#intro"
            aria-label="Melbourne in Motion, introduction"
          >
            M<span>↗</span>M
          </a>
          <nav aria-label="Chapters">
            {chapters.map((c) => (
              <a
                key={c.id}
                href={`#${c.id}`}
                aria-current={active === c.id ? "location" : undefined}
              >
                <span>{c.number}</span> {c.short}
              </a>
            ))}
          </nav>
          <button
            className="motion-toggle"
            onClick={() => setReduce((v) => !v)}
            aria-pressed={reduce}
          >
            {reduce ? "Motion reduced" : "Reduce motion"}
          </button>
          <div
            className="progress"
            role="progressbar"
            aria-label="Reading progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
          >
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
        </header>
        <main>
          <section
            id="intro"
            className="hero intro-editorial"
            aria-labelledby="intro-heading"
          >
            <div className="hero-topline">
              <span className="eyebrow">A DATA STORY / CITY OF MELBOURNE</span>
              <span className="eyebrow">OFFICIAL OPEN DATA · 2021—2026</span>
            </div>
            <div className="hero-layout">
              <div className="hero-copy">
                <span className="issue">READ THE CITY DIFFERENTLY</span>
                <h1 id="intro-heading">
                  Melbourne
                  <br />
                  in <em>Motion.</em>
                </h1>
                <p className="subtitle">
                  Discovering the Hidden Rhythm of a City
                </p>
                <p className="hero-intro">
                  The daily pulse. The changing streets.
                  <br />
                  The city after dark.
                </p>
                <a className="begin" href="#pulse">
                  Explore the story <span aria-hidden="true">↓</span>
                </a>
              </div>
              <div className="intro-story">
                <span className="eyebrow">BEHIND THE EVERYDAY</span>
                <h2>
                  Every hour
                  <br /> tells a story.
                </h2>
                <p>
                  When does Melbourne come alive? Which streets are getting
                  busier? How does the city transform after dark? Explore the
                  hidden patterns behind millions of pedestrian movements.
                </p>
                <div className="intro-scope">
                  <p>
                    <strong>City of Melbourne municipality</strong>
                    <span>Not Greater Melbourne.</span>
                  </p>
                  <p>
                    <strong>January 2021–23 December 2026</strong>
                    <span>Pedestrian observations · 2026 is partial.</span>
                  </p>
                  <p>
                    <strong>2021–2025</strong>
                    <span>Business and hospitality records.</span>
                  </p>
                </div>
                <p className="intro-source">
                  From{" "}
                  <a href="https://data.melbourne.vic.gov.au/">
                    official City of Melbourne open data ↗
                  </a>
                </p>
              </div>
            </div>
            <div
              className="intro-statistics"
              aria-label="Verified dataset scale"
            >
              <div>
                <strong>
                  4.20 <span>million</span>
                </strong>
                <span>Hourly pedestrian observations</span>
              </div>
              <div>
                <strong>113</strong>
                <span title="113 sensor IDs observed across the study period, not necessarily simultaneously.">
                  Pedestrian sensors monitored
                </span>
              </div>
              <div>
                <strong>98,566</strong>
                <span>Business records</span>
              </div>
              <div>
                <strong>15,752</strong>
                <span>Hospitality records</span>
              </div>
            </div>
            <p className="intro-footnote">
              113 sensor IDs were observed across the study period, not
              necessarily simultaneously. Movements are not unique people,
              customers or revenue.
            </p>
          </section>
          {chapters.slice(1).map((c) => (
            <section
              id={c.id}
              key={c.id}
              className={`chapter chapter-${c.id}`}
              aria-labelledby={`${c.id}-heading`}
            >
              {c.id === "pulse" ? (
                <PulseOpening bootstrap={bootstrap.data} />
              ) : c.id === "city" ? (
                <CityOpening />
              ) : c.id === "plateau" ? (
                <HistoryOpening />
              ) : c.id === "rhythms" ? (
                <RhythmsOpening />
              ) : c.id === "night" ? (
                <NightOpening />
              ) : c.id === "commercial" ? (
                <CommercialOpening />
              ) : c.id === "extraordinary" ? (
                <AnomalyOpening />
              ) : (
                <div className="chapter-lead">
                  <ChapterLabel number={c.number} question={c.question ?? ""} />
                  <div className="chapter-title">
                    <h2 id={`${c.id}-heading`}>{c.title}</h2>
                    <p>{c.intro}</p>
                    {c.id === "pulse" && (
                      <p className="pulse-cohort">
                        2025 · 26 selected locations · measured movements, not
                        unique people.
                      </p>
                    )}
                  </div>
                  {c.takeaway && (
                    <aside className="takeaway">
                      <strong>{c.takeaway}</strong>
                      <span>{c.detail}</span>
                    </aside>
                  )}
                </div>
              )}
              <div className="chapter-body">
                <Boundary>
                  <Deferred>
                    <Suspense fallback={<Loading />}>
                      {c.id === "pulse" ? (
                        bootstrap.data ? (
                          <Pulse bootstrap={bootstrap.data} />
                        ) : (
                          <Loading
                            error={bootstrap.error}
                            retry={bootstrap.retry}
                          />
                        )
                      ) : c.id === "city" ? (
                        <City />
                      ) : c.id === "plateau" ? (
                        <History />
                      ) : c.id === "rhythms" ? (
                        <Rhythms />
                      ) : c.id === "night" ? (
                        <Night />
                      ) : c.id === "commercial" ? (
                        <Commercial />
                      ) : c.id === "extraordinary" ? (
                        <Anomalies />
                      ) : (
                        <Methods />
                      )}
                    </Suspense>
                  </Deferred>
                </Boundary>
              </div>
              {c.transition && (
                <p className="transition">
                  <span>↘</span>
                  {c.transition}
                </p>
              )}
            </section>
          ))}
        </main>
        <footer>
          <a className="footer-title" href="#intro">
            Melbourne in Motion<span>↑</span>
          </a>
          <p>Discovering the Hidden Rhythm of a City</p>
          <div>
            <span>
              Independent portfolio publication · frozen 26 December 2026
              snapshot
            </span>
            <a href="https://github.com/MiladNooraei/melbourne-in-motion">
              Methods & code ↗
            </a>
          </div>
        </footer>
      </Three.Provider>
    </Names.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <Boundary>
    <App />
  </Boundary>,
);
