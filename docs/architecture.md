# Architecture

## System overview

```mermaid
flowchart TB
    visitor([Visitor browser])
    staff([Staff browser])
    client([Client email inbox])

    subgraph cf[Cloudflare edge]
        access[Cloudflare Access<br/>login + MFA for /admin*, /api/admin*]
        turnstile[Turnstile<br/>bot check widget]
    end

    subgraph app[Next.js 16 app — Worker via OpenNext]
        pages["Public pages<br/>/mn, /en, fleet, destinations, quote"]
        adminui["/admin<br/>AdminDashboard (client app)"]
        publicapi["/api/quote<br/>/api/quote/decision"]
        adminapi["/api/admin/*"]
        media["/media/uploads/*"]
    end

    pg[(Postgres<br/>dev: Docker · prod: Neon / VPS)]
    r2[(Object storage — S3 API<br/>dev: RustFS · prod: R2<br/>photos + videos)]
    r2cache[(R2<br/>Next.js cache)]
    resend[Resend email API]
    telegram[Telegram Bot API]
    tsverify[Turnstile siteverify API]

    visitor --> pages
    visitor --> publicapi
    visitor -.widget.-> turnstile
    staff --> access --> adminui
    access --> adminapi
    adminui --> adminapi

    pages --> pg
    publicapi --> pg
    adminapi --> pg
    adminapi -- presign + verify --> r2
    adminui -. direct upload .-> r2
    visitor -. public media URL .-> r2
    media --> r2
    app -.ISR cache.-> r2cache

    publicapi --> tsverify
    publicapi --> resend
    publicapi --> telegram
    adminapi --> resend
    adminapi --> telegram
    resend --> client
```

## Portability status

| Piece | Now | Portable? | Plan |
|---|---|---|---|
| Database | Postgres via `pg` (`lib/db.ts`) | Yes | Done |
| Uploaded photos/videos | S3 API (`lib/storage.ts`): RustFS locally, R2 in production | Yes | Done |
| Next.js cache | R2 via OpenNext | No | Default Next.js cache on Node |
| Admin auth | Cloudflare Access JWT | No | In-app login (email + password + MFA), sessions in Postgres |
| Hosting | Cloudflare Worker (OpenNext) | No | `next build` + Dockerfile |
| Email / Telegram / Turnstile | HTTP APIs | Yes | — |

## Caching

Public pages render per request (`force-dynamic` in `app/[locale]/layout.tsx`), because prerendering at build time would freeze the sample fallback content: the build machine has no `DATABASE_URL`. The cost is paid once in the data layer instead of on every visit:

| Layer | Behaviour | Invalidated by |
|---|---|---|
| Public content loaders (`lib/content.ts`) | Cached under the `public-content` tag, 300 s safety net | `revalidatePublicContent()` in every admin write (aircraft, destinations, prices, photos, copy, history restore) |
| `/api/stats` | `s-maxage=300, stale-while-revalidate=3600` | Expiry |
| `/admin`, `/api/admin/*` | Never cached (`private, no-store`) | — |
| `/api/health` | Never cached | — |

`lib/content-cache.ts` holds the tag and the TTL. A single tag keeps invalidation impossible to forget; an edit costs one cache miss, not a stale page.

## On-site editing

Staff can change copy and photos on the real page instead of a form. The flow has four moving parts:

| Step | Where | What it does |
|---|---|---|
| Enter / leave | `app/api/edit-mode/route.ts` | `GET ?to=/<locale>` verifies the admin session, sets the `ajet_edit` cookie for 8 hours and redirects; `?on=0` clears it |
| Mount | `app/[locale]/layout.tsx` | Reads the cookie, re-runs `authorizeAdmin()`, and renders `components/editor/SiteEditor.tsx` with the field list, photo slots and page map; a non-editor role gets the editor read-only |
| Bind | `components/editor/bind.ts` | Walks the rendered page, matches each element's visible text against `getSiteText(locale)` values, and adds `data-ajet-key` (or `data-ajet-slot` for `<img>`/`<video poster>`). Only attributes and classes are added, never wrappers, so React keeps its own nodes |
| Save | `/api/admin/content`, `/api/admin/photos` | The existing endpoints, unchanged: same-origin check, `requireAdmin`, Zod validation, revision rows, cache invalidation |

`lib/editor-fields.ts` builds the browser-side description (label, current value, built-in default) from `lib/cms-fields.ts`; it also maps each public path to its copy group, which is how the editor picks the right key when two fields share the same text. `tests/editor-fields.test.mjs` keeps that map in step with `lib/sitemap-paths.ts`.

Nothing is instrumented in the page components: a string that is not in `lib/cms-fields.ts` has no key, so it is simply not clickable. The cookie is a display switch only — no API trusts it.

## Request paths

```mermaid
flowchart LR
    req[Request] --> redirect{"path = / ?"}
    redirect -- yes --> mn["302 → /mn"]
    redirect -- no --> kind{path}
    kind -- "/mn/*, /en/*" --> layout["app/[locale]/layout.tsx<br/>getSiteText()"] --> page["page.tsx<br/>getFleet / getDestinations / getMediaSlots"] --> db[(Postgres)]
    page -. no DATABASE_URL in dev .-> seed[Built-in sample data]
    kind -- "/api/quote*" --> pub[Public API] --> db
    kind -- "/admin" --> gate["authorizeAdmin()"] --> dash[AdminDashboard]
    kind -- "/api/admin/*" --> req2["requireAdmin(roles)"] --> adm[Admin API] --> db
    kind -- "/media/uploads/*" --> r2[(R2)]
```

## Code layout

| Path | Role |
|---|---|
| `app/[locale]/` | Public pages (locale = `mn` or `en`, nothing else allowed) |
| `app/admin/` | Admin page: checks auth on the server, then renders `components/AdminDashboard.tsx` |
| `app/api/quote/` | Public quote form intake and client approve/decline |
| `app/api/admin/` | Staff API (one folder per resource) |
| `app/media/[...key]/` | Fallback proxy for uploads (with HTTP Range) when no public media URL is set |
| `lib/db.ts` | Postgres pool + `prepare/bind/all/first/run`, `batch`, `transaction` |
| `lib/storage.ts` | S3 client, presigned upload URLs, object checks |
| `lib/media.ts` | Browser-safe media types, limits, `mediaUrl`, default photo slots |
| `lib/media-assets.ts` | Checks a key is a finished upload before content can use it |
| `components/MediaView.tsx` | Renders a slot as `<img>` or muted looping `<video>` (paused for reduced motion) |
| `components/editor/` | On-site editor: click-to-edit text and photo drawers, binding, styles (admin-only) |
| `lib/editor-fields.ts`, `lib/editor-mode.ts` | Field/page description for the editor, and the `ajet_edit` cookie |
| `lib/content.ts` | Public data loaders (cached, see Caching) with sample-data fallbacks |
| `lib/content-cache.ts` | The `public-content` cache tag, its TTL, and `revalidatePublicContent()` |
| `lib/admin.ts`, `lib/admin-api.ts` | Access JWT verification, role checks, same-origin checks |
| `lib/i18n.ts` | Public dictionary (built-in Mongolian/English text) |
| `lib/cms-fields.ts` | Editable text fields: keys, page groups, defaults, `CMS_COPY_KEYS`, `siteText()`, `pickText()` |
| `lib/service-text.ts` | The three services with their edited names and descriptions applied |
| `lib/admin-dictionary.ts` | Admin UI text (mn/en) |
| `lib/notifications.ts` | One entry point for every message: saves it in `notification_outbox`, sends via channel adapters, retries, de-duplicates, falls back from SMS to email, logs each attempt |
| `lib/notification-channels.ts` | Email (Resend), SMS (operator stub, mock for tests) and Telegram adapters behind one interface |
| `lib/notification-templates.ts`, `lib/sms-text.ts`, `lib/phone.ts` | Alert texts per language, SMS length (UCS-2), `+976` number normalization |
| `lib/quote-state.ts`, `lib/quote-workflow.ts` | The quote lifecycle table (also enforced by a database trigger) and the transactional functions that change status and revisions |
| `lib/content-revisions.ts` | Writes `content_revisions` rows |
| `lib/layout-order.ts`, `lib/layout.ts`, `lib/layout-store.ts` | Which lists can be arranged, how an order is applied, the cached read of `layout_orders`, and saving one list with its revision |
| `lib/home-cards.ts`, `lib/home-cards-store.ts` | Cards staff add to Popular Destinations and the figures band: shapes and checks (browser-safe), the cached read and saving one card with its revision |
| `lib/partners.ts`, `lib/partners-store.ts` | Built-in partners and the shape of added ones (browser-safe); the logos of added partners for public pages and saving one with its revision |
| `lib/money.ts` | Integer minor units ↔ display amounts |
| `migrations/`, `scripts/migrate.mjs` | Postgres schema and migration runner |

## Environment variables

| Name | Where | Used for |
|---|---|---|
| `DATABASE_URL` | `.env.local` / secret | Postgres connection |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | `.env.local` / env | Object storage (R2: `https://<account>.r2.cloudflarestorage.com`, region `auto`) |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | `.env.local` / secret | Storage credentials (R2 API token) |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | build time | Public bucket URL used in pages; empty → `/media/*` proxy |
| `S3_CORS_ORIGINS` | setup script only | Origins allowed to upload (defaults to `PUBLIC_SITE_URL`) |
| `PUBLIC_SITE_URL` | `.dev.vars` / Worker var | Base URL in quote emails; must be HTTPS in production |
| `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` | Worker var | Access JWT verification |
| `ADMIN_ALLOWED_EMAILS` | Worker var | Comma-separated staff emails |
| `ADMIN_ROLE_MAPPINGS` | Worker var | `email:role,...` (`owner`, `dispatcher`, `content_editor`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build time | Turnstile widget |
| `TURNSTILE_SECRET_KEY` | secret | Turnstile verification (required in production) |
| `RESEND_API_KEY`, `QUOTE_FROM_EMAIL`, `QUOTE_TO_EMAIL` | secret | Email to ops and clients |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | secret | Ops alerts |
| `NEXT_PUBLIC_BRAND` | `.env.local` | Brand name |
| `NEXT_PUBLIC_TILE_URL`, `NEXT_PUBLIC_TILE_ATTRIBUTION` | `.env.local` | Map tiles |

## File uploads

Files never pass through the app server (Vercel limits request bodies to 4.5 MB). The browser uploads straight to the bucket with a short-lived signed URL; the server only signs and then verifies.

```mermaid
sequenceDiagram
    actor E as Editor
    participant UI as Admin (browser)
    participant API as POST /api/admin/media
    participant DB as Postgres
    participant S3 as Bucket (R2 / RustFS)

    E->>UI: Choose photo or video
    UI->>UI: Photo: resize to WebP · Video: read size/length, capture poster frame
    UI->>API: {action: start, contentType, size, duration}
    API->>API: Role, type, size, length, rate limit
    API->>DB: INSERT media_assets (pending)
    API-->>UI: Signed PUT URL (15 min, type + cache headers signed)
    UI->>S3: PUT file
    UI->>API: {action: complete, id}
    API->>S3: HEAD (size, type) + read first bytes (file signature)
    alt matches
        API->>DB: media_assets → ready
        API-->>UI: key
    else mismatch
        API->>S3: DELETE object
        API->>DB: DELETE row
        API-->>UI: 400/415
    end
    UI->>UI: Save slot / aircraft / destination with the key
```

Limits: images 10 MB (JPEG, PNG, WebP; resized to WebP ≤2400 px in the browser), videos 50 MB and 60 s (MP4, WebM). Videos are only allowed in photo slots and always carry a poster image. Old files are never deleted, so history restore keeps working. Abandoned `pending` uploads are not cleaned up yet.
