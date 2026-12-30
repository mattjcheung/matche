"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { daysBetween, formatDayMonth, isISODate } from "@/lib/format";
import { todayIn } from "@/lib/data/clock";
import { tripPosting } from "@/lib/data/posting";
import { PLACE_NAME } from "@/lib/data/important_dates";
import { createServerSupabase } from "@/lib/supabase/server";
import {
  BOOKING_KINDS,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  type BookingKind,
  type CurrencyCode,
  type ExpenseCategory,
  type PostKind,
  type TripBudget,
  type TripDateMode,
} from "@/lib/data/types";
import type { JournalVisibility } from "@/lib/data/types.ontrip";

/**
 * Writes. Each runs as the signed-in Clerk user, so Supabase row-level
 * security decides what's allowed (see supabase/migrations/0001_init.sql).
 */

async function session() {
  const { userId } = await auth();
  if (!userId) redirect("/sign-in");
  return { userId, sb: createServerSupabase() };
}

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

/* ------------------------------------------------------------------ posts */

export interface CreatePostInput {
  kind: PostKind;
  body: string;
  /** Daily recaps and trip reviews. */
  tripId?: string;
  /** Daily recaps: where you are today (optional). */
  place?: string;
  /** Trip reviews: 1–5. */
  rating?: number;
}

const TRIP_POST_ERROR = {
  live: "You can only post a daily recap while you’re on the trip.",
  review: "You can only review a trip that has just finished.",
} as const;

export async function createPost(input: CreatePostInput) {
  const { kind } = input;
  const body = input.body.trim();
  if (!["update", "question", "live", "review"].includes(kind)) return { ok: false as const, error: "Pick a type of post." };
  if (!body) return { ok: false as const, error: "Write something first." };
  if (body.length > 4000) return { ok: false as const, error: "Posts can be up to 4,000 characters." };
  const s = await session();
  const { userId, sb } = s;

  let trip: { trip_id: string | null; trip_day: number | null; place: string | null; review_title: string | null; review_meta: string | null } = {
    trip_id: null,
    trip_day: null,
    place: null,
    review_title: null,
    review_meta: null,
  };
  if (kind === "live" || kind === "review") {
    const tripId = input.tripId ?? "";
    // Friends can see each other's trips, so check they're actually on this one.
    if (!(await tripMemberIds(s, tripId))) return { ok: false as const, error: "You’re not on this trip." };
    const { data: t, error: readError } = await sb.from("trips").select("name, stage, start_date, end_date, places").eq("id", tripId).maybeSingle();
    if (readError) return { ok: false as const, error: readError.message };
    const today = todayIn((await headers()).get("x-vercel-ip-timezone"));
    if (!t || tripPosting(t, today) !== kind) return { ok: false as const, error: TRIP_POST_ERROR[kind] };

    if (kind === "live") {
      trip = { ...trip, trip_id: tripId, trip_day: daysBetween(t.start_date, today) + 1, place: input.place?.trim().slice(0, 80) || null };
    } else {
      const rating = input.rating ?? 0;
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false as const, error: "Give the trip a rating." };
      const { data: existing, error: existingError } = await sb.from("posts").select("id").eq("author_id", userId).eq("trip_id", tripId).eq("kind", "review").limit(1);
      if (existingError) return { ok: false as const, error: existingError.message };
      if (existing.length) return { ok: false as const, error: "You’ve already reviewed this trip." };
      const days = daysBetween(t.start_date, t.end_date) + 1;
      const places = (t.places as string[]).join(", ");
      trip = {
        ...trip,
        trip_id: tripId,
        review_title: [t.name, `${days} ${days === 1 ? "day" : "days"}`, places !== t.name && places].filter(Boolean).join(" · "),
        review_meta: `Rated ${rating} / 5`,
      };
    }
  }

  const { error } = await sb.from("posts").insert({
    id: newId("post"),
    author_id: userId,
    kind,
    ...trip,
    body,
    emphasis: "normal",
    media: [],
    review_more_count: null,
    like_count: 0,
    reply_count: 0,
    created_at: new Date().toISOString(),
  });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/home");
  return { ok: true as const };
}

/* ------------------------------------------------------------------ trips */

export interface CreateTripInput {
  places: string[];
  dateMode: TripDateMode;
  start: string | null;
  end: string | null;
  whenLabel: string;
  friendIds: string[];
  styles: string[];
  budget: TripBudget;
  name: string;
}

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "trip";

export async function createTrip(input: CreateTripInput) {
  const places = input.places.map((p) => p.trim()).filter(Boolean).slice(0, 20);
  if (places.length === 0) return { ok: false as const, error: "Add at least one place." };
  const dated = input.dateMode === "exact";
  if (dated) {
    if (!isISODate(input.start) || !isISODate(input.end)) return { ok: false as const, error: "Add both a leave and a return date." };
    if (input.start > input.end) return { ok: false as const, error: "Your return date is before you leave." };
  }
  const { userId, sb } = await session();

  const id = newId("trip");
  const slug = `${slugify(input.name || places.join(" "))}-${id.slice(-6)}`;
  const now = new Date().toISOString();

  const { error } = await sb.from("trips").insert({
    id,
    slug,
    owner_id: userId,
    name: (input.name || places.join(" & ")).slice(0, 120),
    stage: "planning",
    date_mode: input.dateMode,
    start_date: dated ? input.start : null,
    end_date: dated ? input.end : null,
    when_label: input.whenLabel || (input.dateMode === "none" ? "Someday" : "Dates TBC"),
    places,
    country: places.length === 1 ? places[0] : null,
    styles: input.styles.slice(0, 10),
    budget: input.budget,
    progress_pct: 5,
    status_line: "Just created · nothing booked yet",
    created_at: now,
  });
  if (error) return { ok: false as const, error: error.message };

  const members = [
    { trip_id: id, user_id: userId, role: "owner", joined_at: now },
    ...input.friendIds.filter((f) => f !== userId).map((f) => ({ trip_id: id, user_id: f, role: "member", joined_at: now })),
  ];
  const { error: memberError } = await sb.from("trip_members").insert(members);
  if (memberError) return { ok: false as const, error: memberError.message };

  revalidatePath("/home");
  redirect(`/trips/${slug}`);
}

/** Today in the time zone furthest ahead, so nobody's own "today" is refused. */
const latestToday = () => new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);

export interface UpdateTripInput {
  id: string;
  name: string;
  places: string[];
  country: string;
  /** Both dates, or "" for both when undecided. */
  start: string;
  end: string;
}

export async function updateTrip(input: UpdateTripInput) {
  const name = input.name.trim().slice(0, 120);
  const places = input.places.map((p) => p.trim()).filter(Boolean).slice(0, 20);
  if (!name) return { ok: false as const, error: "Give the trip a name." };
  if (places.length === 0) return { ok: false as const, error: "Add at least one place." };
  const dated = Boolean(input.start || input.end);
  if (dated && (!isISODate(input.start) || !isISODate(input.end))) return { ok: false as const, error: "Add both dates, or clear both." };
  if (dated && input.start > input.end) return { ok: false as const, error: "The return date is before you leave." };

  const { userId, sb } = await session();
  const { data: trip, error: readError } = await sb.from("trips").select("stage, date_mode, start_date, when_label").eq("id", input.id).eq("owner_id", userId).maybeSingle();
  if (readError) return { ok: false as const, error: readError.message };
  if (!trip) return { ok: false as const, error: "Only the trip’s owner can edit it." };
  const completed = trip.stage === "completed";
  if (completed && !dated) return { ok: false as const, error: "A past trip needs its dates." };
  if (completed && input.end > latestToday()) return { ok: false as const, error: "A past trip can’t end in the future." };

  const { error } = await sb
    .from("trips")
    .update({
      name,
      places,
      country: input.country.trim().slice(0, 80) || null,
      start_date: dated ? input.start : null,
      end_date: dated ? input.end : null,
      date_mode: dated ? "exact" : trip.date_mode === "exact" ? "none" : trip.date_mode,
      // The label only shows on undated trips.
      when_label: !dated && trip.start_date ? "Dates TBC" : trip.when_label,
    })
    .eq("id", input.id);
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return { ok: true as const };
}

export async function deleteTrip(id: string) {
  const { userId, sb } = await session();
  const { data: trip, error: readError } = await sb.from("trips").select("id").eq("id", id).eq("owner_id", userId).maybeSingle();
  if (readError) return { ok: false as const, error: readError.message };
  if (!trip) return { ok: false as const, error: "Only the trip’s owner can delete it." };

  // Splits and stop plans don't cascade, and can't be reached once their parent has gone.
  for (const [parent, child, column] of [["expenses", "expense_splits", "expense_id"], ["trip_stops", "trip_stop_plans", "stop_id"]] as const) {
    const { data, error } = await sb.from(parent).select("id").eq("trip_id", id);
    if (error) return { ok: false as const, error: error.message };
    if (data.length === 0) continue;
    const { error: childError } = await sb.from(child).delete().in(column, data.map((r) => r.id));
    if (childError) return { ok: false as const, error: childError.message };
  }
  const { error } = await sb.from("trips").delete().eq("id", id);
  if (error) return { ok: false as const, error: error.message };
  // Not the trip page itself: it would 404 before the browser moves on.
  for (const path of ["/trips", "/home", "/calendar", "/costs", "/me"]) revalidatePath(path);
  return { ok: true as const };
}

export interface AddPastTripInput {
  places: string[];
  country: string;
  name: string;
  start: string;
  end: string;
  friendIds: string[];
  styles: string[];
}

/** Log a trip that has already happened. It's saved as completed. */
export async function addPastTrip(input: AddPastTripInput) {
  const places = input.places.map((p) => p.trim()).filter(Boolean).slice(0, 20);
  if (places.length === 0) return { ok: false as const, error: "Add at least one place." };
  if (!isISODate(input.start) || !isISODate(input.end)) return { ok: false as const, error: "Add the dates you left and got back." };
  if (input.start > input.end) return { ok: false as const, error: "The return date is before you left." };
  if (input.end > latestToday()) return { ok: false as const, error: "This trip hasn’t finished yet. Use Start a trip for upcoming ones." };
  const { userId, sb } = await session();

  const id = newId("trip");
  const name = (input.name.trim() || places.join(" & ")).slice(0, 120);
  const now = new Date().toISOString();

  const { error } = await sb.from("trips").insert({
    id,
    slug: `${slugify(name)}-${id.slice(-6)}`,
    owner_id: userId,
    name,
    stage: "completed",
    date_mode: "exact",
    start_date: input.start,
    end_date: input.end,
    when_label: "",
    places,
    country: input.country.trim().slice(0, 80) || null,
    styles: input.styles.slice(0, 10),
    budget: null,
    progress_pct: 100,
    status_line: "Trip complete",
    created_at: now,
  });
  if (error) return { ok: false as const, error: error.message };

  const { error: memberError } = await sb.from("trip_members").insert([
    { trip_id: id, user_id: userId, role: "owner", joined_at: now },
    ...input.friendIds.filter((f) => f !== userId).map((f) => ({ trip_id: id, user_id: f, role: "member", joined_at: now })),
  ]);
  if (memberError) return { ok: false as const, error: memberError.message };

  revalidatePath("/trips");
  revalidatePath("/home");
  revalidatePath("/me");
  return { ok: true as const };
}

/* --------------------------------------------------- expenses & bookings */

type Session = Awaited<ReturnType<typeof session>>;

/** Everyone on a trip, or null if the signed-in user isn't one of them. */
async function tripMemberIds({ sb, userId }: Session, tripId: string): Promise<Set<string> | null> {
  const { data } = await sb.from("trip_members").select("user_id").eq("trip_id", tripId);
  const ids = new Set((data ?? []).map((m) => m.user_id as string));
  return ids.has(userId) ? ids : null;
}

function revalidateTripPages() {
  for (const path of ["/costs", "/calendar", "/trips", "/home", "/me"]) revalidatePath(path);
  revalidatePath("/trips/[slug]", "page");
}

/** "1,234.5" → 123450. Null unless it's a positive amount with up to 2 decimals. */
function parseCents(amount: string): number | null {
  const m = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(amount.replace(/[,\s]/g, ""));
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) || null;
}

export interface AddExpenseInput {
  tripId: string;
  description: string;
  /** As typed, e.g. "45.50". */
  amount: string;
  currency: CurrencyCode;
  category: ExpenseCategory;
  date: string;
  paidBy: string;
  splitWith: string[];
}

export async function addExpense(input: AddExpenseInput) {
  const description = input.description.trim().slice(0, 200);
  const cents = parseCents(input.amount);
  const people = [...new Set(input.splitWith)];
  if (!description) return { ok: false as const, error: "Say what the expense was for." };
  if (cents === null) return { ok: false as const, error: "Enter an amount above zero, like 45.50." };
  if (!CURRENCIES.includes(input.currency) || !EXPENSE_CATEGORIES.includes(input.category)) return { ok: false as const, error: "Pick a currency and category." };
  if (!isISODate(input.date)) return { ok: false as const, error: "Add the date." };
  if (people.length === 0) return { ok: false as const, error: "Pick at least one person to split it with." };

  const s = await session();
  const members = await tripMemberIds(s, input.tripId);
  if (!members) return { ok: false as const, error: "You’re not on this trip." };
  if (!members.has(input.paidBy) || people.some((p) => !members.has(p))) return { ok: false as const, error: "Everyone on the expense must be on the trip." };

  // Totals and balances add amounts together, so a trip keeps one currency.
  const { data: existing, error: readError } = await s.sb.from("expenses").select("currency").eq("trip_id", input.tripId).limit(1);
  if (readError) return { ok: false as const, error: readError.message };
  if (existing[0] && existing[0].currency !== input.currency) return { ok: false as const, error: `This trip’s expenses are in ${existing[0].currency}. Convert the amount first.` };

  const id = newId("exp");
  const { error } = await s.sb.from("expenses").insert({
    id,
    trip_id: input.tripId,
    description,
    category: input.category,
    spent_on: input.date,
    amount_cents: cents,
    currency: input.currency,
    paid_by: input.paidBy,
  });
  if (error) return { ok: false as const, error: error.message };

  // Leftover cents go to the first people, so shares always add up to the total.
  const base = Math.floor(cents / people.length);
  const extra = cents % people.length;
  const { error: splitError } = await s.sb
    .from("expense_splits")
    .insert(people.map((user_id, i) => ({ expense_id: id, user_id, amount_cents: base + (i < extra ? 1 : 0) })));
  if (splitError) {
    await s.sb.from("expenses").delete().eq("id", id);
    return { ok: false as const, error: splitError.message };
  }
  revalidateTripPages();
  return { ok: true as const };
}

export async function removeExpense(id: string) {
  const { sb } = await session();
  // Splits first: their access rule looks up the expense.
  const { error: splitError } = await sb.from("expense_splits").delete().eq("expense_id", id);
  if (splitError) return { ok: false as const, error: splitError.message };
  const { data, error } = await sb.from("expenses").delete().eq("id", id).select("id");
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return data.length ? { ok: true as const } : { ok: false as const, error: "That expense has already gone." };
}

export interface SettleUpInput {
  tripId: string;
  /** The other person. */
  personId: string;
  theyPaidMe: boolean;
  amountCents: number;
  currency: CurrencyCode;
}

export async function settleUp(input: SettleUpInput) {
  if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0 || !CURRENCIES.includes(input.currency)) return { ok: false as const, error: "That amount doesn’t look right." };
  const s = await session();
  const members = await tripMemberIds(s, input.tripId);
  if (!members?.has(input.personId) || input.personId === s.userId) return { ok: false as const, error: "You both need to be on this trip." };
  const { error } = await s.sb.from("settlements").insert({
    id: newId("settle"),
    trip_id: input.tripId,
    from_user_id: input.theyPaidMe ? input.personId : s.userId,
    to_user_id: input.theyPaidMe ? s.userId : input.personId,
    amount_cents: input.amountCents,
    currency: input.currency,
    settled_at: new Date().toISOString(),
  });
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return { ok: true as const };
}

export async function removeSettlement(id: string) {
  const { sb } = await session();
  const { data, error } = await sb.from("settlements").delete().eq("id", id).select("id");
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return data.length ? { ok: true as const } : { ok: false as const, error: "That payment has already gone." };
}

export interface AddBookingInput {
  tripId: string;
  kind: BookingKind;
  title: string;
  startsOn: string;
  /** Check-out date for stays, otherwise "". */
  endsOn: string;
  /** "21:30", or "" when there's no time. */
  time: string;
  details: string;
  source: string;
  reference: string;
  paidBy: string;
}

/** "21:30" → "9:30pm". */
function clockLabel(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h) % 12 || 12}:${m}${Number(h) < 12 ? "am" : "pm"}`;
}

export async function addBooking(input: AddBookingInput) {
  const title = input.title.trim().slice(0, 200);
  const stay = input.kind === "stay";
  if (!BOOKING_KINDS.includes(input.kind)) return { ok: false as const, error: "Pick a type." };
  if (!title) return { ok: false as const, error: "Give the booking a name." };
  if (!isISODate(input.startsOn)) return { ok: false as const, error: "Add the date." };
  if (stay && (!isISODate(input.endsOn) || input.endsOn <= input.startsOn)) return { ok: false as const, error: "Check-out must be after check-in." };
  if (input.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time)) return { ok: false as const, error: "That time doesn’t look right." };

  const s = await session();
  const members = await tripMemberIds(s, input.tripId);
  if (!members) return { ok: false as const, error: "You’re not on this trip." };
  if (!members.has(input.paidBy)) return { ok: false as const, error: "Whoever paid must be on the trip." };

  const day = formatDayMonth(input.startsOn);
  const { error } = await s.sb.from("bookings").insert({
    id: newId("bk"),
    trip_id: input.tripId,
    kind: input.kind,
    title,
    subtitle: input.details.trim().slice(0, 200),
    starts_on: input.startsOn,
    ends_on: stay ? input.endsOn : null,
    // The calendar reads the time after the comma.
    when_label: stay ? `${day} – ${formatDayMonth(input.endsOn)}` : input.time ? `${day}, ${clockLabel(input.time)}` : day,
    source: input.source.trim().slice(0, 100) || "Added by hand",
    reference: input.reference.trim().slice(0, 100),
    paid_by: input.paidBy,
  });
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return { ok: true as const };
}

export async function removeBooking(id: string) {
  const { sb } = await session();
  const { data, error } = await sb.from("bookings").delete().eq("id", id).select("id");
  if (error) return { ok: false as const, error: error.message };
  revalidateTripPages();
  return data.length ? { ok: true as const } : { ok: false as const, error: "That booking has already gone." };
}

/* ---------------------------------------------------------------- profile */

/** Used by the calendar to pick which public holidays to show. */
export async function setHomeCountry(country: string) {
  if (!Object.values(PLACE_NAME).includes(country)) return { ok: false as const, error: "Pick a country from the list." };
  const { userId, sb } = await session();
  const { error } = await sb.from("users").update({ home_country: country }).eq("id", userId);
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/calendar");
  return { ok: true as const };
}

/* ---------------------------------------------------------------- journal */

export async function addJournalEntry(input: { tripId: string; body: string; visibility: JournalVisibility; date: string; place: string; localTime: string }) {
  const body = input.body.trim();
  if (!body) return { ok: false as const, error: "Write something first." };
  if (!isISODate(input.date) || !/^\d{2}:\d{2}$/.test(input.localTime)) return { ok: false as const, error: "Couldn’t tell what day this is for. Refresh and try again." };
  const { userId, sb } = await session();
  const { error } = await sb.from("journal_entries").insert({
    id: newId("je"),
    trip_id: input.tripId,
    author_id: userId,
    entry_date: input.date,
    local_time: input.localTime,
    place: input.place,
    body,
    visibility: input.visibility === "private" ? "private" : "group",
    like_count: 0,
    reply_count: 0,
    created_at: new Date().toISOString(),
  });
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/journal");
  revalidatePath("/calendar");
  return { ok: true as const };
}
