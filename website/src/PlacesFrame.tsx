import { useLayoutEffect, useRef, type ReactNode } from "react";
export default function PlacesFrame({
  controls,
  insight,
  caption,
  tools,
  children,
}: {
  controls: ReactNode;
  insight: ReactNode;
  caption: string;
  tools: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null),
    cap = useRef<HTMLElement>(null),
    footer = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const chapter = document.getElementById("city"),
      opening = chapter?.querySelector(".chapter-lead");
    const update = () => {
      if (!ref.current) return;
      const offset = chapter
        ? ref.current.getBoundingClientRect().top -
          chapter.getBoundingClientRect().top
        : 0;
      const summaries = Array.from(
        footer.current?.querySelectorAll(":scope > details > summary") ?? [],
      );
      ref.current.style.setProperty(
        "--places-opening-space",
        `${Math.ceil(offset)}px`,
      );
      ref.current.style.setProperty(
        "--figure-footer",
        `${Math.ceil(cap.current?.getBoundingClientRect().height ?? 0) + Math.max(32, ...summaries.map((s) => s.getBoundingClientRect().height)) + 24}px`,
      );
    };
    const o = new ResizeObserver(update);
    if (opening) o.observe(opening);
    if (cap.current) o.observe(cap.current);
    footer.current
      ?.querySelectorAll(":scope > details > summary")
      .forEach((e) => o.observe(e));
    update();
    addEventListener("resize", update);
    return () => {
      o.disconnect();
      removeEventListener("resize", update);
    };
  }, []);
  return (
    <figure
      ref={ref}
      id="V03"
      className="figure places-figure"
      aria-labelledby="V03-title"
    >
      <div className="figure-stage">
        <div className="figure-heading places-heading">
          <span className="eyebrow">V03 / EXPLORE THE EVIDENCE</span>
          <h3 id="V03-title">Where Melbourne Moves</h3>
          <p>
            Different streets lead at different hours. Switch between weekdays
            and weekends to explore where recorded movement concentrates.
          </p>
        </div>
        <aside className="figure-rail places-rail">
          <div className="figure-controls">{controls}</div>
          <div className="figure-readout">{insight}</div>
        </aside>
        <div className="figure-visual">{children}</div>
      </div>
      <figcaption ref={cap}>{caption}</figcaption>
      <div ref={footer} className="figure-tools">
        {tools}
      </div>
    </figure>
  );
}
