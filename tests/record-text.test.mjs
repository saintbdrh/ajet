import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { setLocalized, replaceParagraph, serviceTexts, withParagraphs, SERVICE_TEXT_PATH, CARD_TEXT_PATH } = await import('../lib/record-text.ts');

const service = {
  title: { mn: 'Нэр', en: 'Name' }, tagline: { mn: 'Т', en: 'T' }, body: { mn: 'Нэг.\n\nХоёр.', en: 'One.\n\nTwo.' }, note: { mn: '', en: '' },
  facts: [{ label: { mn: 'Х', en: 'L' }, value: { mn: 'У', en: 'V' } }],
  groups: [{ label: { mn: 'Б', en: 'G' }, items: [{ mn: 'а', en: 'a' }, { mn: 'б', en: 'b' }] }],
  details: { paragraphs: [{ mn: 'Д', en: 'D' }], list: [{ mn: 'ж', en: 'l' }] },
};

test('a path changes one language of one wording and leaves the record as it was', () => {
  const next = setLocalized(service, 'groups.0.items.1', 'en', 'B!');
  assert.equal(next.groups[0].items[1].en, 'B!');
  assert.equal(next.groups[0].items[1].mn, 'б');
  assert.equal(service.groups[0].items[1].en, 'b', 'the original is not changed');
  assert.equal(setLocalized(service, 'facts.0.value', 'mn', 'Шинэ').facts[0].value.mn, 'Шинэ');
});

test('a paragraph path replaces only that paragraph', () => {
  assert.equal(setLocalized(service, 'body#1', 'en', 'Second.').body.en, 'One.\n\nSecond.');
  assert.equal(replaceParagraph('One.\n\nTwo.', 5, 'x'), null, 'a paragraph that is gone is refused');
  assert.equal(replaceParagraph('Only', null, 'All new'), 'All new');
});

test('a path that leads nowhere is refused', () => {
  assert.equal(setLocalized(service, 'groups.3.items.0', 'en', 'x'), null);
  assert.equal(setLocalized(service, 'facts.0', 'en', 'x'), null, 'not a { mn, en } text');
});

test('every listed wording has a path the API accepts', () => {
  const paths = serviceTexts(service).map(([path]) => path);
  assert.ok(paths.includes('details.list.0') && paths.includes('groups.0.label'));
  for (const path of paths) assert.match(path, SERVICE_TEXT_PATH);
  for (const [suffix] of withParagraphs(service.body.en)) assert.match(`body${suffix}`, SERVICE_TEXT_PATH);
  assert.deepEqual(withParagraphs('One.\n\nTwo.').map(([suffix]) => suffix), ['', '#0', '#1']);
  assert.match('label', CARD_TEXT_PATH);
  assert.doesNotMatch('constructor', SERVICE_TEXT_PATH);
});
