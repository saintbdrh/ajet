// Guard: every field on the admin Text screen must change the public site.
//
// A field counts as used when a file reachable from a public page under
// app/[locale] reads it as `cms.<key>` (the value from getSiteText()). Reading
// the built-in dictionaries directly does not count, because that would ignore
// what the client saved.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Resolve the "@/..." alias from tsconfig so the field registry can be imported as-is.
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
const { cmsFields, siteText, isCmsCopyKey } = await import(pathToFileURL(join(root, 'lib/cms-fields.ts')).href);
const keys = cmsFields.map((field) => field.key);

// Keys of the retired homepage layout. Old rows may still exist in site_copy, so
// reusing one of these names would resurrect stale text on a different element.
const retiredKeys = [
  // The blog page's eyebrow (design of December 2026: the page has only its title).
  'blogPageKicker', 'aboutKicker', 'heroLine',
  'heroKicker', 'heroTitle', 'heroSub', 'heroCta2', 'credential1', 'credential2', 'credential3', 'credential4',
  'stat1Value', 'stat1Label', 'stat2Value', 'stat2Label', 'stat3Value', 'stat3Label', 'stat4Value', 'stat4Label',
  'servicesKicker', 'servicesTitle', 'servicesIntro', 'galleryKicker', 'galleryTitle', 'galleryHandle',
  'priceDisclaimer', 'footerNote', 'pendingNote',
  // Removed in the November 2026 simplification (sections no longer on the site).
  'homeRoutesKicker', 'homeRoutesTitle', 'homeRoute1Title', 'homeRoute1Body', 'homeRoute1Link', 'homeRoute2Title', 'homeRoute2Body', 'homeRoute2Link',
  'homeRoute3Title', 'homeRoute3Body', 'homeRoute3Link', 'servicesTransfersLink', 'missionsTitle', 'mission1Title', 'mission1Body', 'mission2Title',
  'mission2Body', 'mission3Title', 'mission3Body', 'pricingBody', 'cabinKicker', 'cabinTitle', 'cabinIntro', 'cabinNote',
  'cabinViewButton', 'cabinExteriorButton', 'cabinStudioLink', 'cabinCare1Title', 'cabinCare1Body', 'cabinCare2Title', 'cabinCare2Body', 'cabinCare3Title',
  'cabinCare3Body', 'toursTitle', 'experiencesKicker', 'experiencesTitle', 'experiencesIntro', 'experience1Title', 'experience1Body', 'experience2Title',
  'experience2Body', 'experience3Title', 'experience3Body', 'navExplore', 'navTours', 'plannerTourLink',
  // Only shown on the separate Lounges and Careers pages, which now redirect to the home Lounge section and Work With Us (November 2026).
  'loungeKicker', 'loungeIntro', 'loungeImage2', 'loungeImage3', 'loungeNote', 'loungeLink', 'careerKicker', 'careerTitle', 'careerIntro',
  // Replaced by the Figma home page design (November 2026).
  'homeKicker', 'homePrimaryCta', 'homeSecondaryCta', 'homeTagline', 'homeServicesKicker', 'homeServicesTitle', 'homeServiceLink', 'homeStatsKicker', 'homeAircraftKicker', 'homeAircraftLink', 'homeEditorialKicker',
  // The footer line under the logo, removed at the owner's request (December 2026).
  'footerTagline',
  // The home sections hidden since the Figma redesign, removed with their fields (December 2026).
  'commKicker', 'commTitle', 'commIntro', 'commExecutiveTitle', 'commExecutiveBody', 'commExecutiveLink', 'commLeisureTitle', 'commLeisureBody',
  'commLeisureLink', 'commPartnerTitle', 'commPartnerBody', 'commPartnerLink', 'commSignatureKicker', 'commSignatureTitle', 'commSignatureIntro',
  'commEscapeTitle', 'commEscapeBody', 'commCelebrationTitle', 'commCelebrationBody', 'commSignatureLink', 'commCareKicker', 'commCareTitle',
  'commCare1Title', 'commCare1Body', 'commCare2Title', 'commCare2Body', 'commCare3Title', 'commCare3Body', 'commCareLink', 'commClosingTitle',
  'commClosingBody', 'commClosingLink', 'homeFactsLabel', 'fact1Label', 'fact2Label', 'fact4Label', 'fact5Value', 'fact5Label', 'fact6Value',
  'fact6Label', 'fact7Value', 'fact7Label', 'fact8Value', 'fact8Label', 'homeAircraftBook', 'homeWhyTitle', 'homeWhy1Title', 'homeWhy1Text',
  'homeWhy2Title', 'homeWhy2Text', 'homeWhy3Title', 'homeWhy3Text', 'homeEditorialTitle', 'homeEditorialBody', 'homeEditorialButton',
  'homeJourneysTitle', 'homeJourney1Title', 'homeJourney1Text', 'homeJourney2Title', 'homeJourney2Text', 'homeJourney3Title', 'homeJourney3Text',
  'homeJourneyLink', 'homeWaysTitle', 'homeWaysIntro', 'homeWaysTransfersBody', 'homeWaysExpressBody', 'homeWaysLakeBody', 'homeSitesTitle',
  'homeSitesIntro',
  // The older /services overview, its four pages and the three-steps block (retired December 2026).
  'servicesPageKicker', 'servicesPageTitle', 'servicesPageIntro', 'serviceCharterBody', 'serviceCharterDetail', 'serviceCateringBody', 'serviceCateringDetail', 'servicePhotographyBody', 'servicePhotographyDetail', 'servicesServiceLink', 'transfersKicker', 'transfersTitle', 'transfersStatus', 'transfersBody', 'transfersAction', 'pricingTitle', 'servicesCtaButton', 'servicesRentalTitle', 'servicesRentalBody', 'servicesRentalButton', 'serviceBackLink', 'serviceRequestButton', 'serviceDetailKicker', 'serviceDetailTitle', 'servicePlanTitle', 'servicePrepCharter1', 'servicePrepCharter2', 'servicePrepCharter3', 'servicePrepCatering1', 'servicePrepCatering2', 'servicePrepCatering3', 'servicePrepPhotography1', 'servicePrepPhotography2', 'servicePrepPhotography3', 'servicePrepTransfers1', 'servicePrepTransfers2', 'servicePrepTransfers3', 'servicePhotographyNote', 'transfersName', 'transfersMetaTitle', 'processKicker', 'processTitle', 'processLink', 'processStep1Title', 'processStep1Body', 'processStep2Title', 'processStep2Body', 'processStep3Title', 'processStep3Body',
  // The older /airport-express page (now a redirect to /services/airport-express) and the footer links removed with it (December 2026).
  'expressName', 'expressTitle', 'expressIntro', 'expressDirections', 'expressRequest', 'expressPickup', 'expressFlightNote',
  'navAirportExpress', 'footerContactLink',
  // The lake band, weather map and blog teaser of the home page, removed with the December 2026 design.
  'homeLakeRoute', 'homeLakeTotal', 'homeLakeCapacity', 'homeLakePerPerson', 'homeLakeCta', 'homeLakeNotice', 'weatherTitle', 'weatherMapLabel', 'weatherNote', 'weatherLink', 'blogSectionTitle', 'blogSectionLink',
  // The aircraft panel's "helicopters in the fleet" row, removed at the owner's request (December 2026).
  'fleetCountLabel',
  // The footer's landing-site and lounge links, removed when the footer was trimmed (December 2026).
  'navLounges', 'navHelipads',
  // The request type names of the step form, retired with the one request form (December 2026).
  'serviceCharterName', 'serviceCateringName', 'servicePhotographyName',
  // The Careers link of the About page, removed with its four page links (the menu says "Work with us" from its own text; December 2026).
  'navCareers',
  // The separate Fleet page and its footer link, removed at the client's request (23 December 2026).
  // The /blog page's introduction, removed with the page (23 December 2026).
  'blogPageIntro',
  // The /helipads page, removed on 25 December 2026 (nothing linked to it; the home page has its landing sites section).
  'padsKicker', 'padsNote', 'destKicker', 'destIntro', 'destTitle', 'ctaButton', 'moreLink',
  'navFleet', 'fleetKicker', 'fleetIntro', 'fleetNoPhoto', 'fleetEmpty', 'fleetGalleryKicker', 'fleetGalleryTitle', 'fleetGalleryHint',
  'guideKicker', 'guideTitle', 'guideLink', 'guide1Question', 'guide1Answer', 'guide2Question', 'guide2Answer', 'guide3Question', 'guide3Answer',
];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

/** Files reachable from the public pages through "@/..." and relative imports. */
function publicSources() {
  const pending = walk(join(root, 'app', '[locale]'));
  const seen = new Set();
  while (pending.length) {
    const file = pending.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const source = readFileSync(file, 'utf8');
    for (const [, specifier] of source.matchAll(/from\s+["']([^"']+)["']/g)) {
      const base = specifier.startsWith('@/') ? join(root, specifier.slice(2))
        : specifier.startsWith('.') ? resolve(dirname(file), specifier) : null;
      if (!base) continue;
      const target = ['', '.ts', '.tsx'].map((ext) => base + ext).find((path) => existsSync(path) && statSync(path).isFile());
      if (target) pending.push(target);
    }
  }
  // The registry and admin files define or label keys; they never display them.
  return [...seen].filter((file) => !/lib[\\/](cms-fields|admin-[\w-]+)\.ts$/.test(file));
}

test('Text screen keys are unique, restorable and never reuse retired names', () => {
  assert.ok(keys.length > 100, `expected the full field list, found ${keys.length}`);
  assert.equal(new Set(keys).size, keys.length, 'duplicate key in lib/cms-fields.ts');
  for (const key of keys) assert.match(key, /^[A-Za-z0-9]+$/, `${key}: history restore only accepts letters and digits`);
  for (const key of retiredKeys) assert.ok(!keys.includes(key), `${key} is retired; choose a new name`);
});

test('Every field has a Mongolian and English default, except contact details and the facts band', () => {
  for (const field of cmsFields) {
    // Facts 1–4 carry the client's figures; facts 5–8 stay blank until the owner supplies more. Social links stay blank until known.
    if (field.key === 'contactPhone' || field.key === 'contactEmail' || /^fact[1-8](Value|Label)$/.test(field.key) || /^social[A-Z]/.test(field.key)) continue;
    assert.ok(field.defaults.mn.trim(), `${field.key}: missing Mongolian default`);
    assert.ok(field.defaults.en.trim(), `${field.key}: missing English default`);
  }
});

test('Overrides replace defaults; blank and retired values fall back safely', () => {
  const text = siteText('en', { homeTitle: 'Edited title', homeIntro: '   ', heroTitle: 'Stale row' });
  assert.equal(text.homeTitle, 'Edited title');
  assert.equal(text.homeIntro, cmsFields.find((field) => field.key === 'homeIntro').defaults.en);
  assert.equal('heroTitle' in text, false);
  assert.equal(isCmsCopyKey('heroTitle'), false);
  assert.deepEqual(Object.keys(siteText('mn')).sort(), [...keys].sort());
});

test('Every staff SMS text on the Text screen is the one the notification code reads', async () => {
  const { smsTemplateKeys, smsTemplateDefaults } = await import(pathToFileURL(join(root, 'lib/notification-templates.ts')).href);
  const staffFields = cmsFields.filter((field) => field.group === 'staffAlerts').map((field) => field.key).sort();
  assert.deepEqual(staffFields, Object.values(smsTemplateKeys).sort(), 'the Text screen and lib/notification-templates.ts disagree');
  for (const field of cmsFields.filter((item) => item.group === 'staffAlerts')) {
    assert.deepEqual(field.defaults, smsTemplateDefaults[field.key], `${field.key}: default differs from the built-in SMS text`);
  }
});

test('Every field in lib/cms-fields.ts is read by a public page or component', () => {
  const files = publicSources();
  const sources = files.map((file) => readFileSync(file, 'utf8')).join('\n');
  // Staff SMS texts are used by the server (lib/notifications.ts reads them from site_copy), not by a page.
  // The test above this one checks them against the notification code, so a typo cannot hide here.
  const serverOnly = new Set(cmsFields.filter((field) => field.group === 'staffAlerts').map((field) => field.key));
  // The company statistics on the home page read their figures by key (lib/company-stats.ts: value: "fact1Value", captionOf).
  const statsSource = readFileSync(join(root, 'lib', 'company-stats.ts'), 'utf8');
  const readByStats = (key) => sources.includes('companyStats(') && new RegExp(`["']${key}["']`).test(statsSource);
  const unused = keys.filter((key) => !serverOnly.has(key) && !readByStats(key) && !new RegExp(`\\bcms\\??\\.${key}\\b`).test(sources));
  assert.deepEqual(unused, [], `Not shown on the public site (read it as cms.<key> or remove the field): ${unused.join(', ')}\nScanned ${files.length} files, e.g. ${files.slice(0, 3).map((file) => relative(root, file)).join(', ')}`);
});

// Facts 1–4 ship with the figures the client supplied (shown on every database, editable on the Text screen). Fact 3's figure
// ("100%" flight record) ships blank since December 2026: an absolute claim the site cannot back up; its caption stays, so the owner can
// fill in a figure that can be supported. The captions of facts 1, 2 and 4 are fixed in lib/company-stats.ts.
const clientFacts = { fact1Value: '25+', fact2Value: '2', fact3Value: '', fact4Value: '10,000+' };
test('Facts 1–4 ship with the client figures', () => {
  for (const [key, value] of Object.entries(clientFacts)) {
    const field = cmsFields.find((item) => item.key === key);
    assert.ok(field, `${key} exists`);
    assert.deepEqual(field.defaults, { mn: value, en: value });
  }
  const caption = cmsFields.find((item) => item.key === 'fact3Label');
  assert.ok(caption?.defaults.mn.trim() && caption.defaults.en.trim(), 'fact3Label: caption in both languages');
});
