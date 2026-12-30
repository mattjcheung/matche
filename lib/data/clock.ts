/** Set MATCHE_TODAY to a YYYY-MM-DD to pin "today", e.g. for screenshots. Otherwise it's the real date. */
const env = process.env.MATCHE_TODAY;
const pinned = env && /^\d{4}-\d{2}-\d{2}$/.test(env) ? env : null;

/** Today where the traveller is. Falls back to UTC if the time zone is unknown. */
export function todayIn(timeZone: string | null): string {
  if (pinned) return pinned;
  try {
    // sv-SE formats dates as YYYY-MM-DD.
    return new Intl.DateTimeFormat("sv-SE", { timeZone: timeZone ?? "UTC" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/**
 * "Now" for "2h ago" labels. With a pinned day it's that evening, except for
 * things created since then (real posts), which use the real time.
 */
export function nowFor(timestamp: number): number {
  if (!pinned) return Date.now();
  const pinnedNow = Date.parse(`${pinned}T19:00:00Z`);
  return timestamp > pinnedNow ? Date.now() : pinnedNow;
}
