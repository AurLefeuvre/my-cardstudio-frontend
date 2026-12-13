import { useEffect, useState } from "react";

/** Animates a 0-100 percent that loops over `targetMs` while `active` is true. */
export function useLoaderPercent(active: boolean, targetMs: number): number {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (!active) {
      setPct(0);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const elapsed = (performance.now() - start) % targetMs;
      setPct(Math.round(Math.min(100, (elapsed / targetMs) * 100)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, targetMs]);

  return pct;
}
