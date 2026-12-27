import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { Avatar, Button, Card, Display, Eyebrow, Icon, MediaPlaceholder, MobileShell, Muted, Tag } from "@/components";
import { getJournalDay, listDayEntries, listTripCompanions } from "@/lib/data/queries/ontrip";
import { getActiveTrip } from "@/lib/data/queries/trips";
import { cx } from "@/lib/cx";
import { EntryComposer } from "./EntryComposer";
import styles from "./page.module.css";
import { todayIn } from "@/lib/data/clock";
import { loadDb } from "@/lib/data/db";
import { needsFor } from "@/lib/data/queries/needs";

export const metadata: Metadata = { title: "Trip journal" };

export default async function JournalPage({ searchParams }: PageProps<"/journal">) {
  const { day: requested } = await searchParams;
  // Vercel sets this from the visitor's location; it's absent in local dev.
  const today = todayIn((await headers()).get("x-vercel-ip-timezone"));
  await loadDb(needsFor("ontrip", "trips"));
  const trip = getActiveTrip();
  const day = getJournalDay(trip.id, today, typeof requested === "string" ? requested : undefined);
  const entries = listDayEntries(trip.id, day.iso);
  const companions = listTripCompanions(trip.id);

  const header = (
    <>
      <div className={styles.titleRow}>
        <div>
          <Eyebrow className={styles.eyebrow}>{day.label}</Eyebrow>
          <Display as="h1" size="md" className={styles.title}>
            {day.title}
          </Display>
        </div>
        <Link href="/calendar" aria-label="Open calendar" className={styles.calendarLink}>
          <Icon name="calendar" />
        </Link>
      </div>
      <ol className={styles.days} aria-label="Trip days">
        {day.days.map((d) => {
          const content = (
            <>
              <span className={styles.dayWd}>{d.weekday}</span>
              <span className={styles.dayN}>{d.n}</span>
              <span className={cx(styles.dayDot, d.hasEntry && styles.dayDotOn)} aria-hidden="true" />
              {d.hasEntry && <span className="visually-hidden">, has journal entries</span>}
            </>
          );
          const className = cx(styles.day, styles[`day_${d.state}`]);
          return (
            <li key={d.iso} className={styles.dayItem}>
              {d.state === "future" ? (
                <span className={className}>{content}</span>
              ) : (
                <Link href={`/journal?day=${d.iso}`} scroll={false} className={className} aria-current={d.state === "selected" ? "date" : undefined}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );

  return (
    <MobileShell header={header}>
      <EntryComposer key={day.iso} companions={companions} tripId={trip.id} date={day.iso} place={day.place} />

      <h2 className={styles.groupHeading}>{day.isToday ? "Today’s entries" : `Entries from ${day.title}`}</h2>
      {entries.length === 0 && <Muted size={14}>Nothing here yet. Write the first one above.</Muted>}
      {entries.map((e) => (
        <Card as="article" key={e.id} padding="sm" radius="lg" gap={10}>
          <div className={styles.entryHead}>
            <Avatar initials={e.author.initials} tone={e.author.tone} fg={e.author.fg} size={34} />
            <div>
              <p className={styles.entryName}>{e.author.name}</p>
              <Muted size={12}>{e.time}</Muted>
            </div>
            {e.isPrivate && <Tag className={styles.privateTag}>Private</Tag>}
          </div>
          {e.photoTone && <MediaPlaceholder tone={e.photoTone} height={120} radius={12} />}
          <p className={styles.entryBody}>{e.body}</p>
          <div className={styles.entryActions}>
            <Button variant="pill" size="sm" className={styles.smallPill}>
              ♥ {e.likes}
            </Button>
            <Button variant="pill" size="sm" className={styles.smallPill}>
              Reply · {e.replies}
            </Button>
          </div>
        </Card>
      ))}
    </MobileShell>
  );
}
