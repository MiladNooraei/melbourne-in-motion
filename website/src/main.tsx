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
import Pulse, { ActivityClock } from "./Pulse";
import "./styles.css";
const City = lazy(() => import("./City")),
  History = lazy(() => import("./History")),
  Rhythms = lazy(() => import("./Rhythms")),
  Night = lazy(() => import("./Night")),
  Commercial = lazy(() => import("./Commercial")),
  Anomalies = lazy(() => import("./Calendars")),
  Methods = lazy(() => import("./Methods"));
const chapters = [
  { id: "intro", number: "00", title: "Introduction", short: "Begin" },
  {
    id: "pulse",
    number: "01",
    title: "The City Has a Pulse",
    short: "Pulse",
    question: "When does the city come alive?",
    intro:
      "An evening crest on weekdays. A slower afternoon rise on weekends. Similar daily volume can conceal very different clocks.",
    takeaway: "17:00",
    detail: "the sampled weekday profile peak",
    transition: "Before we compare years, find the places behind the pattern.",
  },
  {
    id: "city",
    number: "02",
    title: "A City in Motion",
    short: "Places",
    question: "Where is movement actually measured?",
    intro:
      "Twenty-six monitored points offer twenty-six perspectives. Flinders Lane–Swanston West and Town Hall West lead this eligible sample—not a ranking of every street in Melbourne.",
    takeaway: "26",
    detail: "qualifying locations in the 2025 profile",
    transition:
      "The points explain the sample. A fixed sample lets us compare time.",
  },
  {
    id: "plateau",
    number: "03",
    title: "From Rise to Plateau",
    short: "Change",
    question: "Does the rise continue when the comparison is fair?",
    intro:
      "Freeze the locations. Match the dates. Account for observation coverage. The sharp rise from a low 2021 benchmark gives way to a much flatter recent picture.",
    takeaway: "−0.66%",
    detail: "matched 2026/2025 change · 10 locations · Jan 1–Dec 23",
    transition:
      "A level aggregate can still contain places moving in opposite directions.",
  },
  {
    id: "rhythms",
    number: "04",
    title: "One City, Many Rhythms",
    short: "Rhythms",
    question: "What disappears inside an average?",
    intro:
      "Melbourne Central rose about 12.7% while Lincoln–Swanston West fell about 14.8% in matched 2026/2025 comparisons. Local profiles differ too; they are measured rhythms, not definitive neighbourhood identities.",
    takeaway: "Different clocks.",
    detail: "profile, historical change and observed spread",
    transition: "Some differences become clearest after the working day.",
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
          <section id="intro" className="hero">
            <div className="hero-topline">
              <span className="eyebrow">
                A DATA PUBLICATION / MELBOURNE, AUSTRALIA
              </span>
              <span className="eyebrow">2021—2026 / PARTIAL FINAL YEAR</span>
            </div>
            <div className="hero-layout">
              <div className="hero-copy">
                <span className="issue">FIELD NOTES ON A CITY IN MOTION</span>
                <h1>
                  Melbourne
                  <br />
                  in <em>Motion.</em>
                </h1>
                <p className="subtitle">
                  Discovering the Hidden Rhythm of a City
                </p>
                <p className="hero-intro">
                  Every hour leaves a pattern. Explore six years of measured
                  pedestrian movement—and the different clocks that make a city.
                </p>
                <a className="begin" href="#pulse">
                  Explore the story <span>↓</span>
                </a>
              </div>
              <Boundary>
                {bootstrap.data ? (
                  <ActivityClock bootstrap={bootstrap.data} hero />
                ) : (
                  <Loading error={bootstrap.error} retry={bootstrap.retry} />
                )}
              </Boundary>
            </div>
            <div className="hero-bottom">
              <p>
                <strong>4.20 million</strong> cleaned hourly observations
                <br />
                113 observed sensor IDs / selected cohorts within
              </p>
              <p>
                <strong>2021—2026</strong> pedestrian analysis
                <br />
                Through 23 December 2026
              </p>
              <p>
                <strong>2021—2025</strong> commercial inventory
                <br />
                City of Melbourne / CLUE
              </p>
              <a href="#methods">
                Measured movements.
                <br />
                Never a census of people. ↗
              </a>
            </div>
          </section>
          {chapters.slice(1).map((c) => (
            <section
              id={c.id}
              key={c.id}
              className={`chapter chapter-${c.id}`}
              aria-labelledby={`${c.id}-heading`}
            >
              <div className="chapter-lead">
                <div className="chapter-label">
                  <span>{c.number}</span>
                  <span className="eyebrow">{c.question}</span>
                </div>
                <div className="chapter-title">
                  <h2 id={`${c.id}-heading`}>{c.title}</h2>
                  <p>{c.intro}</p>
                </div>
                {c.takeaway && (
                  <aside className="takeaway">
                    <strong>{c.takeaway}</strong>
                    <span>{c.detail}</span>
                    {c.id === "plateau" && (
                      <small>
                        Conditional 95% interval: −3.19% to +2.34%. Consistent
                        with stability; not proof of zero change.
                      </small>
                    )}
                  </aside>
                )}
              </div>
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
