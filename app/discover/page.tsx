import type { Metadata } from "next";
import { PageShell, SectionHeader } from "@/components";
import { loadDb, viewer } from "@/lib/data/db";
import { listFeaturedRecaps } from "@/lib/data/queries/discover";
import { needsFor } from "@/lib/data/queries/needs";
import { getVolunteering } from "@/lib/data/queries/volunteering";
import { RecapCard } from "./RecapCard";
import { Volunteering } from "./Volunteering";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Discover" };

export default async function DiscoverPage() {
  await loadDb(needsFor("discover", "volunteering"));
  const recaps = listFeaturedRecaps();
  const volunteering = getVolunteering();

  return (
    <PageShell viewer={viewer()} notifications={3} gap="lg">
      <h1 className="visually-hidden">Discover</h1>
      <section aria-labelledby="recaps-h" className={styles.section}>
        <SectionHeader id="recaps-h" title="Trending recaps" description="Short films travellers made from their trips." />
        {recaps.length > 0 ? (
          <div className={styles.grid}>
            {recaps.map((r) => (
              <RecapCard key={r.id} recap={r} />
            ))}
          </div>
        ) : (
          <p className={styles.empty}>No recaps yet.</p>
        )}
      </section>
      <Volunteering data={volunteering} />
    </PageShell>
  );
}
