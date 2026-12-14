import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { elementStyleBatchSchema, normalizeElementStyle } = await import('../lib/element-styles.ts');

const change = (style, target = 'text:home.hero.title:0') => ({
  page: '/',
  target,
  style,
});

test('style API accepts bounded text and image controls', () => {
  assert.equal(elementStyleBatchSchema.safeParse({
    changes: [
      change({ kind: 'text', align: 'center', size: 250, bold: true, x: -600, y: 600 }),
      change({ kind: 'image', width: 200, position: 'right', x: 600, y: -600 }, 'photo:home-dest-0:1'),
      change({ kind: 'text', size: 50 }, 'text:home.hero.title:1'),
      change({ kind: 'text', size: 300 }, 'text:home.hero.title:2'),
      change({ kind: 'image', width: 20 }, 'photo:home-dest-0:2'),
      change(null, 'text:home.hero.title:3'),
    ],
  }).success, true);
});

test('style API rejects out-of-range values, unknown properties, invalid pages, and kind mismatches', () => {
  for (const invalid of [
    { ...change({ kind: 'text', size: 301 }), },
    { ...change({ kind: 'image', width: 19 }, 'photo:home-dest-0:1') },
    { ...change({ kind: 'text', x: 601 }) },
    { ...change({ kind: 'text', color: 'red' }) },
    { ...change({ kind: 'image', position: 'top' }, 'photo:home-dest-0:1') },
    { ...change({ kind: 'image', width: 80 }) },
    { ...change({ kind: 'text', align: 'center' }), page: '/quote?admin=1' },
  ]) {
    assert.equal(elementStyleBatchSchema.safeParse({ changes: [invalid] }).success, false);
  }
  assert.equal(elementStyleBatchSchema.safeParse({
    changes: [change({ kind: 'text', align: 'center' }), change(null)],
  }).success, false);
});

test('default values normalize away so reset removes the stored style', () => {
  assert.equal(normalizeElementStyle({ kind: 'text', size: 100, x: 0, y: 0 }), null);
  assert.equal(normalizeElementStyle({ kind: 'image', width: 100, x: 0 }), null);
  // A narrowed photo sits at the start of its box by default, so "center" must be kept.
  assert.deepEqual(normalizeElementStyle({ kind: 'image', width: 70, position: 'center' }), { kind: 'image', width: 70, position: 'center' });
  assert.deepEqual(normalizeElementStyle({ kind: 'text', align: 'center', size: 150 }), {
    kind: 'text', align: 'center', size: 150,
  });
});
