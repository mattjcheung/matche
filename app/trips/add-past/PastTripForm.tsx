"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Avatar, Button, ButtonLink, Card, ChipToggle } from "@/components";
import { addPastTrip } from "@/lib/actions";
import type { NewTripOptions } from "@/lib/data/queries/new-trip";
import styles from "./page.module.css";

const toggleIn = (arr: string[], val: string) => (arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

/** Today on the traveller's own calendar, as YYYY-MM-DD. */
function localToday(): string {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

export function PastTripForm({ friends, tripStyles }: { friends: NewTripOptions["friends"]; tripStyles: string[] }) {
  const router = useRouter();
  const [places, setPlaces] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [country, setCountry] = useState("");
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [friendIds, setFriendIds] = useState<string[]>([]);
  const [chosenStyles, setChosenStyles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  /** Chosen places plus anything typed but not added yet. */
  function allPlaces(): string[] {
    const t = typed.trim();
    return t && !places.includes(t) ? [...places, t] : places;
  }

  function addTyped() {
    setPlaces(allPlaces());
    setTyped("");
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const stops = allPlaces();
    if (stops.length === 0) return setError("Add at least one place.");
    if (!start || !end) return setError("Add the dates you left and got back.");
    if (start > end) return setError("The return date is before you left.");
    if (end > localToday()) return setError("This trip hasn’t finished yet. Use Start a trip for upcoming ones.");
    setError(null);
    startSave(async () => {
      const res = await addPastTrip({ places: stops, country, name, start, end, friendIds, styles: chosenStyles });
      if (!res.ok) return setError(res.error);
      router.push("/trips#past");
    });
  }

  return (
    <Card as="section" aria-label="Trip details" padding="2xl" radius="2xl" className={styles.card}>
      <form onSubmit={save} className={styles.form}>
        <div className={styles.field}>
          <label htmlFor="past-place" className={styles.label}>
            Where did you go?
          </label>
          <div className={styles.row}>
            <input
              id="past-place"
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  addTyped();
                }
              }}
              placeholder="Type a place, then Add"
              className={styles.input}
            />
            <Button variant="secondary" size="lg" onClick={addTyped}>
              Add
            </Button>
          </div>
          {places.length > 0 && (
            <div className={styles.chips} role="group" aria-label="Places on this trip">
              {places.map((p) => (
                <button key={p} type="button" className={styles.place} aria-label={`Remove ${p}`} onClick={() => setPlaces(toggleIn(places, p))}>
                  {p} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={styles.columns}>
          <div className={styles.field}>
            <label htmlFor="past-start" className={styles.label}>
              Left
            </label>
            <input id="past-start" type="date" value={start} max={end || undefined} onChange={(e) => setStart(e.target.value)} className={styles.input} />
          </div>
          <div className={styles.field}>
            <label htmlFor="past-end" className={styles.label}>
              Got back
            </label>
            <input id="past-end" type="date" value={end} min={start || undefined} onChange={(e) => setEnd(e.target.value)} className={styles.input} />
          </div>
        </div>

        <div className={styles.columns}>
          <div className={styles.field}>
            <label htmlFor="past-country" className={styles.label}>
              Country (optional)
            </label>
            <input
              id="past-country"
              type="text"
              value={country}
              maxLength={80}
              autoComplete="off"
              onChange={(e) => setCountry(e.target.value)}
              aria-describedby="past-country-hint"
              className={styles.input}
            />
            <p id="past-country-hint" className={styles.hint}>
              Adds to your countries count.
            </p>
          </div>
          <div className={styles.field}>
            <label htmlFor="past-name" className={styles.label}>
              Trip name (optional)
            </label>
            <input
              id="past-name"
              type="text"
              value={name}
              maxLength={120}
              autoComplete="off"
              onChange={(e) => setName(e.target.value)}
              aria-describedby="past-name-hint"
              className={styles.input}
            />
            <p id="past-name-hint" className={styles.hint}>
              Leave blank to use the places.
            </p>
          </div>
        </div>

        {friends.length > 0 && (
          <div className={styles.field} role="group" aria-labelledby="past-who">
            <p id="past-who" className={styles.label}>
              Who came with you? (optional)
            </p>
            <div className={styles.chips}>
              {friends.map((f) => (
                <button key={f.id} type="button" className={styles.friend} aria-pressed={friendIds.includes(f.id)} onClick={() => setFriendIds(toggleIn(friendIds, f.id))}>
                  <Avatar initials={f.initials} tone={f.tone} fg={f.fg} size={34} />
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={styles.field} role="group" aria-labelledby="past-style">
          <p id="past-style" className={styles.label}>
            Trip style (optional)
          </p>
          <div className={styles.chips}>
            {tripStyles.map((s) => (
              <ChipToggle key={s} variant="primary" selected={chosenStyles.includes(s)} onClick={() => setChosenStyles(toggleIn(chosenStyles, s))}>
                {s}
              </ChipToggle>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.chips}>
          <Button type="submit" size="lg" disabled={saving} aria-busy={saving}>
            {saving ? "Saving…" : "Add past trip"}
          </Button>
          <ButtonLink href="/trips#past" variant="secondary" size="lg">
            Cancel
          </ButtonLink>
        </div>
      </form>
    </Card>
  );
}
