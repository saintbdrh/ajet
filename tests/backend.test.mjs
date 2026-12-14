// Backend portability guards: the development admin sign-in can never apply outside `next dev`.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { devAdmin, isAdminRole } = await import('../lib/admin-dev.ts');

test('Development sign-in only works under next dev', () => {
  const settings = { ADMIN_DEV_EMAIL: 'Editor@Example.com', ADMIN_DEV_ROLE: 'content_editor' };
  assert.deepEqual(devAdmin(settings, 'development'), { email: 'editor@example.com', role: 'content_editor' });
  for (const nodeEnv of ['production', 'test', undefined, '', 'Development']) {
    assert.equal(devAdmin(settings, nodeEnv), null, `must be ignored when NODE_ENV=${nodeEnv}`);
  }
});

test('Development sign-in needs a valid email and role', () => {
  assert.equal(devAdmin({}, 'development'), null);
  assert.equal(devAdmin({ ADMIN_DEV_EMAIL: '  ' }, 'development'), null);
  assert.equal(devAdmin({ ADMIN_DEV_EMAIL: 'not-an-email' }, 'development'), null);
  assert.equal(devAdmin({ ADMIN_DEV_EMAIL: 'a@b.mn', ADMIN_DEV_ROLE: 'superuser' }, 'development'), null);
  assert.deepEqual(devAdmin({ ADMIN_DEV_EMAIL: 'a@b.mn' }, 'development'), { email: 'a@b.mn', role: 'owner' });
  assert.ok(isAdminRole('dispatcher'));
  assert.ok(!isAdminRole('admin'));
});

// lib/admin-access.ts imports siblings without an extension, as the app does; resolve them to .ts here.
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('./') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL?.endsWith('.ts')) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return next(candidate.href, context);
    }
    return next(specifier, context);
  },
});
const { parseSettingsAccess, settingsRole, planUserChange } = await import('../lib/admin-access.ts');

test('Settings access: an email needs to be both allowed and mapped', () => {
  const access = parseSettingsAccess('Boss@a.mn, ops@a.mn', 'boss@a.mn:owner,ops@a.mn:dispatcher,ghost@a.mn:owner');
  assert.equal(settingsRole(access, 'boss@a.mn'), 'owner');
  assert.equal(settingsRole(access, 'OPS@a.mn'), 'dispatcher');
  assert.equal(settingsRole(access, 'ghost@a.mn'), null, 'mapped but not allowed');
  assert.ok('error' in parseSettingsAccess('a@b.mn', 'a@b.mn:superuser'));
  assert.deepEqual([...parseSettingsAccess('', '').allowed], []);
});

test('User changes keep owners and the settings safe', () => {
  const access = parseSettingsAccess('boss@a.mn', 'boss@a.mn:owner');
  const none = parseSettingsAccess('', '');
  const stored = [{ email: 'owner2@a.mn', role: 'owner', active: true }, { email: 'ed@a.mn', role: 'content_editor', active: true }];
  const plan = (actor, change, users = stored, acc = access) => planUserChange(actor, change, users, acc);

  assert.deepEqual(plan('owner2@a.mn', { email: 'New@A.mn ', role: 'dispatcher', active: true }), { action: 'added' });
  assert.deepEqual(plan('owner2@a.mn', { email: 'ed@a.mn', role: 'dispatcher', active: true }), { action: 'role_changed' });
  assert.deepEqual(plan('owner2@a.mn', { email: 'ed@a.mn', role: 'content_editor', active: false }), { action: 'deactivated' });
  assert.deepEqual(plan('owner2@a.mn', { email: 'ed@a.mn', role: 'content_editor', active: true }), { action: null }, 'no-op');
  assert.ok('error' in plan('owner2@a.mn', { email: 'boss@a.mn', role: 'dispatcher', active: true }), 'settings accounts are read-only');
  assert.ok('error' in plan('owner2@a.mn', { email: 'owner2@a.mn', role: 'dispatcher', active: true }), 'no self-demotion');
  assert.ok('error' in plan('owner2@a.mn', { email: 'nobody@a.mn', role: 'owner', active: false }), 'unknown account');
  assert.ok('error' in plan('owner2@a.mn', { email: 'bad', role: 'owner', active: true }), 'invalid email');
  // Without a settings owner, the last stored owner can't be removed by someone else either.
  assert.ok('error' in plan('dev@a.mn', { email: 'owner2@a.mn', role: 'owner', active: false }, stored, none), 'last owner stays');
  assert.deepEqual(plan('dev@a.mn', { email: 'owner2@a.mn', role: 'owner', active: false }, stored, access), { action: 'deactivated' }, 'settings owner remains');
  // A fresh setup with no owner anywhere can still add its first accounts.
  assert.deepEqual(plan('dev@a.mn', { email: 'ed@a.mn', role: 'content_editor', active: true }, [], none), { action: 'added' });
  assert.ok('error' in plan('dev@a.mn', { email: 'owner2@a.mn', role: 'dispatcher', active: true }, stored, none), 'demoting the last owner');
});

const { clientIp } = await import('../lib/rate-limit.ts');

test('Visitor address comes only from the configured proxy header', () => {
  const request = (headers) => new Request('http://site.test/api/quote', { headers });
  assert.equal(clientIp(request({ 'cf-connecting-ip': '203.0.113.7', 'x-forwarded-for': '1.1.1.1' }), {}), '203.0.113.7', 'Cloudflare by default');
  assert.equal(clientIp(request({ 'x-forwarded-for': '1.1.1.1' }), {}), 'unknown', 'an unconfigured header is not trusted');
  assert.equal(clientIp(request({ 'x-real-ip': ' 198.51.100.9 ' }), { CLIENT_IP_HEADER: 'X-Real-IP' }), '198.51.100.9');
  // With x-forwarded-for, a visitor can prepend anything; only the entry added by our proxy (last) counts.
  assert.equal(clientIp(request({ 'x-forwarded-for': '6.6.6.6, 198.51.100.9' }), { CLIENT_IP_HEADER: 'x-forwarded-for' }), '198.51.100.9');
});

test('Combined roles only add the listed roles, never owner', async () => {
  const { hasRole, cleanExtraRoles } = await import('../lib/admin-dev.ts');
  const both = { role: 'dispatcher', extraRoles: ['content_editor'] };
  assert.ok(hasRole(both, 'dispatcher') && hasRole(both, 'content_editor'));
  assert.ok(!hasRole(both, 'hr') && !hasRole(both, 'owner'), 'nothing beyond the main role and its extras');
  assert.ok(['dispatcher', 'content_editor', 'hr', 'owner'].every((role) => hasRole({ role: 'owner' }, role)), 'owners pass every check');
  assert.ok(!hasRole({ role: 'hr' }, 'dispatcher'), 'no extras means the main role only');
  assert.deepEqual(cleanExtraRoles('dispatcher', ['owner', 'dispatcher', 'hr', 'hr', 'superuser', 7, null]), ['hr'], 'owner, the main role, repeats and unknown values are dropped');
  assert.deepEqual(cleanExtraRoles('owner', ['hr']), [], 'an owner has no extras');
  assert.deepEqual(cleanExtraRoles('hr', null), []);
});

test('Development sign-in can try combined roles', () => {
  const dev = (role) => devAdmin({ ADMIN_DEV_EMAIL: 'a@b.mn', ADMIN_DEV_ROLE: role }, 'development');
  assert.deepEqual(dev('dispatcher,content_editor'), { email: 'a@b.mn', role: 'dispatcher', extraRoles: ['content_editor'] });
  assert.deepEqual(dev('dispatcher, hr ,content_editor'), { email: 'a@b.mn', role: 'dispatcher', extraRoles: ['hr', 'content_editor'] });
  assert.equal(dev('dispatcher,owner'), null, 'owner can never be an extra');
  assert.equal(dev('dispatcher,superuser'), null);
  assert.deepEqual(dev('owner,hr'), { email: 'a@b.mn', role: 'owner' }, 'an owner needs no extras');
});

test('Client demo mode sends no email, SMS or Telegram, and is off unless set to "1"', async () => {
  const { channelAdapters } = await import('../lib/notification-channels.ts');
  const adapters = channelAdapters();
  const demo = { ADMIN_DEMO_MODE: '1', PUBLIC_SITE_URL: 'https://ajet-preview.example.workers.dev', RESEND_API_KEY: 'test-key', QUOTE_FROM_EMAIL: 'team@example.com' };
  for (const channel of ['email', 'sms', 'telegram']) {
    assert.equal(adapters[channel].configured(demo), false, `${channel} reports not set up in demo`);
    const result = await adapters[channel].send({ to: 'client@example.com', subject: 'Offer', body: 'Test' }, demo);
    assert.equal(result.ok, false, `${channel} sends nothing in demo`);
    assert.equal(result.retryable, false);
  }
  assert.equal(adapters.email.configured({ ...demo, ADMIN_DEMO_MODE: '' }), true, 'without the switch, email works as before');
  assert.equal(adapters.email.configured({ ...demo, ADMIN_DEMO_MODE: 'true' }), true, 'only the exact value "1" switches demo on');
});

test('Demo mode works only on a preview host, so the real site can never be opened to every visitor', async () => {
  const { demoMode } = await import('../lib/admin-dev.ts');
  for (const url of ['https://ajet-preview.tenger-air-ub.workers.dev', 'http://localhost:3000', 'http://127.0.0.1:3100']) {
    assert.equal(demoMode({ ADMIN_DEMO_MODE: '1', PUBLIC_SITE_URL: url }), true, url);
  }
  for (const url of ['https://ajet.mn', 'https://www.ajet.mn', 'https://workers.dev.ajet.mn', 'https://evilworkers.dev', '', undefined, 'not a url']) {
    assert.equal(demoMode({ ADMIN_DEMO_MODE: '1', PUBLIC_SITE_URL: url }), false, String(url));
  }
  assert.equal(demoMode({ ADMIN_DEMO_MODE: '0', PUBLIC_SITE_URL: 'http://localhost:3000' }), false);

  // End to end: the admin sign-in ignores the switch on a real domain and asks for Cloudflare Access instead.
  const keys = ['NODE_ENV', 'ADMIN_DEMO_MODE', 'PUBLIC_SITE_URL', 'CF_ACCESS_TEAM_DOMAIN', 'CF_ACCESS_AUD', 'ADMIN_ALLOWED_EMAILS', 'ADMIN_DEV_EMAIL'];
  const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    Object.assign(process.env, { NODE_ENV: 'production', ADMIN_DEMO_MODE: '1', CF_ACCESS_TEAM_DOMAIN: 'ajet-test.cloudflareaccess.com', CF_ACCESS_AUD: 'aud', ADMIN_ALLOWED_EMAILS: 'owner@example.com' });
    delete process.env.ADMIN_DEV_EMAIL;
    const { authorizeAdmin } = await import('../lib/admin.ts');
    process.env.PUBLIC_SITE_URL = 'https://ajet.mn';
    assert.deepEqual(await authorizeAdmin(new Headers()), { status: 401, error: 'Authentication required.' });
    process.env.PUBLIC_SITE_URL = 'https://ajet-preview.tenger-air-ub.workers.dev';
    assert.equal((await authorizeAdmin(new Headers())).role, 'owner');
  } finally {
    for (const key of keys) if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
  }
});
