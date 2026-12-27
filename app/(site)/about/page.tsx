import type { Metadata } from "next";
import { ContinentScene } from "../_scene/ContinentScene";
import site from "../site.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "The story behind Matche.",
};

/** Placeholder until the real content is written; add sections below the hero. */
export default function AboutPage() {
  return (
    <section aria-labelledby="about-h" className={`${site.hero} ${site.heroFull}`}>
      <ContinentScene name="about" />
      <h1 id="about-h" className={site.heroTitle}>
        About Matche
      </h1>
      <p className={site.heroLede}>We’re still writing our story. Check back soon.</p>
    </section>
  );
}
