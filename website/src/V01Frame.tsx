import { useLayoutEffect, useRef, type ReactNode } from "react";
/** V01-specific frame: the chapter opening and chart share a viewport budget. */
export default function V01Frame({
  title,
  controls,
  readout,
  caption,
  tools,
  children,
}: {
  title: string;
  controls: ReactNode;
  readout: ReactNode;
  caption: string;
  tools: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null),
    captionRef = useRef<HTMLElement>(null),
    toolsRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const chapter = document.getElementById("pulse"),
      opening = chapter?.querySelector(":scope > .chapter-lead");
    const update = () => {
      if (!ref.current) return;
      const offset = chapter
        ? ref.current.getBoundingClientRect().top -
          chapter.getBoundingClientRect().top
        : 0;
      const summary = Math.max(
        32,
        ...Array.from(
          toolsRef.current?.querySelectorAll(":scope > details > summary") ??
            [],
        ).map((s) => s.getBoundingClientRect().height),
      );
      ref.current.style.setProperty(
        "--v01-opening-space",
        `${Math.ceil(offset)}px`,
      );
      ref.current.style.setProperty(
        "--figure-footer",
        `${Math.ceil(captionRef.current?.getBoundingClientRect().height ?? 0) + summary + 20}px`,
      );
    };
    const observer = new ResizeObserver(update);
    if (opening) observer.observe(opening);
    if (captionRef.current) observer.observe(captionRef.current);
    toolsRef.current
      ?.querySelectorAll(":scope > details > summary")
      .forEach((el) => observer.observe(el));
    update();
    addEventListener("resize", update);
    return () => {
      observer.disconnect();
      removeEventListener("resize", update);
    };
  }, []);
  return (
    <figure
      ref={ref}
      id="V01"
      className="figure v01-final"
      aria-labelledby="V01-title"
    >
      <div className="figure-stage">
        <div className="figure-heading">
          <span className="eyebrow">V01 / EXPLORE</span>
          <h3 id="V01-title">{title}</h3>
        </div>
        <div className="figure-controls">{controls}</div>
        <div className="figure-readout">{readout}</div>
        <div className="figure-visual">{children}</div>
      </div>
      <figcaption ref={captionRef}>{caption}</figcaption>
      <div ref={toolsRef} className="figure-tools">
        {tools}
      </div>
    </figure>
  );
}
