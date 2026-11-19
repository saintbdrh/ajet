# Ajet launch pass — turn the charter site into a working booking-and-operations system

## Context
This repo is Ajet's bilingual (Mongolian default, English) helicopter charter site with a staff admin. Next.js 16 App Router on Cloudflare Workers (OpenNext), Postgres (`pg`), S3-compatible storage (R2 in production), Cloudflare Access for admin sign-in. Stay migration-ready for a VPS: prefer portable services over Cloudflare-specific bindings.

Business promise (owner to confirm wording): a client asks for a flight, gets a clear offer from a dispatcher, approves it with one private link, and is flown safely. Staff never lose a request.

**Before writing code:** read `CLAUDE.md`, `README.md` and `docs/`. Give me a short summary of the stack, data model (quotes and revisions, aircraft, destinations, prices, media slots, content revisions, notification outbox), roles and auth, and the i18n/CMS setup. Then propose a plan per phase below. Do not start a phase until I approve it. After each phase stop and report what changed, migrations added, and how to test.

## Hard rules
1. **Design is locked.** Follow the Figma design (`identity.css`, `tokens.css`, `docs/design-system.md`). Do not restyle; no new stylesheets or colour values.
2. **Never invent facts.** AOC, AMO, crew, insurance, safety claims, prices, aircraft specs and coordinates stay placeholders (flagged `placeholder`, hidden publicly until verified) until I supply real data.
3. **Mongolian is the default language.** Every new string goes through i18n (`lib/i18n.ts`, `lib/admin-dictionary.ts`, CMS fields) with both MN and EN.
4. All time logic uses **Asia/Ulaanbaatar**.
5. Business rules (offer expiry, quote link lifetime, notification recipients, SMS provider) live in settings or the database, not in code.
6. Money is integer minor units with a currency (`lib/money.ts`).
7. **Quote status changes only through `lib/quote-workflow.ts`** (one transaction, table in `lib/quote-state.ts`, enforced by the migration 0010 trigger). Never `UPDATE quotes SET status` from a route.
8. Migrations: add numbered files in `migrations/`; never edit an applied one. Ask before deleting any file, route, migration, table, column, stored upload or dependency.
9. Never touch production data or secrets. Use a local or test database (`npm run db:up`, `TEST_DATABASE_URL`).
10. Before and after every change run what CI runs: `npm run typecheck`, `npm test` (with `TEST_DATABASE_URL`), `npm run build`, and `npm run check:site` against a dev server.
11. Update `docs/` and the README when endpoints, tables or flows change.

## Roles
Admin sign-in is Cloudflare Access; roles come from `ADMIN_ALLOWED_EMAILS` / `ADMIN_ROLE_MAPPINGS` or the `admin_users` table.

| Role | Can do |
|---|---|
| Owner | Everything, including users, notification recipients, settings |
| Dispatcher | Work quotes: draft, email and finalize offers, confirm flights |
| Content editor | Copy, photos, prices, aircraft, destinations, page order, in the on-site editor |
| Client (no account) | Request a quote; approve or decline through a single-use expiring link |

## Business rules (seed as settings, admin-editable)
| Key | Default |
|---|---|
| offer_link_lifetime | TODO owner to confirm |
| quote_response_target | TODO owner to confirm |
| staff_alert_channels | SMS first, email fallback (Telegram kept until SMS is verified) |
| phone_format | `+976` plus 8 digits |
| confirmation_requires | published, non-placeholder, source-checked aircraft with enough seats |

---

## Phase 1 — Trust and safety content (required for launch)
- Replace placeholder certificate, crew and insurance blocks only with data I provide; until then keep them clearly marked and unpublished.
- Safety section ("When we don't fly") and FAQ wording reviewed with me before publishing.
- Every public claim maps to a CMS field or a flagged placeholder; add a check that no placeholder renders publicly.

**Acceptance:** nothing unverified is visible to a visitor; `npm run check:site` passes.

## Phase 2 — Booking flow (required)
- Quote form: service, route or destination, date, passengers, contact; Turnstile and idempotency key kept.
- Journey planner and map: distance and time estimates, no price shown unless the price is verified.
- Mobile-first: a visitor can send a request on a phone in under 2 minutes.
- Quote result page shows status in plain language (received, offer sent, confirmed, declined, expired).

**Acceptance:** a request is never lost, even if email or SMS fails (it sits in the outbox and retries).

## Phase 3 — Dispatcher operations (required)
- Queue with status filters and search; most recent 250 requests.
- Offer revisions: draft, email, finalize; client link approve/decline; confirmation guard on aircraft.
- Notifications screen: recipients, channel, retry state; failed alerts visible.
- Calendar and aircraft conflict checks are **not** built yet; propose the smallest useful version.

**Acceptance:** dispatcher goes from new request to emailed offer in under 5 minutes; every state change is in the quote history.

## Phase 4 — On-site editor (shipped, polish)
- Edit text and photos on the page, draft with undo, compare and review, publish. Reorder cards and sections by dragging.
- Remaining: cover more pages and lists with `data-ajet-list` / `data-ajet-item`; mobile editing; restore a previous order from the audit log.

## Phase 5 — Marketing plan (separate approval)
From the "Ajet Communication plan" deck: four service lines, pages per audience, AJet Black Card, trust storytelling. Do not start without my go-ahead; claims in the deck are used as written only where I confirm them.

## Phase 6 — Operations and reporting (after first month)
- Flights tab: actual distance, block time and passengers for confirmed legs; second review before completion; public totals count completed legs only.
- Weekly summary: requests, offers, confirmations, response time, cancellations.

## Out of scope for now
Online payment, loyalty card billing, driver or crew app, automatic e-receipts, SMS operator integration until its API details arrive (keep the stub).

## Launch readiness checklist (verify at the end)
- [ ] A visitor sends a quote request on a phone in under 2 minutes (MN and EN)
- [ ] A dispatcher emails an offer and the client approves it through the private link
- [ ] A staff alert reaches the owner by SMS or falls back to email
- [ ] No placeholder certificate, crew, insurance, price or aircraft spec is visible publicly
- [ ] Mongolian is the default and all new text is translated
- [ ] Typecheck, tests (including DB tests), build and site check pass in CI
- [ ] Owner, dispatcher and content-editor accounts exist and each sees only what its role allows
- [ ] Backups: `npm run db:dump` tested and restore verified on a test database

Start by summarizing the repo and proposing the Phase 1 plan.
