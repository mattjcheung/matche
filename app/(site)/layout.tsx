import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import Link from "next/link";
import { Show } from "@clerk/nextjs";
import { ButtonLink, LogoMark } from "@/components";
import { SiteNav } from "./SiteNav";
import styles from "./site.module.css";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-newsreader",
});

export const metadata: Metadata = {
  description:
    "Matche gathers your bookings, splits costs with your travel crew, keeps a shared trip journal and shows you which friends have been where you’re going.",
};

/** Shell for the public pages. No account data is read here. */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={`${styles.page} ${newsreader.variable}`}>
      <SiteNav
        brand={
          <Link href="/" className={styles.brand} aria-label="Matche home">
            <LogoMark />
            <span className={styles.wordmark}>Matche</span>
          </Link>
        }
        signIn={
          <Show when="signed-out">
            <Link href="/sign-in" className={styles.navLink}>
              Sign in
            </Link>
          </Show>
        }
        action={
          <>
            <Show when="signed-out">
              <ButtonLink href="/sign-up" className={styles.navAction}>
                Get started
              </ButtonLink>
            </Show>
            <Show when="signed-in">
              <ButtonLink href="/home" className={styles.navAction}>
                Open Matche
              </ButtonLink>
            </Show>
          </>
        }
      />

      <main>{children}</main>

      <footer className={styles.footer}>
        <span>© 2026 Matche</span>
        <nav aria-label="Footer" className={styles.footerNav}>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/sign-in">Sign in</Link>
        </nav>
      </footer>
    </div>
  );
}
