import { MONTHS_LONG, parseISODate } from "@/lib/format";
import type { ISODate } from "../types";
import { getNextTrip } from "./trips";
import { db, me } from "../db";

/** Volunteering queries, over `volunteer_opportunities` and `volunteer_trip_matches`. */

export interface VolunteerCard {
  id: string;
  tag: string;
  tone: string;
  title: string;
  where: string;
  commitment: string;
  fit: string;
  cta: string;
}

export interface VolunteeringView {
  intro: string;
  cards: VolunteerCard[];
}

export interface VolunteeringData {
  route: VolunteeringView;
  need: VolunteeringView;
}

/** "29 March – 14 April". */
function longDayMonthRange(start: ISODate, end: ISODate): string {
  const f = (d: ISODate) => {
    const dt = parseISODate(d);
    return `${dt.getUTCDate()} ${MONTHS_LONG[dt.getUTCMonth()]}`;
  };
  return `${f(start)} – ${f(end)}`;
}

/** Opportunities on the viewer's next trip, and places asking for help. */
export function getVolunteering(viewerId: string = me()): VolunteeringData {
  const next = getNextTrip(viewerId);
  const opp = (id: string) => db().volunteerOpportunities.find((o) => o.id === id);

  const routeCards: VolunteerCard[] = next
    ? db().volunteerTripMatches
        .filter((m) => m.trip_id === next.id)
        .flatMap((m) => {
          const o = opp(m.opportunity_id);
          return o
            ? [{ id: o.id, tag: o.category, tone: o.tone, title: o.title, where: o.location, commitment: o.commitment, fit: m.fit_note, cta: m.cta_label }]
            : [];
        })
    : [];

  const routeIntro =
    next && next.start_date && next.end_date
      ? `Short opportunities near your ${next.country ?? next.name} route, ${longDayMonthRange(next.start_date, next.end_date)}. Add one straight into your itinerary.`
      : "Add dates to a trip and short opportunities along your route will show up here.";

  const needCards: VolunteerCard[] = db().volunteerOpportunities
    .filter((o) => o.need_tag && o.need_rank !== null)
    .sort((a, b) => (a.need_rank ?? 0) - (b.need_rank ?? 0))
    .map((o) => ({
      id: o.id,
      tag: o.need_tag ?? o.category,
      tone: o.tone,
      title: o.title,
      where: o.location,
      commitment: o.commitment,
      fit: o.need_note ?? "",
      cta: o.need_cta ?? "Find out more",
    }));

  return {
    route: { intro: routeIntro, cards: routeCards },
    need: {
      intro: "Not travelling soon? These places are popular with Matche volunteers or are asking for help right now.",
      cards: needCards,
    },
  };
}
