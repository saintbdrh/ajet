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
   - **Reverse proxy:** Caddy or nginx with HTTPS in front of port 3000. Set `CLIENT_IP_HEADER=x-real-ip` and have the proxy set that header, so the form rate limits see each visitor. Without it, all visitors share one limit. Staff login then needs another identity provider; see [auth.md](auth.md). Through a Cloudflare Tunnel nothing is needed: Cloudflare sends `cf-connecting-ip`.

## Updates

```bash
git pull
docker compose -f docker-compose.vps.yml --env-file .env.production up -d --build
docker compose -f docker-compose.vps.yml --env-file .env.production exec app node scripts/migrate.mjs
```

Migrations are tracked in `schema_migrations`, so running them again is harmless.

## Backups and moving between hosts

The database moves as one file, between any Postgres 13+ hosts (local Docker, a VPS, Neon, Supabase):

```bash
DATABASE_URL=<old host> npm run db:dump                    # saves backups/ajet-YYYYMMDD-HHMM.dump (git-ignored)
DATABASE_URL=<new host> npm run db:restore -- backups/ajet-....dump --yes
DATABASE_URL=<new host> npm run db:migrate                 # applies anything newer than the dump
```

- The scripts use `pg_dump` / `pg_restore` if they are installed, otherwise the `postgres:18-alpine` Docker image. The connection string is passed in the environment, never on the command line.
- `db:restore` shows the target and needs `--yes`. If the target already has tables it also needs `--replace`, which drops and replaces them. It runs in one transaction, so a failed restore changes nothing.
- Dumps carry no owners, so they restore under whatever user the new host gives you.
- Uploaded photos are in the S3 bucket, not the database. Copy the bucket with any S3 tool, for example `rclone sync old:ajet-media new:ajet-media`, then update `S3_*` and `NEXT_PUBLIC_MEDIA_BASE_URL`.
- On a VPS the `backup` service in `docker-compose.vps.yml` writes a compressed dump to `./backups` on the host every day (`BACKUP_INTERVAL_SECONDS`, default 86400) and deletes dumps older than `BACKUP_KEEP_DAYS` (default 14). Dumps are written outside the Postgres volume, but they are still on the same machine: copy `backups/` somewhere else regularly (`rclone sync backups remote:ajet-backups`). Check it once with:
  `docker compose -f docker-compose.vps.yml logs backup`
  Restore one with:
  `docker compose -f docker-compose.vps.yml exec -T backup pg_restore --clean --if-exists --no-owner -U ajet -d ajet < backups/ajet-....dump`
  (`pg_restore` is in the backup container, so no Postgres client is needed on the host.)
- If you would rather run it from cron, the same dump works:
  `docker compose -f docker-compose.vps.yml --env-file .env.production exec -T postgres pg_dump --format=custom --no-owner -U ajet ajet > backups/ajet-$(date +%F).dump`

Verified locally: dumping the database and restoring it into an empty one gives identical row counts in all 19 tables. The flight statistics view works after the restore, and `db:migrate` reports it up to date. The `--yes` and `--replace` checks refuse as described.

## Verified

The image builds (about 390 MB) and runs as a non-root user. Pages, `/api/health`, the Docker health check, static files and the `/destinations` redirect all work. Migrations run from inside the container on an empty database, and the admin stays closed without Access settings.
