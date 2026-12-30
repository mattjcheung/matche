import type { Metadata } from "next";
import Link from "next/link";
import { Avatar, Card, Display, Muted, SiteHeader } from "@/components";
import {
  getCurrentUserVM,
  getNextTripSummary,
  getPostingOptions,
  listFeed,
  listFriendsRightNow,
} from "@/lib/data/queries/home";
import { Feed } from "./_home/Feed";
import styles from "./_home/home.module.css";
import { loadDb, viewer } from "@/lib/data/db";
import { needsFor } from "@/lib/data/queries/needs";

export const metadata: Metadata = { title: "Feed" };

export default async function FeedPage() {
  await loadDb(needsFor("home"));
  const next = getNextTripSummary();
  const friends = listFriendsRightNow();

  return (
    <div className={styles.page}>
      <SiteHeader viewer={viewer()} notifications={3} />

      <div className={styles.layout}>
        <Feed
          me={getCurrentUserVM()}
          posts={listFeed()}
          posting={getPostingOptions()}
          nextTrip={
            next && (
              <Link href={`/trips/${next.slug}`} className={styles.nextMini}>
                <span className={styles.nextMiniLabel}>Next trip{next.daysAway !== null ? ` · ${next.daysAway} days` : ""}</span>
                <strong>{next.name}</strong>
                <span className={styles.nextMiniRoute}>{next.route}</span>
              </Link>
            )
          }
        />

        {/* ---------------------------------------------------------- Right rail */}
        <aside className={styles.right} aria-label="Around you">
          <div className={styles.sticky}>
            <Card padding="lg" gap={14}>
              <div className={styles.railHead}>
                <Display as="h2" size="sm">
                  Friends right now
                </Display>
                <Link href="/friends" className={styles.railLink}>
                  Map
                </Link>
              </div>
              {friends.length === 0 && <Muted size={14}>No news from your friends yet.</Muted>}
              {friends.map((f) => (
                <div key={f.id} className={styles.friendRow}>
                  <Avatar initials={f.person.initials} tone={f.person.tone} size={36} />
                  <div className={styles.minw0}>
                    <p className={styles.friendLine}>
                      <Link href={`/friends/${f.person.id}`} className={styles.friendName}>
                        {f.person.name}
                      </Link>{" "}
                      {f.action}
                    </p>
                    <Muted size={13} className={styles.friendMeta}>
                      {f.meta}
                    </Muted>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </aside>
      </div>
    </div>
  );
}
