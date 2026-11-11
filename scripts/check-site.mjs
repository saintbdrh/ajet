// Read-only route checks. Never submit an enquiry or send notifications.
import assert from 'node:assert/strict';
const origin = process.env.CHECK_SITE_URL || 'http://localhost:3100';
const paths = ['', '/fleet', '/services', '/services/charter', '/services/catering', '/services/photography', '/services/transfers', '/estimate', '/destinations', '/airport-express', '/lounges', '/careers', '/safety', '/about', '/helipads', '/faq', '/privacy', '/quote'];
for (const locale of ['mn', 'en']) {
  for (const path of paths) {
    const url = `${origin}/${locale}${path}`;
    const response = await fetch(url);
    assert.equal(response.status, 200, `${url}: HTTP ${response.status}`);
    const html = await response.text();
    assert.ok(html.includes('<h1'), `${url}: missing page heading`);
    assert.ok(!html.includes('NEXT_HTTP_ERROR_FALLBACK;500'), `${url}: rendered error boundary`);
    console.log(`PASS /${locale}${path}`);
  }
}
console.log('36 public routes passed. This does not verify live database or email delivery.');
