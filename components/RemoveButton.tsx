"use client";

import { useTransition } from "react";
import styles from "./Form.module.css";

type Result = { ok: true } | { ok: false; error: string };

/** "Remove" with a confirmation, for one row of a list. */
export function RemoveButton({ what, onRemove }: { what: string; onRemove: () => Promise<Result> }) {
  const [busy, start] = useTransition();
  function remove() {
    if (!window.confirm(`Remove “${what}”? This can’t be undone.`)) return;
    start(async () => {
      const res = await onRemove();
      if (!res.ok) window.alert(res.error);
    });
  }
  return (
    <button type="button" className={styles.remove} disabled={busy} aria-label={`Remove ${what}`} onClick={remove}>
      {busy ? "Removing…" : "Remove"}
    </button>
  );
}
