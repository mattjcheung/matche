import type { ReactNode } from "react";
import Link from "next/link";
import { LogoMark, Muted } from "@/components";
import { ContinentScene } from "../(site)/_scene/ContinentScene";
import { editorial } from "../_fonts/editorial";
import styles from "./AuthFrame.module.css";

/** Branded wrapper around Clerk's sign-in / sign-up cards: a quieter take on the landing page. */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <main className={`${styles.page} ${editorial.variable}`}>
      <ContinentScene name="auth" subtle />
      <div className={styles.intro}>
        <Link href="/" className={styles.brand} aria-label="Matche home">
          <LogoMark size={32} />
          <span className={styles.wordmark}>Matche</span>
        </Link>
        <h1 className={styles.title}>Every booking, every idea, every friend who’s been there.</h1>
        <Muted>One place for the trips you’re planning, taking and remembering.</Muted>
      </div>
      <div data-scene-cover>{children}</div>
    </main>
  );
}
