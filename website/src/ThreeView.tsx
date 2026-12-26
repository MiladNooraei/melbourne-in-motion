import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Three } from "./ui";
import type { Bin } from "./mesh";
const Plot = lazy(() => import("./Plot3D"));
export default function ThreeView({
  id,
  bins,
  geographic,
  zMax,
  children,
}: {
  id: string;
  bins: Bin[];
  geographic?: boolean;
  zMax?: number;
  children: ReactNode;
}) {
  const { active, set } = useContext(Three);
  const ref = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (active !== id) return;
    const observer = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) set("");
    });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [active, id, set]);
  return (
    <div ref={ref} className="three-view">
      <div className="controls view-mode">
        <button aria-pressed={active !== id} onClick={() => set("")}>
          2D view
        </button>
        <button
          aria-pressed={active === id}
          onClick={() => {
            setFailed(false);
            set(id);
          }}
        >
          Explore in 3D ↗
        </button>
      </div>
      {failed && (
        <p role="status">
          3D is unavailable on this device. The equivalent 2D view and numerical
          table remain available.
        </p>
      )}
      {active === id ? (
        <Suspense
          fallback={<p role="status">Loading the optional 3D engine…</p>}
        >
          <Plot
            bins={bins}
            geographic={geographic}
            zMax={zMax}
            onFailure={() => {
              setFailed(true);
              set("");
            }}
          />
        </Suspense>
      ) : (
        <div className="three-view-main">{children}</div>
      )}
    </div>
  );
}
