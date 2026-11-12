// Backs up the whole database to one file, for backups or for moving between hosts
// (local Docker, a VPS, Neon, Supabase, any Postgres 13+).
// Usage: npm run db:dump [-- path/to/file.dump]      (DATABASE_URL from .env.local or the shell)
// Uses pg_dump if it is installed, otherwise runs it in the postgres:17-alpine Docker image.
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { pgCommand, describe } from "./db-tools.mjs";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set.");

const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "").replace(/(\d{8})(\d{4})/, "$1-$2");
const file = process.argv[2] ?? `backups/ajet-${stamp}.dump`;
mkdirSync(dirname(file), { recursive: true });

// Custom format: compressed, restorable table by table. No owners, so it restores under any user.
const child = pgCommand("pg_dump", ["--format=custom", "--no-owner"], url);
const out = createWriteStream(file);
child.stdout.pipe(out);
child.stderr.pipe(process.stderr);
const code = await new Promise((resolve) => child.on("close", resolve));
await new Promise((resolve) => out.close(resolve));
if (code !== 0) {
  console.error(`pg_dump failed (exit ${code}); ${file} is incomplete.`);
  process.exit(1);
}
console.log(`Saved ${describe(url)} to ${file}`);
console.log("Uploaded photos live in the S3 bucket, not the database: copy the bucket separately (docs/deploy-vps.md).");
