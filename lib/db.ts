import pg from "pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";

// Portable Postgres access. Works with local Docker Postgres, Neon, or Postgres on a VPS: only DATABASE_URL changes.
// Statements keep the prepare().bind().all() shape and "?" placeholders; they are rewritten to $1, $2, ... here.

pg.types.setTypeParser(pg.types.builtins.INT8, Number);
pg.types.setTypeParser(pg.types.builtins.TIMESTAMPTZ, (value) => new Date(value).toISOString());

type Executor = pg.Pool | pg.PoolClient;
// Failed queries throw; `success` and `error` are kept so callers written for the D1 result shape still type-check.
export type QueryResult<T> = { success: true; error?: string; results: T[]; meta: { changes: number } };

const isBuild = process.env.NEXT_PHASE === "phase-production-build";
const onWorkers = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
const globalForDb = globalThis as typeof globalThis & { ajetDb?: { url: string; pool: pg.Pool } };

// How long to wait for a connection before giving up, so a page never hangs when the database is down.
const CONNECT_TIMEOUT_MS = 5000;

/**
 * A plain Node socket for pg, except that a failed connect is reported as one Error instead of an AggregateError.
 * When a host has several addresses (localhost is ::1 and 127.0.0.1) and none answer, Node reports an AggregateError
 * whose `constructor` reads as AggregateError. React's dev server rebuilds rejected values with `new error.constructor()`,
 * which throws "object null is not iterable" outside any try/catch and restarts `next dev`. The code (ECONNREFUSED, ...)
 * is kept so pg and callers see the same error as before.
 */
function plainErrorSocket(Socket: typeof import("node:net").Socket) {
  return () => {
    const socket = new Socket();
    const emit = socket.emit.bind(socket);
    socket.emit = ((event: string | symbol, ...args: unknown[]) => {
      const error = args[0];
      if (event !== "error" || !(error instanceof AggregateError)) return emit(event, ...args);
      const first = error.errors.find((item): item is NodeJS.ErrnoException => item instanceof Error);
      const plain = Object.assign(new Error(first?.message ?? "Database is unreachable."), { code: first?.code ?? "ECONNREFUSED" });
      return emit(event, plain);
    }) as typeof socket.emit;
    return socket;
  };
}

function newPool(config: pg.PoolConfig): pg.Pool {
  const pool = new pg.Pool({ connectionTimeoutMillis: CONNECT_TIMEOUT_MS, ...config });
  // An idle connection dropped by the server (restart, outage) is reported here; without a listener Node exits.
  pool.on("error", (error) => console.error("[db] Idle connection lost:", error.message));
  return pool;
}

function toPositional(sql: string): string {
  let index = 0;
  let quoted = false;
  let out = "";
  for (const char of sql) {
    if (char === "'") quoted = !quoted;
    out += char === "?" && !quoted ? `$${++index}` : char;
  }
  return out;
}

export class Statement {
  private readonly executor: Executor;
  private readonly sql: string;
  private readonly params: unknown[];

  constructor(executor: Executor, sql: string, params: unknown[] = []) {
    this.executor = executor;
    this.sql = sql;
    this.params = params;
  }

  bind(...params: unknown[]): Statement {
    return new Statement(this.executor, this.sql, params);
  }

  async execute<T = Record<string, unknown>>(executor: Executor = this.executor): Promise<QueryResult<T>> {
    const result = await executor.query(toPositional(this.sql), this.params);
    return { success: true, results: result.rows as T[], meta: { changes: result.rowCount ?? 0 } };
  }

  all<T = Record<string, unknown>>(): Promise<QueryResult<T>> {
    return this.execute<T>();
  }

  run(): Promise<QueryResult<never>> {
    return this.execute<never>();
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    return (await this.execute<T>()).results[0] ?? null;
  }
}

export class Database {
  private readonly executor: Executor;

  constructor(executor: Executor) {
    this.executor = executor;
  }

  prepare(sql: string): Statement {
    return new Statement(this.executor, sql);
  }

  /** Runs statements in order inside one transaction; any failure rolls back all of them and throws. */
  batch(statements: Statement[]): Promise<QueryResult<Record<string, unknown>>[]> {
    return this.transaction(async (tx) => {
      const results: QueryResult<Record<string, unknown>>[] = [];
      for (const statement of statements) results.push(await statement.execute(tx.executor));
      return results;
    });
  }

  /** Runs fn inside a transaction. Throwing from fn rolls back. Nested calls reuse the outer transaction. */
  async transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T> {
    if (!(this.executor instanceof pg.Pool)) return fn(this);
    const client = await this.executor.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(new Database(client));
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }
}

export async function getDatabase(connectionString?: string): Promise<Database | null> {
  let url = connectionString;
  if (!url && onWorkers) {
    const { env } = await getCloudflareContext({ async: true });
    url = env.HYPERDRIVE?.connectionString;
  }
  url ??= process.env.DATABASE_URL;
  if (!url) {
    if (process.env.NODE_ENV !== "production" || isBuild) return null;
    throw new Error("DATABASE_URL is not configured.");
  }
  // Cloudflare Workers can't reuse a socket opened during another request (the request hangs),
  // so there each call gets its own pool and every connection is closed after one use.
  // On Workers, Hyperdrive is preferred when bound; DATABASE_URL remains the fallback.
  if (onWorkers) return new Database(newPool({ connectionString: url, max: 5, maxUses: 1 }));
  // Elsewhere (Node, Docker, next dev) one pool is cached on globalThis so dev hot reloads reuse it;
  // it is rebuilt if DATABASE_URL changes.
  let cached = globalForDb.ajetDb;
  if (!cached || cached.url !== url) {
    void cached?.pool.end();
    const { Socket } = await import("node:net");
    cached = globalForDb.ajetDb = { url, pool: newPool({ connectionString: url, max: 10, stream: plainErrorSocket(Socket) }) };
  }
  return new Database(cached.pool);
}
