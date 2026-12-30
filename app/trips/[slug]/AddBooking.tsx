"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button, Dialog } from "@/components";
import form from "@/components/Form.module.css";
import { addBooking } from "@/lib/actions";
import type { TripPersonVM } from "@/lib/data/queries/trips";
import type { BookingKind } from "@/lib/data/types";

const KINDS: Array<{ value: BookingKind; label: string; example: string }> = [
  { value: "flight", label: "Flight", example: "Flight MEL → HND" },
  { value: "stay", label: "Stay", example: "Shinjuku hotel" },
  { value: "rail", label: "Rail", example: "Train to Kyoto" },
  { value: "activity", label: "Activity", example: "Cooking class" },
  { value: "other", label: "Other", example: "Car hire" },
];

interface Props {
  tripId: string;
  people: TripPersonVM[];
  /** Where the date picker starts. */
  tripStart: string | null;
}

export function AddBooking({ className, ...props }: Props & { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" className={className} onClick={() => setOpen(true)}>
        + Add a booking
      </Button>
      {open && (
        <Dialog title="Add a booking" onClose={() => setOpen(false)}>
          <BookingForm {...props} onDone={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}

function BookingForm({ tripId, people, tripStart, onDone }: Props & { onDone: () => void }) {
  const [kind, setKind] = useState<BookingKind>("flight");
  const [title, setTitle] = useState("");
  const [startsOn, setStartsOn] = useState(tripStart ?? "");
  const [endsOn, setEndsOn] = useState("");
  const [time, setTime] = useState("");
  const [details, setDetails] = useState("");
  const [source, setSource] = useState("");
  const [reference, setReference] = useState("");
  const [paidBy, setPaidBy] = useState(people.find((p) => p.isMe)?.id ?? people[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const stay = kind === "stay";

  function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startSave(async () => {
      const res = await addBooking({ tripId, kind, title, startsOn, endsOn: stay ? endsOn : "", time: stay ? "" : time, details, source, reference, paidBy });
      if (!res.ok) return setError(res.error);
      onDone();
    });
  }

  return (
    <form onSubmit={save} className={form.form}>
      <div className={form.columns}>
        <label className={form.field}>
          Type
          <select className={form.input} value={kind} onChange={(e) => setKind(e.target.value as BookingKind)}>
            {KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label className={form.field}>
          Name
          <input className={form.input} value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} placeholder={`e.g. ${KINDS.find((k) => k.value === kind)!.example}`} />
        </label>
      </div>
      <div className={form.columns}>
        <label className={form.field}>
          {stay ? "Check in" : "Date"}
          <input type="date" className={form.input} value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
        </label>
        {stay ? (
          <label className={form.field}>
            Check out
            <input type="date" className={form.input} value={endsOn} min={startsOn || undefined} onChange={(e) => setEndsOn(e.target.value)} required />
          </label>
        ) : (
          <label className={form.field}>
            Time (optional)
            <input type="time" className={form.input} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        )}
      </div>
      <label className={form.field}>
        Details (optional)
        <input className={form.input} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={200} placeholder={stay ? "e.g. 2 rooms" : "e.g. 2 passengers"} />
      </label>
      <div className={form.columns}>
        <label className={form.field}>
          Booked via (optional)
          <input className={form.input} value={source} onChange={(e) => setSource(e.target.value)} maxLength={100} />
        </label>
        <label className={form.field}>
          Reference (optional)
          <input className={form.input} value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} autoComplete="off" />
        </label>
      </div>
      {people.length > 1 && (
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
      )}
      <p className={form.hint}>This doesn’t add to your costs. Log what you paid in the cost tracker.</p>
      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block disabled={saving} aria-busy={saving}>
        {saving ? "Saving…" : "Add booking"}
      </Button>
    </form>
  );
}
