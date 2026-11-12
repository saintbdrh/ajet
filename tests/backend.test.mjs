// Backend portability guards: the development admin sign-in can never apply outside `next dev`.
import test from 'node:test';
import assert from 'node:assert/strict';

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
