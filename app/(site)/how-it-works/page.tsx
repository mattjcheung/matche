import type { Metadata } from "next";
import { Icon } from "@/components";
import type { IconName } from "@/components/Icon";
import { ContinentScene } from "../_scene/ContinentScene";
import { ClosingCta } from "../StartLink";
import site from "../site.module.css";
import { PassportCheck } from "./PassportCheck";
import { Tour } from "./Tour";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "How it works",
  description: "Try Matche step by step, and see what you miss when your trip is spread across booking sites.",
};

export default function HowItWorksPage() {
  return (
    <>
      <section aria-labelledby="how-h" className={`${site.hero} ${site.heroShort}`}>
        <ContinentScene name="howItWorks" />
        <h1 id="how-h" className={site.heroTitle}>
          How Matche works
        </h1>
        <p className={site.heroLede}>One trip, from first idea to the recap. Try each step yourself.</p>
      </section>

      <section id="tour" aria-labelledby="tour-h" className={`${site.section} ${styles.tour}`}>
        <div className={site.sectionHead}>
          <h2 id="tour-h" className={site.title}>
            Take it for a spin
          </h2>
          <p>Everything below is a working sample. Nothing is saved.</p>
        </div>
        <Tour />
      </section>

      <section aria-labelledby="miss-h" className={styles.missBand}>
        <div className={site.section}>
          <div className={site.sectionHead}>
            <h2 id="miss-h" className={site.title}>
              What you miss when you book elsewhere
            </h2>
            <p>Booking sites sell you the seat and the room. The rest of the trip is left to you. Matche looks after that part.</p>
          </div>

          <PassportCheck />

          <ul className={styles.gaps}>
            {GAPS.map((g) => (
              <li key={g.title} className={styles.gap}>
                <span className={styles.gapIcon}>
                  <Icon name={g.icon} size={22} />
                </span>
                <h3>{g.title}</h3>
                <dl>
                  <div>
                    <dt>Elsewhere</dt>
                    <dd>{g.elsewhere}</dd>
                  </div>
                  <div className={styles.with}>
                    <dt>With Matche</dt>
                    <dd>{g.matche}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ClosingCta />
    </>
  );
}

const GAPS: Array<{ icon: IconName; title: string; elsewhere: string; matche: string }> = [
  {
    icon: "calendar",
    title: "All your bookings",
    elsewhere: "A confirmation email from every site, and a search through your inbox at the gate.",
    matche: "Every flight, stay and ticket in one timeline, whoever you booked with.",
  },
  {
    icon: "wallet",
    title: "What it’s really costing",
    elsewhere: "You see the price of one booking at a time.",
    matche: "A running total for the whole trip, with who paid and who owes what.",
  },
  {
    icon: "heart",
    title: "Vaccinations and health",
    elsewhere: "Usually yours to research, sometimes too late to act on.",
    matche: "What to ask a travel clinic about, with a reminder while there’s still time.",
  },
  {
    icon: "bell",
    title: "Deadlines",
    elsewhere: "Visa, passport and check-in dates live in your head.",
    matche: "Each one lands on your trip calendar, counted back from the day you leave.",
  },
  {
    icon: "film",
    title: "What’s on while you’re there",
    elsewhere: "You find out about the festival when every hotel is full.",
    matche: "Events, public holidays and busy seasons are checked against your dates.",
  },
  {
    icon: "user",
    title: "People you trust",
    elsewhere: "Reviews from strangers.",
    matche: "Friends who’ve been, friends who’ll be nearby, and what they’d do again.",
  },
];
