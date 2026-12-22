// Guard for "All other text" on the admin Text screen (lib/ui-text-registry.ts, lib/ui-text-catalog.ts):
// every built-in dictionary is offered once, under a stable key that never clashes with a named Text field,
// saved wording reaches the dictionary and removing it brings the default back, and public components keep
// their wording in dictionaries rather than writing Mongolian straight into the markup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { root } from './helpers/ts-resolve.mjs';

const { uiTextFields, uiTextSections, isUiTextKey } = await import('../lib/ui-text-catalog.ts');
const { applyUiText, registeredUiText } = await import('../lib/ui-text-registry.ts');
const { cmsFields } = await import('../lib/cms-fields.ts');
const { quickBookText } = await import('../lib/text/quick-book.ts');

test('every offered string has one key, made of letters and digits, apart from the named fields', () => {
  const keys = uiTextFields.map((field) => field.key);
  // A rough floor that catches the catalog failing to load; retired wording is removed, so the count can go down.
  assert.ok(keys.length > 900, `only ${keys.length} strings offered`);
  assert.equal(new Set(keys).size, keys.length, 'duplicate keys');
  for (const key of keys) assert.match(key, /^ui[A-Z][A-Za-z0-9]*$/);
  for (const field of cmsFields) assert.equal(isUiTextKey(field.key), false, `${field.key} is both a named field and a ui key`);
});

test('every dictionary has a section name on the admin screen', () => {
  for (const source of new Set(registeredUiText().map((leaf) => leaf.source))) assert.ok(uiTextSections[source], `no section name for ${source}`);
});

test('every lib/text dictionary is loaded by the catalog', () => {
  const catalog = readFileSync(join(root, 'lib/ui-text-catalog.ts'), 'utf8');
  for (const file of readdirSync(join(root, 'lib/text'))) {
    const name = file.replace(/\.ts$/, '');
    assert.ok(catalog.includes(`import "@/lib/text/${name}";`), `lib/text/${file} is not imported by lib/ui-text-catalog.ts`);
    assert.match(readFileSync(join(root, 'lib/text', file), 'utf8'), /registerUiText\(/, `lib/text/${file} does not register`);
  }
});

test('saved wording replaces the default and removing it puts the default back', () => {
  const field = uiTextFields.find((item) => item.source === 'quickBook' && item.defaults.mn === quickBookText.mn.passengers);
  assert.ok(field, 'passenger label not offered');
  applyUiText('mn', { [field.key]: 'Хэдэн хүн' });
  assert.equal(quickBookText.mn.passengers, 'Хэдэн хүн');
  applyUiText('mn', { [field.key]: '   ' });
  assert.equal(quickBookText.mn.passengers, field.defaults.mn, 'blank counts as unset');
  applyUiText('mn', {});
  assert.equal(quickBookText.mn.passengers, field.defaults.mn);
});

test('placeholders such as {n} exist in both languages', () => {
  for (const field of uiTextFields.filter((item) => item.languages.length === 2)) {
    const names = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort().join();
    assert.equal(names(field.defaults.mn), names(field.defaults.en), `${field.key}: ${field.defaults.mn} / ${field.defaults.en}`);
  }
});

// Mongolian dates are built from numbers with grammatical suffixes ("2026 оны 12-р сарын 10"), and the language switch
// shows the other language's own short name; those are formatting, not wording an editor would change.
const allowed = [/оны \$\{/, /-р сар/, /^МН$/];
const publicCode = ['components/home', 'components/booking', 'components/sections', 'app/[locale]',
  'components/SiteHeader.tsx', 'components/SiteFooter.tsx', 'components/LangSwitch.tsx', 'components/QuoteResponse.tsx',
  'components/LakeTour.tsx', 'components/FlightPlanner.tsx', 'components/PlannerMap.tsx', 'components/AircraftGallery.tsx',
  'components/shop/ShopCarousel.tsx', 'components/Value.tsx'];
const files = (path) => (statSync(path).isDirectory() ? readdirSync(path).flatMap((name) => files(join(path, name))) : /\.tsx?$/.test(path) ? [path] : []);

test('public components keep their wording in dictionaries', () => {
  const found = [];
  for (const file of publicCode.flatMap((path) => files(join(root, path)))) {
    for (const match of readFileSync(file, 'utf8').matchAll(/"([^"\n]*[Ѐ-ӿ][^"\n]*)"|'([^'\n]*[Ѐ-ӿ][^'\n]*)'|`([^`\n]*[Ѐ-ӿ][^`\n]*)`/g)) {
      const text = match[1] ?? match[2] ?? match[3];
      if (!allowed.some((pattern) => pattern.test(text))) found.push(`${file.slice(root.length + 1)}: ${text}`);
    }
  }
  assert.deepEqual(found, [], 'move these into a lib/text dictionary (see lib/text/page-text.ts)');
});
