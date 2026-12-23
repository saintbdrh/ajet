// The Chinese pages (/zh) look up the English wording in lib/zh-phrases.ts (lib/zh.ts). Built-in English with no Chinese line would
// show in English there, so every built-in string must have one. Run `node scripts/zh-missing.mjs` to list what is missing.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { root } from './helpers/ts-resolve.mjs';

const { zhPhrases } = await import('../lib/zh-phrases.ts');
const { zhOf, loc } = await import('../lib/zh.ts');

test('every built-in English text has its Chinese', () => {
  const out = execFileSync(process.execPath, ['scripts/zh-missing.mjs'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  assert.deepEqual(JSON.parse(out), [], 'add these lines to lib/zh-phrases.ts');
});

test('Chinese keeps the placeholders of the English', () => {
  for (const [english, chinese] of Object.entries(zhPhrases)) {
    const marks = (text) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
    assert.deepEqual(marks(chinese), marks(english), english);
  }
});

test('long texts are put into Chinese paragraph by paragraph, unknown English stays as it is', () => {
  const [first, second] = Object.keys(zhPhrases).filter((text) => text.length > 40).slice(0, 2);
  assert.equal(zhOf(`${first}\r\n\r\n${second}`), `${zhPhrases[first]}\n\n${zhPhrases[second]}`);
  assert.equal(zhOf('A sentence nobody translated.'), 'A sentence nobody translated.');
  assert.equal(loc({ mn: 'Нүүр', en: 'Home' }, 'zh'), zhPhrases.Home);
  assert.equal(loc({ mn: 'Нүүр', en: 'Home' }, 'mn'), 'Нүүр');
});
