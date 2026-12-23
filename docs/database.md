# Database

Postgres. Schema migrations are applied by `npm run db:migrate` and tracked in `schema_migrations`.

Conventions:
- Yes/no flags are `INTEGER` 0/1 with a `CHECK`, not `BOOLEAN`.
- Timestamps are `TIMESTAMPTZ`; the app reads them as ISO strings.
- Money is `BIGINT` minor units (e.g. cents) plus a 3-letter `currency`.
- Bilingual text is two columns: `*_mn` and `*_en`.

## ERD

```mermaid
erDiagram
    aircraft ||--o| aircraft_display : "has photo settings"
    destinations ||--o| destination_display : "has photo settings"
    aircraft |o--o{ pricing_items : "priced for"
    destinations |o--o{ pricing_items : "priced for"
    aircraft |o--o{ quotes : "assigned to"
    quotes ||--o{ quote_revisions : "has"
    quotes ||--o{ quote_status_history : "logs"
    quotes ||--o{ quote_notification_attempts : "logs"
    quotes ||--o{ flight_legs : "records"

    aircraft {
        text id PK
        text name
        text description_mn
        text description_en
        int seats
        int range_km
        int cruise_kmh
        int payload_kg
        text image_key
        int order_index
        int is_placeholder
        int is_published
        text specification_source
        int specifications_verified
        timestamptz created_at
        timestamptz updated_at
    }
    aircraft_display {
        text aircraft_id PK,FK
        int focal_x
        int focal_y
        text alt_mn
        text alt_en
    }
    destinations {
        text id PK
        text name_mn
        text name_en
        text description_mn
        text description_en
        float latitude
        float longitude
        text image_key
        int order_index
        int is_placeholder
        int is_published
        text coordinate_source
        int coordinates_verified
        timestamptz created_at
        timestamptz updated_at
    }
    destination_display {
        text destination_id PK,FK
        int focal_x
        int focal_y
        text alt_mn
        text alt_en
    }
    pricing_items {
        text id PK
        text kind
        text label_mn
        text label_en
        text note_mn
        text note_en
        bigint amount_minor
        text currency
        text unit
        text destination_id FK
        text aircraft_id FK
        int is_published
        int order_index
        timestamptz updated_at
        text updated_by
    }
    quotes {
        text id PK
        text idempotency_key UK
        text request_hash
        text locale
        text name
        text phone
        text email
        text organization
        text origin
        text destination
        int round_trip
        text flight_date
        text flight_time
        int passengers
        text notes
        text status
        text assigned_aircraft_id FK
        text operational_approved_by
        timestamptz operational_approved_at
        timestamptz created_at
        timestamptz updated_at
    }
    quote_revisions {
        text id PK
        text quote_id FK
        int revision
        bigint amount_minor
        text currency
        text terms
        timestamptz expires_at
        text approval_token_hash UK
        text status
        text created_by
        timestamptz sent_at
        timestamptz responded_at
        timestamptz created_at
    }
    quote_status_history {
        int id PK
        text quote_id FK
        text from_status
        text to_status
        text actor
        text note
        timestamptz created_at
    }
    quote_notification_attempts {
        int id PK
        text quote_id FK
        text event
        text channel
        int succeeded
        timestamptz attempted_at
    }
    flight_legs {
        text id PK
        text quote_id FK
        int leg_order
        text origin
        text destination
        numeric planned_km
        numeric actual_km
        int block_minutes
        int pax
        timestamptz completed_at
    }
    stats_baseline {
        int id PK
        numeric total_km
        numeric total_hours
        bigint total_flights
        date as_of
    }
```

`0006_total_km_stats.sql` adds the WGS-84 mean-radius `haversine_km` helper, historical baseline, completed-leg stats view and audited leg/baseline tables. It backfills planned legs for existing charter requests (including return legs), using only unique published destinations with verified coordinates. Missing or ambiguous coordinates leave `planned_km` null. The exact stats predicate is `legs.completed_at IS NOT NULL AND booking.status = 'completed' AND booking.service = 'charter'`; distance uses `COALESCE(actual_km, planned_km)`, and each matching leg contributes one flight. Accepted, confirmed, declined, expired and closed bookings are not counted; there is no separate `cancelled` status in the current quote status constraint. RLS denies direct anonymous table access; staff APIs set transaction-scoped roles, and the public endpoint reads only the aggregate view.

The app's `closed` status is treated as cancellation for stats; each completed route leg counts as one flight, so round trips count twice. A route without a unique published, coordinate-verified destination match is retained with a null planned distance until operations records the actual distance.

To reverse just this feature, run `npm run db:rollback:stats`. This removes flight-leg and baseline data and reverts bookings marked completed to confirmed; export the stats and review affected bookings before rollback.

Run integration checks against a disposable migrated Postgres database whose database name includes `test`:

```powershell
$env:TEST_DATABASE_URL = "postgres://.../ajet_test"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:migrate
npm run test:total-km
```

Tables with no foreign keys (linked by convention only):

```mermaid
erDiagram
    site_copy {
        text locale PK
        text key PK
        text value
        timestamptz updated_at
    }
    media_slots {
        text slot_key PK
        text image_key
        text poster_key
        int focal_x
        int focal_y
        text alt_mn
        text alt_en
        text credit_text
        text credit_url
        timestamptz updated_at
        text updated_by
    }
    media_assets {
        text id PK
        text key UK
        text kind
        text mime
        bigint size_bytes
        int width
        int height
        int duration_ms
        text status
        text uploaded_by
        timestamptz created_at
    }
    element_styles {
        text page PK
        text target PK
        jsonb style
        text updated_by
        timestamptz updated_at
    }
    content_revisions {
        int id PK
        text entity_type
        text entity_id
        text snapshot_json
        text actor
        timestamptz created_at
    }
    admin_audit_log {
        int id PK
        text actor
        text action
        text entity
        text entity_id
        text detail
        timestamptz created_at
    }
    schema_migrations {
        text name PK
        timestamptz applied_at
    }
```

- `content_revisions.entity_type` + `entity_id` point at a row in `site_copy` (`entity_id` = `locale:key`), `media_slots`, `pricing_items`, `aircraft`, `destinations`, `layout_orders` (`layout`, `entity_id` = the scope; snapshot `{ order, hidden }`, migration 0057), `home_cards` (`card`, `entity_id` = the card; snapshot `{ list, content }`) or `partners` (`partner`, snapshot = the partner's content; both migration 0058). `snapshot_json` = `{"before": {...} | null, "after": {...} | null}`.
- Live-editor name edits write to the same `aircraft`, `destinations`, `route_places`, and `charter_services` records as the admin screens. Aircraft and destination changes use `content_revisions`; service and route-place name changes are recorded in `admin_audit_log`.
- `admin_audit_log.entity_id` holds a quote id for quote actions.
- `media_slots.image_key` / `aircraft.image_key` / `destinations.image_key` / `media_slots.poster_key`: `/img/...` = static file in `public/`; `uploads/<uuid>.<ext>` = object in the bucket, matching a `media_assets.key` with `status = 'ready'` (checked on save). A slot whose `image_key` ends in `.mp4`/`.webm` is a video and must have a `poster_key` image.
- `media_slots.credit_text` / `credit_url`: attribution shown in the site footer (deduplicated). Cleared in the admin when a new file is uploaded to the slot.

## Table groups

| Group | Tables | Written by |
|---|---|---|
| Website content | `site_copy`, `media_slots`, `element_styles` | Admin: Text, Photos, live editor |
| Uploads | `media_assets` | Admin upload (any photo picker) |
| Catalog | `aircraft`, `aircraft_display`, `destinations`, `destination_display`, `pricing_items` | Admin: Fleet, Destinations, Prices |
| Quote workflow | `quotes`, `quote_revisions`, `quote_status_history`, `quote_notification_attempts` | Public form, client link, Admin: Requests |
| Logs | `content_revisions`, `admin_audit_log` | Every content change / quote staff action |
| Throttling | `rate_limits` | Request and careers forms: hashed visitor key and hits per 10-minute window. Rows older than a day are removed as it goes |
| Staff | `admin_users`, `admin_user_events` | Admin: Users (owners). Role per email, active flag, and a log of who changed which account |

## Allowed values

| Column | Values |
|---|---|
| `quotes.status` | `requested`, `in_review`, `quoted`, `approved`, `confirmed`, `completed`, `declined`, `expired`, `closed`. Moves between them are limited by `quote_status_transitions` and a trigger (migration 0010); see flows.md |
| `quote_revisions.status` | `draft`, `sent`, `approved`, `declined`, `expired`, `superseded` |
| `quote_notification_attempts.event` | `request_received`, `quote_sent`, `client_approved`, `client_declined`, `flight_confirmed` |
| `quote_notification_attempts.channel` | `telegram`, `email`, `sms` |
| `notification_outbox.status` / `channel` / `audience` | `pending`, `sent`, `failed` / `sms`, `email`, `telegram` / `staff`, `client` |
| `notification_recipients.phone` | empty, or `+976` and 8 digits |
| `pricing_items.kind` | `route`, `hourly`, `membership`, `other` |
| `pricing_items.unit` | `per_flight`, `per_hour`, `per_package` |
| `content_revisions.entity_type` | `copy`, `photo`, `price`, `aircraft`, `destination`, `layout`, `card`, `partner` |
| `media_assets.kind` / `status` | `image`, `video` / `pending`, `ready` |
| `media_slots.slot_key` | declared slots in `lib/media.ts` and `lib/photo-slots.ts`, or valid generated keys (`photo-*`) for public page images; retired rows are ignored unless a current image resolves to their key |
| `element_styles` (migration 0039) | One JSONB style per public route and bound element occurrence. Text: alignment, 50–300% size, bold, and x/y (−600..600 px). Image: 20–200% width, left/center/right position, and x/y. `page` excludes locale; `target` combines the bound CMS/photo key and DOM occurrence index. The editor publishes through `PUT /api/admin/styles`; writes/resets are audit logged. A style follows its element only while the page structure and same-key element order remain stable. |
| `locale` | `mn`, `en` |
| `quotes.passengers` | 1–20 |
| `quotes.departure` / `quotes.stops` / `quotes.return_date` | Migration 0027. `departure`: the departure place (JSON object) or NULL for older requests; `stops`: the destinations in flight order (JSON array, at most 8, `[]` for older requests; the round-trip return is never stored); `return_date`: `YYYY-MM-DD`, not before `flight_date`. `origin`/`destination` stay filled for every request (`destination` joins the stops with " → "). Rollback: migrations/rollback/0027_quote_route_stops.sql |
| `quotes.booked_from` / `quotes.booked_until` | Migration 0028. The time a confirmed flight holds `assigned_aircraft_id` (both set or both NULL, end after start). Only `confirmed` and `completed` requests count, so cancelling (`closed`) frees the time. Rollback: migrations/rollback/0028_flight_schedule.sql |
| `quotes.landing_lat` / `landing_lng` / `landing_label` | Migration 0031. The landing point staff linked on the Coordinates screen (both coordinates or neither; label up to 120 characters). Custom places a visitor chose on the map keep `lat`/`lng` inside `departure` / `stops`. Rollback: migrations/rollback/0031_quote_landing_point.sql |
| `quotes.second_aircraft_id` | Migration 0032. The second helicopter of a group of 9–16 people (each helicopter seats 8; one request of up to 8 takes one). Differs from `assigned_aircraft_id`; holds the same `booked_from` / `booked_until`. Rollback: migrations/rollback/0032_second_helicopter.sql |
| `aircraft_blocks` | Migration 0028. `kind`: `block`, `maintenance`; `aircraft_id` NULL blocks every helicopter; `starts_at` < `ends_at`. Written on the admin Schedule screen; read by `lib/availability.ts` |
| `focal_x`, `focal_y` | 0–100 (percent) |

## Quote lifecycle and notification tables (migrations 0010 and 0011)

| Table | Purpose |
|---|---|
| `quote_status_transitions (from_status, to_status)` | The allowed status moves (migration 0030 adds `confirmed → closed`: a dispatcher cancels a confirmed booking). A trigger on `quotes` refuses any other change. Mirrors `lib/quote-state.ts`. Set `app.allow_status_repair` to `on` inside a transaction for a deliberate data repair. |
| `quote_revisions_one_open_offer_idx` | Unique partial index: at most one revision per request has `status = 'sent'`. |
| `notification_outbox` | Every message to send: recipient, text, status, attempts, next attempt time, last error, idempotency key (unique), and for SMS the email to send if it fails. Offer emails (private link) are never stored here. |
| `notification_recipients` | Staff who receive alerts: phone (+976), email, language, SMS and/or email, events, active. Edited on the admin Notifications screen. |

See [notifications.md](notifications.md).

## Public visibility rules

- Only rows with `is_published = 1` appear on the public site.
- Aircraft specs (seats, range, speed, payload) are shown only when `specifications_verified = 1`.
- Destination coordinates source is shown only when `coordinates_verified = 1`.
- Rows with `is_placeholder = 1` are seed data; a placeholder aircraft cannot be assigned to a confirmed flight.

## Seed data

Migration 0001 inserts: 1 placeholder aircraft (`sample-1`), 4 placeholder destinations (`ub`, `terelj`, `khuvsgul`, `gobi`), 10 media slots pointing to `/img/*` files, and the `priceDisclaimer` text in both languages. No prices are seeded.

## Layout orders (migration 0012)

`layout_orders (scope TEXT PRIMARY KEY, item_ids JSONB, updated_by, updated_at)`: one row per arrangeable list (`home.sections`, the home page sections, and `services.cards`; rows for the removed home scopes are ignored), written by `PUT /api/admin/layout` from the website editor's Sections panel or the on-site editor. `item_ids` is the card or section ids in display order; ids the page no longer renders are ignored and new ones come last. Each change is a `content_revisions` row (`layout`) and an `admin_audit_log` line (`layout_order_saved`, `layout_visibility_saved`, `layout_restored`), written by `lib/layout-store.ts`. Since migration 0058 the home page's Popular Destinations (`home.destinations`) and figures (`home.stats`) are arranged and hidden here too, built-in and added cards together.

`home_cards (id TEXT PRIMARY KEY 'card-…', list 'destinations' | 'stats' | 'highlights' (0060, the aircraft band's facts), content JSONB, created_by, updated_by, created_at, updated_at)` (migration 0058): cards staff add from the website editor (shapes in `lib/home-cards.ts`: a panel `{ title, body, imageKey, focalX, focalY, alt, href }` or a figure `{ value, label }`). Built-in cards stay in code. Written by `lib/home-cards-store.ts` with a `card` revision and an audit line (`home_card_created`, `_saved`, `_deleted`, `_restored`).

`partners (id TEXT PRIMARY KEY, content JSONB { name, logo, logoLight }, …)` (migration 0058): partners staff add on the Blog screen, next to the built-in ones in `lib/partners.ts` (whose ids the API refuses). `blog_posts.partner_id` names the partner a post is about (built-in id or a `partners` row); such a post is shown in the home page's Partners section with the logo. Migration 0058 fills it in for the built-in partner posts. `route_places.image_key`, `focal_x`, `focal_y` (0058): a landing site's own photo on the home page's Helipads cards.

## Customers (migration 0013)

`customers` holds one record per person or company that has asked for a flight: name, phone, email, organization, staff notes, and two match keys (`phone_key`: the digits of the number with `+976` removed; `email_key`: lower-case email), each unique when set. `quotes.customer_id` links a request to its customer (set to NULL when the customer is erased). `customer_flights` holds earlier flights staff enter by hand (date optional, number of flights, route, note). Flights flown = completed `flight_legs` of the customer's requests + the sum of `customer_flights`. Only owners and dispatchers can read this data; every change, export and erase is written to `admin_audit_log`.

## Customer tags and companies (migration 0017)

`companies` holds company accounts (name, unique ignoring case; registration number, phone, email, address, staff notes). `customers.company_id` links a customer to a company as one of its contacts (set to NULL when the company is deleted). `customers.tags` is a text array limited to `vip`, `corporate`, `agency` and `government` (GIN-indexed for the tag filter).

## Website tools (migration 0018)

`page_seo (path, locale)` holds the search title (≤120) and description (≤320) staff set for a public page; blank keeps the page's own. `site_banner` is a single row (`id = 1`): on/off, text in both languages, an optional link (site path or https) with labels, and optional start and end. `layout_orders.hidden_ids` lists the items of an arrangeable list that are hidden from visitors (the order in `item_ids` is kept).

## Combined roles (migration 0019)

`admin_users.extra_roles` (text array, only `dispatcher`, `content_editor`, `hr`) holds roles an account has on top of its main role; `admin_user_events.extra_roles` records them at each change.

## Default hidden sections (migration 0020)

`layout_orders.hidden_ids` may be NULL: nobody chose yet, so the defaults in `lib/layout-order.ts` (`defaultHidden`, now empty) apply. An array, even an empty one, is what an editor chose in the website editor.

## Human resources (migration 0014)

`admin_users.role` and `admin_user_events.role` also accept `hr`. `job_postings` holds the postings (Mongolian and English title, department, location, summary and description; `employment_type`; `status` draft, open or closed; optional `closes_on`): only open postings not past their deadline show on the public Careers page. `career_interests` (the existing applications) gains `job_id` (the posting, set to NULL if the posting is deleted), `status` (new, reviewing, interview, offer, hired, rejected), `hr_notes` and `updated_at`. `career_files` keeps one private CV per application as a PDF of at most 3 MB inside this database (never the public bucket); it is deleted with its application. `staff_members` holds employees and crew with start and end dates and one licence with its expiry date.

## Admin profiles, staff email and templates (migration 0016)

`admin_profiles` keeps the name, phone (empty or `+976` and 8 digits) and language of people who use the admin, keyed by lower-case email so it works for accounts from `admin_users` and from the server settings. `email_templates` holds wording owners changed, one row per template key and language; where there is no row the built-in text in `lib/email-templates.ts` is used. `staff_messages` logs every email a person writes from a request, a customer or an application (`kind`, `ref_id`, language, recipient, subject, body, sender, `sent` or `failed`, a short error); it holds personal data, so it is deleted with the customer (and their finished requests) or the application.

## Routes (migration 0015)

`route_places` holds the places the public site offers by name: `planner` places (the home bar and the planner; they need coordinates, both or neither, within range) and `landing_site` places (the airport express's city sites; no coordinates, because none are verified). `routes` holds named routes (`standard`: two planner places, an optional flight time, an optional link to an internal price in `pricing_items` and a flag for whether visitors may see it) and tours (`tour`: a published package price, its currency and party size, and a notice). `route_stops` holds a tour's stops in order; a stop's `variant` marks the stops of one version (for the lake tour: `tuul` or `city`). All of it is seeded from what was in the code, so the site is unchanged until someone edits it. Detailed places with photos stay in `destinations`; the internal price list stays in `pricing_items`.

The live editor can change the displayed bilingual names of published route places without replacing their coordinates, visibility, or order. The update writes only the selected locale column and adds an `admin_audit_log` entry.

Migration 0038 adds 28 more `planner` places (the airport, Tsonjin Boldog, Khagiin Khar, Kharkhorin, the Orkhon waterfall, Khongoryn Els, Toilogt, Baatarvan and the aimag centres), with coordinates from OpenStreetMap. They are reference points for distance, not approved landing sites. `referencePlaces` in `lib/planner.ts` holds the same list, and `tests/routes.db.test.mjs` checks that the two match. On the map, a place's name is hidden while it would overlap a name earlier in the list, and it shows when the pointer is on the dot.

## Shop (migration 0021)

`shop_products` holds the merchandise: unique `slug` (the product page address), `name` and `description` as `{ "mn", "en" }`, `image_key` (a `/img/...` file or a bucket key), `price_minor` (integer minor units, `NULL` = "price on request"), `currency` (3 letters, default `MNT`), `stock` (`NULL` = not tracked), `variants` (`[{ id, label: { mn, en } }]`), `published`, `placeholder` (starter products stay flagged until real photos, prices and details arrive) and `sort_order`. `shop_orders` holds the order requests sent while the shop had a cart (removed December 2026; nothing writes to it now): contact details, `items` (a snapshot of names, options, quantities and unit prices at that moment), `total_minor` (`NULL` when some price is unknown), `currency` and a `status` of `requested`, `confirmed`, `fulfilled` or `cancelled`. No payment is taken anywhere. The migration adds three starter products with no prices. Migration 0023 gives the three starter products the company's photos (`public/img/shop`), only where a product has none yet. New order requests alert staff (`shop_order_received`, migration 0035). Order requests are read and answered on the admin Orders & enquiries screen (dispatchers and owners), which sets `status` and `staff_note`. Products have no admin screen yet: they are edited in the database until one is built.

## Blog (migration 0034)

`blog_posts` holds the posts written on the admin Blog screen: `title_mn`/`title_en`, `body_mn`/`body_en` (plain text; a blank line starts a new paragraph), an optional `image_key` (a `/img/...` file or a finished upload) with `focal_x`/`focal_y` and `alt_mn`/`alt_en`, `published` (0/1), `published_at` (set the first time a post is published and kept when it is hidden and published again; it is the date on the card), and `created_by`/`updated_by`. Published posts show, newest first, as panels in the home page's News section (`#home-blog`, partner posts under Partners), each opening whole in a pop-up; there are no post pages since 23 December 2026. Every create, edit and delete is written to `admin_audit_log` with the post before and after. Rollback: `migrations/rollback/0034_blog_posts.sql` drops the table.

Migration 0036 adds the first two published posts, the helicopter information (`ec145-helicopter`, `ec145-medical-flights`), skipping any id that already exists; they are edited or deleted on the admin Blog screen like any other post. The same posts are built into `lib/blog-seed.ts`, and the site shows those only while there is no database or `blog_posts` does not exist yet (Postgres error 42P01), so the Blog section is not empty before the migrations run; `tests/blog-seed.test.mjs` keeps the two copies in step. Rollback: `migrations/rollback/0036_blog_helicopter_posts.sql`.

## Services (migration 0037)

`charter_services` holds what editors changed on the admin Services screen for the eight services of the home page's Services section (built into `lib/charter-services.ts`): `id` (the service id), `content` (JSONB, the whole edited version: group, title, tagline, body, note, image, imageAlt, focalX/focalY, video, gallery, facts, groups, details; `NULL` = the built-in wording), `published` (0/1; 0 hides the tile, the page and the footer link), `sort_order`, `updated_by`, `updated_at`. A service without a row shows as built in. A saved version that no longer fits the schema is ignored (logged) and the built-in one shows. Saves, resets and reorders go to `admin_audit_log` (`service_updated`, `service_reset`, `services_reordered`) with the version before. The live editor's service-name save updates only `content.title` and preserves the remaining content and publication state. The admin Shop screen writes `shop_products` (above) the same way (`shop_product_created`, `shop_product_updated`, `shop_product_deleted`, `shop_products_reordered`).

## Partner and investor enquiries (migration 0022)

`business_inquiries` holds first-contact enquiries from the Work With Us section: `kind` (`partner` or `investor`), contact fields, `interest`, `message`, `consent` (always 1) and a `status` of `new`, `read` or `closed`. Investor enquiries are confidential business correspondence, so the admin Orders & enquiries screen shows them to owners only; dispatchers see partner enquiries. Opening a new enquiry there marks it `read`. New ones alert staff (`partner_inquiry_received`, `investor_inquiry_received`; docs/notifications.md).

## Home facts (migration 0024)

Seeds the first three facts of the home page's numbers band in `site_copy`, in both languages: 25 years of experience, 2 twin-engine helicopters, up to 8 passengers (the figures the company supplied). Existing saved values are kept, and total flight hours is left blank until a verified figure exists. Owners edit them on the Text screen like any other text.
