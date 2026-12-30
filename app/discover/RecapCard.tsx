"use client";

import { useState } from "react";
import { Icon, MediaPlaceholder, PlayDisc, Tag } from "@/components";
import { cx } from "@/lib/cx";
import type { RecapItemVM } from "@/lib/data/queries/discover";
import styles from "./page.module.css";

export function RecapCard({ recap: r }: { recap: RecapItemVM }) {
  const [saved, setSaved] = useState(false);
  return (
    <article className={styles.recap}>
      <MediaPlaceholder tone={r.tone} aspect="9 / 13" radius={0} align="between" className={styles.media}>
        <Tag tone="overlay" className={styles.duration}>
          {r.duration}
        </Tag>
        <PlayDisc label={`Play “${r.title}”`} />
        <h3 className={styles.recapTitle}>{r.title}</h3>
      </MediaPlaceholder>
      <div className={styles.recapFoot}>
        <div className={styles.recapWho}>
          <strong>{r.who}</strong>
          <p className={styles.recapMeta}>{r.meta}</p>
        </div>
        <button
          type="button"
          className={cx(styles.save, saved && styles.saved)}
          aria-pressed={saved}
          aria-label={saved ? "Saved to wishlist" : `Save “${r.title}” to wishlist`}
          onClick={() => setSaved((v) => !v)}
        >
          <Icon name="bookmark" size={22} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}
