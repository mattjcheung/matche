"use client";

import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components";
import { cx } from "@/lib/cx";
import styles from "./page.module.css";

/** Sign-in details and signing out, both handled by Clerk. The header avatar just links to this page. */
export function AccountCard() {
  const { openUserProfile, signOut } = useClerk();
  return (
    <section aria-labelledby="account-h" className={cx(styles.panel, styles.privacy)}>
      <h2 id="account-h" className={styles.privacyTitle}>
        Account
      </h2>
      <p className={styles.privacyText}>Manage your sign-in details, or sign out on this device.</p>
      <div className={styles.accountActions}>
        <Button variant="secondary" className={styles.privacyButton} onClick={() => openUserProfile()}>
          Account settings
        </Button>
        <Button variant="secondary" className={styles.privacyButton} onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    </section>
  );
}
