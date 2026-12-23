# Pages and API endpoints

API responses are JSON. Most use `ok: boolean`; `/api/stats` is the specified public stats shape, and errors use `error` (admin and quote intake) or `code` (quote decision).

## Endpoint map

```mermaid
flowchart LR
    subgraph public[Public — no login]
        P1["GET /, /mn, /en"]
        P3["GET /{locale}/estimate"]
        P4["GET /{locale}/quote"]
        P5["GET /{locale}/quote/response#token"]
        A1["POST /api/quote"]
        A2["POST /api/quote/decision"]
        P6["GET /api/stats"]
        M1["GET /media/uploads/{file}"]
    end
    subgraph staff[Staff — Cloudflare Access + role]
        S0["GET /admin"]
        subgraph ce[content_editor]
            C1["/api/admin/content<br/>GET · PUT"]
            C2["/api/admin/photos<br/>GET · PUT"]
            C3["/api/admin/media<br/>POST start · complete"]
            C4["/api/admin/aircraft<br/>GET · POST · PUT · DELETE"]
            C5["/api/admin/destinations<br/>GET · POST · PUT · DELETE"]
            C6["/api/admin/prices<br/>GET · PUT"]
            C7["/api/admin/history<br/>GET · POST"]
            C8["/api/admin/inline-text<br/>PATCH"]
            C9["/api/admin/styles<br/>GET · PUT"]
        end
        subgraph di[dispatcher]
            D1["/api/admin/quotes<br/>GET · POST · PATCH"]
            D2["/api/staff/bookings<br/>GET"]
            D3["/api/staff/bookings/{id}/complete<br/>POST"]
        end
        subgraph ow[owner]
            O1["/api/stats/baseline<br/>GET · PUT (owner)"]
        end
    end
    P4 --> A1
    P5 --> A2
```

`owner` passes every role check. Permanent delete (`?permanent=true`) is owner-only.

## Summary table

| Method | Path | Who | Purpose |
|---|---|---|---|
| GET | `/` | public | Redirect to `/mn` |
| GET | `/{locale}` | public | Home page (`locale` = `mn` or `en`) |
| GET | `/{locale}/estimate` | public | Journey planner map, tour itineraries. `/{locale}/destinations` permanently redirects to `/{locale}/estimate#tours` |
| GET | `/{locale}/quote` | public | Flight request form |
| GET | `/{locale}/quote/response#{token}` | client with link | Review and approve/decline a quote |
| POST | `/api/quote` | public | Submit a flight request |
| POST | `/api/quote/decision` | client with token | View, approve or decline a quote |
| GET | `/api/availability?from=&to=&pax=` | public | Days (at most 100) that cannot be requested because too few helicopters are free for the group (`lib/availability.ts`): `pax` up to 8 needs one helicopter, 9–16 needs both (default 1). Dates only. The booking calendars grey them out; `POST /api/quote` refuses them with `date_unavailable` (409). `POST /api/quote` also takes `scope` (`domestic`/`international`) and a daylight `time` (07:00–19:00) |
| GET | `/{locale}/blog`, `/{locale}/blog/{id}` | public | Removed 23 December 2026: permanent redirect to the home page's News section (`#home-blog`), or for a partner or resort post to Partners (`#home-partners`). Posts open whole in a pop-up there |
| GET | `/{locale}/services/{id}` | public | One page per service of the home page's Services section (`airport-express`, `air-ambulance`, `photo-film`, `scenic-tour`, `special-events`, `resort-transfers`, `hunting`), with the wording saved on the admin Services screen; a hidden service is 404. The car service (`guest-transfers`) was removed on 23 December 2026: a car is the request form's private transfer extra, and the old address opens the form with it chosen. `/{locale}/services` lists the six main services as photo cards with a request button each, the additional services, medical partners and notice times (design of December 2026); the four older pages (`charter`, `catering`, `photography`, `transfers`) to the closest new one (next.config.ts) |
| GET | `/{locale}` | public | The home page (design of December 2026), in this order: hero with the booking bar (Domestic / International tabs; its place picker lists the planner places, the capital and the 21 aimags with their soums and districts from `lib/place-points.ts`, and a point chosen on the map; places outside the planner list reach the team with their coordinates in the request note), the Airbus EC145 band (`#fleet`), company figures, Popular Flight Destinations (a slider with arrows, drag and a progress line), Popular flight services (`#charter`, a numbered list beside a large photo; links to `/{locale}/services/{id}`), Ulaanbaatar helipads (`#helipads`), News and Partners (each post opens whole in a pop-up whose photos stay while the text scrolls), the Lounge, Merch (`#merch`, the first three shop products) and the weather |
| GET | `/{locale}/work` | public | Work With Us page: Job Seekers (`#job-seekers`, `?job=<id>` preselects a position), Partners (`#partners`), Investors (`#investors`) |
| GET | `/{locale}/shop`, `/{locale}/shop/{slug}` | public | Product list and product page: photo, details, sizes and price. There is no cart or order form; the old `/shop/cart` redirects to `/shop` |
| POST | `/api/inquiry` | public | Send a partner or investor enquiry from Work With Us |
| GET | `/media/uploads/{file}` | public | Uploaded file via proxy (fallback when no public media URL) |
| GET | `/admin` | staff | Admin dashboard |
| GET | `/api/admin/content` | content_editor | All saved text overrides |
| PUT | `/api/admin/content` | content_editor | Save or reset text overrides |
| GET | `/api/admin/photos` | content_editor | Declared photo slots, saved live-image slots, and previous image per slot |
| PUT | `/api/admin/photos` | content_editor | Save one declared or generated live-image slot |
| PATCH | `/api/admin/inline-text` | content_editor | Save one wording edited on the live page: any service text, a blog post's title or paragraph, an added home card's text, or an aircraft, destination or route-place name |
| GET | `/api/admin/styles` | content_editor | Read the saved, per-element style rules |
| PUT | `/api/admin/styles` | content_editor | Save or reset staged text/image style rules |
| POST | `/api/admin/media` | content_editor | Start a direct upload (signed URL) / verify a finished upload |
| GET | `/api/admin/aircraft` | content_editor | All aircraft (incl. hidden) |
| POST / PUT | `/api/admin/aircraft` | content_editor | Create or update aircraft (upsert) |
| DELETE | `/api/admin/aircraft?id=&permanent=` | content_editor / owner | Hide aircraft, or delete it (owner) |
| GET | `/api/admin/destinations` | content_editor | All destinations (incl. hidden) |
| POST / PUT | `/api/admin/destinations` | content_editor | Create or update destination (upsert) |
| DELETE | `/api/admin/destinations?id=&permanent=` | content_editor / owner | Hide destination, or delete it (owner) |
| GET | `/api/admin/prices` | content_editor | All prices |
| PUT | `/api/admin/prices` | content_editor | Save a price, or reorder prices |
| GET | `/api/admin/history?type=&id=&locale=` | content_editor | Last 20 revisions of one item |
| POST | `/api/admin/history` | content_editor | Restore a previous version |
| GET | `/api/admin/quotes` | dispatcher | Requests, revisions, history, aircraft, prices (expires stale quotes first) |
| POST | `/api/admin/quotes` | dispatcher | Create and email a quote revision |
| PATCH | `/api/admin/quotes` | dispatcher | Review, close (also cancel a confirmed booking), or confirm a request. Confirming a flight takes `startTime`, `endDate`, `endTime` (Ulaanbaatar time): the helicopter is held for that time and an overlap with another confirmed flight or a block is refused (409, with the conflicts). A group of 9–16 people also needs `secondAircraftId` (each helicopter seats 8); both helicopters are held for the same time |
| PATCH | `/api/admin/quotes` (`action: "coordinates"`) | dispatcher | Link a landing point to a request from the admin Coordinates screen: `{ id, lat, lng, label }`; `lat`/`lng` null removes it. Audit logged. `POST /api/quote` also keeps `lat`/`lng` on custom places chosen on the map |
| GET | `/api/admin/schedule?from=&to=` | dispatcher | Helicopter schedule (at most two months): helicopters, requests with Pending/Confirmed/Cancelled state and held time, blocks |
| POST | `/api/admin/schedule` | dispatcher | Add a block or maintenance window for one helicopter or all (`aircraftId: null`). Refused (409) when it covers a confirmed flight. Audit logged |
| DELETE | `/api/admin/schedule?id=` | dispatcher | Remove a block. Audit logged |
| GET | `/api/stats` | public | Cached total completed-flight statistics |
| GET | `/api/health` | public | `{ ok, database }`: 200, or 503 if the database is configured but not answering. No configuration details. |
| GET | `/api/admin/notifications` | owner | Alert recipients, channel status (secrets never sent), and the latest 40 messages with status |
| PUT | `/api/admin/notifications` | owner | Add or change a recipient (phone is normalized to +976 and 8 digits; recipients are switched off, never deleted) |
| POST | `/api/notifications/run` | `Authorization: Bearer NOTIFY_CRON_SECRET` | Retry queued messages that are due. 404 when no secret is configured. For a scheduler; see [notifications.md](notifications.md) |
| GET | `/api/admin/users` | owner | Staff accounts (settings accounts read-only) and the last 30 account changes |
| PUT | `/api/admin/users` | owner | Add an account, change its role, or (de)activate it |
| GET | `/api/staff/bookings` | dispatcher | List confirmed and completed charter bookings with legs |
| POST | `/api/staff/bookings/{id}/complete` | dispatcher | Complete a booking or correct completed leg measurements |
| GET | `/api/stats/baseline` | owner | Read historical totals and their as-of date |
| PUT | `/api/stats/baseline` | owner | Replace the historical totals and as-of date |

`GET /api/stats` returns `{ total_km, total_hours, total_flights, as_of }` with `Cache-Control: public, s-maxage=300, stale-while-revalidate=3600`. Totals include the owner-entered baseline and only legs on completed charter bookings with `completed_at IS NOT NULL`; distance is `COALESCE(actual_km, planned_km)`, and flight count is per leg. Quote approval/confirmation never adds to the totals. Repeated completion with unchanged values is idempotent; corrections to completed legs are audit logged.

`POST /api/staff/bookings/{id}/complete` accepts `{ legs: [{ id, actual_km, block_minutes, pax }] }` and requires values for every stored leg. A second confirmation step is required in the admin UI. The booking must already be confirmed or completed. Staff role is additionally applied to Postgres RLS transaction settings.

Assumptions: this app's `closed` status represents cancelled bookings; each counted flight is a completed leg (a round trip counts as two); only uniquely matched published destinations with verified coordinates are used to calculate planned distances; other planned distances remain null.

---

## Public API

### `POST /api/quote` — submit flight request

Body:

| Field | Type | Rules |
|---|---|---|
| `idempotencyKey` | string | UUID, generated by the form; reuse it on retry |
| `locale` | `"mn" \| "en"` | |
| `name` | string | 2–80 |
| `phone` | string | 6–30 chars of `0-9 + ( ) - space` |
| `email` | string | optional, valid email or `""` |
| `org` | string | optional, ≤120 |
| `from`, `to` | string | 2–120, must differ. The older forms send these; the home booking form sends `departure` + `stops` instead (one or the other) |
| `departure` | place | charter only. `{ id, type: "administrative" \| "custom", provinceCode?, soumCode?, locationName, region?, landing?, notes? }` (lib/flight-locations.ts). Administrative names are rebuilt from the codes (lib/mongolia-locations.ts: Ulaanbaatar + 21 aimags and their soums); unknown codes → `400 invalid_location` |
| `stops` | place[] | charter only, 1–8, in flight order. The round-trip return is derived, never sent as a stop. The first stop may not equal the departure and no place may follow itself → `400 invalid_route` |
| `roundTrip` / `tripType` | boolean / `"one-way" \| "round-trip"` | optional; `tripType` wins when both are sent |
| `returnDate` | `YYYY-MM-DD` \| `""` | round trip only, not before `date` |
| `date` | `YYYY-MM-DD` | today or later (Asia/Ulaanbaatar) |
| `time` | `HH:MM` | optional |
| `pax` | number | 1–20; 1–8 with `stops` |
| `notes` | string | optional, ≤1000 |

With `departure` + `stops` the request is stored with `origin` = the departure name and `destination` = every stop joined by " → " (so all admin screens and emails show the whole route), plus the structured `departure`, `stops` and `return_date` columns (migration 0027). One planned flight leg is written per hop, including the return. The staff alert's route line is the full route, e.g. `Улаанбаатар → Завхан аймаг → Хөвсгөл аймаг → Улаанбаатар`, and custom places' region, landing description and notes are added to the request notes.
| `token` | string | Turnstile token |
| `website` | string | honeypot; if filled, returns fake success `Q-0` |

Responses:

| Status | Body | Meaning |
|---|---|---|
| 200 | `{ ok: true, id }` | Saved and at least one alert delivered |
| 400 | `error: bad_json \| invalid \| captcha` | Bad input or failed bot check |
| 409 | `error: idempotency_conflict` | Same key, different data |
| 413 | `error: request_too_large` | Body > 16 KB |
| 429 | `error: rate_limited` | > 5 requests / 10 min per IP (in-process only) |
| 503 | `error: protection_not_configured` | Production without Turnstile secret |
| 503 | `error: persistence_unavailable \| persistence_failed` | Database problem; nothing saved |
| 503 | `{ ok: false, id, error: notification_not_configured }` | **Saved**, but nobody is set up to receive alerts; keep the reference |
| 200 | `{ ok: true, id }` | Saved. If the team alert could not be delivered yet it is queued and retried; the client is not told to resend |

### `POST /api/quote/decision` — client views or answers a quote

Headers on every response: `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`.

Body: `{ token, action }` where `token` is the 72-char value from the email link hash and `action` is `view`, `approve` or `decline`. The server stores only the SHA-256 hash of the token.

| Status | Body |
|---|---|
| 200 (`view`) | `{ ok: true, quote: { id, locale, origin, destination, roundTrip, date, time, passengers, revision, amountMinor, currency, terms, expiresAt, status, bookingStatus } }` |
| 200 (`approve`/`decline`) | `{ ok: true, status, bookingStatus, notificationPending }` |
| 400 | `code: invalid` |
| 404 | `code: invalid` (unknown token) |
| 409 | `code: answered` (already answered or replaced) |
| 410 | `code: expired` (marks revision and quote expired) |
| 503 | `code: unavailable` |

### `GET /media/uploads/{file}`

Fallback proxy, used only when `NEXT_PUBLIC_MEDIA_BASE_URL` is empty (production serves files straight from the bucket's public URL). Only keys under `uploads/` with safe characters. Supports `Range` (206) for video seeking. Returns `Cache-Control: public, max-age=31536000, immutable` and `X-Content-Type-Options: nosniff`. 404 if missing, 503 if storage is not configured.

### `POST /api/inquiry` — partner or investor enquiry

Body: `{ idempotencyKey (uuid), kind: "partner" | "investor", locale, name, organization?, email, phone?, interest?, message, consent: true, token? }`. Same protections as the other public forms. Stored in `business_inquiries` (migration 0022) with status `new`; nothing is answered automatically. Responds `{ ok, id }` (`P-…` or `I-…`).

---

## Admin API

Every admin endpoint:
1. For `POST/PUT/PATCH/DELETE`: rejects with 403 unless the `Origin` header equals the site origin and `Sec-Fetch-Site` is not `cross-site`.
2. Verifies the `Cf-Access-Jwt-Assertion` header (401 if missing/invalid, 503 if Access is not configured).
3. Finds the role: from `ADMIN_ALLOWED_EMAILS` + `ADMIN_ROLE_MAPPINGS` first, otherwise from an active `admin_users` row (401 if neither). In `next dev` only, `ADMIN_DEV_EMAIL` replaces steps 2–3 (see auth.md).
4. Checks the role is allowed for the endpoint (403 otherwise). `owner` always passes.

**Today** (every role): `GET /api/admin/today` → `{ ok, items: [{ id, count, tab, filter?, urgent }] }`, only the items the role is responsible for.

**Staff email** (dispatcher for requests and customers, `hr` for applications, owner for all): `GET /api/admin/mail?kind=quote|customer|application&id=` → `{ to: { email, name, locale }, templates: [{ key, label, mn, en }], history }`, every template in both languages with the placeholders filled in. `POST /api/admin/mail` `{ kind, id, locale, subject, body }` sends one email to the address on the record (never taken from the request), with `Reply-To` set to the sender; 400 if a `{placeholder}` is unknown or left over, 422 if the person has no address, email is not set up, or sending failed (the attempt is still listed in `history`). `GET/PUT/DELETE /api/admin/mail/templates` (owner): list, save `{ key, locale, subject, body }` (unknown placeholders refused) and `?key=&locale=` restore the built-in text. Placeholders: `{name} {reference} {route} {date} {staff}`.

**Accounts** (owner): `PUT /api/admin/users` also takes `profile: { name, phone, locale }` and `welcome: true` (sends the welcome email to a newly added person; the answer says `welcome: "sent" | "failed" | "skipped"`). For an account set in the server settings, or your own, only the profile is saved. `GET /api/admin/profile` and `PUT /api/admin/profile` `{ name, phone, locale }` (any role) read and change the signed-in person's own details.

**Routes** (content editor and owner): `GET/POST /api/admin/route-places`, `PATCH/DELETE /api/admin/route-places/{id}` (a planner place needs coordinates; a landing site does not; a landing site may have `imageKey`, `focalX`, `focalY` for its home page card, a `/img/` file or finished upload). `PUT /api/admin/route-order` saves `{ kind, ids }` (every place of that kind, in order). `GET /api/admin/routes` returns routes, places and the internal prices to link; `POST /api/admin/routes`, `PATCH/DELETE /api/admin/routes/{id}` (a tour's stops are replaced as a whole; the lake tour `khagiin-khar` can be edited but not deleted). Every write refreshes the public pages and is logged in `admin_audit_log`.

**Live editor record texts** (content editor and owner): `PATCH /api/admin/inline-text` accepts `{ type, id, locale?, path?, value }`. `type` is `service` (`path` names the localized wording, `lib/record-text.ts` `SERVICE_TEXT_PATH`, for example `tagline`, `groups.1.items.0`, `details.paragraphs.0`, `body#2` for paragraph 2; without one, the title), `card` (an added home card: `value`, `label`, `title` or `body`), `blog` (`title` or `body`, `#N` for one paragraph), `aircraft` (shared name), `destination` (localized name), or `route-place` (localized helipad/planner-place name). The record's own checks decide what is valid (`serviceContentSchema`, the card schemas, the blog limits); a path that no longer exists returns 409. The service row is updated in `charter_services` and audited, a card through `writeHomeCard` (revision + audit), a post in `blog_posts` with an audit line; aircraft and destination updates use `content_revisions`; route-place updates use `admin_audit_log`. A failed save remains staged in the editor.

**Live editor styles** (content editor and owner): `GET /api/admin/styles` returns `{ ok, rules: [{ page, target, style }] }`. `PUT /api/admin/styles` accepts `{ changes: [{ page, target, style }] }`; `page` is the route without locale (`/` for home), `target` is a bound text/photo key plus its occurrence index, and `style: null` resets that element. Text styles accept `align` (`left|center|right|justify`), `size` (50–300 percent), `bold`, and `x`/`y` (−600..600 px); image styles accept `width` (20–200 percent), `position` (`left|center|right`), and `x`/`y`. The editor stages changes for undo/review and publishes the batch in one transaction. Each saved/reset style is audit logged; style rules are not part of text/photo revision history.

**Human resources** (role `hr` and owners): `GET/POST /api/admin/jobs`, `PATCH/DELETE /api/admin/jobs/{id}` (only a draft with no applications can be deleted; otherwise close it). `GET /api/admin/applications?status=&job=&q=` (`job` is a posting id or `general`), `PATCH /api/admin/applications/{id}` `{ status, hrNotes }`, `DELETE ...?confirm=erase` (erases the application and its CV), `GET /api/admin/applications/{id}/cv` (private PDF download, logged). `GET/POST /api/admin/staff`, `PATCH/DELETE /api/admin/staff/{id}?confirm=erase`. The public `POST /api/careers` now takes multipart form data with an optional `cv` (PDF, 3 MB, checked by its first bytes) and an optional `job` (an open posting); plain JSON without a CV still works.

**Customers** (owner, dispatcher): `GET /api/admin/customers?q=` lists customers with their flight counts (first matching any request that has no customer yet to one, by phone then email); `POST` adds one by hand (409 if the phone or email already belongs to someone). `GET /api/admin/customers/{id}` returns the details (requests, completed flights, earlier flights); with `?format=export` it downloads everything stored as JSON. `PATCH` edits; `DELETE ?confirm=erase` (owner only) deletes the customer, notes and earlier flights and removes name, phone and email from their completed or closed requests; open requests keep theirs and are listed in the answer. `POST /api/admin/customers/{id}/flights` adds earlier flights `{ flownOn?, flights, origin?, destination?, note? }` (date not in the future); `DELETE ...?flightId=` removes one.

**Customer tags and companies** (owner, dispatcher): customer bodies also take `tags` (any of `vip`, `corporate`, `agency`, `government`) and `companyId` (a company id or null); `GET /api/admin/customers?tag=&company=` filters by them. `GET/POST /api/admin/companies?q=` lists companies (with contact and request counts) and adds one (409 on a duplicate name); `GET /api/admin/companies/{id}` returns the company and its contacts, `PATCH` edits it, `DELETE` (owners only) removes it and unlinks its contacts.

**Reports** (owner, dispatcher): `GET /api/admin/reports?months=1..24` (default 12) returns `monthly` (requests, confirmed, completed legs, km, minutes, passengers per month in Mongolian time), `funnel`, top `routes`, `services`, `offers` (sent and approved amounts per currency, from the amounts staff entered) and top `customers`. Flight legs are read with the staff role set.

**Website tools** (owner, content editor): `GET /api/admin/media/library` lists finished uploads with where each is used (photo slots, aircraft, destinations); uploading stays `POST /api/admin/media`. `GET/PUT /api/admin/seo` reads and saves `{ path, locale, title, description }` for a sitemap page (both blank removes the override; `withSeo` applies it). `GET/PUT /api/admin/banner` reads and saves the announcement `{ active, textMn, textEn, linkUrl, linkMn, linkEn, startsAt, endsAt }` (link: a site path or https; text in both languages to switch it on). `GET/POST /api/admin/blog` lists every blog post and creates one, and `PATCH/DELETE /api/admin/blog/{id}` edits or deletes one; the body is `{ titleMn, titleEn, bodyMn, bodyEn, imageKey, focalX, focalY, altMn, altEn, published }` (publishing needs the text in both languages; the photo must be a `/img/` file or a finished upload). `GET /api/admin/services` lists the eight services with `{ id, content, builtIn, edited, published, sortOrder, updatedBy, updatedAt }` and `PUT` saves `{ order }` (every id once); `PUT /api/admin/services/{id}` saves `{ content, published }` (content: group, title, tagline, body, note, image, imageAlt, focalX/Y, video, gallery, facts, groups, details; photos and films must be built-in files, `/img/` files or finished uploads) and `DELETE` resets the wording to the built-in version (place and shown/hidden stay). `GET/POST/PUT /api/admin/shop-products` lists every product, adds one (`{ slug, name, description, imageKey, price, stock, variants, published, placeholder }`; price in tögrög as text, empty = price on request; stock `null` = not tracked) and saves `{ order }`; `PATCH/DELETE /api/admin/shop-products/{id}` changes or deletes one (past orders keep their own copy). `GET/PUT /api/admin/layout/visibility` reads the effective hidden items (an editor's choice, or the minimal defaults in `lib/layout-order.ts`) and saves `{ scope, hidden }` for an arrangeable list (`home.sections` holds the home page sections below the hero): hidden items are left out for visitors and shown faded to a signed-in content editor. Each save is a `content_revisions` row (`layout`, id = the scope, `{ order, hidden }` before and after) and an audit log line, and refreshes public content. `GET/POST /api/admin/home-cards` lists the cards staff added and adds one (`{ list: "destinations" | "stats", content }`, see `lib/home-cards.ts`; a panel's photo must be a `/img/` file or finished upload, its link a site path or https); `PUT/DELETE /api/admin/home-cards/{id}` saves `{ content }` or removes it. `GET/POST /api/admin/partners` lists the built-in partners and the ones staff added and adds one (`{ content: { name, logo, logoLight } }`, the id is made from the name); `PUT/DELETE /api/admin/partners/{id}` saves or removes one (409 while a blog post names it). Blog posts take `partnerId` (a known partner or null). Cards and partners are `card` / `partner` revisions; `GET /api/admin/history?type=card&id=*` lists every change of that kind, removed ones included, and restoring brings one back. The admin Website editor frames `/{locale}{path}?adminPreview=1` through `/api/edit-mode`; next.config.ts allows same-origin framing only for that query plus the edit-mode cookie.

**Staff accounts**: `PUT /api/admin/users` also takes `extraRoles` (any of `dispatcher`, `content_editor`, `hr`; left out keeps the current ones; owners have none); `GET` returns each account's `extraRoles`, and events include `extra_roles`. A change of extras alone is logged as `role_changed`.

**Admin tools**: `POST /api/admin/quotes/manual` (dispatcher) records a request taken by phone. `GET /api/admin/calendar?from=&to=` (dispatcher, at most 62 days) lists requests by flight date. `GET /api/admin/today` returns the Today items, upcoming flights and recent activity. `GET /api/admin/search?q=` (any staff role, at least 2 characters) searches what the role may see. `GET /api/admin/bell` lists the last 14 days of new requests, client answers, applications, Merch orders, Work With Us enquiries and failed messages for the role. `GET /api/admin/inbox` (dispatcher) lists Merch order requests (`shop_orders`) and Work With Us enquiries (`business_inquiries`), newest first, at most 300 of each; investor enquiries are included for owners only. `PATCH /api/admin/inbox` with `{ kind: "order" | "inquiry", id, status, staffNote }` sets where one stands (orders: `requested`, `confirmed`, `fulfilled`, `cancelled`; enquiries: `new`, `read`, `closed`) and a staff note of at most 2000 characters, and writes `shop_order_updated` or `business_inquiry_updated` to the audit log with the status and note before and after. An investor enquiry answers 404 to anyone but an owner. Owners only: `GET/POST /api/admin/settings/status` (service status; `POST { channel }` sends a test message), `GET /api/admin/messages?status=failed` and `POST { id }` (retry a failed message), `GET /api/admin/audit?q=&all=1` (audit log).

`PUT /api/admin/photos`: `key` is any known photo slot (see `lib/photo-slots.ts`; unknown keys return 404), `imageKey` a built-in `/img/...` file or a finished upload. `GET` lists saved slots plus the built-in ones nobody has changed.

`PUT /api/admin/layout` (owner, content editor): body `{ lists: { "<scope>": ["<item id>", ...] } }`, scopes from `layoutScopes` in `lib/layout-order.ts`, plain unique ids, at most 30 per list. Upserts `layout_orders` (the hidden items stay) and writes a `content_revisions` row (`layout`) and an `admin_audit_log` row (`layout_order_saved`) per list in one transaction, then revalidates the public pages. → `{ ok, lists }`. `GET/POST /api/admin/history?type=layout&id=<scope>` lists and restores these changes: restoring puts back the order and hidden items before that change (no row before = the page's own layout, so the row is deleted), recorded as a new change.

Content changes write a `content_revisions` row in the same transaction and revalidate the affected public pages.

### `/api/admin/content`

- `GET` → `{ ok, values: { mn: {key: value}, en: {key: value} } }` (only keys in `CMS_COPY_KEYS` from `lib/cms-fields.ts` and the `ui*` keys of "All other text" from `lib/ui-text-catalog.ts`; rows for retired keys stay in `site_copy` but are not returned).
- `PUT` body `{ locale: "mn" | "en", values: { [key]: string (≤2000) | null } }`. `null` resets the key to the built-in default (deletes the row); the Text screen sends `null` for blank fields, and public pages also treat a blank saved value as "use the default". → `{ ok, changed, page }`. 400 if a key is neither in `CMS_COPY_KEYS` nor an "All other text" key (`isUiTextKey`). Revalidates the whole `/[locale]` layout, since copy appears on every page.
- Field list, defaults and where each one appears: [cms-text-inventory.md](cms-text-inventory.md).

### `/api/admin/photos`

- `GET` → `{ ok, items }`: every slot with its current image, focal point, alt text and the previous image (from the latest revision).
- `GET` items: `{ key, imageKey, posterKey, focalX, focalY, alt: {mn, en}, creditText, creditUrl, updatedAt, previous, previousRevisionId }`.
- `PUT` body `{ key, imageKey, posterKey, focalX, focalY, altMn, altEn, creditText, creditUrl }`.
  - `key`: a slot listed in `lib/media.ts` + `lib/photo-slots.ts` (`corporate`, `home-hero`, `service-*`, `fleet-gallery-*`, `choice-*`, …); saved rows for removed slots are ignored
  - `imageKey`: `/img/<file>` or a finished upload (image **or video**)
  - `posterKey`: required finished image upload when `imageKey` is a video; ignored for images
  - `focalX/Y`: 0–100; `altMn/En`: 1–300 chars; `creditText` ≤200; `creditUrl` empty or `https://…`

### `POST /api/admin/media` — direct upload (two steps)

1. `{ action: "start", contentType, size, width?, height?, durationMs? }`
   - Types: `image/jpeg|png|webp` (≤10 MB), `video/mp4|webm` (≤50 MB, `durationMs` required, ≤60 s).
   - 30 starts per hour per staff email (in-process).
   - → `{ ok, id, key, uploadUrl, uploadHeaders }`. The browser must `PUT` the file to `uploadUrl` with exactly `uploadHeaders` (Content-Type and Cache-Control are signed; URL valid 15 min).
2. `{ action: "complete", id }` — server checks the stored object's size, type and first bytes.
   - → `{ ok, key, kind, url }`. 409 if not uploaded yet; 400/415 on mismatch (object and row are deleted).

Errors: 400, 413, 415, 429, 503. Files are kept forever (history restore can point at old ones).

### `/api/admin/aircraft`

- `GET` → `{ ok, items: [{ id, name, descriptionMn, descriptionEn, seats, rangeKm, cruiseKmh, payloadKg, imageKey, specificationSource, specificationsVerified, focalX, focalY, altMn, altEn, orderIndex, isPublished }] }`
- `POST` / `PUT` (same handler, upsert by `id`) body = the fields above. Rules: `id` `^[a-z0-9-]{2,80}$`; `seats` 1–30, `rangeKm` 1–20000, `cruiseKmh` 1–1000, `payloadKg` 1–10000 (each nullable); `specificationsVerified: true` needs an `https://` `specificationSource`. Saving always clears `is_placeholder`. → `{ ok, id }`
- `DELETE ?id=<id>` hides it (`is_published = 0`). `&permanent=true` deletes the row (owner only, 403 otherwise). 404 if not found.

### `/api/admin/destinations`

Aircraft and destination `imageKey` must be `/img/<file>` or a finished **image** upload (no video). Same shape as aircraft with: `nameMn`, `nameEn`, `descriptionMn`, `descriptionEn`, `latitude` (−90..90), `longitude` (−180..180), `imageKey`, `focalX`, `focalY`, `altMn`, `altEn`, `coordinateSource`, `coordinatesVerified` (needs `https://` source), `orderIndex`, `isPublished`.

### `/api/admin/prices`

- `GET` → `{ ok, items: [{ id, kind, labelMn, labelEn, noteMn, noteEn, amountMinor, currency, unit, destinationId, aircraftId, isPublished, orderIndex, updatedAt }] }`
- `PUT` save one price: `{ id, kind, labelMn, labelEn, noteMn, noteEn, amount, currency, unit, destinationId, aircraftId, isPublished, orderIndex }`. `amount` is a decimal string (e.g. `"1500.00"`), converted to minor units using the currency's decimals. → `{ ok, id, page }`
- `PUT` reorder: `{ action: "reorder", items: [{ id, orderIndex }] }` (1–100 items, unique ids and orders). → `{ ok }`

### `/api/admin/history`

- `GET ?type=copy|photo|price|aircraft|destination&id=<entityId>&locale=mn|en` → `{ ok, items }` (last 20 revisions, with a short summary in `locale`). For `copy`, `id` is `locale:key` (e.g. `en:homeTitle`).
- `POST { action: "restore", entityType, entityId, revisionId }` restores that revision's `before` snapshot and records the restore as a new revision. → `{ ok }`. 404 if the revision no longer matches the item. 400 for a `copy` id whose key is no longer on the Text screen. Copy restores revalidate every public page.

### `/api/admin/users` (owner)

- `GET` → `{ ok, me, items: [{ email, role, active, source: "settings" | "admin", updatedBy, updatedAt }], events: [{ email, action, role, actor, created_at }] }`.
- `PUT` body `{ email, role: "owner" | "dispatcher" | "content_editor", active: boolean }` → `{ ok, action: "added" | "role_changed" | "deactivated" | "reactivated" | null }`. Returns 409 with a readable `error` for a settings account, a change to your own account, removing or demoting the last owner, or deactivating an unknown email. Upsert and log run in one transaction.

### `/api/admin/quotes`

All responses: `Cache-Control: private, no-store`.

- `GET` first marks overdue sent quotes as `expired`, then returns `{ ok, items (latest 250 quotes), revisions, history, aircraft (assignable), publishedPrices }`.
- `POST` create and send a quote revision. Body `{ id, amount, currency, terms (4–3000), expiresAt (ISO with offset, future) }`. Quote must be `in_review` or `quoted` and have a client email. Needs Resend + `PUBLIC_SITE_URL`.
  1. Saves revision as `draft` with a hashed approval token.
  2. Emails the client a link `/{locale}/quote/response#<token>`.
  3. On success: older `sent` revisions → `superseded`, this one → `sent`, quote → `quoted` (one transaction).
  → `{ ok, revision }`. 502 if the email failed (nothing was sent and the draft is removed). 409 if the request changed while the email was being sent (the link just emailed is disabled). 503 if email or `PUBLIC_SITE_URL` is not configured.
- `PATCH` workflow action:

| `action` | Body extras | Allowed from | Result |
|---|---|---|---|
| `review` | `note?` | `requested` | `in_review` |
| `close` | `note?` | any except `confirmed` | `closed` |
| `confirm` | `aircraftId`, `operationalApproval: true`, `note` (10–500) | `approved` | `confirmed`; aircraft must be published, non-placeholder, verified, with seats ≥ passengers; emails client + alerts ops |

→ `{ ok, status, notificationPending }`. 409 if the status changed meanwhile.
