// Email templates staff use (lib/email-templates.ts): both languages, only known placeholders, no promises or links.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { mailTemplates, mailPlaceholders, templatesFor, findTemplate, renderTemplate, unknownPlaceholders, resolveTemplate } = await import('../lib/email-templates.ts');
const { welcomeEmail } = await import('../lib/staff-mail.ts');

test('Every template exists in Mongolian and English and uses only known placeholders', () => {
  assert.ok(mailTemplates.length >= 9);
  const keys = new Set();
  for (const template of mailTemplates) {
    assert.ok(!keys.has(template.key), `${template.key} is unique`);
    keys.add(template.key);
    assert.match(template.key, /^[a-z0-9_]{2,40}$/, 'fits the database key rule');
    for (const locale of ['mn', 'en']) {
      assert.ok(template.label[locale].trim(), `${template.key} label ${locale}`);
      assert.ok(template.subject[locale].trim(), `${template.key} subject ${locale}`);
      assert.ok(template.body[locale].trim(), `${template.key} body ${locale}`);
      assert.deepEqual(unknownPlaceholders(`${template.subject[locale]}\n${template.body[locale]}`), [], `${template.key} ${locale}`);
      assert.ok(template.subject[locale].length <= 200 && template.body[locale].length <= 4000);
    }
    assert.match(template.body.mn, /[а-яөү]/i, `${template.key} Mongolian body is Cyrillic`);
    assert.ok(template.body.mn.includes('{staff}') && template.body.en.includes('{staff}'), `${template.key} is signed by the sender`);
  }
});

test('There are templates for every kind of person staff write to', () => {
  assert.ok(templatesFor('quote').length >= 5);
  assert.ok(templatesFor('customer').length >= 2);
  assert.deepEqual(templatesFor('application').map((template) => template.key).sort(), ['application_interview', 'application_not_selected', 'application_received']);
  assert.equal(findTemplate('quote_received').kind, 'quote');
  assert.equal(findTemplate('nope'), undefined);
});

test('Built-in wording makes no promises about prices or times and carries no links', () => {
  for (const template of mailTemplates) {
    for (const locale of ['mn', 'en']) {
      const text = `${template.subject[locale]}\n${template.body[locale]}`;
      assert.doesNotMatch(text, /https?:\/\//i, `${template.key} has no link (offer links go through the offer email only)`);
      assert.doesNotMatch(text, /\b(USD|MNT|EUR)\b|₮|\$|\d+\s*(hours?|minutes?|цаг|минут)/i, `${template.key} promises no price or time`);
    }
  }
});

test('Placeholders are filled; a missing value is empty and an unknown word is left as typed', () => {
  assert.equal(renderTemplate('Hello {name}, {reference}', { name: 'Бат', reference: 'Q-1' }), 'Hello Бат, Q-1');
  assert.equal(renderTemplate('Date: {date}.', {}), 'Date: {date}.', 'a placeholder that was never given stays visible so it is noticed');
  assert.equal(renderTemplate('Date: {date}.', { date: '' }), 'Date: .', 'but an empty value empties it');
  assert.equal(renderTemplate('{nmae}', { name: 'x' }), '{nmae}');
  assert.deepEqual(unknownPlaceholders('{name} {nmae} {nmae} {foo}'), ['nmae', 'foo']);
  assert.deepEqual(unknownPlaceholders('plain text'), []);
  assert.ok(mailPlaceholders.includes('staff'));
});

test('A saved version wins over the built-in one, per language', () => {
  const template = findTemplate('quote_thanks');
  assert.deepEqual(resolveTemplate(template, 'en', null), { subject: template.subject.en, body: template.body.en, custom: false });
  const saved = resolveTemplate(template, 'mn', { subject: 'S', body: 'B' });
  assert.deepEqual(saved, { subject: 'S', body: 'B', custom: true });
});

test('The welcome email is in the person\'s language and has no password or private link', () => {
  const mn = welcomeEmail('mn', { name: 'Бат', role: 'Диспетчер', staff: 'Дорж', siteUrl: 'https://ajet.example/' });
  const en = welcomeEmail('en', { name: 'Bat', role: 'Dispatcher', staff: 'Dorj', siteUrl: 'https://ajet.example/' });
  assert.match(mn.subject, /тавтай морил/i);
  assert.match(en.subject, /welcome/i);
  assert.ok(mn.body.includes('Бат') && mn.body.includes('Дорж') && mn.body.includes('Диспетчер'));
  assert.ok(en.body.includes('https://ajet.example/admin'), 'one clean sign-in address');
  for (const text of [mn.body, en.body]) assert.doesNotMatch(text, /password|нууц үг|token/i);
});
