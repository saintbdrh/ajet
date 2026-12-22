// The input checks for cards staff add to the home page (lib/home-cards.ts) and for partners (lib/partners.ts), and the ids the figures
// band gives its built-in figures (lib/company-stats.ts), which the website editor's saved order uses.
import test from 'node:test';
import assert from 'node:assert/strict';
await import('./helpers/ts-resolve.mjs');

const { destinationCardSchema, statCardSchema, isHomeCardId, newHomeCardId, homeCardScope } = await import('../lib/home-cards.ts');
const { isLayoutScope, isItemId } = await import('../lib/layout-order.ts');
const { partnerContentSchema, partnerIdFromName, isPartnerPost, isBuiltInPartner, PARTNER_ID_PATTERN, partnerPosts } = await import('../lib/partners.ts');

const panel = {
  title: { mn: 'Хөвсгөл', en: 'Khuvsgul' }, body: { mn: 'Нуурын эрэг.', en: 'The lakeshore.' },
  imageKey: '/img/ajet/ec145-lake-allterrain.webp', focalX: 50, focalY: 50, alt: { mn: '', en: '' }, href: '',
};

test('new card ids never meet a built-in id and fit the saved-order rules', () => {
  for (let n = 0; n < 50; n += 1) {
    const id = newHomeCardId();
    assert.ok(isHomeCardId(id), id);
    assert.ok(isItemId(id), id);
  }
  assert.equal(isHomeCardId('khagiin-khar'), false);
  assert.equal(isHomeCardId('card-'), false);
});

test('each card list is arranged in a layout scope the editor knows', () => {
  for (const scope of Object.values(homeCardScope)) assert.ok(isLayoutScope(scope), scope);
});

test('a destination panel needs both languages and a photo, and its link stays on this site or https', () => {
  assert.ok(destinationCardSchema.safeParse(panel).success);
  assert.ok(destinationCardSchema.safeParse({ ...panel, href: '/mn/estimate' }).success);
  assert.ok(destinationCardSchema.safeParse({ ...panel, href: 'https://example.com/a' }).success);
  assert.ok(destinationCardSchema.safeParse({ ...panel, href: '#contact' }).success);
  for (const href of ['javascript:alert(1)', 'http://example.com', 'www.example.com']) {
    assert.equal(destinationCardSchema.safeParse({ ...panel, href }).success, false, href);
  }
  assert.equal(destinationCardSchema.safeParse({ ...panel, title: { mn: 'Хөвсгөл', en: ' ' } }).success, false);
  assert.equal(destinationCardSchema.safeParse({ ...panel, imageKey: 'https://example.com/a.jpg' }).success, false);
  assert.ok(destinationCardSchema.safeParse({ ...panel, imageKey: 'uploads/123e4567-e89b-12d3-a456-426614174000.webp' }).success);
});

test('a figure needs its number and a caption in both languages', () => {
  assert.ok(statCardSchema.safeParse({ value: '2 000+', label: { mn: 'нислэг', en: 'Flights' } }).success);
  assert.equal(statCardSchema.safeParse({ value: '', label: { mn: 'нислэг', en: 'Flights' } }).success, false);
  assert.equal(statCardSchema.safeParse({ value: '12', label: { mn: 'нислэг', en: '' } }).success, false);
});

test('a partner needs a name; its logos are built-in files or finished uploads', () => {
  assert.ok(partnerContentSchema.safeParse({ name: 'Khan Bank', logo: null, logoLight: null }).success);
  assert.ok(partnerContentSchema.safeParse({ name: 'Khan Bank', logo: '/img/partners/miat.png', logoLight: null }).success);
  assert.equal(partnerContentSchema.safeParse({ name: '', logo: null, logoLight: null }).success, false);
  assert.equal(partnerContentSchema.safeParse({ name: 'X', logo: 'https://example.com/logo.png', logoLight: null }).success, false);
});

test('a partner id comes from its name, Cyrillic names spelled in Latin', () => {
  assert.equal(partnerIdFromName('Khan Bank'), 'khan-bank');
  assert.equal(partnerIdFromName('Хаан банк'), 'khaan-bank');
  assert.equal(partnerIdFromName('Өлзий Түр'), 'ulzii-tur');
  assert.match(partnerIdFromName('!!'), PARTNER_ID_PATTERN);
  assert.match(partnerIdFromName('A'.repeat(80)), PARTNER_ID_PATTERN);
});

test('a post is a partner post when it names a partner, and every built-in partner post names a built-in partner', () => {
  assert.equal(isPartnerPost({ partner: { id: 'miat', name: 'MIAT' } }), true);
  assert.equal(isPartnerPost({ partner: undefined }), false);
  for (const partner of Object.values(partnerPosts)) assert.ok(isBuiltInPartner(partner), partner);
});

test('the built-in figures carry ids the editor can save', async () => {
  const { companyStats } = await import('../lib/company-stats.ts');
  const stats = companyStats({ fact1Value: '10', fact4Value: '5000', fact2Value: '', fact3Value: '' }, 'en');
  assert.deepEqual(stats.map((stat) => stat.id), ['years', 'hours', 'seats', 'aircraft']);
  for (const stat of stats) assert.ok(isItemId(stat.id));
});
