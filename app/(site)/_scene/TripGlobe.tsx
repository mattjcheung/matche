"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import styles from "./TripGlobe.module.css";

/**
 * A spinning globe that stops to pin a place or join up a multi-stop trip.
 * Purely decorative: without WebGL its space simply stays empty.
 */
export function TripGlobe() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    import("./globe")
      .then(({ startGlobe }) => {
        if (cancelled) return;
        stop = startGlobe(canvas, calm);
        setReady(true);
      })
      .catch((error: unknown) => console.warn("Matche: the globe could not start.", error));

    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return (
    <div aria-hidden="true" className={cx(styles.globe, ready && styles.ready)}>
      <canvas ref={ref} className={styles.canvas} />
    </div>
  );
}
