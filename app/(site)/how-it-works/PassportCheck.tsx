"use client";

import { useState } from "react";
import { Segmented } from "@/components/Segmented";
import { cx } from "@/lib/cx";
import styles from "./PassportCheck.module.css";

type Passport = "au" | "uk";

/** Sample trip only. Dates count back from a 12 June departure. */
const VISA: Record<Passport, { title: string; body: string; by: string; todo: boolean }> = {
  au: { title: "E-visa needed", body: "Apply online before you fly.", by: "Apply by 22 May", todo: true },
  uk: { title: "No visa for this trip", body: "Your 12-day stay is within the visa-free limit.", by: "Nothing to do", todo: false },
};

const SHARED = [
  { title: "Passport validity", body: "Needs at least six months left when you arrive.", by: "Check by 1 April" },
  { title: "Vaccinations", body: "Ask a travel clinic which ones suit your route.", by: "Book by 24 April" },
];

/** Shows how the to-do list changes with the passport you hold. */
export function PassportCheck() {
  const [passport, setPassport] = useState<Passport>("au");
  const visa = VISA[passport];

  return (
    <div className={styles.check}>
      <div className={styles.intro}>
        <h3>Same trip, different passport</h3>
        <p>Hold more than one? See which makes the trip simpler. Matche works out what each traveller needs, and by when.</p>
        <Segmented
          label="Passport"
          theme="dark"
          size="md"
          value={passport}
          onChange={setPassport}
          options={[
            { value: "au", label: "Australian" },
            { value: "uk", label: "British" },
          ]}
        />
      </div>

      <div className={styles.ticket}>
        <p className={styles.trip}>
          <strong>Vietnam</strong>
          12 to 24 June
        </p>
        <ul aria-live="polite">
          <li key={passport} className={cx(styles.item, styles.turn)}>
            <span>
              <strong>{visa.title}</strong>
              {visa.body}
            </span>
            <span className={cx(styles.by, !visa.todo && styles.done)}>{visa.by}</span>
          </li>
          {SHARED.map((s) => (
            <li key={s.title} className={styles.item}>
              <span>
                <strong>{s.title}</strong>
                {s.body}
              </span>
              <span className={styles.by}>{s.by}</span>
            </li>
          ))}
        </ul>
        <p className={styles.note}>Example only. Entry rules change, so check official advice before you travel.</p>
      </div>
    </div>
  );
}
