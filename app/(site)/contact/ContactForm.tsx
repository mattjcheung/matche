"use client";

import { useState } from "react";
import { Button } from "@/components/Button";
import styles from "./contact.module.css";

/**
 * Not connected to anything yet: submitting says so and keeps what was typed.
 * To go live, send the form data to a Server Function in `onSubmit`.
 */
export function ContactForm() {
  const [tried, setTried] = useState(false);

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
      }}
    >
      <label className={styles.field}>
        Your name
        <input name="name" autoComplete="name" required />
      </label>
      <label className={styles.field}>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className={`${styles.field} ${styles.wide}`}>
        Message
        <textarea name="message" rows={5} required />
      </label>
      <div className={`${styles.wide} ${styles.send}`}>
        <Button type="submit" size="lg">
          Send message
        </Button>
        <p role="status">{tried && "Messages aren’t switched on yet, so this wasn’t sent. Please try again soon."}</p>
      </div>
    </form>
  );
}
