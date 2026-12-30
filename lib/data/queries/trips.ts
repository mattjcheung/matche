import { daysBetween, formatDateRange } from "@/lib/format";
import type { Trip, User } from "../types";
import { appToday, db, me, getUser } from "../db";
import { redirect } from "next/navigation";

/**
 * Trip queries. Each function maps 1:1 to a future SQL query, e.g.
 *   listMyTrips → select trips.* from trips join trip_members … where user_id = $1
 * Keep them synchronous-looking but treat results as read-only.
 */

export function listMyTrips(userId: string = me()): Trip[] {
  const mine = new Set(db().tripMembers.filter((m) => m.user_id === userId).map((m) => m.trip_id));
  return db().trips.filter((t) => mine.has(t.id));
}

export function getTripBySlug(slug: string): Trip | undefined {
  return db().trips.find((t) => t.slug === slug);
}

export function getTripById(id: string): Trip | undefined {
  return db().trips.find((t) => t.id === id);
}

/** Your next dated trip, else your most recent dated one. */
function findDatedTrip(trips: Trip[]): Trip | undefined {
  const dated = trips.filter((t) => t.start_date && t.end_date);
  return (
    dated.filter((x) => x.stage !== "completed" && x.end_date! >= appToday()).sort((a, b) => (a.start_date! < b.start_date! ? -1 : 1))[0] ??
    dated.sort((a, b) => (a.end_date! < b.end_date! ? 1 : -1))[0]
  );
}

/** The trip the Journal and Recap screens show. No dated trips → start one. */
export function getActiveTrip(): Trip {
  const t = findDatedTrip(listMyTrips());
  if (!t) redirect("/trips/new");
  return t;
}

/**
 * The trip the Costs screen shows: the one asked for with `?trip=`, else your
 * dated one, else any undated one. Undefined when you have no trips; the
 * screen still opens, just empty.
 */
export function findCostsTrip(slug?: string | string[]): Trip | undefined {
  const mine = listMyTrips();
  return mine.find((t) => t.slug === slug) ?? findDatedTrip(mine) ?? mine[0];
}

/** Next dated trip that hasn't started yet. */
export function getNextTrip(userId: string = me()): Trip | undefined {
  return listMyTrips(userId)
    .filter((t) => t.stage !== "completed" && t.start_date && t.start_date >= appToday())
    .sort((a, b) => (a.start_date! < b.start_date! ? -1 : 1))[0];
}

export function getTripMembers(tripId: string): User[] {
  return db().tripMembers
    .filter((m) => m.trip_id === tripId)
    .sort((a, b) => (a.role === "owner" ? -1 : b.role === "owner" ? 1 : 0))
    .map((m) => getUser(m.user_id));
}

export interface TripPersonVM {
  id: string;
  /** Short name, or "You". */
  name: string;
  isMe: boolean;
}

export function listTripPeople(tripId: string): TripPersonVM[] {
  return getTripMembers(tripId).map((u) => ({ id: u.id, name: u.id === me() ? "You" : u.short_name, isMe: u.id === me() }));
}

/** Trip card status: how many bookings there are, else the stored line. */
export function tripStatusLine(trip: Trip, bookingCount: number): string {
  if (bookingCount === 0 || trip.stage === "completed") return trip.status_line;
  return `${bookingCount} booking${bookingCount === 1 ? "" : "s"} added`;
}

export function daysUntilTrip(trip: Trip): number | null {
  return trip.start_date ? daysBetween(appToday(), trip.start_date) : null;
}

/** "29 Mar – 14 Apr 2027", or the free-text label for undated trips. */
export function tripDatesLabel(trip: Trip): string {
  return trip.start_date && trip.end_date ? formatDateRange(trip.start_date, trip.end_date) : trip.when_label;
}

export const STAGE_LABEL: Record<Trip["stage"], string> = {
  idea: "Idea",
  planning: "Planning",
  booked: "Booked",
  travelling: "On the trip",
  completed: "Completed",
};

/** Tag tone per stage, matching the trip cards. */
export const STAGE_TONE: Record<Trip["stage"], "primary" | "accent" | "neutral" | "dark"> = {
  idea: "neutral",
  planning: "accent",
  booked: "primary",
  travelling: "primary",
  completed: "dark",
};

/** The signed-in user's short name, e.g. for greetings. */
export function getCurrentUserName(): string {
  return getUser(me()).short_name;
}
