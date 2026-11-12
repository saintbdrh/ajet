# Branch `feat/ec145-hero-animation`: change notes (11–12 November 2026)

These notes cover everything this push adds on top of `67be01f` (Initial commit), the last state of `feat/ec145-hero-animation` on GitLab: 31 commits (including this notes commit), 122 files, about +5,000 / −1,180 lines. Nothing has been deployed.

## Read this before deploying

| # | What | Action |
|---|---|---|
| 1 | **Migration 0006 was broken** (`column legs.planned_km does not exist`) and stopped `db:migrate` on every database. It is fixed in place; it had never been applied anywhere. | Run `npm run db:migrate`. |
| 2 | **New migrations:** `0007_admin_users.sql` (staff accounts and their log) and `0008_rate_limits.sql` (shared form throttling). | Run `npm run db:migrate`. |
| 3 | **New optional settings:** `CLIENT_IP_HEADER` (only behind a non-Cloudflare proxy), `ADMIN_DEV_EMAIL` / `ADMIN_DEV_ROLE` (local development only; ignored in production). | Nothing is needed on Cloudflare. See `.env.example`. |
| 4 | **Admin settings are now optional** once owners exist in `admin_users`. `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` are still required. | Keep at least one owner in `ADMIN_ALLOWED_EMAILS` / `ADMIN_ROLE_MAPPINGS` as a way back in. |
| 5 | **`/{locale}/destinations` now permanently redirects** (308) to `/{locale}/estimate#khagiin-khar`. Tours and destinations live on the journey page. | None. Old links keep working. |
| 6 | **46 Text-screen fields were retired** with the sections they fed. Their saved rows stay in `site_copy` but are no longer shown. Two older live keys, `credential1–4` and `footerNote`, were removed as safety and credential claims. | Re-enter text only if a removed section is brought back. |
| 7 | **The Cloudflare Workers build is fixed** (`4d69d36`). It had failed since before this branch with `Could not resolve "pg-cloudflare"`; database requests on Workers also hung after the first request. Both are verified in `wrangler dev`. | For speed on Workers, point `DATABASE_URL` at a pooled connection (Neon pooler, Supabase or Hyperdrive), since each database call opens a fresh connection there. |

## 1. Public website

### Look and layout
- **Design system:** one public stylesheet entry (`app/public.css`) loads the older stylesheets into cascade layers, and `app/identity.css` sits on top. Brand tokens are in `app/tokens.css`, and the rules are written up in `docs/design-system.md`.
- **Brand identity and decluttering:** one dark surface, capitals only in the hero, a single link style, fewer labels, flat surfaces.
- **Calmer type:** headings are one step smaller, and introduction text is capped at 18px.
- **Tighter spacing:** section padding is about 40% smaller, and the large page headers are shorter.
- **Real buttons:** actions that were plain underlined text ("Дэлгэрэнгүй", "Нисэх парктай танилцах", card links, Back, Close) are now outlined pill buttons, 44px tall, with an arrow, a hover state and a visible keyboard focus. Links to the request page are filled white.
- **Planner controls:** reset, passenger −/+ and the trip toggle are visible buttons.
- Checked with no horizontal overflow at 390px, 768px, 1024px and 1440px, in Mongolian and English.

### Hero and imagery
- **Hero:** the studio film is replaced by a slow crossfade of four Mongolian landscapes (Terelj, Orkhon valley, Khongoryn Els, Khövsgöl). It's pure CSS, and only the first photo shows for visitors who reduce motion.
- **Photos on the home route cards.**
- **Licensing:** all landscape photos are CC0, CC BY or CC BY-SA from Wikimedia Commons. `lib/place-photos.ts` records each one's author, licence and source, and the footer credits them automatically. No other operators' aircraft are shown.
- **No rendered Blender stills of the helicopter anywhere.** The aircraft appears only as the live 3D model (home and fleet) and in real photographs. The 3D studio no longer has a poster still or a studio film mode.
- **Images changed:**
  - The photography service image, the `journey-02` default media slot and the Open Graph image now use landscape photos.
  - The careers page and the planner's aircraft card use the real rooftop photo.
  - `HelicopterHero` and `StudioHero` were unused and are removed.

### Simpler site
- **Menu:** three links (Аяллаа төлөвлөх, Нисэх парк, Үйлчилгээ) and the request button. The "+" Explore menu is gone, and the other pages are in the footer. The phone menu matches.
- **Home:** hero, three services, the 3D aircraft and one closing call to action. Removed: the route cards block and the "3 steps" block (the steps still appear on each service page).
- **Services:** removed the jump chips, a stray link and the "missions" block. The closing banner is now a heading and one button, and the cards drop the second paragraph that each service page already shows.
- **Fleet:** the separate cabin section is removed; the cabin photo is in the gallery.
- **Closing banners** on about, fleet, helipads and safety are a heading and one button.
- **Request page:** the side panel drops the safety checklist, which is on `/safety`.
- **Word counts (Mongolian):** home 250 → 135, fleet 204 → 99, services 255 → 142, journey page 461 → 203.

### Journey page ("Аяллаа төлөвлөх", `/estimate`)
- **Merged pages:** it now also holds the tours and destinations, which were on `/destinations` (see deploy note 5).
- **Planner panel:** title and reset only. Removed: the kicker label, the step strip, coordinates under place names, and the "private quotation" tagline. It shows one distance figure instead of two, and the aircraft card appears only when there's more than one aircraft to choose.
- **Map:** no second headline. Once a destination is picked, the map shows the route.
- **Destination cards:** no repeated sample note and no four identical request buttons; one button sits below the cards. The empty "flight time: to be confirmed" row is gone.
- **Khagiin Khar lake tour:** an illustrated route map replaces the plain list.
  - The Terelj photo carries numbered stop pins, a gold star for the lake, a dashed outbound line, a dotted return and a small helicopter flying the loop.
  - The route choice is a pill switch.
  - The price card floats over the map on desktop and sits below it under 1024px.
  - It's labelled "Схем зураг · бодит нислэгийн зам биш" because there are no verified coordinates for the stops.

### Forms
- **New date and time fields:** the request form and the planner use `components/DatePicker.tsx` instead of the browser's date and time boxes.
  - **Date:** shortcuts for Today, Tomorrow and This Saturday, a calendar with past days disabled, and arrow-key navigation.
  - **Time:** whole-hour slots grouped into morning, afternoon and evening, or "Flexible".
  - **Language:** Mongolian month and day names are written into the component.
- **Validation unchanged:** a hidden native input keeps the existing required and minimum-date checks.

### SEO and performance (earlier commits)
- Hero media compressed.
- Canonical, hreflang, Open Graph and JSON-LD on public pages (`lib/seo.ts`, `components/JsonLd.tsx`). It switches on when `PUBLIC_SITE_URL` is set.
- Sitemap fix, written up in `docs/seo-and-performance.md`.

## 2. Content editing (admin Text screen)

- **Every field is live.** The Text screen previously had 59 fields, of which only about 25 actually reached the site. All marketing copy moved out of JSX into the dictionaries (`lib/i18n.ts`, `lib/journey.ts`, `lib/experiences.ts`, `lib/lake-tour.ts`).
- **Field list:** `lib/cms-fields.ts` lists every editable field (now 164 after the simplification). Each is bilingual, grouped by page, shows its original text, marks edited values and can be reset.
- **How pages read text:** `cms.<key>` from `getSiteText(locale)`, which is the saved value or else the default. A blank value counts as unset.
- **Guard test:** `tests/cms-fields-used.test.mjs` fails if a field is not shown on the public site, or if a retired key is reused.
- **Restore fix:** only current keys can be restored, and restoring refreshes every page.
- **Docs:** `docs/cms-text-inventory.md` lists every public string, what is editable and what is deliberately not (legal text, form labels, prices, safety claims, credentials). The README has "How to make new text editable".
- **Search description:** the editable site description is the Open Graph fallback.

## 3. Backend, hosting and portability

- **One settings module.** `getSettings()` in `lib/env.ts` replaces `lib/cloudflare.ts`. It reads Worker vars and secrets on Cloudflare and plain environment variables anywhere else. Before this, admin, the request and careers forms, quote decisions and quote emails crashed under `next start` or Docker.
- **Health endpoint.** `GET /api/health` returns `{ ok, database }`, or 503 when the database is configured but not answering. It reveals no configuration.
- **VPS / Docker:**
  - `NEXT_OUTPUT=standalone` builds a self-contained server; the default build is unchanged.
  - `Dockerfile`: node:22-alpine, non-root user, a health check every 30 seconds, migrations included. The image is 393 MB.
  - `docker-compose.vps.yml`: app + Postgres + optional RustFS storage. Settings come from a git-ignored `.env.production`, and the app listens on 127.0.0.1:3000 only.
  - `docs/deploy-vps.md` covers the first deploy, updates, a Cloudflare Tunnel or reverse proxy, and backups.
- **Backups and moving hosts:**
  - `npm run db:dump` writes the whole database to one file.
  - `npm run db:restore -- file --yes [--replace]` restores it in one transaction, and refuses a non-empty target unless `--replace` is given.
  - Both use `pg_dump` / `pg_restore` when installed, otherwise Docker, and pass the connection string through the environment, never on the command line.
  - `backups/` is git-ignored.

## 4. Admin and sign-in

- **Dev-only sign-in.** With `ADMIN_DEV_EMAIL` (+ `ADMIN_DEV_ROLE`) set, `npm run dev` opens `/admin` with a visible banner. It only works when `NODE_ENV=development`; `next build`, `next start`, Docker and Workers ignore it. This is unit-tested, and a production build with the variable set still showed the closed gate (503).
- **Staff accounts in the admin.** Owners get a **Users** screen: add a person with a role, change roles, deactivate or reactivate, and see the change log (`admin_users`, `admin_user_events`).
  - **Where roles come from:** the `ADMIN_*` settings first (read-only in the admin, so you can't lock yourself out), otherwise an active `admin_users` row.
  - **Guard rails** (`lib/admin-access.ts`): nobody changes their own access, the last owner can't be removed or demoted, and the table is locked while saving.
  - **Who can sign in:** Cloudflare Access still decides that. New people must also be allowed in the Access policy.
- **Running auth on a VPS:** keep Cloudflare Access by putting the site behind a Cloudflare Tunnel (`docs/auth.md`, `docs/deploy-vps.md`).

## 5. Security

- **Shared form rate limits.** The request and careers forms allow 5 requests per 10 minutes per visitor, now counted in Postgres (`rate_limits`) and shared by every app instance. Only SHA-256 hashes of addresses are stored. If the database is down it falls back to a per-process count. Previously the count lived in each process's memory.
- **Visitor address.** It comes from `cf-connecting-ip` (Cloudflare and Tunnel), or from `CLIENT_IP_HEADER` behind nginx or Caddy. For `x-forwarded-for`, only the last entry (added by your own proxy) is trusted.
- **Unchanged:** cross-origin protection on admin changes, Turnstile, the honeypot and size limits. All re-checked.

## 6. Tests and checks

- **GitLab CI (`.gitlab-ci.yml`)** runs on every push and merge request. Nothing in it deploys.
  - **check:** typecheck and `npm test`.
  - **build** (three jobs):
    - Production build, then the health check and site check (plain and SEO) against a fresh Postgres, with every migration applied to an empty database.
    - The Cloudflare Workers build.
    - The Docker image.
  - The check and site-check steps were run locally under Node 22 in Linux, as CI will run them. The Workers and Docker builds were run with the same commands.

- **`npm test`: 12 tests.** It now covers workflow, the CMS field guard, the dev sign-in limits, the staff access rules and client-address selection.
- **`npm run check:site`:** 34 public routes, plain and with `CHECK_SEO=1`, now printing the real route count.
- **Typecheck and `next build`:** pass.
- **Verified by hand:**
  - Text-screen overrides, reset, history and restore against local Postgres.
  - Fresh-database migrations, from the host and inside the container.
  - A dump and restore round trip: identical row counts in all 19 tables.
  - Role checks with signed test tokens on a production build.
  - The Docker image serving pages, health and the rate limit.

## 7. Known issues and not verified

- **Cloudflare Access itself was not exercised.** Auth was tested with a local stand-in that signs tokens the same way.
- **Production database contents were not checked**, for example whether old `credential1–4` or `footerNote` values exist there.
- **Destination photos:** the cards show whatever images the destinations have in the database. Local sample data uses non-Mongolian stock photos.
- **Helipads page:** still shows placeholder text and is reachable from the footer only.

## Commits

| Commit | Change |
|---|---|
| `8f7225a` | chore: checkpoint uncommitted work before elevation pass (request challenge, request feedback, site check script, workflow tests) |
| `d9cc31c` | perf+seo: compress hero media, canonical/hreflang/OG/JSON-LD, sitemap fix, docs |
| `19ca3b7` | refactor(css): single public.css entry with cascade layers |
| `59e2cfd` | design: brand identity layer, contrast fixes, design-system docs |
| `24715d3` | design: declutter (single link style, fewer labels, flat surfaces) |
| `14261d1` | wip(codex): editorial homepage refinement checkpoint |
| `1f7a28b` | design: one dark surface, capitals on hero only, editorial homepage |
| `fb03787` | feat(cms): every Text screen field changes the public site |
| `00c29b5` | fix(admin): restore only current copy keys and refresh every page |
| `64d8c58` | test: fail when a Text field is not shown on the public site |
| `d049e5c` | fix(seo): editable site description as Open Graph fallback |
| `1142a44` | docs: public text inventory, how to make text editable |
| `f9b0ce8` | feat(home): landscape photo hero, photos on route cards |
| `27f8ea6` | feat(forms): calendar date picker and time slots |
| `d4fcd1d` | style: hero and picker styles, calmer type, tighter spacing |
| `1af8a71` | chore: drop unused photo and credit |
| `5067899` | feat: EC145 shown only as the live 3D model |
| `324f3c3` | feat: one journey page for planning, tours and destinations |
| `99ab97a` | style: action links and small controls look like buttons |
| `6667ba4` | feat: simplify the site (menu, sections, words) |
| `dc00850` | feat(planner): journey page text roughly halved |
| `f6a3adf` | feat(lake-tour): illustrated route map |
| `a224434` | fix(db): migration 0006 failed on every database |
| `dd2df74` | feat(backend): one settings module, dev-only admin sign-in |
| `59f4d66` | feat(backend): health endpoint, standalone build switch |
| `c408d23` | feat(deploy): Docker image and VPS compose file |
| `e6c33a4` | feat(db): db:dump and db:restore |
| `922dc36` | docs(deploy): VPS cron backup inside the Postgres container |
| `844757b` | feat(admin): staff accounts managed from the admin |
| `e1c79b4` | feat(security): shared form rate limits, configurable client-address header |
| `2a98412` | docs: these change notes |
| `4d69d36` | fix(workers): Workers build (pg-cloudflare tracing) and per-request database connections on Workers |
| (next) | ci: GitLab pipeline |
