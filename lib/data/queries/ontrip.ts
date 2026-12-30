import { daysBetween, formatDateRange, isISODate, MONTHS_LONG, MONTHS_SHORT, parseISODate, WEEKDAYS_SHORT } from "@/lib/format";
import type { Todo } from "../types.ontrip";
import { getTripById, getTripMembers } from "./trips";
import { appToday, db, me, getUser } from "../db";

/* ------------------------------------------------------------------------ */
/* To-dos                                                                    */
/* ------------------------------------------------------------------------ */

export function listTodos(tripId: string): Todo[] {
  return db().todos.filter((t) => t.trip_id === tripId).sort((a, b) => (a.due_on < b.due_on ? -1 : 1));
}

/** Open to-dos due within `days` of today. */
export function countTodosDueSoon(tripId: string, days = 120): number {
  return listTodos(tripId).filter((t) => !t.done && daysBetween(appToday(), t.due_on) <= days).length;
}

export function listTodoVMs(tripIds: string[], limit = 5) {
  return tripIds
    .flatMap(listTodos)
    .sort((a, b) => (a.due_on < b.due_on ? -1 : 1))
    .slice(0, limit)
    .map((t) => {
      const d = parseISODate(t.due_on);
      return { id: t.id, mon: MONTHS_SHORT[d.getUTCMonth()], day: String(d.getUTCDate()), title: t.title, note: t.note, auto: t.source === "auto" };
    });
}

/* ------------------------------------------------------------------------ */
/* Journal                                                                   */
/* ------------------------------------------------------------------------ */

/**
 * One day of a trip's journal. `requested` is the day picked in the strip; any
 * day up to today works. Otherwise it's today, or a finished trip's last day.
 */
export function getJournalDay(tripId: string, today: string, requested?: string) {
  const trip = getTripById(tripId);
  if (!trip?.start_date || !trip.end_date) throw new Error("Trip has no dates");
  const date = isISODate(requested) && requested <= today ? requested : today > trip.end_date ? trip.end_date : today;
  const d = parseISODate(date);
  const daysToGo = daysBetween(date, trip.start_date);
  const onTrip = daysToGo <= 0 && date <= trip.end_date;
  // Where are we tonight? The dated stop whose nights cover this date.
  const stops = db().tripStops.filter((s) => s.trip_id === tripId);
  const plan = db().tripStopPlans.find((p) => p.mode === "dated" && stops.some((s) => s.id === p.stop_id) && p.start_date! <= date && date < p.end_date!);
  // Before or after the trip we don't know where they are, so leave it blank.
  const place = onTrip ? (stops.find((s) => s.id === plan?.stop_id)?.place ?? trip.places[0] ?? "") : "";
  const position = onTrip ? `Day ${1 - daysToGo}` : daysToGo > 0 ? `${daysToGo} ${daysToGo === 1 ? "day" : "days"} to go` : "After the trip";

  // A 7-day strip centred-ish on the selected day (4 back, 2 forward).
  const days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(d.getTime() + (i - 4) * 86_400_000);
    const iso = dt.toISOString().slice(0, 10);
    const state = iso === date ? "selected" : iso <= today ? "past" : "future";
    const hasEntry = db().journalEntries.some((e) => e.trip_id === tripId && e.entry_date === iso);
    return { iso, weekday: WEEKDAYS_SHORT[dt.getUTCDay()], n: String(dt.getUTCDate()), state, hasEntry };
  });

  return {
    iso: date,
    isToday: date === today,
    /** "Day 9 · Kyoto", "12 days to go" or "After the trip". */
    label: [position, place].filter(Boolean).join(" · "),
    place,
    title: `${WEEKDAYS_SHORT[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]}`,
    days,
  };
}

export interface JournalEntryVM {
  id: string;
  author: { name: string; initials: string; tone: string; fg?: string };
  time: string;
  body: string;
  photoTone: string | null;
  likes: number;
  replies: number;
  /** Only the author sees it. */
  isPrivate: boolean;
}

/** A day's entries, newest first: everything shared with the group, plus your own private ones. */
export function listDayEntries(tripId: string, date: string): JournalEntryVM[] {
  return db().journalEntries
    .filter((e) => e.trip_id === tripId && e.entry_date === date && (e.visibility === "group" || e.author_id === me()))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((e) => {
      const u = getUser(e.author_id);
      return {
        id: e.id,
        author: { name: u.id === me() ? "You" : u.short_name, initials: u.initials, tone: u.tone, fg: u.tone_fg },
        time: [e.local_time, e.place].filter(Boolean).join(" · "),
        body: e.body,
        photoTone: db().journalMedia.find((m) => m.entry_id === e.id)?.tone ?? null,
        likes: e.like_count,
        replies: e.reply_count,
        isPrivate: e.visibility === "private",
      };
    });
}

/** Names of the other people on the trip, for "Sophie and Jordan will see this". */
export function listTripCompanions(tripId: string): string[] {
  return getTripMembers(tripId).filter((u) => u.id !== me()).map((u) => u.short_name);
}

/* ------------------------------------------------------------------------ */
/* Recap                                                                     */
/* ------------------------------------------------------------------------ */

export function getTripRecap(tripId: string) {
  const trip = getTripById(tripId);
  const recap = db().tripRecaps.find((r) => r.trip_id === tripId);
  if (!trip || !recap || !trip.start_date || !trip.end_date) return null;
  return {
    tripName: trip.name,
    country: trip.country ?? trip.places[0],
    dates: formatDateRange(trip.start_date, trip.end_date),
    nights: daysBetween(trip.start_date, trip.end_date),
    places: recap.places_count,
    entries: recap.total_entry_count,
    sourceEntries: recap.source_entry_count,
    duration: recap.duration_label,
    template: recap.template,
    coverTone: recap.cover_tone,
  };
}
