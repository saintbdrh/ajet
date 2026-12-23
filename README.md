# Ajet

Premium Mongolian helicopter charter website built with Next.js 16, Postgres, Cloudflare Workers, R2, and Cloudflare Access. The database layer is portable (any Postgres via `DATABASE_URL`); R2, Access, and Workers hosting are still Cloudflare-specific.

## Premium redesign

The homepage uses a full-viewport booking hero, aircraft showcase, flight figures, destination carousel, compact numbered service list, helipad cards, and a lazy-loaded Windy weather map with a link to the Aviation Meteorological Center. Weather is informational only; the pilot and operations team decide whether a flight goes ahead. On phones the booking fields use a compact two-column layout so the hero stays within one screen. Secondary descriptions under section headings and card titles are temporarily hidden in `app/identity.css`; booking labels, statistics, prices, and safety or operational notes remain visible.

The drop-in destination photo slots are `public/img/home/gobi.webp`, `public/img/home/khuvsgul.webp`, and `public/img/home/altai.webp` (recommended 1600 × 1000 or larger, WebP/AVIF, ≤250 KB each). The committed landscapes are labelled illustrative placeholders, not Mongolian destination photography; replace each file at the same path or add a destination photo in the CMS. The CMS destination photo takes precedence. For a custom CMS hero image, keep its poster under 250 KB and provide a focal point and alt text. The EC145 landscape uses `public/img/ajet-aircraft-side.webp`.

Only published route prices appear as starting prices. Missing prices are shown as “Price on request”; EC145 seat, cruise-speed and range numerals appear only after the CMS marks their source-checked specifications as verified. The home FAQ now lives at `/{locale}/faq` and is linked in the footer. The quote form and submission flow remain unchanged; destination links pass a destination name into the existing form.

Before launch, supply authentic Mongolian hero photography/film and Gobi, Khuvsgul, and Altai landscape photographs; add source-checked EC145 seat, cruise-speed and range specifications in the CMS if those numerals should be displayed. Suggested asset targets: a 16:9 hero poster ≤250 KB; a muted MP4+WebM background pair ≤2.5 MB combined; and each 1600 × 1000 destination image ≤250 KB.

The staff workspace has persistent navigation, a light interface, section search, request-status filters, queue counts and unsaved-copy protection. Existing server-side roles and Cloudflare Access remain required. Request search and counts cover the latest 250 loaded requests, not the entire database.

For a local design review, run `npm run dev -- --webpack` and visit `/admin/design-preview`. This development-only page uses clearly labelled illustrative records and disables its dashboard save operations. It returns 404 in production. The real `/admin` and all admin API routes retain their existing authentication and authorisation.

The admin serves Manrope from the installed `@fontsource/manrope` package. Public typography uses `next/font/google` for Manrope and Noto Serif, and the supplied Benzin files in `app/fonts` for headlines. No database schema changes are needed for this redesign.

## Project structure

- `app/` contains the Next.js App Router: localized public pages in `[locale]/`, the admin shell in `admin/`, HTTP handlers in `api/`, and the uploaded-media proxy in `media/`.
- `components/` contains shared UI and feature components, grouped into folders such as `admin/`, `booking/`, `editor/`, `home/`, and `sections/`.
- `lib/` holds server and client utilities, domain logic, data access, validation, and bilingual content.
- `migrations/` contains the ordered Postgres schema changes; `scripts/` contains database, storage, deployment, and maintenance commands.
- `public/` contains static images, fonts, and other assets. `docs/` holds operational and content references.
- `workers/` contains the standalone Cloudflare notification-outbox scheduler.
- `tests/` contains Node test-runner suites, including database-backed tests that use disposable databases.

## Local preview

Requires Node.js 22+ and Docker.

```bash
npm ci
cp .dev.vars.example .dev.vars
cp .env.example .env.local
npm run db:up          # start local Postgres (port 5433) and S3 storage (port 9000) in Docker
npm run db:migrate     # apply migrations/
npm run storage:setup  # create the media bucket (first time only)
npm run dev
```

Before pushing, run the same checks CI runs:

```bash
npm run lint        # ESLint + jsx-a11y (eslint.config.mjs)
npm run typecheck
npm test
```

If `DATABASE_URL` is empty, public pages fall back to clearly marked sample fleet and destination data. The admin at `/admin` requires a Cloudflare Access session and configured Worker bindings.

## Cloudflare resources

1. Sign in with `npx wrangler login`.
2. Create a production Postgres database (for example Neon) and set its connection string as the `DATABASE_URL` secret.

3. Create the R2 media bucket (free tier: 10 GB, free egress) and an R2 API token with read/write access to it. Enable public access (custom domain or r2.dev URL). Set `S3_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com`, `S3_REGION=auto`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, and `NEXT_PUBLIC_MEDIA_BASE_URL=<public bucket URL>`. Then allow browser uploads from the site:

   ```bash
   S3_CORS_ORIGINS=https://your-domain node --env-file=.env.production.local scripts/storage-setup.mjs
   ```

   While still deploying with OpenNext, create its cache bucket: `npx wrangler r2 bucket create tenger-opennext-cache`. Workers cache bindings and the outbox scheduler are documented in [DEPLOY.md](DEPLOY.md).

4. Apply the schema to the production database before launch (only after reviewing the migrations for the client-owned database):

   ```bash
   DATABASE_URL=<production url> node scripts/migrate.mjs
   ```

5. Configure Cloudflare Zero Trust > Access > Applications. Protect `/admin*` and `/api/admin*` on the production hostname, allow only approved staff, and require MFA in the Access policy. Set Worker vars `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, and `ADMIN_ALLOWED_EMAILS`, then assign a server-enforced role to each staff email using `ADMIN_ROLE_MAPPINGS`, for example:

   ```text
   ADMIN_ALLOWED_EMAILS=owner@example.com,ops@example.com,editor@example.com
   ADMIN_ROLE_MAPPINGS=owner@example.com:owner,ops@example.com:dispatcher,editor@example.com:content_editor
   ```

   `owner` can manage all sections, `dispatcher` can access flight requests, and `content_editor` can manage copy, aircraft, destinations, and media. Users without an explicit role are denied. MFA is enforced by the Cloudflare Access policy, not by this application; verify that the policy requires it for every administrator.
6. Set `PUBLIC_SITE_URL` to the canonical public origin (for example, `https://charter.example.com`). Add notification and Turnstile secrets in the Worker settings or with `npx wrangler secret put`. Never commit production secrets. Turnstile's public site key must also be available as `NEXT_PUBLIC_TURNSTILE_SITE_KEY` at build time.
7. Preview and deploy:

   ```powershell
   npm run cf:preview
   npm run cf:deploy
   ```

The install-time script includes Next 16.4's `preview-props.json` in the OpenNext Worker bundle; it fails clearly if the adapter's patch target changes.

The Cloudflare account, production database, buckets, Access policy, domain, and secrets must be provisioned in the client's Cloudflare account; this workspace does not have those credentials.

## Admin features

- **Edit the site in place.** The **Edit the site** button in the dashboard header opens the real public page with an editing bar at the bottom. Click text to rewrite it (or Shift+click for its detailed panel and style tools); click a photo to replace it, adjust its focal point, width, position, or x/y placement. Changes are staged for review and saved through authenticated admin APIs. Everything a visitor sees is unchanged until publishing — the editor is only rendered for an authorized content editor who turned edit mode on.
- Manage the website in Mongolian by default, with an English switch.
- Edit the public website text on the **Text** screen: 140 fields grouped by page (home, services section, service pages, fleet, about, safety, FAQ, helipads, tour itineraries, Airport Express, the Lounge page, Work With Us, journey planner, request page, blog, Merch shop, shared call to action, menu, footer and contact, search description). Each field shows Mongolian and English side by side with the original text under each box, marks edited values, and can be reset to the original. A blank field shows the original text. Every field changes the live site; `npm test` fails if one does not. Legal text, form labels, prices and specifications, safety claims and credentials are deliberately not editable there; see [docs/cms-text-inventory.md](docs/cms-text-inventory.md) for the full list and reasons.
- Edit the eight services of the home page's Services section and their pages on the **Services** screen: name, short line, text, photo or film, the page's photos, facts, lists, page text and terms, their order, and whether each is shown. **Reset** brings back the built-in version. The request form each service opens stays in code (`lib/charter-services.ts`, `charter_services`).
- Add, change, reorder, hide and delete Merch products on the **Shop** screen: photo, name, description, price in tögrög (empty: "price on request"), stock (empty: not tracked) and options such as sizes. The site shows details and prices only; there is no cart or online order.
- Replace the named homepage and journey photos in the Photos screen. Existing `/img/` files remain the fallback until a photo is saved. Images are resized in the browser, focal position and bilingual alternative text can be edited, and previous versions remain available to restore.
- Add, edit, reorder, publish, hide, and remove aircraft and destinations, including their photos, focal position, and bilingual alternative text.
- Add prices in integer minor units with currency and unit, then choose whether to publish them. No prices are pre-filled. Published starting prices appear on the public site with a bilingual disclaimer; the dispatcher quote form may suggest a matching price, but staff must review it and public pricing never creates or replaces a written quote.
- Review the last 20 changes to copy, photos, prices, aircraft, and destinations, and restore a prior version. Restores are recorded as new revisions. Hiding is the default removal action; permanent deletion is owner-only.
- Review flight requests saved in the database, create numbered quote revisions with a currency, terms, and expiry, and email them to the client through Resend.
- Clients can approve or decline a quote through a single-use, expiring capability link. Client approval is not flight confirmation.
- A dispatcher can confirm an approved request only after selecting a published, non-placeholder aircraft whose specifications were marked source-checked and have sufficient seats, then recording an operational approval note. This is a human attestation; the application does not verify crew, maintenance, airspace, weather clearance, or aircraft availability.
- Fleet specifications and destination coordinates stay hidden from the public map/specification view until an editor adds an HTTPS reference and explicitly marks the data checked. The checkbox records a human attestation; it does not independently validate the source or the aircraft's operational status.
- Quote lifecycle transitions and quote-related dispatcher actions are recorded separately from the website content revision history.

### Editing the site in place

1. Sign in to `/admin` and press **Edit the site** in the header. The public page opens with a bar at the bottom showing the current page, a language switch, a highlight toggle and **Finish editing**.
2. Click a text and type on the page itself; Enter confirms, Escape cancels, Shift+Enter starts a new line in a paragraph. Shift+click (or a word used by several fields, or a form placeholder) opens the drawer instead, where you can pick the right field, see the built-in text, reset the wording, and adjust alignment, size, bold, and x/y position. The field belonging to the page you are on comes first.
3. Click a photo to open its drawer: **Replace photo** uploads a new file, dragging on the preview sets the focal point (the page previews it live), and both alternative texts are required. Style controls set its width, left/center/right position, and x/y placement. **Apply** adds the changes to your draft.
4. Everything you change is a **draft**: the page you are looking at changes and every edited text, photo, or style gets a green outline, but visitors see nothing yet. The bar's second row has **Undo / Redo** (Ctrl/Cmd+Z, +Shift), **Compare** (shows the published version with the edited items in amber; press again to return), the **n unpublished** list (each change as before and after, with *Show on page* and *Revert this*), **Discard all**, and **Publish (n)**. The draft follows you from page to page; leaving with unpublished changes asks first.
5. **Arrange cards and sections**: every card or section that can be moved shows a small handle at its top-left corner (drag the grip, or use the arrows; keyboard works too). It covers the home page's sections below the hero (the hero and booking bar stay at the top). The new order is part of the draft (it previews on the page, appears in the review list as before and after, and can be undone, compared or discarded). The handle's **✕** hides the item from visitors (it stays on the page for you, faded, with **Show again**); hiding is part of the draft too. Lists that take new cards (Popular Destinations, the figures band, the aircraft band's facts) have **+ Add** under them: a short form adds a figure or a panel, saved at once, which you can then type over, move or hide like any other. Cards that open a pop-up have **Open ↗** at their top right: clicks on the page edit text, so this is the way into the pop-up, where every text can be typed over (its photos, arrows and close button keep working).
6. **Publish** saves the order, site-copy texts in one call, database record names through the live-editor endpoint, photo slots, and style rules in an audited batch. If something fails it stays in the draft and the rest is published. Texts and photos are recorded in the content history (service and route-place name edits and style rules are audit-logged), so text/photo versions can be restored from the dashboard; a new order is recorded in the content history too and can be restored from the website editor's Sections panel. Style targets use a bound key plus occurrence index and may move if the page structure changes. Use the page menu in the bar to move between pages without leaving edit mode; **Finish editing** clears the edit cookie.

**Website editor → Sections** (admin) lists the home page sections beside the live page: drag a row or use its arrows to change the order, switch a section off to hide it from visitors (it stays in the list, and faded in the preview), **Edit** opens the screen that holds its content, and **Change history** puts an earlier arrangement back. Popular Destinations and the figures band list their cards the same way (arrange, hide), and take cards of their own: **Add card** / **Add figure** opens a short form (a panel: photo, title, text in both languages and an optional link; a figure: the number and its caption), an added card's row has **Edit** (with Remove), and **History of added cards** brings a removed one back. The built-in cards' wording and photos are edited on the page itself. Each change applies straight away. The home Services cards follow the Services screen's order and shown/hidden choice; landing sites (Helipads) are ordered with the arrows on Routes → Places, where each can also get its own photo. On the Blog screen a post can name its **Partner**, which moves it to the home page's Partners section with the logo; partners are added there with a name and a logo.

Orders live in `layout_orders` (migration 0012), one row per list; a card the saved order has never heard of keeps its place after the listed ones, so adding a card in code never breaks it. Which lists can be arranged is `layoutScopes` in `lib/layout-order.ts`; to add one, give the list `data-ajet-list="<scope>"` and each item `data-ajet-item="<id>"`, render it through `applyOrder(...)` with the order and hidden items from `getLayout()` (`lib/layout.ts`), and add the scope to `layoutScopes` and its label (`list_<scope>`) to `components/editor/strings.ts`.

The draft logic (what counts as a change, undo, redo, what is left after a partial publish) is `lib/editor-changes.ts`, covered by `tests/editor-changes.test.mjs`.

The live editor binds every registered CMS/UI text field and the public database texts: every wording of a service (title, tagline, body and each of its paragraphs, facts, lists, notes, the partner line; named by a path, `lib/record-text.ts`), blog post titles and paragraphs, the wording of cards added to the home page, aircraft names, destination names, and published helipad/planner place names, in addition to the fixed photo slots. A text the home cards show in the company's voice (`lib/company-voice.ts`) is bound in that wording too. Other local raster images are bound automatically to stable `media_slots` entries by their source path; identical source files share one replacement slot but can have separate style rules per occurrence. Text/image styles are stored in `element_styles` (migration 0039); they apply to bound local page elements, not external images or full database records. Photos of records, shop content and prices still live on their dashboard tabs. The header and footer are editable from any page because they are part of every page.

Turning it on: the dashboard button calls `/api/edit-mode?to=/<locale>`, which checks the admin session and sets the `ajet_edit` cookie. `app/[locale]/layout.tsx` re-verifies the session before rendering `components/editor/SiteEditor.tsx`, and every save still goes through `requireAdmin` on `/api/admin/content`, `/api/admin/inline-text`, and `/api/admin/photos`. A forged cookie therefore shows nothing, and visitors never download the editor's JavaScript.

### Facts band on the home page

A row of up to eight facts, each a big number over a short caption (for example a number of years and "in operation"). Nothing is built in: fill in `fact1Value`/`fact1Label` … `fact8Value`/`fact8Label` on the Text screen (Home page, Key facts) in both languages. A fact appears only when both parts are filled in, and the band is hidden while none are, so no figure is published until you enter a real, checked one. The band is one of the sections that can be arranged in the on-site editor.

### Admin: start page, email and accounts

The admin sidebar is grouped into **Start** (the **Today** page), **Requests & customers**, **Website**, **Team** and **Me**. **Today** is the first screen: plain counts of what needs a person (new requests, requests waiting for the client, approved requests to confirm, confirmed flights in the next 7 days, new applications, licences expiring within 60 days, notifications that failed), each opening the screen where the work is done; each role sees only its own. Code: `lib/today.ts`, `components/TodayPanel.tsx`.

**Writing emails.** On a request (the "Write an email" button), a customer and an application, staff pick a template, choose Mongolian or English, edit the text and send. The address always comes from the record on the server; replies go to the sender (`Reply-To`); every attempt, with who sent it and whether it left, is listed under the form (table `staff_messages`) and is erased with the customer or application. Dispatchers write on requests and customers, HR on applications, owners on all. Built-in templates (both languages, no prices, times or links) are in `lib/email-templates.ts`; owners edit them on the **Email templates** screen (saved in `email_templates`; "restore" brings the built-in text back). Offer emails with the private link are separate and unchanged (`sendOfferEmail`). Code: `lib/staff-mail.ts`, `app/api/admin/mail`, `components/EmailComposer.tsx`.

**Accounts.** Owners add a person with name, email, phone, role and language on the **Users** screen and can send them a welcome email in their language; everyone edits their own name, phone and language under **My profile**. Names and phones are kept in `admin_profiles` and work for accounts from the server settings too. Signing in is still decided by Cloudflare Access, so a new person's email must also be allowed there (the screen reminds the owner). Tests: `tests/email-templates.test.mjs`, `tests/staff-mail.db.test.mjs`.

### Routes

The admin **Маршрут / Routes** tab (content editors and owners) edits what used to be fixed in the code. **Places**: the places the home bar and planner offer (with coordinates) and the city landing sites the airport express offers (coordinates are optional; a helipad card on the home page opens a map with a pin once they are entered; Baga Tenger's are not known yet, so its map shows the area, `landingAreas` in `lib/experiences.ts`); each can be hidden or reordered. **Routes**: named routes between two planner places, with an optional flight time and an optional link to a price from the Prices screen; a published route appears in the planner's inspiration cards and fills both ends when tapped, and its price is shown only if you tick "show" and the price is published. **Tours**: the lake tour's stops (with the two starting versions), its package price, currency and party size; the tour's title and notice stay on the Text screen. A change shows on the website at once. Everything started as exactly what was in the code (the seed in migration 0015), and without a database the pages fall back to those built-in values. Code: `lib/route-data.ts`, `lib/routes.ts`, `app/api/admin/{route-places,routes}`; tests: `tests/routes.test.mjs`, `tests/routes.db.test.mjs`.

### Human resources

The admin **Хүний нөөц / Human resources** tab (role `hr`, and owners) has three parts. **Job postings**: write a posting in Mongolian and English, save it as a draft, open it when ready (it appears on the public Work With Us page at once, until its optional deadline), and close it later; applications are kept. **Applications**: everyone who registers on the Work With Us page, optionally for a posting and with a CV (PDF, up to 3 MB, checked by its content and kept privately in the database, never the public bucket); HR moves each through new, reviewing, interview, offer, hired or rejected, keeps internal notes, downloads the CV (each download is logged) and can erase an application with its CV. **Staff**: a record per employee or crew member with dates and a licence expiry (anything expired or within 60 days is highlighted). Give someone the HR role on the Users screen. Code: `lib/hr-shared.ts`, `lib/hr.ts`, `app/api/admin/{jobs,applications,staff}`, `app/api/careers`; tests: `tests/hr.test.mjs`, `tests/hr.db.test.mjs`.

### Customers and flight counts

The admin **Customers** tab (owners and dispatchers only) keeps one record per person or company that has asked for a flight. Records appear on their own from requests, matched by phone number and then email, and can be added by hand. Each shows how many times they have flown: completed flights are counted automatically, and staff can add earlier flights by hand (before the system existed). Staff notes live there too. A record can be downloaded in full (JSON) and, by an owner, erased on request: the record, notes and earlier flights are deleted and the name, phone and email are removed from their completed or closed requests, while open requests keep theirs so the team can still answer. Statistics are not affected, because the flights themselves stay. Rules and code: `lib/customer-keys.ts`, `lib/customers.ts`, `app/api/admin/customers/*`; tests: `tests/customers.test.mjs`, `tests/customers.db.test.mjs`.

### Photos and photo slots

Every fixed photo on the public pages is a **photo slot**: `lib/photo-slots.ts` lists its built-in file, focal point and Mongolian and English description. A page shows a slot with `<SlotImage slots={slots} slot="home-hero" locale={locale} />` (or `photoProps(...)` where a component needs the pieces), which adds `data-slot` so the on-site editor knows which slot a photo is. Other local raster images are bound automatically in live-edit mode to a stable `photo-*` key derived from their source path; saved dynamic slots are applied to visitors as well. Identical asset paths share a slot. Click a photo in the editor to replace it, move the focal point and change its descriptions; it goes through the same draft, compare, review and publish as text, and `PUT /api/admin/photos` records each change in the content history.

To make another photo editable: add an entry to `siteSlotDefaults` and a name to `photoLabels` in `lib/photo-slots.ts`, then render the photo through its slot. `tests/photo-slots.test.mjs` fails if a slot is malformed, has no editor name, or no page shows it.

### How to make new text editable

1. Put the default wording in a dictionary, not in JSX: `lib/i18n.ts` (or the existing `lib/journey.ts`, `lib/experiences.ts`), in both `mn` and `en`.
2. Add a field to `lib/cms-fields.ts` with a new key (letters and digits only; never reuse a retired key), its page group, label parts and a getter for the default.
3. If the label needs a new area or part, add its Mongolian and English names to `lib/admin-dictionary.ts`.
4. In the page or component, read the value as `cms.<key>` from `await getSiteText(locale)`. Client components get only their keys: `pickText(cms, ["key"])`.
5. Run `npm test` (fails if the key is never read as `cms.<key>` on a public page) and regenerate the table in `docs/cms-text-inventory.md`.

No migration is needed: overrides are rows in `site_copy (locale, key, value)`.

Wording that does not need its own named field only has to live in a registered dictionary: put it in `lib/text/*.ts` (or an existing dictionary) as `{ mn, en }` and keep the `registerUiText(...)` call at the end of the file. It then appears under **All other text** on the Text screen by itself (new `lib/text` files also go in the imports of `lib/ui-text-catalog.ts`, which `tests/ui-text.test.mjs` checks). Never write Mongolian straight into a public component; the same test fails if you do.

- Request submissions use an idempotency key and are saved before anything is sent. Team alerts (SMS, email, Telegram) go through a queue with retry, de-duplication and an email fallback for SMS (`docs/notifications.md`); a failed alert never loses a request. Recipients are set on the admin Notifications screen. SMS waits for the operator's API details; `SMS_PROVIDER=mock` tests the flow without sending.
- Dispatcher queues show the most recent 250 requests, with text search and status filters across those loaded records. A calendar, aircraft scheduling/conflict checks, and a full audit-log viewer are not implemented.
- The Flights admin tab records actual distance, block time, and passengers for confirmed charter legs; a second review step is required before completion. Owners can edit the historical totals baseline and as-of date. Public totals count completed legs only, not client approval or booking confirmation. The values and all later corrections are audit logged.

## Operational and security limits

- Production quote intake fails closed if the database or the Turnstile secret is unavailable. Configure both the Turnstile site key and secret. The in-process rate limiter is best-effort only; add and test a Cloudflare edge rate-limiting rule for `POST /api/quote` before launch.
- Admin mutations validate the same-origin request, verify the Cloudflare Access JWT, enforce the email allowlist and role mapping, and reject cross-origin requests. MFA still needs to be required in Cloudflare Access.
- Content editors can manage website text, photos, prices, aircraft, and destinations; dispatchers can manage flight requests; owners can manage all sections and permanently delete aircraft or destinations. These permissions are enforced on the server.
- Migrations live in `migrations/` as Postgres SQL and are tracked in the `schema_migrations` table by `scripts/migrate.mjs`. The former D1 migrations 0001-0007 were consolidated into `0001_initial_schema.sql`.
- Total-flight statistics are introduced by reversible migration `0006_total_km_stats.sql`; roll it back with `npm run db:rollback:stats` after reviewing the data impact. Validate against a disposable migrated Postgres DB using `TEST_DATABASE_URL` and `npm run test:total-km`.
- Uploads go directly from the browser to S3-compatible storage with signed URLs and are verified by the server (size, type, file signature) before use. Photos: JPEG, PNG, WebP up to 10 MB (resized to WebP in the browser). Videos (photo slots only): MP4 or WebM up to 50 MB and 60 seconds, with an automatic poster frame. Objects use generated names and are never deleted. Upload throttling is process-local best-effort; add an edge rate limit for production. Abandoned unfinished uploads are not cleaned up yet.
- Quote email delivery, customer quote-response links, and expiry handling require a functioning Resend configuration. The quote workflow has been implemented, but production email delivery and client approval must be tested with client-owned credentials before launch.
- No Cloudflare account resources or credentials are configured in this workspace. No production database exists yet; remote migrations, R2, Access, MFA, domains, secrets, notifications, and production deployment are not verified.
- Backups, restore drills, uptime monitoring, alerting, and retention/deletion policies for customer data are not configured. The client should establish and test these in the client-owned Cloudflare account before accepting live customer data.
- Fleet and destination seed records are marked as placeholders. No aircraft specifications or route data have been independently verified against authoritative sources; replace or verify them before publication.

## Other service configuration

- `.env.example` contains local public-site settings such as brand, map tiles, and weather.
- `.dev.vars.example` lists local Worker variables. Create `.dev.vars` from it and fill in the Cloudflare Access values when testing against a configured environment.
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `RESEND_API_KEY`, `QUOTE_FROM_EMAIL`, `QUOTE_TO_EMAIL`, `SMS_PROVIDER`, `SMS_API_BASE_URL`, `SMS_API_KEY`, `SMS_API_USERNAME`, `SMS_API_PASSWORD`, `SMS_SENDER`, `NOTIFY_CRON_SECRET`, and `TURNSTILE_SECRET_KEY` are server-side Worker secrets.
- Replace the preview photography with client-approved helicopter and destination images before launch. The hero photo is from Wikimedia Commons and credited in the footer; landscape preview photos are from Unsplash.
- The map's default public OpenStreetMap tile service is for development only. Configure a commercial provider before launch.
