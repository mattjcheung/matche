"use client";

import { useState, useTransition } from "react";
import { Button, Card, Display, Muted, RemoveButton } from "@/components";
import { removeSettlement, settleUp } from "@/lib/actions";
import type { PairwiseDebt, SettlementVM } from "@/lib/data/queries/costs";
import type { CurrencyCode } from "@/lib/data/types";
import styles from "./page.module.css";

/** Person-to-person balances. Marking one as paid saves it for everyone on the trip. */
export function SettleUp({ tripId, currency, debts, settlements }: { tripId: string; currency: CurrencyCode; debts: PairwiseDebt[]; settlements: SettlementVM[] }) {
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  function settle(d: PairwiseDebt) {
    setError(null);
    startSave(async () => {
      const res = await settleUp({ tripId, personId: d.personId, theyPaidMe: d.amount_cents > 0, amountCents: Math.abs(d.amount_cents), currency });
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <Card as="section" aria-labelledby="bal-h" padding="lg" gap={14}>
      <Display as="h2" size="sm" id="bal-h">
        Settle up
      </Display>
      {debts.map((d) => {
        const owedToMe = d.amount_cents > 0;
        return (
          <div key={d.personId} className={`${styles.debt} ${owedToMe ? styles.debtIn : styles.debtOut}`}>
            <p className={styles.debtText}>
              {owedToMe ? (
                <>
                  <strong>{d.name}</strong> owes you <strong>{d.label}</strong>
                </>
              ) : (
                <>
                  You owe <strong>{d.name}</strong> <strong>{d.label}</strong>
                </>
              )}
            </p>
            <Button variant={owedToMe ? "primary" : "accent"} className={`${styles.debtButton} ${styles.alignStart}`} disabled={saving} aria-busy={saving} onClick={() => settle(d)}>
              {owedToMe ? "Mark as received" : "Mark as paid"}
            </Button>
          </div>
        );
      })}
      {debts.length === 0 && <p className={styles.debtText}>You’re all square with everyone.</p>}
      {error && (
        <p role="alert" className={styles.neg}>
          {error}
        </p>
      )}
      {settlements.map((s) => (
        <div key={s.id} className={styles.settled}>
          <span>{s.text}</span>
          {s.mine && <RemoveButton what={s.text} onRemove={() => removeSettlement(s.id)} />}
        </div>
      ))}
      <Muted size={13}>Matche only keeps the record. Pay each other however you like.</Muted>
    </Card>
  );
}
