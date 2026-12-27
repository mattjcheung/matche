import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { cx } from "@/lib/cx";
import styles from "./site.module.css";

/** The main "Get started" button; becomes "Open Matche" for signed-in visitors. */
export function StartLink({ onColor }: { onColor?: boolean }) {
  return (
    <>
      <Show when="signed-out">
        <StartButton href="/sign-up" label="Get started" onColor={onColor} />
      </Show>
      <Show when="signed-in">
        <StartButton href="/home" label="Open Matche" onColor={onColor} />
      </Show>
    </>
  );
}

function StartButton({ href, label, onColor }: { href: "/sign-up" | "/home"; label: string; onColor?: boolean }) {
  return (
    <Link href={href} className={cx(styles.start, onColor && styles.startOnColor)}>
      {label}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}

/** Closing banner shared by the landing and how-it-works pages. */
export function ClosingCta() {
  return (
    <section aria-labelledby="cta-h" className={styles.cta}>
      <h2 id="cta-h" className={styles.title}>
        Where to next?
      </h2>
      <p>Pick a place, a rough time and who’s coming. Matche does the gathering.</p>
      <StartLink onColor />
    </section>
  );
}
