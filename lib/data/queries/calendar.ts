import { MONTHS_LONG, parseISODate } from "@/lib/format";
import { COVERED_FROM, COVERED_TO, datesFor, PLACE_NAME, recognisePlace, UNIVERSAL, type AuState, type DateScope, type ImportantDate, type PlaceCode } from "../important_dates";
import type { Trip } from "../types";
import { listMyTrips } from "./trips";
import { listTodos } from "./ontrip";
import { appToday, db, getUser, me } from "../db";

export type ChipKind = "todo" | "travel" | "plan";

export interface CalendarCellVM {
  /** ISO date, or null for leading/trailing blanks. */
  iso: string | null;
  day: number | null;
  stay: { label: string; kind: "booked" | "hoped" | "trip" } | null;
  chips: Array<{ kind: ChipKind; text: string }>;
  journal: boolean;
}

export interface CalendarMonthVM {
  key: string;
  label: string;
  cells: CalendarCellVM[];
}

const isoOf = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** "29 Mar, 9:30pm" → "9:30pm" */
const timeFrom = (label: string) => label.split(",")[1]?.trim() ?? "";
/** "Flight MEL → HND" → "MEL → HND" */
const routeFrom = (title: string) => title.replace(/^Flight\s+/i, "");

/** "2026-12", 3 → "2027-03" */
function addMonths(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  const n = y * 12 + (m - 1) + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
}

/** Trips happening now or coming up: not finished, soonest first, undated last. */
export function listCurrentTrips(): Trip[] {
  return listMyTrips()
    .filter((t) => t.stage !== "completed" && (!t.end_date || t.end_date >= appToday()))
    .sort((a, b) => (a.start_date ?? "9999").localeCompare(b.start_date ?? "9999"));
}

/** The trips drawn on the calendar: the one asked for, else every current trip with dates. */
export function listCalendarTrips(slug?: string | string[]): { trips: Trip[]; single: boolean } {
  const asked = slug ? listMyTrips().find((t) => t.slug === slug && t.start_date && t.end_date) : undefined;
  if (asked) return { trips: [asked], single: true };
  return { trips: listCurrentTrips().filter((t) => t.start_date && t.end_date), single: false };
}

/**
 * Month grids (Mon-first): from this month (or the first trip's, if earlier)
 * for a year, or longer when a trip needs it. A finished trip opened on its
 * own shows just its own months. Works with no trips at all.
 */
export function getCalendar(trips: Trip[]): CalendarMonthVM[] {
  const ids = new Set(trips.map((t) => t.id));
  const stops = db().tripStops.filter((s) => ids.has(s.trip_id));
  const plans = db().tripStopPlans.filter((p) => p.mode === "dated" && stops.some((s) => s.id === p.stop_id));
  const bookings = db().bookings.filter((b) => ids.has(b.trip_id));
  const events = db().itineraryEvents.filter((e) => ids.has(e.trip_id));
  const todos = trips.flatMap((t) => listTodos(t.id));
  const entryDates = new Set(db().journalEntries.filter((e) => ids.has(e.trip_id)).map((e) => e.entry_date));

  function stayFor(iso: string): CalendarCellVM["stay"] {
    // Nights run from start_date up to (not including) end_date.
    const plan = plans.find((p) => p.start_date! <= iso && iso < p.end_date!);
    const booking = bookings.find((b) => b.kind === "stay" && b.ends_on && b.starts_on <= iso && iso < b.ends_on);
    // A real booking beats a plan that isn't booked yet.
    if (booking && plan?.status !== "booked") return { label: booking.title, kind: "booked" };
    if (plan) return { label: stops.find((s) => s.id === plan.stop_id)!.place, kind: plan.status === "booked" ? "booked" : "hoped" };
    const trip = trips.find((t) => t.start_date! <= iso && iso <= t.end_date!);
    return trip ? { label: trip.name, kind: "trip" } : null;
  }

  function chipsFor(iso: string) {
    const chips: CalendarCellVM["chips"] = [];
    for (const t of todos) if (t.due_on === iso) chips.push({ kind: "todo", text: t.title });
    for (const b of bookings) {
      if (b.starts_on !== iso || b.kind === "stay") continue;
      const travel = b.kind === "flight" || b.kind === "rail";
      chips.push({ kind: travel ? "travel" : "plan", text: `${routeFrom(b.title)} ${timeFrom(b.when_label)}`.trim() });
    }
    for (const e of events) if (e.date === iso) chips.push({ kind: "plan", text: e.label });
    return chips;
  }

  const thisMonth = appToday().slice(0, 7);
  let from = thisMonth;
  let to = addMonths(thisMonth, 12);
  if (trips.length) {
    let first = trips.map((t) => t.start_date!.slice(0, 7)).sort()[0];
    let last = trips.map((t) => t.end_date!.slice(0, 7)).sort().at(-1)!;
    // Include the month either side when something is booked in it, e.g. an early flight.
    const bookedIn = (month: string) => bookings.some((b) => b.starts_on.startsWith(month));
    if (bookedIn(addMonths(first, -1))) first = addMonths(first, -1);
    if (bookedIn(addMonths(last, 1))) last = addMonths(last, 1);
    const finished = last < thisMonth;
    from = finished || first < from ? first : from;
    to = finished || last > to ? last : to;
  }

  const months: CalendarMonthVM[] = [];
  for (let key = from; key <= to; key = addMonths(key, 1)) {
    const [y, m] = [Number(key.slice(0, 4)), Number(key.slice(5)) - 1];
    const lead = (parseISODate(isoOf(y, m, 1)).getUTCDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const blank = (): CalendarCellVM => ({ iso: null, day: null, stay: null, chips: [], journal: false });
    const cells: CalendarCellVM[] = Array.from({ length: lead }, blank);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = isoOf(y, m, d);
      cells.push({ iso, day: d, stay: stayFor(iso), chips: chipsFor(iso), journal: entryDates.has(iso) });
    }
    while (cells.length % 7) cells.push(blank());
    months.push({ key, label: `${MONTHS_LONG[m]} ${y}`, cells });
  }
  return months;
}

/* ---------------------------------------------- holidays & important dates */

export interface PlaceDatesVM {
  code: DateScope;
  name: string;
  home: boolean;
  dates: ImportantDate[];
}

export interface CalendarPlacesVM {
  /** Universal holidays, then home, then each place on a current trip. */
  places: PlaceDatesVM[];
  /** The user's home country as stored, "" if they haven't said. */
  homeCountry: string;
  /** Home or trip places we have no dates for, e.g. ["Vietnam"]. */
  missing: string[];
  coveredFrom: string;
  coveredTo: string;
}

export function getCalendarPlaces(trips: Trip[]): CalendarPlacesVM {
  const found = new Map<PlaceCode, { home: boolean; states: Set<AuState> }>();
  const missing = new Set<string>();
  const add = (texts: string[], home: boolean, fallback: string) => {
    let any = false;
    for (const text of texts) {
      const place = recognisePlace(text);
      if (!place) continue;
      any = true;
      const entry = found.get(place.code) ?? { home, states: new Set<AuState>() };
      if (place.state) entry.states.add(place.state);
      found.set(place.code, entry);
    }
    if (!any && fallback) missing.add(fallback);
  };

  const user = getUser(me());
  if (user.home_country) {
    // City and country together, so "Victoria, Canada" isn't read as Australia.
    const known = recognisePlace(user.home_country);
    add(known ? [`${user.home_city} ${user.home_country}`] : [], true, user.home_country);
  }
  for (const t of trips) add([...(t.country ? [t.country] : []), ...t.places], false, t.country ?? t.name);

  return {
    places: [
      { code: UNIVERSAL, name: "Everywhere", home: false, dates: datesFor(UNIVERSAL) },
      ...[...found].map(([code, { home, states }]) => ({
        code,
        name: home && states.size === 1 ? `${PLACE_NAME[code]} (${[...states][0]})` : PLACE_NAME[code],
        home,
        dates: datesFor(code, [...states]),
      })),
    ],
    homeCountry: user.home_country,
    missing: [...missing],
    coveredFrom: COVERED_FROM,
    coveredTo: COVERED_TO,
  };
}
