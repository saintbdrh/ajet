// Every photo slot is well formed, has a name in the editor, and is actually shown by a page (so none is dead).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import './helpers/ts-resolve.mjs';

const { defaultMediaSlots, STATIC_IMAGE_PATTERN } = await import('../lib/media.ts');
const { siteSlotDefaults, photoLabels, SLOT_KEY_PATTERN } = await import('../lib/photo-slots.ts');

function sources(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (/\.(ts|tsx)$/.test(name) && !full.endsWith('photo-slots.ts')) out.push(readFileSync(full, 'utf8'));
  }
  return out;
}

test('Slot keys are unique, valid for the API, and every slot has both descriptions and an existing file', () => {
  const keys = defaultMediaSlots.map((slot) => slot.key);
  assert.equal(new Set(keys).size, keys.length, 'duplicate slot key');
  for (const slot of defaultMediaSlots) {
    assert.match(slot.key, SLOT_KEY_PATTERN, `${slot.key}: not a valid key`);
    assert.ok(slot.alt.mn.trim() && slot.alt.en.trim(), `${slot.key}: needs a Mongolian and an English description`);
    assert.match(slot.imageKey, STATIC_IMAGE_PATTERN, `${slot.key}: built-in photo must be a file the API accepts`);
    assert.ok(existsSync(join('public', slot.imageKey)), `${slot.key}: ${slot.imageKey} is missing from public/`);
    assert.ok(slot.focalX >= 0 && slot.focalX <= 100 && slot.focalY >= 0 && slot.focalY <= 100, `${slot.key}: focal point out of range`);
  }
});

test('Every slot has a readable name in the editor', () => {
  for (const slot of defaultMediaSlots) {
    const label = photoLabels[slot.key];
    assert.ok(label?.mn && label?.en, `${slot.key}: add its name to photoLabels in lib/photo-slots.ts`);
  }
});

test('Every page photo slot is used by a page or component', () => {
  const code = sources('.').join('\n');
  // Slots the pages build from an id (home-why-1..3, service-<id>, ...) are found by their shared prefix.
  const dynamic = ['home-why-', 'home-journey-', 'lounge-', 'service-', 'choice-'];
  for (const { key } of siteSlotDefaults) {
    const literal = [`"${key}"`, `'${key}'`, `\`${key}\``].some((needle) => code.includes(needle));
    const prefix = dynamic.find((p) => key.startsWith(p));
    const viaPrefix = prefix && (code.includes(`"${prefix}"`) || code.includes(`\`${prefix}\${`) || code.includes(`'${prefix}'`));
    assert.ok(literal || viaPrefix, `${key}: no page shows this photo`);
  }
});
