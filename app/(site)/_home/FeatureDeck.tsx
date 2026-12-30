"use client";

import { useEffect, useRef } from "react";
import { cx } from "@/lib/cx";
import site from "../site.module.css";
import { FEATURES } from "./features";
import { FeatureArt } from "./FeatureArt";
import styles from "./FeatureDeck.module.css";

/**
 * The core features as a deck of slides. Sticky positioning does the stacking,
 * so it works without JavaScript; the script adds depth by tipping covered
 * slides back and turning each illustration towards the cursor.
 */
export function FeatureDeck() {
  const deck = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = deck.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const slides = Array.from(el.children) as HTMLElement[];
    let frame = 0;

    function update() {
      frame = 0;
      // Read everything first, then write, to avoid layout thrash.
      const tops = slides.map((s) => s.getBoundingClientRect().top);
      const height = slides[0].offsetHeight;
      const stacks = getComputedStyle(slides[0]).position === "sticky";
      slides.forEach((s, i) => {
        const next = tops[i + 1];
        const covered = stacks && next !== undefined ? Math.min(1, Math.max(0, 1 - (next - tops[i]) / height)) : 0;
        const arriving = Math.min(1, Math.max(0, tops[i] / window.innerHeight));
        s.style.setProperty("--covered", covered.toFixed(3));
        s.style.setProperty("--arriving", arriving.toFixed(3));
      });
    }
    const queue = () => {
      frame ||= requestAnimationFrame(update);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--mx", (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty("--my", (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };

    update();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    el.addEventListener("pointermove", onPointer);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      el.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section aria-labelledby="features-h" className={cx(site.section, styles.section)}>
      <div className={site.sectionHead}>
        <h2 id="features-h" className={site.title}>
          One trip, start to finish
        </h2>
        <p>From the first “should we?” to the last photo, Matche keeps your trip and your people together.</p>
      </div>
      <ol ref={deck} className={styles.deck}>
        {FEATURES.map((f, i) => (
          <li key={f.id} className={styles.slot}>
            <article className={cx(styles.slide, styles[f.id])}>
              <div className={styles.text}>
                <p className={styles.label}>
                  {i + 1} / {FEATURES.length}
                  <span>{f.label}</span>
                </p>
                <h3 className={styles.title}>{f.title}</h3>
                <p className={styles.body}>{f.body}</p>
              </div>
              <div className={styles.stage} aria-hidden="true">
                <div className={styles.model}>
                  <FeatureArt id={f.id} />
                </div>
              </div>
            </article>
          </li>
        ))}
      </ol>
    </section>
  );
}
