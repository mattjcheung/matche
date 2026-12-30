import { formatDayMonth, formatMoney } from "@/lib/format";
import { EXPENSE_CATEGORIES, type CurrencyCode, type ExpenseCategory } from "../types";
import { getTripMembers } from "./trips";
import { db, me, getUser } from "../db";

/**
 * Cost-tracker maths. Everything is derived from `expenses` + `expense_splits`
 * so it stays correct when rows come from the database.
 */

export interface ExpenseRowVM {
  id: string;
  description: string;
  category: ExpenseCategory;
  date: string;
  payer: { id: string; name: string; initials: string; tone: string };
  splitLabel: string;
  total: string;
  yourShare: string;
  paidByMe: boolean;
  involvesMe: boolean;
}

export interface PairwiseDebt {
  /** The other person. */
  personId: string;
  name: string;
  /** >0: they owe you. <0: you owe them. */
  amount_cents: number;
  label: string;
}

export interface SettlementVM {
  id: string;
  /** "Sophie paid you A$40 · 3 Jan". */
  text: string;
  /** You paid or received it, so you can undo it. */
  mine: boolean;
}

export interface CostSummaryVM {
  currency: CurrencyCode;
  expenses: ExpenseRowVM[];
  owedToYou: { total: string; from: string } | null;
  youOwe: { total: string; to: string } | null;
  groupSpend: string;
  expenseCount: number;
  splitWays: number;
  yourShare: string;
  debts: PairwiseDebt[];
  settlements: SettlementVM[];
  balances: Array<{ id: string; name: string; label: string; net_cents: number; pct: number }>;
  categories: Array<{ name: ExpenseCategory; total: string; pct: number }>;
}


export function getCostSummary(tripId: string, viewer: string = me()): CostSummaryVM {
  const rows = db().expenses.filter((e) => e.trip_id === tripId).sort((a, b) => (a.spent_on < b.spent_on ? -1 : 1));
  const settled = db().settlements.filter((s) => s.trip_id === tripId).sort((a, b) => (a.settled_at < b.settled_at ? 1 : -1));
  const currency = rows[0]?.currency ?? settled[0]?.currency ?? "AUD";
  const members = getTripMembers(tripId);
  const splitsFor = (id: string) => db().expenseSplits.filter((s) => s.expense_id === id);
  const fmt = (c: number, signed = false) => formatMoney(c, currency, { signed });

  // Net position per person: paid − share.
  const net: Record<string, number> = Object.fromEntries(members.map((m) => [m.id, 0]));
  // Pairwise: owes[a][b] = amount a owes b (before netting).
  const owes: Record<string, Record<string, number>> = {};
  const addOwe = (a: string, b: string, c: number) => {
    owes[a] ??= {};
    owes[a][b] = (owes[a][b] ?? 0) + c;
  };

  for (const e of rows) {
    net[e.paid_by] = (net[e.paid_by] ?? 0) + e.amount_cents;
    for (const s of splitsFor(e.id)) {
      net[s.user_id] = (net[s.user_id] ?? 0) - s.amount_cents;
      if (s.user_id !== e.paid_by) addOwe(s.user_id, e.paid_by, s.amount_cents);
    }
  }

  // Paying someone back cancels that much of what you owed them.
  for (const s of settled) {
    net[s.from_user_id] = (net[s.from_user_id] ?? 0) + s.amount_cents;
    net[s.to_user_id] = (net[s.to_user_id] ?? 0) - s.amount_cents;
    addOwe(s.to_user_id, s.from_user_id, s.amount_cents);
  }
  const nameOf = (id: string, me: string) => (id === viewer ? me : getUser(id).short_name);

  const debts: PairwiseDebt[] = members
    .filter((m) => m.id !== viewer)
    .map((m) => {
      const theyOweMe = (owes[m.id]?.[viewer] ?? 0) - (owes[viewer]?.[m.id] ?? 0);
      return {
        personId: m.id,
        name: m.short_name,
        amount_cents: theyOweMe,
        label: fmt(Math.abs(theyOweMe)),
      };
    })
    .filter((d) => d.amount_cents !== 0);

  const owedToMe = debts.filter((d) => d.amount_cents > 0);
  const iOwe = debts.filter((d) => d.amount_cents < 0);
  const join = (names: string[]) => (names.length <= 1 ? names[0] ?? "" : `${names.slice(0, -1).join(", ")} & ${names.at(-1)}`);

  const total = rows.reduce((s, e) => s + e.amount_cents, 0);
  const myShare = rows.reduce((s, e) => s + (splitsFor(e.id).find((x) => x.user_id === viewer)?.amount_cents ?? 0), 0);
  const maxAbs = Math.max(1, ...Object.values(net).map(Math.abs));

  const byCat = new Map<ExpenseCategory, number>();
  for (const e of rows) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount_cents);

  return {
    currency,
    expenses: rows.map((e) => {
      const payer = getUser(e.paid_by);
      const splits = splitsFor(e.id);
      const mine = splits.find((s) => s.user_id === viewer);
      // An equal split can differ by a cent when the total doesn't divide evenly.
      const shares = splits.map((s) => s.amount_cents);
      const equal = Math.max(...shares) - Math.min(...shares) <= 1;
      return {
        id: e.id,
        description: e.description,
        category: e.category,
        date: formatDayMonth(e.spent_on),
        payer: { id: payer.id, name: payer.id === viewer ? "You" : payer.short_name, initials: payer.initials, tone: payer.id === viewer ? "var(--color-accent-bright)" : payer.tone },
        splitLabel: splits.length === 1 ? "Not split" : equal ? `Equally, ${splits.length} ways` : `Custom, ${splits.length} people`,
        total: fmt(e.amount_cents),
        yourShare: mine ? fmt(mine.amount_cents) : "–",
        paidByMe: e.paid_by === viewer,
        involvesMe: !!mine || e.paid_by === viewer,
      };
    }),
    owedToYou: owedToMe.length
      ? { total: fmt(owedToMe.reduce((s, d) => s + d.amount_cents, 0)), from: join(owedToMe.map((d) => d.name)) }
      : null,
    youOwe: iOwe.length ? { total: fmt(-iOwe.reduce((s, d) => s + d.amount_cents, 0)), to: join(iOwe.map((d) => d.name)) } : null,
    groupSpend: fmt(total),
    expenseCount: rows.length,
    splitWays: members.length,
    yourShare: fmt(myShare),
    debts,
    settlements: settled.map((s) => ({
      id: s.id,
      text: `${nameOf(s.from_user_id, "You")} paid ${nameOf(s.to_user_id, "you")} ${fmt(s.amount_cents)} · ${formatDayMonth(s.settled_at.slice(0, 10))}`,
      mine: s.from_user_id === viewer || s.to_user_id === viewer,
    })),
    balances: members.map((m) => ({
      id: m.id,
      name: m.id === viewer ? "You" : m.short_name,
      net_cents: net[m.id],
      label: fmt(net[m.id], true),
      pct: Math.round((Math.abs(net[m.id]) / maxAbs) * 100),
    })),
    categories: EXPENSE_CATEGORIES.filter((c) => byCat.has(c))
      .map((c) => ({ name: c, total: fmt(byCat.get(c)!), pct: Math.round((byCat.get(c)! / total) * 100), cents: byCat.get(c)! }))
      .sort((a, b) => b.cents - a.cents)
      .map(({ name, total: t, pct }) => ({ name, total: t, pct })),
  };
}
