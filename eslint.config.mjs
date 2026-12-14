import nextVitals from "eslint-config-next/core-web-vitals";

/**
 * Lint the app, components, lib, scripts and tests. Generated output and build caches are ignored so
 * a local run matches CI, where they do not exist yet.
 *
 * Rules come from eslint-config-next (core-web-vitals): the Next.js plugin, the React hooks rules
 * and jsx-a11y. Accessibility rules stay errors — on a public marketing site a missing alt text or
 * an unlabelled control is a defect, not a preference.
 */
const config = [
  {
    ignores: [
      ".agents/**",
      ".next/**",
      ".open-next/**",
      ".wrangler/**",
      "node_modules/**",
      "next-env.d.ts",
      "cloudflare-env.d.ts",
      "public/vendor/**",
    ],
  },
  ...nextVitals,
  {
    rules: {
      // Plain <img> is deliberate: the images are pre-sized WebP files served from R2 or the CMS,
      // and there is no Next.js image optimiser on a Worker without a separate image binding. Each
      // tag carries width/height, loading and alt instead. Revisit with next/image + a loader.
      "@next/next/no-img-element": "off",
      // New in the React Compiler rule set. Both patterns are real (a loading flag set from an
      // effect, and an imperative Three.js ref assigned inside an effect); fixing them is a
      // component-by-component refactor, so they stay visible as warnings instead of blocking CI.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
    },
  },
  {
    files: ["scripts/**/*.mjs", "tests/**/*.mjs"],
    rules: {
      // Plain Node scripts, not components.
      "react-hooks/rules-of-hooks": "off",
    },
  },
];

export default config;
