export type FeatureId = "plan" | "bookings" | "ready" | "friends" | "costs" | "story";

export interface Feature {
  id: FeatureId;
  /** Short name shown beside the slide number. */
  label: string;
  title: string;
  body: string;
}

/** The landing page presentation, one entry per slide. */
export const FEATURES: Feature[] = [
  {
    id: "plan",
    label: "Plan",
    title: "Start with a place, not a spreadsheet",
    body: "Tell Matche where you’re dreaming of. It brings together the best time to go, what’s on and a first itinerary to shape with your group.",
  },
  {
    id: "bookings",
    label: "Bookings",
    title: "Every booking, in one timeline",
    body: "Flights, stays, trains and tickets sit side by side in the order you’ll need them, wherever you booked.",
  },
  {
    id: "ready",
    label: "Get ready",
    title: "Know what you need before you go",
    body: "Visas, passport rules, vaccinations and the dates to sort them by, matched to you and to where you’re headed.",
  },
  {
    id: "friends",
    label: "Friends",
    title: "Travel on good advice",
    body: "See which friends have been, who’s there now and who’ll be nearby. The best guide is someone you already trust.",
  },
  {
    id: "costs",
    label: "Costs",
    title: "Split the trip, not the friendship",
    body: "One running total for the whole group, so everyone knows where they stand and settling up takes a moment.",
  },
  {
    id: "story",
    label: "Remember",
    title: "Come home with the story",
    body: "A shared journal along the way, and a recap film made from the moments your group loved most.",
  },
];
