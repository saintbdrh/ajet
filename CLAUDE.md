# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Next.js 16 is newer than most training data — check `node_modules/next/dist/docs/` before using unfamiliar APIs.

## Project

Ajet: Mongolian (default), English and Chinese helicopter charter site with a staff admin. Next.js 16 App Router deployed to Cloudflare Workers via OpenNext (`@opennextjs/cloudflare`), with Postgres (`pg`), S3-compatible object storage for uploads (R2 in production), and Cloudflare Access (admin auth). Cloudflare Workers is the current target; Docker/VPS remains a portable alternative. Prefer portable services over Cloudflare-specific bindings except for the Worker entry points and optional Hyperdrive/cache integrations. D1 was already replaced by Postgres. README.md documents provisioning, admin features, and known operational limits. `docs/` has the ERD, endpoint reference, auth and flow diagrams — update it when endpoints, tables, or flows change.

## Commands

```bash
npm run dev          # next dev; initOpenNextCloudflareForDev() exposes local wrangler bindings
npm run typecheck    # tsc --noEmit
npm test             # node --test: focused unit and database suites
node --test tests/quote-state.test.mjs # one test file
node --test --test-name-pattern="saved order" tests/layout-order.test.mjs # one test by name
npm run lint         # ESLint + jsx-a11y; fails above 16 warnings
npm audit --audit-level=high # report all findings; fail CI on high or critical issues
npm run check:site   # read-only check of 54 routes on http://localhost:3100 (start `next dev -p 3100` first; CHECK_SEO=1 adds SEO checks)
npm run build        # next build
npm run cf:preview   # build + run in local Workers runtime (closest to production)
npm run cf:deploy    # deploy to Cloudflare
npm run cf:deploy:notifications # deploy the separate two-minute outbox Cron Worker
npm run cf:typegen   # regenerate cloudflare-env.d.ts after changing wrangler.jsonc bindings
npm run db:up        # start local Postgres (port 5433) + RustFS S3 storage (9000, console 9001) in Docker
npm run storage:setup # create bucket, CORS, public read (run once; also sets CORS on R2)
npm run db:migrate   # apply migrations/*.sql to DATABASE_URL from .env.local (tracked in schema_migrations)
npm run db:dump      # back up DATABASE_URL to backups/*.dump (pg_dump, or via Docker); db:restore -- file --yes [--replace]
npm run db:down      # stop local Postgres
npm run photos:sizes # write the 800/1200px copies of public/img/ajet photos (srcset); run after adding a photo, a test checks it
```

CI (`.gitlab-ci.yml`) runs lint, typecheck, tests and audit, then build + site check on a fresh Postgres, the Workers build and the Docker image. It never deploys.

Requires Node 22+ (wrangler refuses Node 20). Local setup: copy `.dev.vars.example` → `.dev.vars` (Worker vars) and `.env.example` → `.env.local` (public settings + `DATABASE_URL`). `postinstall` runs `scripts/patch-open-next-preview-manifest.mjs`, which patches the OpenNext adapter to bundle `preview-props.json`; it throws if the patch target changes after an adapter upgrade.

## Architecture

**Routing.** `/` redirects to `/mn` and `/{locale}/destinations` to `/{locale}/estimate#khagiin-khar`; other retired URLs are also redirected in `next.config.ts`. Public pages live under `app/[locale]/` (estimate = journey planner + tours + destinations); `dynamicParams = false` restricts locales to `mn`/`en`/`zh`. Add a new public page to `lib/sitemap-paths.ts` and `scripts/check-site.mjs`. Admin is a single client app (`app/admin` → `components/AdminDashboard.tsx`) backed by `app/api/admin/*` routes. `app/media/[...key]` serves R2 objects under `uploads/`.

**Database.** `lib/db.ts` wraps a `pg` Pool behind a D1-shaped API: `db.prepare(sql).bind(...).all/first/run()` with `?` placeholders (rewritten to `$n`), `db.batch([...])` (one transaction), and `db.transaction(async (tx) => ...)` for conditional multi-step writes (throw to roll back). Queries throw on error; the `success`/`error` result fields exist only for compatibility. `getDatabase()` returns `null` without `DATABASE_URL` in dev/build and throws in production. On Workers it prefers the optional `HYPERDRIVE` binding, falls back to `DATABASE_URL`, and creates a fresh pool per call with `maxUses: 1` (Workers cannot reuse a socket across requests); elsewhere one pool is cached. `pg-cloudflare` must stay traced (`outputFileTracingIncludes` in next.config.ts) or the Workers build fails. INT8 parses to number and TIMESTAMPTZ to ISO strings; boolean-ish columns are `INTEGER` 0/1. Don't use SQLite-isms (`changes()`, `datetime()`, `INSERT OR`).

**Storage.** `lib/storage.ts` (S3 SDK) works with RustFS locally (MinIO has no free images anymore) and R2 in production — config only. Uploads go browser → bucket via presigned PUT (`/api/admin/media` start → PUT → complete); the server verifies size/type/magic bytes and marks the `media_assets` row `ready`. Content routes must only accept `/img/...` keys or ready uploads (`usableMediaKind` in `lib/media-assets.ts`). `lib/media.ts` is browser-safe (types, limits, `mediaUrl`, `defaultMediaSlots`); client components must import from it, never from `lib/content.ts` (pulls in `pg`). Photo slots may hold a video (`.mp4`/`.webm`) + `poster_key`; render slots with `components/MediaView.tsx`, and use `slotStill()` where only an image works. Keep `requestChecksumCalculation: "WHEN_REQUIRED"` and signed content-type headers on presigning — R2 rejects SDK checksum presigns.

**Settings.** Server settings (Access vars, admin emails, secrets) go through `getSettings()` in `lib/env.ts`: Worker bindings on Cloudflare, `process.env` anywhere else (VPS, Docker, `next dev`); add new keys to `settingKeys` there. Local admin sign-in without Access: `ADMIN_DEV_EMAIL` (+ `ADMIN_DEV_ROLE`), honoured only when `NODE_ENV=development` (`lib/admin-dev.ts`, docs/auth.md). `ADMIN_DEMO_MODE=1` (set in `wrangler.jsonc` for the client preview) lets every visitor into the admin as owner and stops all outgoing messages; it is ignored unless `PUBLIC_SITE_URL` is `*.workers.dev` or localhost. Worker bindings are typed in `cloudflare-env.d.ts`.

**Content with fallbacks.** `lib/content.ts` loads fleet, destinations, prices, media slots, and site copy from Postgres, falling back to hard-coded defaults/placeholders when no database is configured or tables are empty, so public pages render without a database. Site copy: built-in text lives in dictionaries (`lib/i18n.ts` `t(locale)`, `lib/journey.ts`, `lib/experiences.ts`, `lib/lake-tour.ts`), not JSX. `lib/cms-fields.ts` lists the fields editable on the admin Text screen (key, page group, label parts, default getter) and derives `CMS_COPY_KEYS`. Pages render editable strings as `cms.<key>` from `getSiteText(locale)` (override from `site_copy`, else default; blank counts as unset); client components get `pickText(cms, [...])`. `tests/cms-fields-used.test.mjs` fails if a field is never read as `cms.<key>`. To add one, follow "How to make new text editable" in README.md; never reuse a retired key. All other public wording is editable as "All other text": dictionaries call `registerUiText(id, dict)` (`lib/ui-text-registry.ts`, browser-safe), saved `ui*` rows in `site_copy` are written into them in place by `getSiteText()` on the server and `components/UiTextScope.tsx` in the browser, and `lib/ui-text-catalog.ts` (admin and API only) lists them. Component wording lives in `lib/text/*.ts`, never as Mongolian in JSX (`tests/ui-text.test.mjs`). The full list is `docs/cms-text-inventory.md`. Admin UI strings, including Text field labels, are in `lib/admin-dictionary.ts`. Media keys starting with `/img/` are static files in `public/`; others are bucket keys, resolved by `mediaUrl()` to `NEXT_PUBLIC_MEDIA_BASE_URL` (or the `/media/` proxy).

**Chinese (`/zh`).** Staff write and store text in Mongolian and English only (`TextLocale` in `lib/i18n.ts`; the admin, `{ mn, en }` fields, `site_copy`, the website editor and form submissions, which send `textLocale(locale)`). Chinese pages show the Chinese of the English text from one phrase list, `lib/zh-phrases.ts`, through `lib/zh.ts`: dictionaries are wrapped in `withZh({ mn, en })`, stored fields are read with `loc(field, locale)`, editable fields with `zhField`. English with no line there is shown in English, paragraph by paragraph. `node scripts/zh-missing.mjs` lists built-in English with no Chinese and `tests/zh-phrases.test.mjs` fails on it; text the staff save later must be added by hand. The website editor and text-bound style rules do not run on `/zh`. Chinese uses the device's own Chinese font (`:lang(zh-Hans)` in `tokens.css`).

**Public content cache.** Public pages render per request, but their database reads are cached with `unstable_cache` under one tag (`lib/content-cache.ts`, 5-minute safety net). A new public loader uses `PUBLIC_CONTENT_TAG`, and every admin write that changes public content calls `revalidatePublicContent()`; `revalidatePath` alone leaves the old copy showing. Blog, shop, charter services and routes follow the same pattern as `lib/content.ts`: built-in content in code, database rows on top.

**On-site editor.** `/api/edit-mode` sets the `ajet_edit` cookie; `app/[locale]/layout.tsx` re-checks the admin session and renders `components/editor/SiteEditor.tsx` over the real page. It ties elements to fields by matching visible text to the field's current value, so render CMS strings verbatim. It only adds attributes and classes: wrapping React's text nodes breaks later updates. Drafts live in `lib/editor-changes.ts` until Publish sends them to the admin APIs. Style rules (`element_styles`) target a field key plus its occurrence on the page, so changing page structure can move them. Details: "Editing the site in place" in README.md.

**Admin API pattern.** Every `app/api/admin/*` handler starts with `requireAdmin(request, [roles])` from `lib/admin-api.ts` and returns early if `isAdminResponse(...)`. It enforces same-origin on mutations, verifies the `cf-access-jwt-assertion` JWT against the Access JWKS (`lib/admin.ts`), then takes the role from `ADMIN_ALLOWED_EMAILS` + `ADMIN_ROLE_MAPPINGS` or else an active `admin_users` row (owners manage these on the admin Users screen; rules in `lib/admin-access.ts`). Roles: `owner` (passes every check), `dispatcher` (quotes), `content_editor` (copy/photos/prices/aircraft/destinations), and `hr` (jobs/applications/staff). A person can hold extra roles (`admin_users.extra_roles`), so check any role except owner with `hasRole()` from `lib/admin-dev.ts`, not `role ===`. New routes use `apiRoute` from `lib/api-route.ts` for unexpected errors (some older ones do not yet), declare `export const runtime = "nodejs"` where required, validate input with zod, and respond `{ ok: boolean, error?, ... }`. Admin client components use `apiRequest` from `lib/api-client.ts`; keep deliberately different error wording explicit.

**Revisions.** Content mutations write a `content_revisions` row in the same `db.batch([...])` via `contentRevisionStatement()` (`lib/content-revisions.ts`) storing `{before, after}` snapshots; restores are recorded as new revisions. Quote lifecycle events are logged separately from content revisions.

**Quote workflow.** `POST /api/quote` (public, Turnstile-protected, idempotency key, rate limit shared through Postgres) persists the request, then calls `notifyStaff` (`lib/notifications.ts`). Every status or revision change goes through `lib/quote-workflow.ts` (one transaction, request row locked first) and follows the table in `lib/quote-state.ts`, which migration 0010 also enforces with a trigger (`tests/quote-state.test.mjs` keeps them equal); the one exception is confirmed → completed in `lib/flight-completion.ts`, which also records the flight legs. Never `UPDATE quotes SET status` from a route. Dispatchers create numbered revisions (draft, email, finalize); clients approve/decline via a single-use expiring link handled by `/api/quote/decision`. Confirmation requires a published, non-placeholder, source-checked aircraft with enough seats. Production intake fails closed if the database or the Turnstile secret is missing. All public forms (quote, inquiry, shop order, careers) read the body and check Turnstile through `lib/intake.ts`, with limits from `lib/rate-limit.ts`.

**Availability and flights.** `lib/availability.ts` is the only source for when a helicopter is free (public calendars, quote API, confirmation, Schedule screen). Up to 8 people take one helicopter, 9 to 16 take both (`second_aircraft_id`). Times are Ulaanbaatar time (UTC+8); convert with its `ubInstant`/`ubParts`. `flight_legs` and `stats_baseline` have forced row-level security: staff queries must run inside `withStaffDatabase()` (`lib/staff-db.ts`), or rows are silently missing.

**Notifications.** Call sites say what happened (`notifyStaff(db, env, event, data)`); `lib/notifications.ts` saves each message in `notification_outbox`, sends it through a channel adapter (`lib/notification-channels.ts`: email, SMS, Telegram), retries with backoff, de-duplicates by idempotency key and falls back from a failed SMS to email. Recipients live in `notification_recipients` (admin Notifications screen); SMS texts are `staffAlerts` fields on the Text screen. Numbers are `+976` plus 8 digits (`lib/phone.ts`); SMS length is `lib/sms-text.ts` (Cyrillic is UCS-2, 70 characters per segment). The operator SMS adapter is a stub until the operator's API details arrive (`docs/notifications.md`). The separate scheduled Worker is `workers/notifications-cron.ts`; the VPS equivalent calls the authenticated `/api/notifications/run` endpoint. Offer emails carry the private link and are never queued or stored.

**Database tests.** `tests/*.db.test.mjs` and the quote-state trigger test need `TEST_DATABASE_URL` (for example `postgres://ajet:ajet@localhost:5433/postgres` after `npm run db:up`); each makes and drops its own database. Without it they are skipped, in CI (`REQUIRE_DB_TESTS=1`) that is a failure. Test files load app TypeScript through `tests/helpers/ts-resolve.mjs` and must `await import()` it after the helper.

**Data conventions.** Money is stored as integer minor units with a currency (`lib/money.ts`). Localized fields are `{ mn, en }`. Aircraft specs and destination coordinates have a source URL + "verified" flag and stay hidden publicly until verified; seed records are flagged `placeholder`.

**Migrations.** Sequential Postgres SQL files in `migrations/` (`NNNN_description.sql`), each applied in its own transaction by `scripts/migrate.mjs`. Add new numbered files; never edit applied ones. `migrations/rollback/` holds same-named undo scripts for some migrations; the migrate script does not run them.

**SEO and media.** `lib/seo.ts` (`withSeo`, JSON-LD helpers) adds canonical, hreflang, Open Graph and structured data to public pages, and stays inactive until `PUBLIC_SITE_URL` is set. Page pattern, media guidelines and open performance items: `docs/seo-and-performance.md`.

**Styles.** The public layout imports only `app/public.css`, which loads Leaflet and ten legacy stylesheets into cascade layers and then `app/identity.css` unlayered, so identity rules always win. The public look follows the designer's Figma file ("Figma design" section of `identity.css`, `fig-*` classes, home in `components/home/*`; see docs/design-system.md). Change the public look in `identity.css` using tokens from `tokens.css`; do not add new stylesheets or new colour values. Rules, type roles, static asset caching, and the Benzin display font are in `docs/design-system.md` and `docs/seo-and-performance.md`. Admin styles are separate.

## Mongolian Language Rules

When writing any Mongolian text (UI labels, buttons, pages, messages, etc.), strictly follow these rules. Prefer natural Khalkha Mongolian in Cyrillic script.

### Core Grammar Rules

- Word order is **SOV** (Subject – Object – Verb)
- No grammatical gender
- No articles (a / the)
- Language is agglutinative — use correct suffixes
- Always respect **vowel harmony**

#### Vowel Harmony
- Back vowels: а, о, у
- Front vowels: э, ө, ү
- Neutral: и
- Suffix vowels must match the stem's vowel group

### Cases (most important ones)

| Case              | Common endings              | Example (гэр)   | Meaning                  |
|-------------------|-----------------------------|-----------------|--------------------------|
| Nominative        | (none)                      | гэр             | subject                  |
| Genitive          | -ын, -ийн, -ны, -ний, -н    | гэрийн          | of / 's                  |
| Dative-Locative   | -д, -т                      | гэрт            | to / at / in             |
| Accusative        | -ыг, -ийг, -г               | гэрийг          | definite object          |
| Ablative          | -аас, -оос, -ээс, -өөс      | гэрээс          | from                     |
| Instrumental      | -аар, -оор, -ээр, -өөр      | гэрээр          | by / with                |
| Comitative        | -тай, -той, -тэй            | гэртэй          | together with            |

### Verb Conjugation (Khalkha)

Dictionary form ends in **-х**.

| Meaning              | Suffix                          | Example (яв-)     | Example (ажилла-)    |
|----------------------|---------------------------------|-------------------|----------------------|
| Infinitive           | -х                              | явах              | ажиллах              |
| Present / Future     | -на / -но / -нэ / -нө           | явна              | ажиллана             |
| Past                 | -сан / -сон / -сэн / -сөн       | явсан             | ажилласан            |
| Habitual             | -даг / -дог / -дэг / -дөг       | явдаг             | ажилладаг            |
| Progressive          | -ж/-ч байна                     | явж байна         | ажиллаж байна        |

#### Important notes on verbs
- Finite verbs do **not** change for person or number
- Negation: usually add **-гүй** (явдаггүй, явахгүй) or use **битгий** for negative commands
- Polite imperative: -аарай / -ээрэй / -оорой / -өөрэй (Яваарай)

### Style Guidelines for Website Text
- Prefer natural, modern spoken Mongolian
- Keep UI text short and clear
- Avoid overly literal English translations
- Use correct case endings and verb forms
- When in doubt, prefer the habitual (-даг) or present-future (-на) forms for general statements

Always double-check vowel harmony and case endings before finalizing any Mongolian text.
