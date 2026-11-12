// Read-only route checks. Never submit an enquiry or send notifications.
import assert from 'node:assert/strict';
const origin = process.env.CHECK_SITE_URL || 'http://localhost:3100';
const paths = ['', '/fleet', '/services', '/services/charter', '/services/catering', '/services/photography', '/services/transfers', '/estimate', '/airport-express', '/lounges', '/careers', '/safety', '/about', '/helipads', '/faq', '/privacy', '/quote'];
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
console.log(`${paths.length * 2} public routes passed. This does not verify live database or email delivery.`);
