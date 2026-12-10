// Read-only route checks. Never submit an enquiry or send notifications.
import assert from 'node:assert/strict';
const origin = process.env.CHECK_SITE_URL || 'http://localhost:3100';
const paths = ['', '/fleet', '/estimate', '/work', '/safety', '/about', '/helipads', '/faq', '/privacy', '/quote', '/lounge', '/blog', '/services',
  '/services/airport-express', '/services/air-ambulance', '/services/photo-film', '/services/scenic-tour', '/services/special-events', '/services/resort-transfers', '/services/guest-transfers', '/services/hunting'];
for (const locale of ['mn', 'en']) {
  for (const path of paths) {
    const url = `${origin}/${locale}${path}`;
    const response = await fetch(url);
    assert.equal(response.status, 200, `${url}: HTTP ${response.status}`);
    const html = await response.text();
    assert.ok(html.includes('<h1'), `${url}: missing page heading`);
    assert.ok(!html.includes('NEXT_HTTP_ERROR_FALLBACK;500'), `${url}: rendered error boundary`);
    // Optional: run with CHECK_SEO=1 while PUBLIC_SITE_URL is set to an https URL.
    if (process.env.CHECK_SEO === '1' && path !== '/quote') {
      assert.ok(html.includes('rel="canonical"'), `${url}: missing canonical link`);
      assert.ok(html.includes('hrefLang="x-default"'), `${url}: missing hreflang alternates`);
      assert.ok(html.includes('property="og:title"'), `${url}: missing Open Graph title`);
      assert.ok(html.includes('application/ld+json'), `${url}: missing structured data`);
    }
    console.log(`PASS /${locale}${path}`);
  }
}
if (process.env.CHECK_SEO === '1') {
  // Search engines must be allowed in and given the page list once the site address is configured.
  const robots = await (await fetch(`${origin}/robots.txt`)).text();
  assert.ok(/^Allow: \/$/m.test(robots) && !/^Disallow: \/$/m.test(robots), 'robots.txt blocks the whole site');
  assert.ok(robots.includes('Sitemap: '), 'robots.txt does not point at the sitemap');
  const sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
  assert.ok((sitemap.match(/<url>/g) ?? []).length >= paths.length, 'sitemap.xml does not list the public pages');
  console.log('PASS robots.txt and sitemap.xml');
}
const home = await fetch(`${origin}/mn`);
assert.match(home.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/, 'security headers are missing');
assert.equal(home.headers.get('x-powered-by'), null, 'X-Powered-By is exposed');
console.log('PASS security headers');
console.log(`${paths.length * 2} public routes passed. This does not verify live database or email delivery.`);
