import type { CSSProperties } from "react";
import { LogoMark } from "@/components";
import site from "../site.module.css";
import styles from "./WhyMatche.module.css";

/** One letter each, repeating; all readable at heading size on the paper ground. */
const COLOURS = [
  "var(--color-primary)",
  "var(--color-accent)",
  "var(--media-navy)",
  "var(--color-accent-bright)",
  "var(--media-plum)",
];

/** Letters bob one after another; `from` continues the wave across words. */
function FloatingWord({ text, from }: { text: string; from: number }) {
  return Array.from(text, (letter, i) => (
    <span
      key={i}
      className={styles.float}
      style={{ "--i": from + i, color: COLOURS[(from + i) % COLOURS.length] } as CSSProperties}
    >
      {letter}
    </span>
  ));
}

export function WhyMatche() {
  return (
    <section aria-labelledby="why-h" className={styles.why}>
      <h2 id="why-h" aria-label="Why Matche?" className={`${site.title} ${styles.title}`}>
        <span aria-hidden="true" className={styles.word}>
          <FloatingWord text="Why" from={0} />
        </span>
        <span aria-hidden="true" className={styles.word}>
          <FloatingWord text="Matche?" from={3} />
          <span className={`${styles.float} ${styles.logo}`} style={{ "--i": 10 } as CSSProperties}>
            <LogoMark />
          </span>
        </span>
      </h2>
      <div className={styles.copy}>
        <p>
          Matche (pronounced match-e) does what the name says: it matches you with the travel experiences of others, to
          suit the kind of trip you’re after.
        </p>
        <p>
          We were inspired by trips led by locals, because there’s something about taking advice from people who have
          actually been there. So forget AI-generated plans and itineraries from people you don’t know. Try asking your
          friends. And if not them, then someone they know. Chances are, they have exactly what you’re after.
        </p>
        <p>
          Matche makes trip planning more accessible and a little more human, and handles the logistics along the way.
        </p>
      </div>
    </section>
  );
}
