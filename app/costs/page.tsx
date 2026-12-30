import type { Metadata } from "next";
import { ButtonLink, Card, Display, Eyebrow, Muted, PageShell, StatTile } from "@/components";
import { getCostSummary } from "@/lib/data/queries/costs";
import { findCostsTrip, listTripPeople } from "@/lib/data/queries/trips";
import { AddExpense } from "./AddExpense";
import { ExpenseTable } from "./ExpenseTable";
import { SettleUp } from "./SettleUp";
import styles from "./page.module.css";
import { loadDb, viewer } from "@/lib/data/db";
import { needsFor } from "@/lib/data/queries/needs";
import { formatMoney } from "@/lib/format";

export const metadata: Metadata = { title: "Cost tracker" };

/** Bar colours for "Where the money went", in category order. */
const CATEGORY_COLORS = ["var(--color-primary)", "var(--color-primary-mid)", "var(--color-accent)", "var(--color-ink)", "var(--color-ink-placeholder)"];

const LEDE = "Matche never moves money. Log who paid for what, see who owes whom, then settle up however you like and mark it done.";

/** Costs with no trips yet: everything at zero, and a way to start one. */
function EmptyCosts() {
  const zero = formatMoney(0, "AUD");
  return (
    <PageShell viewer={viewer()}>
      <div>
        <Display as="h1" size="page">
          Cost tracker
        </Display>
        <Muted className={styles.lede}>{LEDE}</Muted>
      </div>

      <section aria-label="Summary" className={styles.summary}>
        <StatTile labelFirst tone="primary" size="lg" label="Owed to you" value={zero} note="All square" />
        <StatTile labelFirst tone="accent" size="lg" label="You owe" value={zero} note="All square" />
        <StatTile labelFirst size="lg" label="Group spend so far" value={zero} note="0 expenses" />
        <StatTile labelFirst size="lg" label="Your share" value={zero} note="of the group spend" />
      </section>

      <Card as="section" aria-labelledby="none-h" dashed padding="lg" gap={12}>
        <Display as="h2" size="sm" id="none-h">
          No costs yet
        </Display>
        <Muted size={14}>Expenses belong to a trip. Once you’ve started one, add what you spend and split it here.</Muted>
        <ButtonLink href="/trips/new" className={styles.alignStart}>
          Start a trip
        </ButtonLink>
      </Card>
    </PageShell>
  );
}

export default async function CostsPage({ searchParams }: PageProps<"/costs">) {
  await loadDb(needsFor("costs", "trips"));
  const trip = findCostsTrip((await searchParams).trip);
  if (!trip) return <EmptyCosts />;
  const c = getCostSummary(trip.id);

  return (
    <PageShell viewer={viewer()}>
      <div className={styles.head}>
        <div>
          <Eyebrow className={styles.eyebrow}>{trip.name}</Eyebrow>
          <Display as="h1" size="page">
            Cost tracker
          </Display>
          <Muted className={styles.lede}>{LEDE}</Muted>
        </div>
        <AddExpense tripId={trip.id} people={listTripPeople(trip.id)} currency={c.currency} currencyLocked={c.expenseCount > 0 || c.settlements.length > 0} />
      </div>

      <section aria-label="Summary" className={styles.summary}>
        <StatTile labelFirst tone="primary" size="lg" label="Owed to you" value={c.owedToYou?.total ?? formatMoney(0, c.currency)} note={c.owedToYou ? `from ${c.owedToYou.from}` : "All square"} />
        <StatTile labelFirst tone="accent" size="lg" label="You owe" value={c.youOwe?.total ?? formatMoney(0, c.currency)} note={c.youOwe ? `to ${c.youOwe.to}` : "All square"} />
        <StatTile labelFirst size="lg" label="Group spend so far" value={c.groupSpend} note={`${c.expenseCount} expense${c.expenseCount === 1 ? "" : "s"} · ${c.splitWays === 1 ? "just you" : `${c.splitWays} people`}`} />
        <StatTile labelFirst size="lg" label="Your share" value={c.yourShare} note="of the group spend" />
      </section>

      <div className={styles.split}>
        <section aria-labelledby="exp-h" className={styles.primary}>
          <ExpenseTable rows={c.expenses} />
        </section>

        <aside className={styles.secondary}>
          <SettleUp tripId={trip.id} currency={c.currency} debts={c.debts} settlements={c.settlements} />

          <Card as="section" aria-labelledby="net-h" padding="lg" gap={14}>
            <h2 id="net-h" className={styles.smallHeading}>
              Group balances
            </h2>
            {c.balances.map((b) => (
              <div key={b.id} className={styles.balance}>
                <div className={styles.balanceTop}>
                  <span>{b.name}</span>
                  <strong className={b.net_cents < 0 ? styles.neg : styles.pos}>{b.label}</strong>
                </div>
                <div className={styles.balanceBar} role="img" aria-label={`${b.name}: ${b.label}`}>
                  <div className={styles.balanceLeft}>
                    {b.net_cents < 0 && <div className={styles.barNeg} style={{ width: `${b.pct}%` }} />}
                  </div>
                  <div className={styles.balanceRight}>
                    {b.net_cents > 0 && <div className={styles.barPos} style={{ width: `${b.pct}%` }} />}
                  </div>
                </div>
              </div>
            ))}
            <Muted size={13}>Left of the line: paid less than their share. Right: paid more.</Muted>
          </Card>

          <Card as="section" aria-labelledby="cat-h" padding="lg" gap={12}>
            <h2 id="cat-h" className={styles.smallHeading}>
              Where the money went
            </h2>
            <div className={styles.stack} aria-hidden="true">
              {c.categories.map((cat, i) => (
                <div key={cat.name} style={{ width: `${cat.pct}%`, background: CATEGORY_COLORS[i] }} />
              ))}
            </div>
            {c.categories.map((cat, i) => (
              <div key={cat.name} className={styles.catRow}>
                <span className={styles.catName}>
                  <span className={styles.swatch} style={{ background: CATEGORY_COLORS[i] }} aria-hidden="true" />
                  {cat.name}
                </span>
                <strong className="tabular">{cat.total}</strong>
              </div>
            ))}
          </Card>
        </aside>
      </div>
    </PageShell>
  );
}
