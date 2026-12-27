"use client";

import { useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import type { SceneName } from "./layouts";
import styles from "./ContinentScene.module.css";

/**
 * Floating 3D continents behind a hero. Place it as the first child of a
 * positioned section. Purely decorative: if WebGL isn't available the section
 * simply shows without it. `subtle` fades it back behind working pages. Mark any
 * card on top with `data-scene-cover` so continents can't be grabbed through it. Three.js is only downloaded once this mounts.
 */
export function ContinentScene({ name, subtle }: { name: SceneName; subtle?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    if (!canvas || !host) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    import("./engine")
      .then(({ startScene }) => {
        if (cancelled) return;
        stop = startScene(canvas, host, name, motion.matches);
        setReady(true);
      })
      .catch((error: unknown) => console.warn("Matche: the 3D scene could not start.", error));

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [name]);

  return <canvas ref={ref} aria-hidden="true" className={cx(styles.canvas, ready && styles.ready, subtle && styles.subtle)} />;
}
