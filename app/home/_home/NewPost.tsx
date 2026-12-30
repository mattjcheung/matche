"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button, ChipToggle, Dialog, Icon } from "@/components";
import form from "@/components/Form.module.css";
import { cx } from "@/lib/cx";
import { createPost } from "@/lib/actions";
import { REVIEW_WINDOW_DAYS } from "@/lib/data/posting";
import type { PostingOptionsVM } from "@/lib/data/queries/home";
import type { PostKind } from "@/lib/data/types";

const RATINGS = [1, 2, 3, 4, 5];

const PLACEHOLDER: Record<PostKind, string> = {
  update: "What’s on your mind?",
  question: "e.g. Any tips for 10 days in Vietnam?",
  live: "What did you get up to today?",
  review: "What was the highlight? What would you do differently?",
};

export function NewPost({ options, onPosted }: { options: PostingOptionsVM; onPosted: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Icon name="plus" size={18} strokeWidth={2} /> Post
      </Button>
      {open && (
        <Dialog title="Create a post" onClose={() => setOpen(false)}>
          <PostForm
            options={options}
            onDone={() => {
              setOpen(false);
              onPosted();
            }}
          />
        </Dialog>
      )}
    </>
  );
}

function PostForm({ options: { live, review }, onDone }: { options: PostingOptionsVM; onDone: () => void }) {
  const [kind, setKind] = useState<PostKind>("update");
  const [body, setBody] = useState("");
  const [place, setPlace] = useState(live?.places.length === 1 ? live.places[0] : "");
  const [rating, setRating] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSave] = useTransition();

  const kinds: Array<{ value: PostKind; label: string }> = [
    { value: "update", label: "General" },
    { value: "question", label: "Ask for ideas" },
    ...(live ? [{ value: "live" as const, label: "Daily recap" }] : []),
    ...(review ? [{ value: "review" as const, label: "Trip review" }] : []),
  ];

  const hint =
    kind === "live" && live
      ? `Day ${live.day} of ${live.tripName}`
      : kind === "review" && review
        ? `Your review of ${review.tripName}`
        : !live && !review
          ? `You can also post daily recaps during a trip, and a review for ${REVIEW_WINDOW_DAYS} days after it.`
          : null;

  function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (kind === "review" && !rating) return setError("Give the trip a rating.");
    startSave(async () => {
      const res = await createPost({
        kind,
        body,
        ...(kind === "live" && live && { tripId: live.tripId, place }),
        ...(kind === "review" && review && { tripId: review.tripId, rating }),
      });
      if (!res.ok) return setError(res.error);
      onDone();
    });
  }

  return (
    <form onSubmit={save} className={form.form}>
      <div className={form.field} role="group" aria-label="Type of post">
        <div className={form.chips}>
          {kinds.map((k) => (
            <ChipToggle key={k.value} variant="primary" selected={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </ChipToggle>
          ))}
        </div>
        {hint && <span className={form.hint}>{hint}</span>}
      </div>

      {kind === "live" && live && (
        <label className={form.field}>
          Where are you today? (optional)
          <input className={form.input} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={80} list="post-places" placeholder="e.g. Ubud, Bali" />
          <datalist id="post-places">
            {live.places.map((p) => (
              <option key={p} value={p} />
            ))}
          </datalist>
        </label>
      )}

      {kind === "review" && (
        <div className={form.field} role="group" aria-label="Rating out of 5">
          Rating
          <div className={form.chips}>
            {RATINGS.map((n) => (
              <ChipToggle key={n} variant="primary" selected={rating === n} aria-label={`${n} out of 5`} onClick={() => setRating(n)}>
                {n} ★
              </ChipToggle>
            ))}
          </div>
        </div>
      )}

      <label className={form.field}>
        Your post
        <textarea
          className={cx(form.input, form.textarea)}
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          maxLength={4000}
          placeholder={PLACEHOLDER[kind]}
        />
      </label>

      {error && (
        <p role="alert" className={form.error}>
          {error}
        </p>
      )}
      <Button type="submit" size="lg" block disabled={saving || !body.trim()} aria-busy={saving}>
        {saving ? "Posting…" : "Post"}
      </Button>
    </form>
  );
}
