// Restores a file made by db-dump.mjs into DATABASE_URL, e.g. when moving to a new host.
// Usage: npm run db:restore -- path/to/file.dump --yes [--replace]
//   --yes      required: confirms the target shown on screen
//   --replace  required when the target already has tables: drops and replaces them
// Runs in one transaction, so a failed restore leaves the target as it was.
import { createReadStream, existsSync } from "node:fs";
import pg from "pg";
import { describe, pgCommand } from "./db-tools.mjs";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set.");
const file = process.argv.slice(2).find((arg) => !arg.startsWith("--"));
const flags = new Set(process.argv.slice(2).filter((arg) => arg.startsWith("--")));
if (!file || !existsSync(file)) throw new Error("Give the .dump file to restore: npm run db:restore -- backups/x.dump --yes");

const client = new pg.Client({ connectionString: url });
await client.connect();
const { rows } = await client.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public'");
await client.end();
const existing = rows[0].n;

console.log(`Target: ${describe(url)} (${existing} existing table${existing === 1 ? "" : "s"})`);
if (!flags.has("--yes")) {
  console.error("Not restored. Check the target above, then run again with --yes.");
  process.exit(1);
}
if (existing > 0 && !flags.has("--replace")) {
  console.error("Not restored: the target already has tables. Add --replace to drop and replace them, or restore into an empty database.");
  process.exit(1);
}

const args = ["--no-owner", "--no-privileges", "--single-transaction", "--exit-on-error", ...(existing > 0 ? ["--clean", "--if-exists"] : [])];
const child = pgCommand("pg_restore", args, url, { input: true });
createReadStream(file).pipe(child.stdin);
child.stdout.pipe(process.stdout);
child.stderr.pipe(process.stderr);
const code = await new Promise((resolve) => child.on("close", resolve));
if (code !== 0) {
  console.error(`pg_restore failed (exit ${code}); the target was left unchanged.`);
  process.exit(1);
}
console.log(`Restored ${file} into ${describe(url)}. Run npm run db:migrate to apply any newer migrations.`);
