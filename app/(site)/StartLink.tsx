import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { TripGlobe } from "./_scene/TripGlobe";
import styles from "./site.module.css";

/** The main "Get started" button; becomes "Open Matche" for signed-in visitors. */
export function StartLink() {
  return (
    <>
      <Show when="signed-out">
        <StartButton href="/sign-up" label="Get started" />
      </Show>
      <Show when="signed-in">
        <StartButton href="/home" label="Open Matche" />
      </Show>
    </>
  );
}

function StartButton({ href, label }: { href: "/sign-up" | "/home"; label: string }) {
  return (
    <Link href={href} className={styles.start}>
      {label}
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </Link>
  );
}

/** Closing section shared by the landing and how-it-works pages. */
export function ClosingCta() {
  return (
    <section aria-labelledby="cta-h" className={styles.cta}>
      <div className={styles.ctaText}>
        <h2 id="cta-h" className={styles.title}>
          Give it a go!
        </h2>
        <p>Add your friends and let Matche do the rest.</p>
        <StartLink />
      </div>
      <TripGlobe />
    </section>
  );
}
