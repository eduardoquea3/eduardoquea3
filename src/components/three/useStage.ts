import { useEffect, useRef, useState } from "react";
import { createStage, type Stage } from "../../three/stage";

export type StageStatus = "loading" | "ready" | "failed";

const KEEP_ALIVE_MARGIN = "800px";

/** Keeps a Three.js stage alive on the returned ref while it is near the viewport. */
export function useStage(setup: (stage: Stage) => void) {
  const hostRef = useRef<HTMLDivElement>(null);
  const setupRef = useRef(setup);
  const [status, setStatus] = useState<StageStatus>("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let stage: Stage | null = null;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          stage?.dispose();
          stage = null;
          return;
        }
        if (stage) return;
        try {
          stage = createStage(host);
        } catch {
          observer.disconnect();
          setStatus("failed");
          return;
        }
        setupRef.current(stage);
        setStatus("ready");
      },
      { rootMargin: KEEP_ALIVE_MARGIN },
    );
    observer.observe(host);

    return () => {
      observer.disconnect();
      stage?.dispose();
    };
  }, []);

  return { hostRef, status };
}
