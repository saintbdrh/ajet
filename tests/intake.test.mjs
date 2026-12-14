// Public form intake (lib/intake.ts): bodies stop at the limit even without Content-Length; Turnstile checks the host.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { readBody, readJson, verifyTurnstile } = await import('../lib/intake.ts');

/** A POST whose body arrives in chunks with no Content-Length, the way a client can dodge a header-only size check. */
function chunked(parts) {
  const stream = new ReadableStream({ start(controller) { for (const part of parts) controller.enqueue(new TextEncoder().encode(part)); controller.close(); } });
  return new Request('https://ajet.example/api/quote', { method: 'POST', body: stream, duplex: 'half' });
}

test('A body over the limit is refused whether or not it declares its size', async () => {
  assert.equal(await readBody(chunked(['x'.repeat(600), 'x'.repeat(600)]), 1000), null, 'chunked, no Content-Length');
  assert.equal(await readBody(new Request('https://ajet.example/', { method: 'POST', body: 'x'.repeat(1001) }), 1000), null);
  assert.equal(await readBody(new Request('https://ajet.example/', { method: 'POST', headers: { 'content-length': '5000' }, body: 'tiny' }), 1000), null, 'declared too large');
  assert.equal(new TextDecoder().decode(await readBody(chunked(['ab', 'cd']), 1000)), 'abcd');
  assert.equal((await readBody(new Request('https://ajet.example/'), 10)).byteLength, 0, 'no body');
});

test('readJson reports too_large and bad_json instead of throwing', async () => {
  assert.deepEqual(await readJson(chunked(['{"a":', '1}']), 100), { value: { a: 1 } });
  assert.deepEqual(await readJson(chunked(['{"a":']), 100), { error: 'bad_json' });
  assert.deepEqual(await readJson(chunked(['{"a":"', 'x'.repeat(200), '"}']), 100), { error: 'too_large' });
});

test('Turnstile: fails closed in production without a secret, needs a token, and refuses a token solved on another host', async () => {
  const realFetch = globalThis.fetch;
  const nodeEnv = process.env.NODE_ENV;
  let sent;
  globalThis.fetch = async (_url, init) => { sent = Object.fromEntries(init.body); return Response.json({ success: true, hostname: 'ajet.example' }); };
  try {
    process.env.NODE_ENV = 'production';
    assert.equal(await verifyTurnstile('t', '1.2.3.4', undefined, 'ajet.example'), null);
    assert.equal(await verifyTurnstile(undefined, '1.2.3.4', 'secret', 'ajet.example'), false);
    assert.equal(await verifyTurnstile('t', '1.2.3.4', 'secret', 'ajet.example'), true);
    assert.deepEqual(sent, { secret: 'secret', response: 't', remoteip: '1.2.3.4' });
    assert.equal(await verifyTurnstile('t', '1.2.3.4', 'secret', 'other.example'), false, 'token from another host');
    globalThis.fetch = async () => Response.json({ success: false, hostname: 'ajet.example' });
    assert.equal(await verifyTurnstile('t', '1.2.3.4', 'secret', 'ajet.example'), false);
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.equal(await verifyTurnstile('t', '1.2.3.4', 'secret', 'ajet.example'), false, 'unreachable fails closed');
    process.env.NODE_ENV = 'development';
    assert.equal(await verifyTurnstile('t', '1.2.3.4', undefined, 'ajet.example'), true, 'local forms work without a secret');
  } finally {
    globalThis.fetch = realFetch;
    if (nodeEnv === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = nodeEnv;
  }
});
