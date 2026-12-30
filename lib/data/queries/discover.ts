import { db, getUser } from "../db";

/** Discover queries, over `featured_recaps`. Volunteering has its own module. */

export interface RecapItemVM {
  id: string;
  title: string;
  who: string;
  meta: string;
  duration: string;
  tone: string;
}

const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));

export function listFeaturedRecaps(): RecapItemVM[] {
  return db().featuredRecaps.map((r) => {
    const a = getUser(r.author_id);
    const who = a.name.includes("&") ? a.name : `${a.short_name} ${a.name.split(" ")[1]?.[0] ?? ""}.`;
    return { id: r.id, title: r.title, who, meta: `${r.country} · ${compact(r.save_count)} saves`, duration: r.duration_label, tone: r.cover_tone };
  });
}
