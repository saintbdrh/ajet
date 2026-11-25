import { Manrope, Noto_Serif, Roboto_Flex } from "next/font/google";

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
 * Manrope — secondary typeface (VI p.16).
 *
 * `cyrillic-ext` is required: the Mongolian Cyrillic letters Ө and Ү are not
 * present in Google's `cyrillic` subset, so loading only `cyrillic` silently
 * falls back to Arial/Times for those glyphs.
 *
 * `next/font` self-hosts the files, generates unicode-range rules and
 * preloads the subsets used above the fold, so there is no layout shift.
 */
export const manrope = Manrope({
  subsets: ["latin", "cyrillic-ext"],
  variable: "--font-manrope",
  display: "swap",
  adjustFontFallback: true,
});

/**
 * Display stand-in for Benzin (VI p.12): a wide, bold display face.
 *
 * Benzin is a licensed font and no web files have been supplied, so headlines
 * use Roboto Flex (SIL Open Font License) at its widest setting until they
 * are. It was chosen because it has the Mongolian letters Ө and Ү; Unbounded,
 * the closer-looking option, does not, and borrowed them from another font.
 * The width comes from `font-stretch: 151%` in identity.css. tokens.css
 * prefers --font-benzin when it exists, so installing Benzin below replaces
 * this without any CSS change.
 */
export const displayStandIn = Roboto_Flex({
  subsets: ["latin", "cyrillic-ext"],
  axes: ["wdth"],
  variable: "--font-display-standin",
  display: "swap",
});

/*
 * Benzin — primary typeface (VI p.15).
 *
 * BLOCKED ON ASSETS: no licensed Benzin WOFF2 files (400/500/600/700/800,
 * Cyrillic-ext) exist in the repository. When they are supplied:
 *
 *   import localFont from "next/font/local";
 *   export const benzin = localFont({
 *     src: [
 *       { path: "../app/fonts/benzin-400.woff2", weight: "400" },
 *       { path: "../app/fonts/benzin-500.woff2", weight: "500" },
 *       { path: "../app/fonts/benzin-600.woff2", weight: "600" },
 *       { path: "../app/fonts/benzin-700.woff2", weight: "700" },
 *       { path: "../app/fonts/benzin-800.woff2", weight: "800" },
 *     ],
 *     variable: "--font-benzin",
 *     display: "swap",
 *   });
 *
 * then add `benzin.variable` to the <body> className. No CSS changes needed:
 * --ajet-font-display already prefers var(--font-benzin).
 */
