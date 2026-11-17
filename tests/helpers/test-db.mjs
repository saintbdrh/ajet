// Shared setup for tests that need a real Postgres.
//
// Set TEST_DATABASE_URL to any database on a server where the user may create databases, for example
//   postgres://ajet:ajet@localhost:5433/postgres      (npm run db:up)
// Each call makes a fresh database, applies every migration, and drops it again in close().
// Without TEST_DATABASE_URL these tests are skipped, so `npm test` still works on a plain checkout.
// CI sets it (see .gitlab-ci.yml), so a skipped database suite there is a failure, not a pass.
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './ts-resolve.mjs';

export { root };
export const testDatabaseUrl = process.env.TEST_DATABASE_URL;
// CI sets REQUIRE_DB_TESTS=1 so a missing database fails the run instead of silently skipping these suites.
if (process.env.REQUIRE_DB_TESTS === '1' && !testDatabaseUrl) {
  throw new Error('REQUIRE_DB_TESTS=1 but TEST_DATABASE_URL is not set: the database tests would be skipped.');
}

const pg = createRequire(import.meta.url)(join(root, 'node_modules', 'pg'));
pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (value) => new Date(value).toISOString());

/** A migrated, empty database and the app Database wrapper around it. */
export async function createTestDatabase() {
  const name = `ajet_test_${process.pid}_${Math.random().toString(36).slice(2, 8)}`;
  const admin = new pg.Client({ connectionString: testDatabaseUrl });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  const url = new URL(testDatabaseUrl);
  url.pathname = `/${name}`;
  const pool = new pg.Pool({ connectionString: url.toString(), max: 12 });
  const dir = join(root, 'migrations');
  for (const file of readdirSync(dir).filter((item) => item.endsWith('.sql')).sort()) {
    await pool.query(readFileSync(join(dir, file), 'utf8'));
  }
  const { Database } = await import(pathToFileURL(join(root, 'lib', 'db.ts')).href);
  return {
    name, pool, db: new Database(pool),
    async close() {
      await pool.end();
      await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.end();
    },
  };
}

let counter = 0;
/** Inserts a request with the given status (default "quoted") and returns its id. */
export async function insertQuote(pool, status = 'quoted', extra = {}) {
  const id = `Q-TEST-${String(++counter).padStart(4, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const values = { service: 'charter', passengers: 2, email: 'client@example.com', locale: 'mn', ...extra };
  await pool.query(
    `INSERT INTO quotes (id, idempotency_key, request_hash, locale, name, phone, email, origin, destination, flight_date, flight_time, passengers, service, status)
     VALUES ($1, $2, 'h', $3, 'Test Client', '99112233', $4, 'Улаанбаатар', 'Тэрэлж', '2099-01-01', '09:00', $5, $6, $7)`,
    [id, `idem-${id}`, values.locale, values.email, values.passengers, values.service, status],
  );
  return id;
}

/** Inserts a price revision with a known token and returns the token (the link secret). */
export async function insertRevision(pool, quoteId, revision, status, { expires = "now() + interval '2 days'" } = {}) {
  const { createHash, randomUUID } = await import('node:crypto');
  const token = randomUUID() + randomUUID();
  await pool.query(
    `INSERT INTO quote_revisions (id, quote_id, revision, amount_minor, currency, terms, expires_at, approval_token_hash, status, created_by, sent_at)
     VALUES ($1, $2, $3, 500000, 'MNT', 'Test terms', ${expires}, $4, $5, 'dispatcher@example.com', now())`,
    [randomUUID(), quoteId, revision, createHash('sha256').update(token).digest('hex'), status],
  );
  return token;
}

export async function statusOf(pool, quoteId) {
  return (await pool.query('SELECT status FROM quotes WHERE id = $1', [quoteId])).rows[0]?.status;
}
export async function historyOf(pool, quoteId) {
  return (await pool.query('SELECT from_status, to_status, actor FROM quote_status_history WHERE quote_id = $1 ORDER BY id', [quoteId])).rows;
}
export async function revisionStatuses(pool, quoteId) {
  return (await pool.query('SELECT revision, status FROM quote_revisions WHERE quote_id = $1 ORDER BY revision', [quoteId])).rows
    .map((row) => `${row.revision}:${row.status}`).join(',');
}
