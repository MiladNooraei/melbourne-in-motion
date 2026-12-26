import { useLayoutEffect, useRef, type ReactNode } from "react";
export default function CommercialFrame({
  id,
  title,
  controls,
  insight,
  caption,
  tools,
  children,
}: {
  id: string;
  title: string;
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
    const chapter = document.getElementById("commercial"),
      opening = chapter?.querySelector(".chapter-lead");
    const update = () => {
      if (!ref.current) return;
      const summaries = Array.from(
        footer.current?.querySelectorAll(":scope > details > summary") ?? [],
      );
      ref.current.style.setProperty(
        "--figure-footer",
        `${Math.ceil(cap.current?.getBoundingClientRect().height ?? 0) + Math.max(32, ...summaries.map((s) => s.getBoundingClientRect().height)) + 24}px`,
      );
      if (chapter)
        ref.current.style.setProperty(
          "--commercial-opening-space",
          `${Math.ceil(ref.current.getBoundingClientRect().top - chapter.getBoundingClientRect().top)}px`,
        );
    };
    const o = new ResizeObserver(update);
    if (cap.current) o.observe(cap.current);
    if (opening) o.observe(opening);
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
      id={id}
      className="figure commercial-figure"
      aria-labelledby={`${id}-title`}
    >
      <div className="figure-stage">
        <div className="figure-heading commercial-heading">
          <span className="eyebrow">{id} / EXPLORE THE EVIDENCE</span>
          <h3 id={`${id}-title`}>{title}</h3>
        </div>
        <aside className="figure-rail">
          <div className="figure-controls">{controls}</div>
          <div className="figure-readout">{insight}</div>
        </aside>
        <div className="figure-visual">{children}</div>
      </div>
      <figcaption ref={cap}>{caption}</figcaption>
      <div className="figure-tools" ref={footer}>
        {tools}
      </div>
    </figure>
  );
}
