"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button, ChipToggle, Dialog } from "@/components";
import form from "@/components/Form.module.css";
import { addExpense } from "@/lib/actions";
import type { TripPersonVM } from "@/lib/data/queries/trips";
import { CURRENCIES, EXPENSE_CATEGORIES, type CurrencyCode, type ExpenseCategory } from "@/lib/data/types";

interface Props {
  tripId: string;
  people: TripPersonVM[];
  currency: CurrencyCode;
  /** A trip's expenses share one currency, so it's fixed after the first. */
  currencyLocked: boolean;
}

export function AddExpense(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        + Add expense
      </Button>
      {open && (
        <Dialog title="Add an expense" onClose={() => setOpen(false)}>
          <ExpenseForm {...props} onDone={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}

function localToday(): string {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

function ExpenseForm({ tripId, people, currency: tripCurrency, currencyLocked, onDone }: Props & { onDone: () => void }) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode>(tripCurrency);
  const [category, setCategory] = useState<ExpenseCategory>("Food");
  const [date, setDate] = useState(localToday);
  const [paidBy, setPaidBy] = useState(people.find((p) => p.isMe)?.id ?? people[0]?.id ?? "");
  const [splitWith, setSplitWith] = useState(people.map((p) => p.id));
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startSave(async () => {
      const res = await addExpense({ tripId, description, amount, currency, category, date, paidBy, splitWith });
      if (!res.ok) return setError(res.error);
      onDone();
    });
  }

  return (
    <form onSubmit={save} className={form.form}>
      <label className={form.field}>
        What was it for?
        <input className={form.input} value={description} onChange={(e) => setDescription(e.target.value)} required maxLength={200} placeholder="e.g. Dinner at the market" />
      </label>
      <div className={form.columns}>
        <label className={form.field}>
          Total amount
          <input className={form.input} value={amount} onChange={(e) => setAmount(e.target.value)} required inputMode="decimal" placeholder="0.00" />
        </label>
        <label className={form.field}>
          Currency
          <select className={form.input} value={currency} disabled={currencyLocked} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <span className={form.hint}>{currencyLocked ? "Set by this trip’s first expense." : "Used for every expense on this trip."}</span>
        </label>
      </div>
      <div className={form.columns}>
        <label className={form.field}>
          Category
          <select className={form.input} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label className={form.field}>
          Date
          <input type="date" className={form.input} value={date} onChange={(e) => setDate(e.target.value)} required />
        </label>
      </div>
      {people.length > 1 && (
        <>
          <label className={form.field}>
            Paid by
            <select className={form.input} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <div className={form.field} role="group" aria-label="Split equally between">
            Split equally between
            <div className={form.chips}>
              {people.map((p) => (
                <ChipToggle
                  key={p.id}
                  variant="primary"
                  selected={splitWith.includes(p.id)}
                  onClick={() => setSplitWith((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}
                >
                  {p.name}
                </ChipToggle>
              ))}
            </div>
          </div>
        </>
      )}
      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block disabled={saving} aria-busy={saving}>
        {saving ? "Saving…" : "Add expense"}
      </Button>
    </form>
  );
}
