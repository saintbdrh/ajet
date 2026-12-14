# Deployment and operational setup

Production resources belong to the client's Cloudflare account. Do not put database URLs, API keys, Access tokens, or real customer data in this repository.

## OpenNext Worker

1. Provision the production Postgres database, R2 media bucket, Cloudflare Access application, and site domain. Add the production values as Worker variables/secrets; see [README.md](README.md) and [docs/auth.md](docs/auth.md).
2. Apply migrations to the production database only after reviewing them with the database owner:

   ```bash
   DATABASE_URL=<production-url> node scripts/migrate.mjs
   ```

3. Build and verify locally before deploying:

   ```bash
   npm run cf:build
   npm run cf:preview
   npm run cf:deploy
   ```

   `cf:preview` runs the built Worker locally. Use a disposable database, local storage, and test Turnstile keys; never put production customer data in preview.

## Workers data cache

The current `open-next.config.ts` leaves the adapter's cache overrides at their defaults (`dummy`). As a result, `unstable_cache` and on-demand invalidation do not persist across Cloudflare requests. This is intentionally not enabled until the owner provisions the required resources.

For this site, use the OpenNext small-site setup: an R2 incremental cache, a Durable Objects revalidation queue, and a D1 tag cache. `revalidatePath` is used by admin writes, so the tag cache is required.

1. Create the R2 bucket and a D1 database:

   ```bash
   npx wrangler r2 bucket create tenger-opennext-cache
   npx wrangler d1 create ajet-next-tags
   ```

   Save the D1 database ID from Wrangler output. Create the tag table:

   ```bash
   npx wrangler d1 execute ajet-next-tags --remote --command "CREATE TABLE IF NOT EXISTS revalidations (tag TEXT NOT NULL, revalidatedAt INTEGER NOT NULL, stale INTEGER, expire INTEGER DEFAULT NULL, UNIQUE(tag) ON CONFLICT REPLACE);"
   ```

2. Add the following bindings to `wrangler.jsonc`, retaining its existing Worker name, assets, and variables:

   ```jsonc
   "services": [
     { "binding": "WORKER_SELF_REFERENCE", "service": "ajet-preview" }
   ],
   "r2_buckets": [
     { "binding": "NEXT_INC_CACHE_R2_BUCKET", "bucket_name": "tenger-opennext-cache" }
   ],
   "d1_databases": [
     {
       "binding": "NEXT_TAG_CACHE_D1",
       "database_name": "ajet-next-tags",
       "database_id": "<D1 database ID>"
     }
   ],
   "durable_objects": {
     "bindings": [
       { "name": "NEXT_CACHE_DO_QUEUE", "class_name": "DOQueueHandler" }
     ]
   },
   "migrations": [
     { "tag": "v1", "new_sqlite_classes": ["DOQueueHandler"] }
   ]
   ```

   Keep the self-reference service name equal to the Worker `name`. OpenNext's generated Worker exports `DOQueueHandler`.

3. Enable the matching adapters in `open-next.config.ts`:

   ```ts
   import { defineCloudflareConfig } from "@opennextjs/cloudflare";
   import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
   import doQueue from "@opennextjs/cloudflare/overrides/queue/do-queue";
   import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

   export default defineCloudflareConfig({
     incrementalCache: r2IncrementalCache,
     queue: doQueue,
     tagCache: d1NextTagCache,
   });
   ```

4. Run `npm run cf:build` and `npm run cf:preview`. Check repeated public-page loads, admin content edits, and `revalidatePath` behavior before deploying. OpenNext's deploy/preview commands populate the cache with build-time entries. Do not enable a regional cache or CDN cache purge without a separate invalidation review.

## Optional Hyperdrive

The app reads `env.HYPERDRIVE.connectionString` on Workers when the binding exists, and otherwise continues to use `DATABASE_URL`. To enable it, create a Hyperdrive configuration in Cloudflare and add the binding to both `wrangler.jsonc` and `wrangler.notifications.jsonc`:

```jsonc
"hyperdrive": [
  { "binding": "HYPERDRIVE", "id": "<Hyperdrive configuration ID>" }
]
```

Keep the existing `DATABASE_URL` secret as the fallback. Verify the Workers build and preview against the intended database before switching production traffic.

## Notification outbox scheduler

The separate Worker in `workers/notifications-cron.ts` runs every two minutes and calls `processOutbox` directly. Deploy it with:

```bash
npm run cf:deploy:notifications
```

Set its own `DATABASE_URL` secret (or Hyperdrive binding), `PUBLIC_SITE_URL`, and only the delivery-channel settings it needs. Secrets are per Worker: configure `RESEND_API_KEY`, `QUOTE_FROM_EMAIL`, `QUOTE_TO_EMAIL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and/or the `SMS_*` values on the notification Worker as appropriate. Do not configure production values in the checked-in JSONC files.

For a VPS, use cron or a systemd timer to call the protected endpoint every one to two minutes. Put `PUBLIC_SITE_URL` and `NOTIFY_CRON_SECRET` in a root-readable environment file, then run:

```bash
curl --fail --silent --show-error --request POST \
  --header "Authorization: Bearer $NOTIFY_CRON_SECRET" \
  "$PUBLIC_SITE_URL/api/notifications/run"
```

Use one scheduler for a given environment. The outbox's row locks prevent duplicate sends if separate retry attempts overlap.

## Preview smoke checks

With the local database migrated, storage running, test Turnstile settings, and preview-only admin configuration:

- Open `/mn` and `/en`, then check `/mn/estimate` and `/en/estimate`.
- Submit a quote using test values and verify it is saved and appears in admin.
- Sign in to `/admin` using the preview-only access/demo setup; confirm normal production authorization is not weakened.
- Upload and complete a test image in the admin media library; verify it renders through the preview media URL.

Do not treat a local Worker preview as proof of production Cloudflare bindings, Access policy, email delivery, or R2 permissions. Verify those in the client's account before launch.
