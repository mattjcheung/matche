import type { Post, PostKind, PostMedia, Trip } from "../types";
import { getNextTrip, getTripMembers, listMyTrips, daysUntilTrip, tripDatesLabel, tripStatusLine, STAGE_LABEL, STAGE_TONE } from "./trips";
import { countTodosDueSoon } from "./ontrip";
import { listFriendIds } from "./friends";
import { appToday, db, me, getUser } from "../db";
import { nowFor } from "../clock";
import { tripPosting } from "../posting";
import { daysBetween } from "@/lib/format";

/* ------------------------------------------------------------------------ */
/* View models – plain serialisable objects handed to client components.     */
/* ------------------------------------------------------------------------ */

export interface PersonVM {
  id: string;
  name: string;
  initials: string;
  tone: string;
  fg?: string;
}

export interface FeedPostVM {
  id: string;
  kind: PostKind;
  author: PersonVM;
  /** "Day 3 · Ubud, Bali"; null when there's nothing to add. */
  context: string | null;
  time: string;
  body: string;
  emphasis: Post["emphasis"];
  media: PostMedia[];
  review: { title: string; meta: string; moreCount: number | null } | null;
  likes: number;
  replies: number;
  comments: Array<{ id: string; who: string; body: string }>;
  canSave: boolean;
}

function person(id: string): PersonVM {
  const u = getUser(id);
  return { id: u.id, name: u.short_name, initials: u.initials, tone: u.tone, fg: u.tone_fg };
}

/** "5 min ago", "Yesterday", "3 days ago". */
export function relativeTime(iso: string): string {
  const at = Date.parse(iso);
  const mins = Math.round((nowFor(at) - at) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  if (hours < 48) return "Yesterday";
  return `${Math.round(hours / 24)} days ago`;
}

function postContext(p: Post): string | null {
  switch (p.kind) {
    case "live":
      return [p.trip_day && `Day ${p.trip_day}`, p.place].filter(Boolean).join(" · ") || null;
    case "review":
      return "Finished a trip";
    default:
      return null;
  }
}

/** Posts by you and your friends, newest first. */
export function listFeed(): FeedPostVM[] {
  const authors = new Set([me(), ...listFriendIds()]);
  return db()
    .posts.filter((p) => authors.has(p.author_id))
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((p) => ({
      id: p.id,
      kind: p.kind,
      author: p.author_id === me() ? { ...person(p.author_id), name: "You" } : person(p.author_id),
      context: postContext(p),
      time: relativeTime(p.created_at),
      body: p.body,
      emphasis: p.emphasis,
      media: p.media,
      review: p.review_title ? { title: p.review_title, meta: p.review_meta ?? "", moreCount: p.review_more_count } : null,
      likes: p.like_count,
      replies: p.reply_count,
      comments: db().postComments
        .filter((c) => c.post_id === p.id)
        .map((c) => ({ id: c.id, who: getUser(c.author_id).short_name, body: c.body })),
      canSave: p.kind === "review",
    }));
}

export function getCurrentUserVM(): PersonVM {
  return person(me());
}

/** The trip-based posts you can write today, on top of general posts and questions. */
export interface PostingOptionsVM {
  live: { tripId: string; tripName: string; day: number; places: string[] } | null;
  review: { tripId: string; tripName: string } | null;
}

export function getPostingOptions(): PostingOptionsVM {
  const today = appToday();
  const mine = listMyTrips();
  const reviewed = new Set(db().posts.filter((p) => p.author_id === me() && p.kind === "review").map((p) => p.trip_id));
  // If trips overlap, the one that started last is where you are now.
  const live = mine
    .filter((t) => tripPosting(t, today) === "live")
    .sort((a, b) => b.start_date!.localeCompare(a.start_date!))[0];
  const review = mine
    .filter((t) => tripPosting(t, today) === "review" && !reviewed.has(t.id))
    .sort((a, b) => b.end_date!.localeCompare(a.end_date!))[0];
  return {
    live: live ? { tripId: live.id, tripName: live.name, day: daysBetween(live.start_date!, today) + 1, places: live.places } : null,
    review: review ? { tripId: review.id, tripName: review.name } : null,
  };
}

export interface NextTripVM {
  slug: string;
  name: string;
  daysAway: number | null;
  dates: string;
  route: string;
  members: PersonVM[];
  flightsBooked: number;
  staysBooked: number;
  staysPlanned: number;
  todosDue: number;
  sources: string[];
}

export function getNextTripSummary(): NextTripVM | null {
  const t = getNextTrip();
  if (!t) return null;
  const tb = db().bookings.filter((b) => b.trip_id === t.id);
  const flights = tb.filter((b) => b.kind === "flight").length;
  const stays = tb.filter((b) => b.kind === "stay").length;
  return {
    slug: t.slug,
    name: t.name,
    daysAway: daysUntilTrip(t),
    dates: tripDatesLabel(t),
    route: t.places.join(" → "),
    members: getTripMembers(t.id).map((u) => ({ ...person(u.id), fg: undefined, tone: u.id === me() ? "var(--color-accent-bright)" : u.tone })),
    flightsBooked: flights,
    staysBooked: stays,
    staysPlanned: t.places.length,
    todosDue: countTodosDueSoon(t.id),
    sources: ["Airline email", "Hotel booking site", "Home rental app", "Rail pass receipt"],
  };
}

export interface TripCardVM {
  slug: string;
  stage: string;
  stageTone: (typeof STAGE_TONE)[Trip["stage"]];
  when: string;
  name: string;
  places: string;
  progress: number;
  status: string;
}

export function listTripCards(): TripCardVM[] {
  return listMyTrips().map((t) => ({
    slug: t.slug,
    stage: STAGE_LABEL[t.stage],
    stageTone: STAGE_TONE[t.stage],
    when: t.when_label,
    name: t.name,
    places: t.places.join(" · "),
    progress: t.progress_pct,
    status: tripStatusLine(t, db().bookings.filter((b) => b.trip_id === t.id).length),
  }));
}

export function listFriendsRightNow() {
  const friends = new Set(listFriendIds());
  return db().friendActivity.filter((a) => friends.has(a.user_id)).map((a) => ({ id: a.id, person: person(a.user_id), action: a.action, meta: a.meta }));
}
