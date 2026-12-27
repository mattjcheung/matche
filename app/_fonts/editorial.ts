import { Newsreader } from "next/font/google";

/**
 * Serif headline font for the public and sign-in pages. Put
 * `editorial.variable` on a wrapper, then use `var(--font-editorial)` inside it.
 */
export const editorial = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  fallback: ["Georgia", "serif"],
  variable: "--font-editorial",
});
