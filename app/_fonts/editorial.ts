import { Marcellus } from "next/font/google";

/**
 * Elegant flared face for large headlines on the public and sign-in pages;
 * headings inside cards use the bolder `--font-display`. Put
 * `editorial.variable` on a wrapper, then use `var(--font-editorial)` inside it.
 */
export const editorial = Marcellus({
  subsets: ["latin"],
  weight: "400",
  fallback: ["Georgia", "serif"],
  variable: "--font-editorial",
});
