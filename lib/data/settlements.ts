import type { Settlement } from "./types";

/** One example row, so the generator can infer column types. It isn't seeded. */
export const settlements: Settlement[] = [
  { id: "settle_example", trip_id: "trip_japan", from_user_id: "sophie", to_user_id: "matthew", amount_cents: 1000, currency: "AUD", settled_at: "2026-11-06T09:00:00Z" },
];
