import { Manrope, Noto_Serif } from "next/font/google";
import localFont from "next/font/local";

/**
 * Noto Serif — the elegant serif for the big company figures on the home page (the statistics band), one weight only.
 * `cyrillic-ext` again for Ө and Ү (the "Аюулгүй байдал" stat is a word, not a number).
 */
export const figureSerif = Noto_Serif({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["400"],
  variable: "--font-figure",
  display: "swap",
});

/**
 * Manrope — the public site's text face (body, buttons, navigation, card titles), as in the Figma Style Guide.
 * `cyrillic-ext` carries the Mongolian Ө and Ү. Variable, 200–800.
 *
 * It replaced TT Commons Pro (supplied by the client, December 2026) on 15 December 2026. That file is still in
 * app/fonts/tt-commons-pro-variable.woff2; to go back, load it here with next/font/local under the same variable.
 */
export const textFace = Manrope({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-text",
  display: "swap",
});

/**
 * Benzin — the display face for headlines (VI p.12, p.15), supplied by the client on 16 December 2026. It has the Mongolian Ө and Ү, but
 * not ₮, № or arrows; those come from the next font in `--ajet-font-display`. The files are WOFF2 copies of the supplied TTFs, cut to
 * Latin and Cyrillic. Only the two weights the site uses are here; a bolder request gets the 700 file.
 */
export const benzin = localFont({
  src: [
    { path: "../app/fonts/benzin-600.woff2", weight: "600" },
    { path: "../app/fonts/benzin-700.woff2", weight: "700" },
  ],
  variable: "--font-benzin",
  display: "swap",
});
