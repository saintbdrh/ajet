/**
 * Response headers sent with every page and API response (next.config.ts).
 *
 * The Content-Security-Policy here is deliberately the part that cannot break a page: it stops other
 * sites from framing ours (clickjacking the admin), plugins, and forms posting elsewhere. A script
 * policy needs a nonce per request and an inventory of every third-party script first.
 */
export const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Browsers ignore this over plain http, so local development is unaffected.
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
] as const;

/** Only public preview pages may be framed, and only by this same origin.
 * The admin and APIs retain DENY. This does not authenticate an editor. */
export const editorPreviewHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Cache-Control", value: "private, no-store" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];
