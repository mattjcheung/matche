"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { IconButton } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { PhotoArt } from "./PhotoArt";
import { TRAVEL_PHOTOS } from "./photos";
import styles from "./PhotoRing.module.css";

const COUNT = TRAVEL_PHOTOS.length;
/** Angle between neighbouring cards, in degrees. */
const STEP = 21;

const wrap = (n: number) => ((n % COUNT) + COUNT) % COUNT;
/** Shortest signed distance from the front of the ring. */
const offset = (i: number, position: number) => wrap(i - position + COUNT / 2) - COUNT / 2;

/**
 * Photos curved around the viewer like a panorama. Drag, use the buttons or
 * arrow keys, or just scroll: the ring turns a little as it passes by.
 */
export function PhotoRing() {
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<Array<HTMLLIElement | null>>([]);
  const target = useRef(0);
  const [front, setFront] = useState(0);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let shown = target.current;
    let frame = 0;
    let drag: { x: number; from: number } | null = null;

    function draw() {
      const width = cards.current[0]?.offsetWidth ?? 300;
      const radius = (width * 1.06) / (2 * Math.tan((STEP * Math.PI) / 360));
      const box = el!.getBoundingClientRect();
      const passed = calm ? 0 : 0.5 - (box.top + box.height / 2) / window.innerHeight;
      shown = calm ? target.current : shown + (target.current - shown) * 0.12;

      cards.current.forEach((card, i) => {
        if (!card) return;
        const d = offset(i, shown + passed * 0.9);
        const angle = (d * STEP * Math.PI) / 180;
        const visible = Math.min(1, Math.max(0, (COUNT / 2 - Math.abs(d)) * 2));
        card.style.transform = `translate(-50%, -50%) translate3d(${Math.sin(angle) * radius}px, 0, ${(1 - Math.cos(angle)) * radius}px) rotateY(${-d * STEP}deg)`;
        card.style.opacity = String(visible);
      });
      frame = requestAnimationFrame(draw);
    }

    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    seen.observe(el);

    function settle() {
      if (!drag) return;
      drag = null;
      target.current = Math.round(target.current);
      setFront(wrap(target.current));
    }
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, from: target.current };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (drag) target.current = drag.from - (e.clientX - drag.x) / ((cards.current[0]?.offsetWidth ?? 300) * 0.9);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", settle);
    el.addEventListener("pointercancel", settle);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", settle);
      el.removeEventListener("pointercancel", settle);
    };
  }, []);

  function turn(by: number) {
    target.current = Math.round(target.current) + by;
    setFront(wrap(target.current));
  }

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Photos from travellers"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") turn(-1);
        if (e.key === "ArrowRight") turn(1);
      }}
    >
      <div ref={stage} className={styles.stage}>
        <ul className={styles.ring}>
          {TRAVEL_PHOTOS.map((p, i) => (
            <li
              key={p.place}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={styles.card}
            >
              {p.src ? (
                <Image src={p.src} alt={p.alt ?? p.place} fill sizes="(max-width: 640px) 60vw, 320px" draggable={false} />
              ) : (
                <PhotoArt art={p.art} />
              )}
              <span className={styles.place}>{p.place}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.controls}>
        <IconButton shape="circle" dimension={48} aria-label="Previous photo" onClick={() => turn(-1)}>
          <Icon name="chevron-left" />
        </IconButton>
        <p aria-live="polite" className={styles.current}>
          {TRAVEL_PHOTOS[front].place}
        </p>
        <IconButton shape="circle" dimension={48} aria-label="Next photo" onClick={() => turn(1)}>
          <Icon name="chevron-right" />
        </IconButton>
      </div>
    </div>
  );
}
