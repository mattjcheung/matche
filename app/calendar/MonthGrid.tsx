"use client";

import { useState } from "react";
import { ChipToggle, Display, Eyebrow, Icon, IconButton, Muted } from "@/components";
import type { CalendarMonthVM, CalendarPlacesVM } from "@/lib/data/queries/calendar";
import { UNIVERSAL, type ImportantDate } from "@/lib/data/important_dates";
import { cx } from "@/lib/cx";
import { formatDate, formatDateRange, formatDayMonth } from "@/lib/format";
import styles from "./page.module.css";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STAY_CLASS = { booked: styles.stayBooked, hoped: styles.stayHoped, trip: styles.stayHoped };

interface Props {
  title: string;
  months: CalendarMonthVM[];
  initial: number;
  today: string;
  places: CalendarPlacesVM;
}

export function MonthGrid({ title, months, initial, today, places }: Props) {
  const [i, setI] = useState(initial);
  const [hidden, setHidden] = useState<string[]>([]);
  const month = months[i];
  if (!month) return null;

  const first = `${month.key}-01`;
  const last = month.cells.findLast((c) => c.iso)!.iso!;
  const dates = places.places
    .filter((p) => !hidden.includes(p.code))
    .flatMap((p) => p.dates)
    .filter((d) => d.start <= last && d.end >= first)
    // Longer periods first, so their bars line up along the week.
    .sort((a, b) => Number(b.kind === "busy") - Number(a.kind === "busy") || a.start.localeCompare(b.start));

  return (
    <>
      <div className={styles.calHead}>
        <div>
          <Eyebrow className={styles.eyebrow}>{title}</Eyebrow>
          <Display as="h1" size="page" id="cal-h">
            <span aria-live="polite">{month.label}</span>
          </Display>
        </div>
        <div className={styles.monthNav}>
          <IconButton aria-label="Previous month" disabled={i === 0} onClick={() => setI(i - 1)} className={styles.navButton}>
            <Icon name="chevron-left" size={18} strokeWidth={2} />
          </IconButton>
          <IconButton aria-label="Next month" disabled={i === months.length - 1} onClick={() => setI(i + 1)} className={styles.navButton}>
            <Icon name="chevron-right" size={18} strokeWidth={2} />
          </IconButton>
        </div>
      </div>

      {places.places.length > 0 && (
        <div role="group" aria-label="Show important dates for" className={styles.toggles}>
          <span className={styles.togglesLabel}>Important dates</span>
          {places.places.map((p) => (
            <ChipToggle
              key={p.code}
              size="sm"
              selected={!hidden.includes(p.code)}
              onClick={() => setHidden((h) => (h.includes(p.code) ? h.filter((x) => x !== p.code) : [...h, p.code]))}
            >
              <span className={cx(styles.dot, styles[`place_${p.code}`])} aria-hidden="true" />
              {p.name}
              {p.home && " · home"}
            </ChipToggle>
          ))}
        </div>
      )}
      {places.missing.length > 0 && <Muted size={13}>We don’t have holiday dates for {places.missing.join(", ")} yet.</Muted>}

      <div className={styles.gridWrap}>
        <div className={styles.grid}>
          <div className={styles.weekdays} aria-hidden="true">
            {WEEKDAYS.map((w) => (
              <div key={w} className={styles.weekday}>
                {w}
              </div>
            ))}
          </div>
          <div className={styles.cells}>
            {month.cells.map((c, k) => (
              <div key={c.iso ?? `blank-${k}`} className={cx(styles.cell, !c.iso && styles.cellEmpty)}>
                {c.day && (
                  <div className={styles.cellTop}>
                    <span className={cx(styles.cellNum, c.iso === today && styles.cellToday)} aria-current={c.iso === today ? "date" : undefined}>
                      {c.day}
                    </span>
                    {c.journal && <span className={styles.journalDot} title="Journal entry" aria-label="Journal entry" role="img" />}
                  </div>
                )}
                {c.iso && dates.filter((d) => d.start <= c.iso! && c.iso! <= d.end).map((d) => <DateMark key={`${d.place}${d.kind}${d.start}${d.title}`} date={d} iso={c.iso!} newWeek={k % 7 === 0} />)}
                {c.stay && <div className={cx(styles.stay, STAY_CLASS[c.stay.kind])}>{c.stay.label}</div>}
                {c.chips.map((ch, n) => (
                  <div key={n} className={cx(styles.chip, styles[`chip_${ch.kind}`])}>
                    {ch.text}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {places.places.length > 0 && (
        <section aria-labelledby="dates-h" className={styles.dateList}>
          <h2 id="dates-h" className={styles.keyHeading}>
            Important dates in {month.label}
          </h2>
          {first > places.coveredTo || last < places.coveredFrom ? (
            <Muted size={14}>
              We only have holiday dates from {formatDate(places.coveredFrom)} to {formatDate(places.coveredTo)} so far.
            </Muted>
          ) : dates.length === 0 ? (
            <Muted size={14}>None for the places you’re showing.</Muted>
          ) : (
            <ul className={styles.dateRows}>
              {[...dates].sort((a, b) => a.start.localeCompare(b.start)).map((d) => (
                <li key={`${d.place}${d.kind}${d.start}${d.title}`} className={styles.dateRow}>
                  <span className={cx(styles.dot, styles[`place_${d.place}`])} aria-hidden="true" />
                  <span className={styles.dateWhen}>{d.start === d.end ? formatDayMonth(d.start) : formatDateRange(d.start, d.end)}</span>
                  <span>
                    {d.title}
                    {d.place !== UNIVERSAL && <span className={styles.datePlace}> · {d.place}</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

/** A holiday, or one day of a longer period (named once per week). */
function DateMark({ date: d, iso, newWeek }: { date: ImportantDate; iso: string; newWeek: boolean }) {
  const named = iso === d.start || newWeek || iso.endsWith("-01");
  return (
    <div className={cx(styles.chip, styles[`place_${d.place}`], d.kind === "busy" && styles.busy)} title={d.title}>
      {named ? (d.place === UNIVERSAL ? d.title : `${d.place}: ${d.title}`) : <span className="visually-hidden">{d.title}</span>}
    </div>
  );
}
