# Auth and protection

There are three separate mechanisms. Only staff have accounts.

| Who | Mechanism | Code |
|---|---|---|
| Staff | Cloudflare Access (login + MFA) → JWT → email allowlist → role | `lib/admin.ts`, `lib/admin-api.ts` |
| Client answering a quote | Single-use, expiring secret link (capability token) | `app/api/quote/decision/route.ts` |
| Public quote form | Turnstile + honeypot + rate limit + idempotency key | `app/api/quote/route.ts` |

## Staff login

The app has no login page. Cloudflare Access sits in front of `/admin*` and `/api/admin*`, signs the staff member in (with MFA, set in the Access policy), and adds a signed JWT header to every request.

```mermaid
sequenceDiagram
    actor S as Staff
    participant CA as Cloudflare Access
    participant App as Next.js (/admin, /api/admin/*)
    participant JWKS as Access certs<br/>{team}.cloudflareaccess.com/cdn-cgi/access/certs

    S->>CA: GET /admin
    CA->>S: Login page (IdP + MFA)
    S->>CA: Sign in
    CA->>App: Request + Cf-Access-Jwt-Assertion
    App->>JWKS: Fetch signing keys (cached)
    App->>App: Verify signature, issuer, audience (CF_ACCESS_AUD)
    App->>App: email in ADMIN_ALLOWED_EMAILS?
    App->>App: role from ADMIN_ROLE_MAPPINGS
    alt valid + role allowed
        App-->>S: Page / JSON
    else no or bad token
        App-->>S: 401 (admin page shows 404)
    else role not allowed
        App-->>S: 403
    else Access vars missing
        App-->>S: 503
    end
```

### Admin request checks (`requireAdmin`)

```mermaid
flowchart TD
    R[Admin API request] --> M{"Mutation?<br/>POST/PUT/PATCH/DELETE"}
    M -- yes --> O{"Origin = site origin<br/>and not cross-site?"}
    O -- no --> F403a[403 cross-origin]
    O -- yes --> J
    M -- no --> J{"Valid Access JWT?"}
    J -- no --> F401[401]
    J -- yes --> E{"Role from settings,<br/>else active admin_users row?"}
    E -- no --> F401b[401]
    E -- yes --> RO{"role = owner<br/>or in allowed roles?"}
    RO -- no --> F403b[403 role]
    RO -- yes --> H[Run handler]
```

### Roles

| Role | Can do |
|---|---|
| `owner` | Everything, including permanent delete of aircraft/destinations |
| `content_editor` | Text, photos, uploads, aircraft, destinations, prices, history/restore |
| `dispatcher` | Flight requests: review, send quotes, confirm, close |
| `hr` | Jobs, applications, staff |

**Combined roles.** An account on the Users screen keeps one main role and can also be given `dispatcher`, `content_editor` and/or `hr` as extras (`admin_users.extra_roles`, migration 0019). `requireAdmin(request, roles)` passes when the main role or any extra is allowed (`hasRole` in `lib/admin-dev.ts`); owner is never an extra and owner-only checks look at the main role only. Unknown values in the column are ignored. Database row security sees `dispatcher` for someone who has it as an extra (`lib/staff-db.ts`). Accounts from the settings have no extras.

Config example:

```text
ADMIN_ALLOWED_EMAILS=owner@example.com,ops@example.com,editor@example.com
ADMIN_ROLE_MAPPINGS=owner@example.com:owner,ops@example.com:dispatcher,editor@example.com:content_editor
```

A malformed mapping makes all admin requests fail with 503 (fail closed).

### On-site editor cookie (`ajet_edit`)

`/api/edit-mode` sets a non-secret `ajet_edit=1` cookie (httpOnly, SameSite=Lax, 8 hours) **only** after `requireAdmin` passes, and `?on=0` clears it. The public layout reads it and then verifies the session again with `authorizeAdmin()` before rendering the editor; a cookie set by hand renders nothing. The cookie never authorises a write: text and photo saves still go through `requireAdmin` on `/api/admin/content` and `/api/admin/photos`, so revoking a role or removing the Access session takes effect immediately even while the cookie exists.

### Managing staff from the admin

Owners can add people, change roles and deactivate accounts on the admin **Users** screen. The accounts are stored in `admin_users` (migration 0007), and every change is logged in `admin_user_events`.

- **Two sources of roles.** An email listed in both `ADMIN_ALLOWED_EMAILS` and `ADMIN_ROLE_MAPPINGS` gets that role first. Any other email gets the role of its active `admin_users` row. Anyone else is refused (401).
- **Settings accounts are read-only here.** They are shown on the Users screen but can only be changed in the settings. Keep at least one owner there, so the admin can always be recovered.
- **Guard rails** (`planUserChange` in `lib/admin-access.ts`, tested in `tests/backend.test.mjs`):
  - Nobody can change their own access.
  - The last active owner can't be removed or demoted.
  - Changes lock the table, so two owners saving at once can't remove every owner.
- **Cloudflare Access still decides who can sign in at all.** Adding someone on the Users screen gives them a role, but they also need to be allowed in the Access policy, for example by email or an Access group.
- **Deactivating takes effect on the person's next request.** Their sign-in may stay valid, but every admin request after that is refused.
- **Settings are now optional.** `ADMIN_ALLOWED_EMAILS` and `ADMIN_ROLE_MAPPINGS` may be empty once owners exist in the table. `CF_ACCESS_TEAM_DOMAIN` and `CF_ACCESS_AUD` are still required.

Verified with signed test tokens against a production build:
- A settings owner and a database owner can use everything.
- A database dispatcher can open requests (200) but not Text or Users (403).
- Unknown and deactivated people get 401.
- The settings owner can't be edited from the admin (409).

## Client quote link

```mermaid
sequenceDiagram
    actor D as Dispatcher
    participant App
    participant DB as Postgres
    participant R as Resend
    actor C as Client

    D->>App: POST /api/admin/quotes
    App->>App: token = 2 random UUIDs (72 chars)
    App->>DB: store SHA-256(token) only
    App->>R: email link /{locale}/quote/response#token
    R->>C: Email
    C->>App: Open page (token stays in URL hash, never sent to server logs)
    C->>App: POST /api/quote/decision {token, action}
    App->>DB: find revision by SHA-256(token)
    App-->>C: quote / approved / declined / expired / answered
```

- The token is in the URL **hash**, so it is not sent in the page request or `Referer`.
- Only the hash is stored; a database leak does not reveal working links.
- Single use: approve/decline only works while the revision is `sent` and the quote is `quoted`.
- Expiring: after `expires_at` the link returns 410.
- A newer revision supersedes the old link.
- Client approval is **not** flight confirmation; a dispatcher must confirm.

## Public form protection

| Layer | Detail |
|---|---|
| Turnstile | Verified server-side; production refuses requests if the secret is missing |
| Honeypot | Hidden `website` field; bots get a fake success |
| Rate limit | 5 per 10 min per visitor for the request and careers forms, counted in Postgres (`rate_limits`, migration 0008), so every app instance shares it. Only a SHA-256 hash of the address is stored. If the database is down, a per-process count is used instead. The address comes from `cf-connecting-ip`, or from `CLIENT_IP_HEADER` behind another proxy (`lib/rate-limit.ts`). |
| Size limit | 16 KB body |
| Idempotency | Same `idempotencyKey` returns the same quote; different data → 409 |

## Client demo mode

For a client preview only, `ADMIN_DEMO_MODE=1` lets every visitor into the admin as owner (with or without a Cloudflare Access login in front) (`demo@preview`, with a "DEMO" banner), and every message channel reports "not set up" and sends nothing (`lib/notification-channels.ts`), so test data never reaches a real person. Anything other than exactly `1` leaves it off, and it is ignored (with an error in the log) unless `PUBLIC_SITE_URL` is a preview host: `*.workers.dev`, `localhost` or `127.0.0.1` (`demoMode` in `lib/admin-dev.ts`). So the switch copied to the real domain or a VPS does nothing. Use it only on a preview with its own test database.

## Local development sign-in

`next dev` has no Cloudflare Access in front of it, so the admin can't be opened locally. To click through it with your local data, set these before `npm run dev` (in `.env.local` or the shell):

```bash
ADMIN_DEV_EMAIL=you@example.com
ADMIN_DEV_ROLE=owner        # owner | dispatcher | content_editor | hr (default owner); extras after a comma, e.g. content_editor,dispatcher
```

`/admin` then opens as that person, with a "Development sign-in" banner across the top. All other checks stay on: the same-origin rule for changes, role checks, validation and revision history.

It is limited in code (`lib/admin-dev.ts`, tested in `tests/backend.test.mjs`). It applies only when `NODE_ENV` is exactly `development`. `next build`, `next start`, Docker and Cloudflare Workers all run as `production`, where `ADMIN_DEV_EMAIL` is ignored. Never set it on a server anyway.

## Running outside Cloudflare (VPS)

Settings are read by `getSettings()` in `lib/env.ts`: Worker vars and secrets on Cloudflare, plain environment variables anywhere else. The same code therefore runs on Workers, `next start` and Docker.

Staff login still relies on Cloudflare Access. On a VPS, keep it by putting the site behind a **Cloudflare Tunnel**:

1. Run `cloudflared` on the VPS and point a tunnel at the app (port 3000).
2. Keep the Access application for `/admin*` and `/api/admin*`.
3. Set the same `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD` and admin email settings as environment variables.

No ports need to be open, and the auth code does not change. Without Cloudflare at all, the alternative is to replace `authorizeAdmin()` in `lib/admin.ts` with another identity provider. Its output (`{ email, role }`) and `requireAdmin(request, roles)` stay the same, so route handlers would not change.
