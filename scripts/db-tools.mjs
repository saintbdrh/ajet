// Shared helpers for db-dump.mjs and db-restore.mjs.
import { spawn, spawnSync } from "node:child_process";

const IMAGE = "postgres:17-alpine";

/** "host:port/db" without the user or password, for messages. */
export function describe(url) {
  const u = new URL(url);
  return `${u.hostname}${u.port ? `:${u.port}` : ""}${u.pathname}`;
}

const installed = (tool) => spawnSync(tool, ["--version"], { stdio: "ignore", shell: false }).status === 0;

/**
 * Runs pg_dump / pg_restore against `url`. Uses the local tool when installed, otherwise the
 * postgres:17-alpine image. The connection string is passed in the environment, never on the
 * command line, so the password does not appear in process lists.
 */
export function pgCommand(tool, args, url, { input = false } = {}) {
  const stdio = [input ? "pipe" : "ignore", "pipe", "pipe"];
  if (installed(tool)) {
    return spawn(tool, [...args, "--dbname", url], { stdio, env: { ...process.env } });
  }
  // In Docker, "localhost" is the container itself: reach the host instead.
  const target = new URL(url);
  const local = ["localhost", "127.0.0.1", "::1"].includes(target.hostname);
  const network = [];
  if (local && process.platform === "linux") network.push("--network", "host");
  else if (local) target.hostname = "host.docker.internal";
  const quoted = args.map((arg) => `'${arg.replace(/'/g, `'\\''`)}'`).join(" ");
  return spawn("docker", [
    "run", "--rm", ...(input ? ["-i"] : []), ...network, "-e", "DATABASE_URL", IMAGE,
    "sh", "-c", `exec ${tool} ${quoted} --dbname "$DATABASE_URL"`,
  ], { stdio, env: { ...process.env, DATABASE_URL: target.toString() } });
}
