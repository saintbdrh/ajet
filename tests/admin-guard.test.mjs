// Every API handler is guarded on the server: proves 401 without sign-in and 403 for a role that may not use it.
// Each route module is loaded and every exported handler is called for real (no database: a handler that gets past the
// guard answers 503/400, never 401/403). Roles expected per handler are read from its own requireAdmin(...) call, so a
// handler that loses its guard, or a public route that appears without being listed below, fails this test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { root } from './helpers/ts-resolve.mjs';

// Public on purpose; each has its own protection (rate limit, Turnstile, token, cron secret or nothing to protect).
const publicRoutes = new Set([
  'availability', 'careers', 'health', 'inquiry', 'notifications/run', 'quote', 'quote/decision', 'shop/order', 'stats',
]);
const roles = ['dispatcher', 'content_editor', 'hr'];

function routeFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return routeFiles(path);
    return name === 'route.ts' ? [path] : [];
  });
}

const apiDir = join(root, 'app', 'api');
const routes = routeFiles(apiDir).map((file) => ({
  file,
  name: relative(apiDir, file).split(sep).slice(0, -1).join('/'),
  source: readFileSync(file, 'utf8'),
}));

/** The roles each exported handler passes to requireAdmin: "all" for any admin, null when it has no guard. */
function declaredRoles(source) {
  const result = {};
  // Top-level declarations, so `export const POST = saveThing;` can be followed to `async function saveThing(...)`.
  const parts = source.split(/(?=^(?:export )?(?:const|async function|function) [A-Za-z_]\w*\b)/m);
  const named = (name) => parts.find((part) => new RegExp(`^(?:export )?(?:async )?function ${name}\\b`).test(part)) ?? '';
  for (const part of parts) {
    const method = part.match(/^export (?:const|async function|function) (GET|POST|PUT|PATCH|DELETE)\b/)?.[1];
    if (!method) continue;
    const alias = part.match(/^export const \w+ = ([A-Za-z_]\w*);/)?.[1];
    const call = (alias ? named(alias) : part).match(/requireAdmin\(\s*request\s*,\s*\[([^\]]*)\]/);
    if (!call) { result[method] = null; continue; }
    const list = call[1].trim();
    result[method] = list === '' || list.includes('adminRoles') ? 'all' : [...list.matchAll(/["']([a-z_]+)["']/g)].map((m) => m[1]);
  }
  return result;
}

const envKeys = ['NODE_ENV', 'ADMIN_DEV_EMAIL', 'ADMIN_DEV_ROLE', 'ADMIN_DEMO_MODE', 'CF_ACCESS_TEAM_DOMAIN', 'CF_ACCESS_AUD', 'ADMIN_ALLOWED_EMAILS', 'ADMIN_ROLE_MAPPINGS', 'DATABASE_URL'];
function setEnv(values) {
  for (const key of envKeys) delete process.env[key];
  Object.assign(process.env, values);
}
function restoreEnv(saved) {
  for (const key of envKeys) delete process.env[key];
  for (const key of envKeys) if (saved[key] !== undefined) process.env[key] = saved[key];
}

const signedOut = { NODE_ENV: 'production', CF_ACCESS_TEAM_DOMAIN: 'ajet-test.cloudflareaccess.com', CF_ACCESS_AUD: 'test-audience', ADMIN_ALLOWED_EMAILS: 'owner@example.com' };
const signedInAs = (role) => ({ NODE_ENV: 'development', ADMIN_DEV_EMAIL: `${role}@example.com`, ADMIN_DEV_ROLE: role });
const id = '00000000-0000-4000-8000-000000000000';

async function call(handler, method, name) {
  // Same origin, so the answer is about who is asking, not about where the request came from.
  const request = new Request(`https://ajet.example/api/${name.replace(/\[[^\]]+\]/g, id)}`, {
    method,
    headers: { origin: 'https://ajet.example', 'content-type': 'application/json' },
    ...(method === 'GET' ? {} : { body: '{}' }),
  });
  const response = await handler(request, { params: Promise.resolve({ id }) });
  return response.status;
}

test('Every API route is either guarded by requireAdmin or listed as public on purpose', () => {
  const unguarded = [];
  for (const route of routes) {
    const declared = declaredRoles(route.source);
    assert.ok(Object.keys(declared).length > 0, `${route.name} exports no handler`);
    for (const [method, allowed] of Object.entries(declared)) {
      if (allowed === null && !publicRoutes.has(route.name)) unguarded.push(`${method} /api/${route.name}`);
    }
  }
  assert.deepEqual(unguarded, []);
  for (const name of publicRoutes) assert.ok(routes.some((route) => route.name === name), `listed public route ${name} exists`);
});

test('Without a sign-in every guarded handler answers 401; with the wrong role 403; with a right role it gets past the guard', async () => {
  const saved = { ...process.env };
  const checked = [];
  try {
    for (const route of routes) {
      const routeModule = await import(pathToFileURL(route.file).href);
      for (const [method, allowed] of Object.entries(declaredRoles(route.source))) {
        if (allowed === null) continue;
        const handler = routeModule[method];
        assert.equal(typeof handler, 'function', `${method} /api/${route.name} is exported`);
        setEnv(signedOut);
        assert.equal(await call(handler, method, route.name), 401, `${method} /api/${route.name} without sign-in`);
        for (const role of roles) {
          setEnv(signedInAs(role));
          const status = await call(handler, method, route.name);
          if (allowed === 'all' || allowed.includes(role)) {
            assert.ok(status !== 401 && status !== 403, `${method} /api/${route.name} as ${role} should pass the guard, got ${status}`);
          } else {
            assert.equal(status, 403, `${method} /api/${route.name} as ${role}`);
          }
        }
        setEnv(signedInAs('owner'));
        const owner = await call(handler, method, route.name);
        assert.ok(owner !== 401 && owner !== 403, `${method} /api/${route.name} as owner should pass the guard, got ${owner}`);
        checked.push(`${method} /api/${route.name}`);
      }
    }
  } finally {
    restoreEnv(saved);
  }
  assert.ok(checked.length >= 100, `checked ${checked.length} handlers`);
});

test('A mutation from another site, or with no Origin, is refused before any sign-in check', async () => {
  const saved = { ...process.env };
  try {
    setEnv(signedInAs('owner'));
    const { PUT } = await import(pathToFileURL(join(root, 'app', 'api', 'admin', 'content', 'route.ts')).href);
    const cross = await PUT(new Request('https://ajet.example/api/admin/content', { method: 'PUT', headers: { origin: 'https://evil.example' }, body: '{}' }));
    assert.equal(cross.status, 403);
    const missing = await PUT(new Request('https://ajet.example/api/admin/content', { method: 'PUT', body: '{}' }));
    assert.equal(missing.status, 403);
  } finally {
    restoreEnv(saved);
  }
});
