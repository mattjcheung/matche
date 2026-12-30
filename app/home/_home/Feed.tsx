"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Avatar, ChipToggle, Display, Icon, MediaPlaceholder, PlayDisc, Tag } from "@/components";
import type { TagTone } from "@/components/Chip";
import type { FeedPostVM, PersonVM, PostingOptionsVM } from "@/lib/data/queries/home";
import type { PostKind } from "@/lib/data/types";
import { cx } from "@/lib/cx";
import { NewPost } from "./NewPost";
import styles from "./Feed.module.css";
import layout from "./home.module.css";

type Filter = "all" | PostKind;

const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "All activity" },
  { id: "live", label: "On a trip" },
  { id: "review", label: "Trip reviews" },
  { id: "question", label: "Asking for ideas" },
  { id: "update", label: "General" },
];

const BADGE: Record<PostKind, { label: string; tone: TagTone } | null> = {
  live: { label: "Daily recap", tone: "primary" },
  review: { label: "Trip review", tone: "dark" },
  question: { label: "Asking for ideas", tone: "accent" },
  update: null,
};

/** The left rail (filters) and centre column (posts) of the feed page. */
export function Feed({
  me,
  posts,
  posting,
  nextTrip,
}: {
  me: PersonVM;
  posts: FeedPostVM[];
  posting: PostingOptionsVM;
  /** Card shown above the filters. */
  nextTrip: ReactNode;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const topRef = useRef<HTMLElement>(null);
  const visible = posts.filter((p) => filter === "all" || p.kind === filter);

  function choose(f: Filter) {
    setFilter(f);
    // Further down the feed, go back up so the new results start in view.
    const top = topRef.current;
    if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <aside className={layout.left} aria-label="Filters">
        <div className={layout.sticky}>
          {nextTrip}
          <div role="group" aria-label="Filter feed" className={styles.railFilters}>
            <p className={styles.railLabel}>Show</p>
            {FILTERS.map((f) => (
              <button key={f.id} type="button" aria-pressed={filter === f.id} className={styles.railFilter} onClick={() => choose(f.id)}>
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <main ref={topRef} className={layout.center}>
        <div className={styles.feedHead}>
          <Display as="h1" size="lg">
            Feed
          </Display>
          <NewPost options={posting} onPosted={() => choose("all")} />
        </div>

        {/* Same filters, for screens too narrow for the left rail. */}
        <div role="group" aria-label="Filter feed" className={styles.filters}>
          {FILTERS.map((f) => (
            <ChipToggle key={f.id} size="sm" selected={filter === f.id} onClick={() => choose(f.id)}>
              {f.label}
            </ChipToggle>
          ))}
        </div>

        <div className={styles.stream}>
          {visible.map((p) => (
            <FeedPost key={p.id} post={p} me={me} />
          ))}
          {visible.length > 0 ? (
            <p className={styles.end}>You’re all caught up ✓</p>
          ) : (
            <p className={styles.empty}>{posts.length > 0 ? "Nothing here yet." : "Nothing here yet. Posts from you and your friends will show up here."}</p>
          )}
        </div>
      </main>
    </>
  );
}

/* ------------------------------------------------------------------ Post */

function FeedPost({ post: p, me }: { post: FeedPostVM; me: PersonVM }) {
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [burst, setBurst] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [myComments, setMyComments] = useState<Array<{ id: string; body: string }>>([]);
  const [reply, setReply] = useState("");
  const replyRef = useRef<HTMLInputElement>(null);
  const replyId = useId();
  const badge = BADGE[p.kind];
  const photo = p.media.find((m) => m.kind === "photo");
  const video = p.media.find((m) => m.kind === "video");
  const likes = p.likes + (liked ? 1 : 0);
  const long = p.body.length > 220;
  const comments = showComments ? p.comments : p.comments.slice(0, 2);

  function doubleTapLike() {
    setLiked(true);
    setBurst((n) => n + 1);
  }

  function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return;
    setMyComments((c) => [...c, { id: `local-${c.length}`, body: reply.trim() }]);
    setReply("");
  }

  const media = p.review && p.media.length > 0 ? (
    <div className={styles.tiles}>
      {p.media.slice(0, 4).map((m, i, arr) => (
        <MediaPlaceholder key={i} tone={m.tone} aspect="1 / 1" radius={0} align="center">
          {i === arr.length - 1 && p.review?.moreCount ? <span className={styles.more}>+{p.review.moreCount}</span> : null}
        </MediaPlaceholder>
      ))}
    </div>
  ) : video ? (
    <MediaPlaceholder tone={video.tone} aspect="4 / 5" radius={0} align="center">
      {video.duration && (
        <span className={styles.videoLength}>
          <Tag tone="overlay">{video.duration}</Tag>
        </span>
      )}
      <PlayDisc label="Play video" />
    </MediaPlaceholder>
  ) : photo ? (
    <MediaPlaceholder tone={photo.tone} aspect="4 / 5" radius={0} caption="[Photo]" />
  ) : null;

  return (
    <article className={styles.post} aria-labelledby={`${p.id}-who`}>
      <header className={styles.postHead}>
        <Link href={`/friends/${p.author.id}`} className={styles.avatarLink} tabIndex={-1} aria-hidden="true">
          <Avatar initials={p.author.initials} tone={p.author.tone} fg={p.author.fg} size={40} />
        </Link>
        <div className={styles.postWho}>
          <p className={styles.postName} id={`${p.id}-who`}>
            <strong>{p.author.name}</strong>
            {badge && (
              <Tag tone={badge.tone} className={styles.badge}>
                {badge.label}
              </Tag>
            )}
          </p>
          <p className={styles.postMeta}>
            {p.context ? `${p.context} · ` : ""}
            {p.time}
          </p>
        </div>
        <button type="button" className={styles.more_btn} aria-label="More options">
          <span aria-hidden="true">•••</span>
        </button>
      </header>

      {p.review && (
        <div className={styles.reviewHead}>
          <p className={styles.reviewTitle}>{p.review.title}</p>
          <p className={styles.postMeta}>{p.review.meta}</p>
        </div>
      )}

      {media && (
        <div className={styles.media} onDoubleClick={doubleTapLike}>
          {media}
          {burst > 0 && (
            <span key={burst} className={styles.heartBurst} aria-hidden="true">
              <Icon name="heart" size={96} fill="currentColor" strokeWidth={0} />
            </span>
          )}
        </div>
      )}

      <div className={styles.actionBar}>
        <button
          type="button"
          className={cx(styles.action, liked && styles.liked)}
          aria-pressed={liked}
          aria-label={liked ? "Unlike" : "Like"}
          onClick={() => setLiked((v) => !v)}
        >
          <Icon name="heart" size={24} fill={liked ? "currentColor" : "none"} />
        </button>
        <button type="button" className={styles.action} aria-label="Comment" onClick={() => replyRef.current?.focus()}>
          <Icon name="message" size={24} />
        </button>
        <button type="button" className={styles.action} aria-label="Share">
          <Icon name="share" size={22} />
        </button>
        <button
          type="button"
          className={cx(styles.action, styles.saveAction, saved && styles.saved)}
          aria-pressed={saved}
          aria-label={p.canSave ? (saved ? "Saved to wishlist" : "Save trip to wishlist") : saved ? "Saved" : "Save"}
          onClick={() => setSaved((v) => !v)}
        >
          <Icon name="bookmark" size={22} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className={styles.postBody}>
        <p className={styles.likes}>
          {likes.toLocaleString()} {likes === 1 ? "like" : "likes"}
        </p>
        <p className={cx(styles.caption, styles[`body_${p.emphasis}`], long && !expanded && styles.clamped)}>
          {!media && !p.review ? null : <strong>{p.author.name} </strong>}
          {p.body}
        </p>
        {long && !expanded && (
          <button type="button" className={styles.textBtn} onClick={() => setExpanded(true)}>
            more
          </button>
        )}

        {p.replies > comments.length && !showComments && p.comments.length > 0 && (
          <button type="button" className={styles.textBtn} onClick={() => setShowComments(true)}>
            View all {p.replies} comments
          </button>
        )}
        {(comments.length > 0 || myComments.length > 0) && (
          <ul className={styles.comments}>
            {comments.map((c) => (
              <li key={c.id} className={styles.comment}>
                <strong>{c.who}</strong> {c.body}
              </li>
            ))}
            {myComments.map((c) => (
              <li key={c.id} className={styles.comment}>
                <strong>{me.name}</strong> {c.body}
              </li>
            ))}
          </ul>
        )}

        <form className={styles.replyRow} onSubmit={sendReply}>
          <label htmlFor={replyId} className="visually-hidden">
            Add a comment
          </label>
          <input
            ref={replyRef}
            id={replyId}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={p.kind === "question" ? "Share a tip…" : "Add a comment…"}
            className={styles.replyInput}
            autoComplete="off"
          />
          {reply.trim() && (
            <button type="submit" className={styles.replySend}>
              Post
            </button>
          )}
        </form>
      </div>
    </article>
  );
}
