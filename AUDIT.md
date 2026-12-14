# Ajet codebase audit — 14 December 2026

Scope: the `cleanup` branch at the baseline snapshot (0e1f038), i.e. everything that was on `feat/interactions`, committed
and uncommitted. Read-only audit; every finding below was checked with a command or by reading the code, not guessed.

Commands run: `npm run typecheck` (clean), `npm run lint` (5 errors, 29 warnings), `npm audit` (10: 1 critical, 3 high,
6 moderate), `npx knip`, `npx depcheck`, a `git log -p --all` secret scan (126 commits), plus greps for every API route's
guard, validation and runtime.

## Summary

The codebase is in better shape than "built by AI across many sessions" suggests. Every one of the 67 API routes has a
server-side check: all 56 admin/staff routes start with the shared `requireAdmin()` guard (Cloudflare Access JWT, role
from settings or `admin_users`, same-origin check on mutations); the public intake routes have Zod schemas, a Postgres-
backed rate limit, a honeypot, idempotency keys and Turnstile that fails closed in production. Uploads are presigned,
allowlisted (JPEG/PNG/WebP/MP4/WebM), size-capped and magic-byte checked. No secret has ever been committed. The DB and
storage layers already run unchanged on Workers and Node.

What is left is mostly hardening at the edges, duplicated plumbing, dead code, a red CI, and two Cloudflare gaps
(no cache for `unstable_cache` on Workers, no Cron Trigger).

## Findings

### Critical

| # | Where | Problem and scenario | Fix |
|---|---|---|---|
| C1 | `wrangler.jsonc:20`, `lib/admin.ts:37` | `ADMIN_DEMO_MODE=1` is committed in the Worker vars, so **anyone** who opens `/admin` on the live preview is signed in as **owner** (users, content, quotes, customer data, mail). Intentional for client demos and documented (`docs/auth.md:142`), but nothing stops the same switch from being set on a production host: one copied `wrangler.jsonc` or env var and the real site is open. | Owner decision (14 Dec): keep it for the preview. Make the code refuse demo mode unless `PUBLIC_SITE_URL` is a preview host (`*.workers.dev` or `localhost`), log an error otherwise, and test it. Keep the preview database free of real customer data. |

### High

| # | Where | Problem and scenario | Fix |
|---|---|---|---|
| H1 | `components/SiteHeader.tsx:63,264,265`, `components/SlideToConfirm.tsx:67` | `npm run lint` fails (5 `react-hooks/refs` errors: refs read during render) and has 29 warnings against `--max-warnings 16`. CI runs lint first, so **every pipeline is red** and the real checks behind it never run. | Fix the ref reads, fix or justify the warnings; add `.agents/**` (local AI tooling, 15 more errors) to the ESLint ignores. |
| H2 | `npm audit` | 1 critical (`cross-spawn` command injection on Windows), 3 high (`wrangler` → `miniflare` → `ws` memory DoS), 6 moderate (`terser` source leak, `glob`, `minimatch`). All are build/dev tooling (wrangler, OpenNext); none ship in the Worker or the Node server, but they run on this Windows machine and in CI. All have non-breaking fixes. | `npm audit fix`; re-run build + Workers build. Add an audit step to CI. |
| H3 | `open-next.config.ts:3` | OpenNext's incremental cache, tag cache and queue default to `dummy` (`node_modules/@opennextjs/cloudflare/dist/api/config.js:45-63`). On Workers every `unstable_cache` in `lib/content.ts`, `lib/routes.ts`, `lib/blog.ts`, `lib/shop.ts`, … is a no-op and `revalidatePath` does nothing: **each public page view runs every content query against Postgres** (about ten per page). On the VPS (`next start`) the cache works. | Configure an R2 incremental cache + a tag cache (D1 or Durable Object) for the Cloudflare build only. Needs new Cloudflare resources → owner decision. |
| H4 | Public CSS: `app/public.css` loads 13 stylesheets + `identity.css` (about 600 KB unminified; `identity.css` alone 271 KB) | Render-blocking CSS on every public page, much of it overridden by `identity.css` (the "older stylesheets in cascade layers" design). Slow first paint on mobile. | Phase 3: drop rules for components that no longer exist (see M8); longer term, fold the live parts of the 13 layers into `identity.css`. Needs visual regression checks. |

### Medium

| # | Where | Problem and scenario | Fix |
|---|---|---|---|
| M1 | `app/api/careers/route.ts:28-31` (also `quote/route.ts:98`, `inquiry/route.ts:32`, `shop/order/route.ts:35`) | Body size is checked only from the `Content-Length` header, then the whole body is read with `formData()`/`json()`. A chunked request with no `Content-Length` (`Number(null) = 0`) skips the check; on a VPS the Node process buffers whatever is sent (memory DoS). | One shared `readBody(request, maxBytes)` that streams and stops at the limit; use it in all four public forms. |
| M2 | `app/api/careers/route.ts:52-59` vs `lib/turnstile.ts` | Two Turnstile implementations. The careers copy checks `hostname` but not `remoteip`; the shared one checks neither hostname nor action, so a token solved on another site using the same site key would pass. | One `verifyTurnstile()` that also checks `hostname`; careers uses it. |
| M3 | `app/api/admin/media/route.ts:22-23,51-57` | Upload limit (30/hour/user) is an in-memory `Map`: per isolate on Workers, per process on the VPS, so effectively unlimited on Cloudflare. A compromised editor account can fill the bucket. | Use the shared Postgres `rateLimited()` like the public forms. |
| M4 | `lib/rate-limit.ts:20-30` | The in-memory fallback (used when Postgres is down) is per isolate on Workers, so it barely throttles during a DB outage. Acceptable: the intake routes refuse to accept requests without a DB anyway. | Keep; documented here. |
| M5 | `lib/security-headers.ts:9` | CSP covers `frame-ancestors`, `base-uri`, `object-src`, `form-action` but has **no `script-src`**: an XSS (none found) would run freely. | Nonce-based `script-src 'strict-dynamic'` (pages are already dynamic, `app/[locale]/layout.tsx:44`), verified on every page incl. Turnstile, Leaflet, three.js and the editor; Report-Only first if anything is uncertain. |
| M6 | No `triggers` in `wrangler.jsonc`; `app/api/notifications/run/route.ts` | Retrying failed notifications needs an outside scheduler calling `/api/notifications/run`. None is configured on Cloudflare, so failed SMS/Telegram/email alerts are retried only when staff open the admin or a new request arrives. | Cloudflare: a Cron Trigger with a `scheduled()` handler in a custom Worker entry that calls `processOutbox`. VPS: a systemd timer / cron calling the endpoint (documented). |
| M7 | `lib/db.ts:132-140` | Workers open a new TCP connection to Postgres per request (`maxUses: 1`), adding a TLS + auth round trip to every uncached page. | Optional Hyperdrive binding: use `env.HYPERDRIVE.connectionString` when bound, `DATABASE_URL` otherwise. Owner creates the Hyperdrive config. |
| M8 | Dead code (knip, each verified by grep) | Unreferenced: `components/{AircraftPortrait,ArrowIcon,CategoryFlightScene,EC145HeroModel,HeroFilm,JourneyExperience,MongoliaMap,RouteMap,StudioCanvas}.tsx`, `lib/brand.ts`, `lib/layout.ts` (≈1,650 lines); `public/models/*.glb` (2.5 MB) and `public/vendor/{draco,model-viewer}` (1.9 MB), used only by those components; their CSS (`app/premium.css:157`, `app/globals.css:577`, …). Also 41 unused exports and 54 unused exported types. | Delete in Phase 2 (one commit, recoverable from git); prune exports. |
| M9 | `package.json` | Unused deps `@fontsource/noto-sans`, `@fontsource/noto-serif` (Noto Serif comes from `next/font`, `lib/fonts.ts`). `scripts/make-photo-sizes.mjs` imports `sharp`, which is not listed (works only because Next installs it). `pg-cloudflare` is flagged unused but is required (`next.config.ts` traces it): keep. | Remove the two font packages; note where `sharp` comes from. |
| M10 | 29 client components each call `fetch("/api/...")` and hand-parse `{ ok, error }` (45 call sites, e.g. `components/BlogAdmin.tsx:54,61,94`, `components/BannerAdmin.tsx:56,70`, `components/AdminUsers.tsx:55`) | Same 3–4 lines copied everywhere, with slightly different fallbacks; error handling drifts. | One `lib/api-client.ts` used by the admin screens. |
| M11 | CI (`.gitlab-ci.yml`) | No `npm audit` step; the lint failure (H1) hides everything after it. | Add the audit; keep lint → typecheck → test → build. |

### Low

| # | Where | Problem | Fix |
|---|---|---|---|
| L1 | `app/api/admin/companies/[id]/route.ts:49`, `customers/[id]/route.ts:58` | Guard called with `[]` (any admin), owner check done by hand on the next line. Correct today, easy to break. | `requireAdmin(request, ["owner"])`. |
| L2 | `app/api/admin/quote-notes/route.ts` | Minified one-line style, no `apiRoute` wrapper, reports every error as 503 "check migrations". | Rewrite in the house style with `apiRoute`. |
| L3 | `app/api/quote/decision/route.ts` | No rate limit. Tokens are 72 hex chars, so guessing is infeasible; a limit still stops abuse noise. | Add `rateLimited()`. |
| L4 | `app/api/inquiry/route.ts`, `shop/order/route.ts` | No `Origin` check (careers and quote have one). Low value for anonymous forms, but inconsistent. | Same check through the shared intake helper. |
| L5 | `wrangler.jsonc:16-19` | Owner email and Access AUD tag committed. Not secrets (the AUD is an audience id), but personal data in the repo. | Optionally move to dashboard vars; documented in DEPLOY.md. |
| L6 | `app/media/[...key]/route.ts`, `app/api/admin/media/route.ts` | Not wrapped in `apiRoute`: an unexpected error gives an empty 500 instead of the JSON shape. | Wrap. |
| L7 | `app/api/edit-mode/route.ts` | A GET that sets a cookie (CSRF-able). It only toggles the editor for an already verified editor; harmless. | Keep. |
| L8 | Single-row `INSERT`s in loops inside transactions (`app/api/admin/routes/route.ts:50`, `routes/[id]/route.ts:44`, `quotes/manual/route.ts:56`) | Admin-only, a handful of rows; not a real N+1. No N+1 reads found on public pages. | None. |

### Checked and fine (no action)

- **Auth/roles:** all admin routes guarded server-side; roles `owner`/`dispatcher`/`content_editor`/`hr`; Access JWT verified with `jose` against the team JWKS with issuer + audience; dev login only under `NODE_ENV=development`.
- **CSRF:** mutations require `Origin` = own origin and reject `Sec-Fetch-Site: cross-site` (`lib/admin-api.ts:9-18`); the only cookie (`ajet_edit`) is `HttpOnly`, `SameSite=Lax`, `Secure` on https.
- **CORS:** no `Access-Control-Allow-*` header anywhere, so browsers block cross-origin reads (strict by default).
- **Headers:** HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` on every response.
- **Uploads:** allowlist + size cap + magic bytes; keys are server-generated UUIDs; served with `nosniff`. CVs are PDF-checked, stored privately, downloaded as `attachment` with an audit log entry.
- **Secrets:** git history contains only the local `ajet:ajet` dev database / RustFS credentials. Nothing to rotate from git. (`.env.local.backup` is untracked and now git-ignored.)
- **XSS:** the only `dangerouslySetInnerHTML` is JSON-LD with `<` escaped; emails are plain text; editor style values are enum/number-only Zod schemas; the edit-mode redirect rejects `//` and `\`.
- **Workers compatibility:** no filesystem writes, native modules or long-lived timers in server code; `nodejs_compat` is set.
- **Indexes:** every status/date/foreign-key filter used by the admin lists has an index (migrations 0001–0039).

## Target architecture

```
app/                    routes only: pages (app/[locale]), admin shell (app/admin), API handlers (app/api)
lib/
  admin-api.ts          the one guard: requireAdmin(request, roles)  (auth: lib/admin.ts, admin-access.ts, admin-dev.ts)
  api-route.ts          the one error wrapper for API handlers
  intake.ts (new)       the one public-form pipeline: bounded body, Turnstile (one implementation)
  api-client.ts (new)   the one browser fetch helper for /api/*
  env.ts                the one settings module (Worker bindings or process.env)
  db.ts                 DB adapter: Hyperdrive or DATABASE_URL on Workers, pooled pg on Node
  storage.ts            storage adapter: S3 API (R2 on Cloudflare, RustFS/MinIO/S3 on a VPS)
  notifications.ts + notification-channels.ts   outbox + swappable channel adapters (email, SMS, Telegram)
  i18n.ts + text/*      dictionaries; content.ts for DB-backed copy with fallbacks
worker.ts (new)         Cloudflare entry: OpenNext fetch handler + scheduled() → processOutbox
```

Platform differences stay in four places: `lib/env.ts` (settings), `lib/db.ts` (connection), `lib/storage.ts` (endpoint
config only) and `worker.ts` / a systemd timer (scheduling). Nothing else branches on the platform.

## Fix order

1. **Phase 1 — security:** C1 demo-mode guard · H2 `npm audit fix` · M1 + M2 + L3 + L4 shared intake (bounded body,
   one Turnstile with hostname check, rate limit on decisions) · M3 upload limit in Postgres · L1 owner guards · M5 CSP
   `script-src` · an automated test proving 401/403 for every admin route.
2. **Phase 2 — structure:** H1 lint green · M8 dead code · M9 deps · M10 api client · L2 / L6 house style.
3. **Phase 3 — performance:** H4 dead CSS · client-component review · asset weight.
4. **Phase 4 — Cloudflare:** M6 cron · M7 Hyperdrive · H3 cache (needs resources) · env/secret list.
5. **Phase 5 — guardrails:** CLAUDE.md rules · CI audit step · DEPLOY.md.
