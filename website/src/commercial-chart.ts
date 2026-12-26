import { useEffect, useRef, useState } from "react";
export function useCommercialSize() {
  const ref = useRef<HTMLDivElement>(null),
    [size, setSize] = useState({ w: 760, h: 360 });
  useEffect(() => {
    const o = new ResizeObserver((es) => {
      const r = es[0].contentRect;
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    });
    if (ref.current) o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return { ref, ...size };
}
