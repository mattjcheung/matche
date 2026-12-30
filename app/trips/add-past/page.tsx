import type { Metadata } from "next";
import Link from "next/link";
import { Display, Icon, Muted, PageShell } from "@/components";
import { loadDb, viewer } from "@/lib/data/db";
import { needsFor } from "@/lib/data/queries/needs";
import { getNewTripOptions } from "@/lib/data/queries/new-trip";
import { PastTripForm } from "./PastTripForm";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Add a past trip" };

export default async function AddPastTripPage() {
  await loadDb(needsFor("new-trip"));
  const { friends, styles: tripStyles } = getNewTripOptions();

  return (
    <PageShell viewer={viewer()} gap="lg" top="lg">
      <div className={styles.intro}>
        <Link href="/trips#past" className={styles.back}>
          <Icon name="chevron-left" size={16} strokeWidth={2} /> All trips
        </Link>
        <Display as="h1" size="page">
          Add a past trip
        </Display>
        <Muted size={15}>Log somewhere you’ve already been. It counts towards your trips, countries and nights away.</Muted>
      </div>
      <PastTripForm friends={friends} tripStyles={tripStyles} />
    </PageShell>
  );
}
