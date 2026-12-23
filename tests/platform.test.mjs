// Search-engine files and response headers: the settings that decide whether the site can be found and framed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { publicSiteUrl } from '../lib/site-url.ts';
import { charterServicePaths, extraSitemapPaths, sitemapEntries, sitemapPaths } from '../lib/sitemap-paths.ts';
import { securityHeaders } from '../lib/security-headers.ts';
import { getSettingsFromBindings } from '../lib/env.ts';

const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('robots.txt and the sitemap read the site address per request, not at build time', () => {
  // A build without PUBLIC_SITE_URL (Docker image, Workers deploy) used to bake in "Disallow: /" and an empty sitemap.
  for (const file of ['app/robots.ts', 'app/sitemap.ts']) {
    assert.match(source(file), /export const dynamic = "force-dynamic"/, `${file} must not be prerendered`);
  }
});

test('The site address only counts when it is a real https origin', () => {
  const read = (value) => { process.env.PUBLIC_SITE_URL = value; return publicSiteUrl()?.href ?? null; };
  const before = process.env.PUBLIC_SITE_URL;
  try {
    assert.equal(read('https://ajet.example/some/path?x=1'), 'https://ajet.example/');
    for (const bad of ['', 'http://ajet.example', 'https://localhost:3000', 'https://user:pw@ajet.example', 'not a url']) {
      assert.equal(read(bad), null, `"${bad}" must not activate SEO`);
    }
  } finally {
    if (before === undefined) delete process.env.PUBLIC_SITE_URL; else process.env.PUBLIC_SITE_URL = before;
  }
});

test('Worker settings override process settings, while blank bindings use the process fallback', () => {
  const before = {
    PUBLIC_SITE_URL: process.env.PUBLIC_SITE_URL,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
  };
  try {
    process.env.PUBLIC_SITE_URL = 'https://fallback.example';
    process.env.RESEND_API_KEY = 'fallback-key';
    const settings = getSettingsFromBindings({ PUBLIC_SITE_URL: 'https://worker.example', RESEND_API_KEY: ' ' });
    assert.equal(settings.PUBLIC_SITE_URL, 'https://worker.example');
    assert.equal(settings.RESEND_API_KEY, 'fallback-key');
  } finally {
    for (const [key, value] of Object.entries(before)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test('Every service of the Services section has its page in the sitemap', () => {
  // The ids come from the CharterServiceId type in lib/charter-services.ts; each one is a page at /services/<id>, except the car service (request form only).
  const union = source('lib/charter-services.ts').match(/export type CharterServiceId = ([^;]+);/)[1];
  const ids = [...union.matchAll(/"([a-z-]+)"/g)].map((match) => match[1]).map((id) => `/services/${id}`).sort();
  assert.deepEqual([...charterServicePaths].sort(), ids);
});

test('Sitemap lists every public page in all three languages and leaves the quote form out', () => {
  assert.deepEqual(sitemapEntries(null), []);
  const entries = sitemapEntries(new URL('https://ajet.example'));
  assert.equal(entries.length, (sitemapPaths.length + extraSitemapPaths.length) * 3);
  assert.ok(entries.some((entry) => entry.url === 'https://ajet.example/en/work') && entries.some((entry) => entry.url === 'https://ajet.example/mn/shop'));
  assert.ok(entries.some((entry) => entry.url === 'https://ajet.example/mn'));
  assert.ok(entries.every((entry) => !entry.url.includes('/quote') && !entry.url.includes('/admin')));
  const about = entries.find((entry) => entry.url === 'https://ajet.example/en/about');
  assert.deepEqual(about.alternates.languages, { mn: 'https://ajet.example/mn/about', en: 'https://ajet.example/en/about', 'zh-Hans': 'https://ajet.example/zh/about' });
});

test('Every response forbids framing and content sniffing', () => {
  const header = (name) => securityHeaders.find((item) => item.key === name)?.value ?? '';
  assert.match(header('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.equal(header('X-Frame-Options'), 'DENY');
  assert.equal(header('X-Content-Type-Options'), 'nosniff');
  assert.match(header('Strict-Transport-Security'), /max-age=\d{8}/);
  assert.ok(header('Referrer-Policy'));
  assert.match(source('next.config.ts'), /poweredByHeader: false/);
  assert.match(source('next.config.ts'), /securityHeaders/);
});
