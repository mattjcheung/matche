/**
 * "Today" for date maths. Pinned so the demo data (friends mid-trip, "next trip
 * in 140 days") reads the way it was designed. Set MATCHE_TODAY=live to use
 * the real date, or any YYYY-MM-DD to pin a different day.
 */
const pinned = process.env.MATCHE_TODAY;
const live = pinned === "live";
export const APP_TODAY: string =
  live ? new Date().toISOString().slice(0, 10) : pinned && /^\d{4}-\d{2}-\d{2}$/.test(pinned) ? pinned : "2026-11-09";

/** Today where the traveller is. Falls back to UTC if the time zone is unknown. */
export function todayIn(timeZone: string | null): string {
  if (!live) return APP_TODAY;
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
  const pinnedNow = Date.parse(`${APP_TODAY}T19:00:00Z`);
  return live || timestamp > pinnedNow ? Date.now() : pinnedNow;
}
