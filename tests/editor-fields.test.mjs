// Guard: the on-site editor must be able to name every page and every copy field.
//
// The editor binds what the page renders to CMS keys by matching text, so it needs a complete
// field list and a page → copy-group map. A new public page that is missing from the map still
// works (its text binds), but duplicate strings can no longer be told apart, so this test keeps
// the map in step with the sitemap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Same "@/..." resolution as tests/cms-fields-used.test.mjs, so the TS modules import as-is.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      const base = join(root, specifier.slice(2));
      const file = ['.ts', '.tsx', '/index.ts'].map((ext) => base + ext).find(existsSync);
      if (file) return next(pathToFileURL(file).href, context);
    }
    return next(specifier, context);
  },
});

const load = (path) => import(pathToFileURL(join(root, path)).href);
const { cmsFields, siteText } = await load('lib/cms-fields.ts');
const { editorFields, editorRecordFields, editorGroupForPath, editorPageGroups, editorPages } = await load('lib/editor-fields.ts');
const { sitemapPaths } = await load('lib/sitemap-paths.ts');
const { cmsGroups } = await load('lib/cms-fields.ts');

test('every sitemap page has a copy group', () => {
  for (const path of sitemapPaths) {
    assert.ok(editorGroupForPath(path), `no copy group for ${path || "/"} — add it to editorPageGroups`);
  }
  assert.ok(editorGroupForPath('/quote'), 'no copy group for the quote form');
});

test('the page switcher lists every page once, with a label', () => {
  for (const locale of ['mn', 'en']) {
    const pages = editorPages(locale);
    assert.equal(pages.length, sitemapPaths.length + 1, 'the quote form should be listed too');
    assert.equal(new Set(pages.map((page) => page.path)).size, pages.length, 'duplicate path in the page switcher');
    for (const page of pages) {
      assert.ok(page.label.trim(), `empty label for ${page.path || "/"}`);
      assert.ok(cmsGroups.includes(page.group), `unknown group ${page.group} for ${page.path || "/"}`);
    }
  }
});

test('every CMS field is exposed to the editor, with its current and default text', () => {
  for (const locale of ['mn', 'en']) {
    const text = siteText(locale);
    const fields = editorFields(locale, text);
    assert.equal(fields.length, cmsFields.length);
    assert.equal(new Set(fields.map((field) => field.key)).size, fields.length, 'duplicate field key');
    for (const field of fields) {
      assert.equal(field.value, text[field.key] ?? '', `wrong current value for ${field.key}`);
      // contactPhone and contactEmail ship empty on purpose: the site hides unset contact details.
      assert.equal(typeof field.defaultValue, 'string', `no built-in default for ${field.key}`);
      assert.ok(field.label.includes(field.groupLabel), `label for ${field.key} should name its section`);
    }
  }
});

test('public database names get stable live-editor targets for each locale', () => {
  const services = [{ id: 'airport-express', title: { mn: 'Нисэх буудлын нислэг', en: 'Airport express' } }];
  const aircraft = [{ id: 'ec145', name: 'Airbus EC145' }];
  const destinations = [{ id: 'terelj', name: { mn: 'Тэрэлж', en: 'Terelj' } }];
  const places = [
    { id: 'city-pad', nameMn: 'Хотын буух талбай', nameEn: 'City pad', isPublished: true },
    { id: 'hidden-pad', nameMn: 'Нууц', nameEn: 'Hidden', isPublished: false },
  ];

  const fields = editorRecordFields('mn', services, aircraft, destinations, places);
  assert.deepEqual(fields.map((field) => field.key), [
    'db:service:airport-express:title:mn',
    'db:aircraft:ec145:name',
    'db:destination:terelj:name:mn',
    'db:route-place:city-pad:name:mn',
  ]);
  assert.deepEqual(fields.map((field) => field.value), [
    'Нисэх буудлын нислэг',
    'Airbus EC145',
    'Тэрэлж',
    'Хотын буух талбай',
  ]);
  assert.equal(fields.every((field) => field.group === 'record' && field.record), true);

  const english = editorRecordFields('en', services, aircraft, destinations, places);
  assert.equal(english[0].value, 'Airport express');
  assert.deepEqual(english[0].record, { type: 'service', id: 'airport-express', locale: 'en' });
});
