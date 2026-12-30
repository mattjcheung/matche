"use client";

import { useState, useTransition } from "react";
import { Button, Card, Muted } from "@/components";
import form from "@/components/Form.module.css";
import { setHomeCountry } from "@/lib/actions";
import { PLACE_NAME, PLACES } from "@/lib/data/important_dates";

/** Asked once, when the account has no home country yet. */
export function HomeCountry() {
  const [country, setCountry] = useState<string>(PLACE_NAME.AU);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  function save() {
    setError(null);
    startSave(async () => {
      const res = await setHomeCountry(country);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <Card as="section" aria-label="Your home country" padding="lg" gap={12}>
      <label className={form.field}>
        Where’s home?
        <select className={form.input} value={country} onChange={(e) => setCountry(e.target.value)}>
          {PLACES.map((p) => (
            <option key={p}>{PLACE_NAME[p]}</option>
          ))}
        </select>
      </label>
      <Muted size={13}>We’ll show public holidays there, so you know when to book and when not to.</Muted>
      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      <Button onClick={save} disabled={saving} aria-busy={saving}>
        {saving ? "Saving…" : "Save"}
      </Button>
    </Card>
  );
}
