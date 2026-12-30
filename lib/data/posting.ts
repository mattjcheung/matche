import { daysBetween } from "@/lib/format";
import type { ISODate, Trip } from "./types";

/** How long after getting back you can still post a trip review. */
export const REVIEW_WINDOW_DAYS = 30;

/**
 * What a trip lets its travellers post today: a daily recap while it's under
 * way, a review once it's just finished. Shared by the feed and `createPost`.
 */
export function tripPosting(trip: Pick<Trip, "stage" | "start_date" | "end_date">, today: ISODate): "live" | "review" | null {
  if (!trip.start_date || !trip.end_date) return null;
  if (trip.stage !== "completed" && trip.start_date <= today && today <= trip.end_date) return "live";
  const finished = trip.stage === "completed" || trip.end_date < today;
  return finished && daysBetween(trip.end_date, today) <= REVIEW_WINDOW_DAYS ? "review" : null;
}
