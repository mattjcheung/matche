import type { Metadata } from "next";
import { Show } from "@clerk/nextjs";
import { ContinentScene } from "./_scene/ContinentScene";
import { FeatureDeck } from "./_home/FeatureDeck";
import { PhotoRing } from "./_home/PhotoRing";
import { ClosingCta, StartLink } from "./StartLink";
import site from "./site.module.css";
import styles from "./_home/home.module.css";

export const metadata: Metadata = {
  title: { absolute: "Matche – The travel website that gets you there" },
};

export default function LandingPage() {
  return (
    <>
      <section aria-labelledby="hero-h" className={`${site.hero} ${site.heroFull}`}>
        <ContinentScene name="home" />
        <p className={site.kicker}>Your all-in-one travel hub</p>
        <h1 id="hero-h" className={site.heroTitle}>
          The travel website that gets you there
        </h1>
        <p className={site.heroLede}>Every booking, every idea, every friend who’s been there. One place.</p>
        {/* Signed-in visitors already have "Open Matche" in the header. */}
        <Show when="signed-out">
          <div className={styles.heroAction}>
            <StartLink />
          </div>
        </Show>
      </section>

      <section aria-labelledby="photos-h" className={styles.photos}>
        <h2 id="photos-h" className={`${site.title} ${styles.photosTitle}`}>
          Been there, loved that
        </h2>
        <PhotoRing />
      </section>

      <FeatureDeck />
      <ClosingCta />
    </>
  );
}
