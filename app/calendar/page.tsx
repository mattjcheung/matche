import type { Metadata } from "next";
import { ButtonLink, Card, Display, Muted, PageShell } from "@/components";
import { getCalendar, getCalendarPlaces, listCalendarTrips, listCurrentTrips } from "@/lib/data/queries/calendar";
import { listTodoVMs } from "@/lib/data/queries/ontrip";
import { cx } from "@/lib/cx";
import { HomeCountry } from "./HomeCountry";
import { MonthGrid } from "./MonthGrid";
import styles from "./page.module.css";
import { appToday, loadDb, viewer } from "@/lib/data/db";
import { needsFor } from "@/lib/data/queries/needs";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  await loadDb(needsFor("calendar", "ontrip"));
  const { trips, single } = listCalendarTrips((await searchParams).trip);
  const months = getCalendar(trips);
  const places = getCalendarPlaces(single ? trips : listCurrentTrips());
  const todos = listTodoVMs(trips.map((t) => t.id));
  // Open on the next trip, or this month when there isn't one.
  const today = appToday();
  const start = trips[0]?.start_date ?? today;
  const month = (!single && start < today ? today : start).slice(0, 7);
  const initial = Math.max(0, months.findIndex((m) => m.key === month));
  const title = trips.length === 1 ? trips[0].name : "Your calendar";

  return (
    <PageShell viewer={viewer()} row>
      <aside className={styles.side}>
        {trips.length === 0 && (
          <Card as="section" aria-labelledby="none-h" dashed padding="lg" gap={12}>
            <Display as="h2" size="sm" id="none-h">
              Nothing planned yet
            </Display>
            <Muted size={14}>Your calendar is empty. Use the holidays and busy periods to pick your dates, then start a trip.</Muted>
            <ButtonLink href="/trips/new" className={styles.alignStart}>
              Start a trip
            </ButtonLink>
          </Card>
        )}

        {!places.homeCountry && <HomeCountry />}

        {todos.length > 0 && (
          <Card as="section" aria-labelledby="todo-h" padding="lg" gap={14}>
            <Display as="h2" size="sm" id="todo-h">
              To-do by date
            </Display>
            <ul className={styles.todos}>
              {todos.map((t) => (
                <li key={t.id} className={cx(styles.todo, t.auto && styles.todoAuto)}>
                  <div className={styles.dateBox}>
                    <span className={styles.dateMon}>{t.mon}</span>
                    <span className={styles.dateDay}>{t.day}</span>
                  </div>
                  <div className={styles.minw0}>
                    <p className={styles.todoTitle}>{t.title}</p>
                    <Muted size={13} className={styles.todoNote}>
                      {t.note}
                    </Muted>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card as="section" aria-labelledby="key-h" padding="lg" gap={12}>
          <h2 id="key-h" className={styles.keyHeading}>
            Key
          </h2>
          <div className={styles.keyRow}>
            <span className={cx(styles.swatch, styles.place_ALL)} />
            Universal holiday
          </div>
          <div className={styles.keyRow}>
            <span className={cx(styles.swatch, styles.swHoliday)} />
            Public holiday
          </div>
          <div className={styles.keyRow}>
            <span className={cx(styles.swatch, styles.swBusy)} />
            Busy period
          </div>
          {trips.length > 0 && (
            <>
              <div className={styles.keyRow}>
                <span className={cx(styles.swatch, styles.swHoped)} />
                Trip dates, no stay booked
              </div>
              <div className={styles.keyRow}>
                <span className={cx(styles.swatch, styles.swBooked)} />
                Booked stay
              </div>
              <div className={styles.keyRow}>
                <span className={cx(styles.swatch, styles.swTravel)} />
                Travel
              </div>
              <div className={styles.keyRow}>
                <span className={styles.swJournal} />
                Journal entry
              </div>
            </>
          )}
        </Card>
      </aside>

      <section aria-labelledby="cal-h" className={styles.main}>
        <MonthGrid key={`${trips.map((t) => t.id).join()} ${month}`} title={title} months={months} initial={initial} today={today} places={places} />
      </section>
    </PageShell>
  );
}
