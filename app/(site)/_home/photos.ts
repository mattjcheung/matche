export type SceneArt = "peaks" | "coast" | "dunes" | "city" | "forest" | "island" | "temple" | "aurora";

export interface TravelPhoto {
  place: string;
  /** Illustration shown until `src` is set. */
  art: SceneArt;
  /** A real photo, e.g. "/travel/kyoto.jpg" for a file in public/travel/. */
  src?: string;
  /** Describe the real photo for screen readers when you add `src`. */
  alt?: string;
}

/** The landing page carousel, in order. Any number from 7 up works. */
export const TRAVEL_PHOTOS: TravelPhoto[] = [
  { place: "Kyoto, Japan", art: "temple" },
  { place: "Cusco, Peru", art: "peaks" },
  { place: "Lisbon, Portugal", art: "city" },
  { place: "Merzouga, Morocco", art: "dunes" },
  { place: "Cradle Mountain, Tasmania", art: "forest" },
  { place: "Vík, Iceland", art: "aurora" },
  { place: "Hạ Long Bay, Vietnam", art: "island" },
  { place: "Amalfi Coast, Italy", art: "coast" },
];
