// Guard: every company photo has its smaller copies. Pages list them in srcset (photoSrcSet in lib/media.ts), so a missing copy
// would show as a broken image on phones. Fix: npm run photos:sizes
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'public', 'img', 'ajet');

test('Every photo in public/img/ajet has its 800 and 1200px copies', () => {
  const photos = readdirSync(folder).filter((name) => name.endsWith('.webp'));
  assert.ok(photos.length > 0, 'no photos found');
  const missing = photos.flatMap((name) => [800, 1200].filter((width) => !existsSync(join(folder, `w${width}`, name))).map((width) => `w${width}/${name}`));
  assert.deepEqual(missing, [], `Missing copies (run npm run photos:sizes): ${missing.join(', ')}`);
});
