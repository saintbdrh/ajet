# Running on a VPS (Docker)

The site can run on any machine with Docker as well as on Cloudflare Workers. The code and settings are the same. Only where Postgres, file storage and the HTTPS front door live changes.

| Piece | On Cloudflare | On a VPS |
| --- | --- | --- |
| Website | Workers (`npm run cf:deploy`) | Docker image (`Dockerfile`), `node server.js` on port 3000 |
| Database | Any Postgres URL (Neon today) | Postgres in `docker-compose.vps.yml`, or any hosted Postgres |
| Files | R2 | R2, any S3 service, or RustFS in the compose file (`--profile storage`) |
| HTTPS and staff login | Cloudflare + Access | Cloudflare Tunnel + Access (recommended), see [auth.md](auth.md) |
| Settings | Worker vars and secrets | `.env.production` (environment variables) |

Settings are read by `getSettings()` in `lib/env.ts`, so nothing in the code changes between the two.

## First deploy

1. Install Docker on the VPS and copy the repository there.
2. Create `.env.production` from `.env.example` (it is git-ignored) and fill in:
   - `POSTGRES_PASSWORD`: a long random value, used by the bundled Postgres.
   - `DATABASE_URL`: only if you use a hosted Postgres; leave it out to use the bundled one.
   - `S3_*` and `NEXT_PUBLIC_MEDIA_BASE_URL` for file storage.
   - `PUBLIC_SITE_URL=https://your-domain`.
   - Admin sign-in: `CF_ACCESS_TEAM_DOMAIN`, `CF_ACCESS_AUD`, `ADMIN_ALLOWED_EMAILS`, `ADMIN_ROLE_MAPPINGS`.
   - Forms and notifications: `TURNSTILE_SECRET_KEY` with `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and the `TELEGRAM_*` / `RESEND_*` / `QUOTE_*` values.
   - Never set `ADMIN_DEV_EMAIL` here. It is ignored in production anyway.
3. Build and start the site:
   ```bash
   docker compose -f docker-compose.vps.yml --env-file .env.production up -d --build
   docker compose -f docker-compose.vps.yml --env-file .env.production exec app node scripts/migrate.mjs
   ```
   `NEXT_PUBLIC_*` values are baked in at build time, so rebuild (`up -d --build`) after changing them.
4. Check it: `curl http://127.0.0.1:3000/api/health` should return `{"ok":true,"database":"ok"}`. Docker also runs this check every 30 seconds.
5. Put it online. The app only listens on `127.0.0.1:3000`.
   - **Cloudflare Tunnel (recommended):** `cloudflared tunnel` to `http://localhost:3000`. HTTPS, caching and Cloudflare Access for `/admin*` and `/api/admin*` keep working, and the VPS needs no open ports.
   - **Reverse proxy:** Caddy or nginx with HTTPS in front of port 3000. Staff login then needs another identity provider; see [auth.md](auth.md).

## Updates

```bash
git pull
docker compose -f docker-compose.vps.yml --env-file .env.production up -d --build
docker compose -f docker-compose.vps.yml --env-file .env.production exec app node scripts/migrate.mjs
```

Migrations are tracked in `schema_migrations`, so running them again is harmless.

## Verified

The image builds (about 390 MB) and runs as a non-root user. Pages, `/api/health`, the Docker health check, static files and the `/destinations` redirect all work. Migrations run from inside the container on an empty database, and the admin stays closed without Access settings.
