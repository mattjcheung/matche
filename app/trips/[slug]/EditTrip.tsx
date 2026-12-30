"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog } from "@/components";
import form from "@/components/Form.module.css";
import { deleteTrip, updateTrip } from "@/lib/actions";

export interface EditableTrip {
  id: string;
  name: string;
  places: string[];
  country: string;
  start: string;
  end: string;
}

export function EditTrip({ trip, className }: { trip: EditableTrip; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" className={className} onClick={() => setOpen(true)}>
        Edit trip
      </Button>
      {open && (
        <Dialog title="Edit trip" onClose={() => setOpen(false)}>
          <EditForm trip={trip} onDone={() => setOpen(false)} />
        </Dialog>
      )}
    </>
  );
}

function EditForm({ trip, onDone }: { trip: EditableTrip; onDone: () => void }) {
  const router = useRouter();
  const [name, setName] = useState(trip.name);
  const [places, setPlaces] = useState(trip.places.join(", "));
  const [country, setCountry] = useState(trip.country);
  const [start, setStart] = useState(trip.start);
  const [end, setEnd] = useState(trip.end);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();

  function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startBusy(async () => {
      const res = await updateTrip({ id: trip.id, name, places: places.split(","), country, start, end });
      if (!res.ok) return setError(res.error);
      onDone();
    });
  }

  function remove() {
    if (!window.confirm(`Delete “${trip.name}”? Its bookings, costs and journal entries go too, for everyone on the trip. This can’t be undone.`)) return;
    setError(null);
    startBusy(async () => {
      const res = await deleteTrip(trip.id);
      if (!res.ok) return setError(res.error);
      router.replace("/trips");
    });
  }

  return (
    <form onSubmit={save} className={form.form}>
      <label className={form.field}>
        Trip name
        <input className={form.input} value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} />
      </label>
      <label className={form.field}>
        Places
        <input className={form.input} value={places} onChange={(e) => setPlaces(e.target.value)} required />
        <span className={form.hint}>In order, separated by commas.</span>
      </label>
      <label className={form.field}>
        Country (optional)
        <input className={form.input} value={country} onChange={(e) => setCountry(e.target.value)} maxLength={80} />
      </label>
      <div className={form.columns}>
        <label className={form.field}>
          Leave
          <input type="date" className={form.input} value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className={form.field}>
          Return
          <input type="date" className={form.input} value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} />
        </label>
      </div>
      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block disabled={busy} aria-busy={busy}>
        {busy ? "Working…" : "Save changes"}
      </Button>
      <button type="button" className={form.remove} disabled={busy} onClick={remove}>
        Delete trip
      </button>
    </form>
  );
}
