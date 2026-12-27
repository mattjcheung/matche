import { Newsreader } from "next/font/google";

/**
 * Serif for large headlines on the public and sign-in pages; headings inside
 * cards use the bolder `--font-display`. Put
 * `editorial.variable` on a wrapper, then use `var(--font-editorial)` inside it.
 */
export const editorial = Newsreader({
  subsets: ["latin"],
  weight: "variable",
  axes: ["opsz"],
  fallback: ["Georgia", "serif"],
  variable: "--font-editorial",
});
