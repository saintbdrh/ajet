# Launch checklist

Two parts: **A** the real information only the company can supply, and **B** a dress rehearsal on a staging copy. Nothing here is filled in by the developer: certificate details, prices and safety claims stay placeholders until a real, checked value is entered through the admin.

## A. Facts to collect (owner)

Tick when the real value is in the admin and a second person has checked it.

### Trust and safety (shown publicly, so each must be exact)
- [ ] Air operator certificate (AOC): number, issuing authority, valid until. Scan received December 2026 and shown on the Safety page: AT-015, Civil Aviation Authority of Mongolia, issued 2023-12-28, valid until 2026-12-31 (renewal needed; a second person still to check)
- [ ] Maintenance organisation approval (AMO): number, authority, valid until
- [ ] Insurance: insurer, type of cover (do not publish an amount unless the policy says so)
- [ ] Crew: number of pilots, licence types, and what may be said about their experience
- [ ] Safety statement: what the company actually does (checks, weather limits, "when we don't fly") approved by the operations manager
- [ ] Years in operation: "20 жил" is confirmed; add only other figures that are real and checkable (Text screen, Key facts)

### Aircraft (Aircraft screen; stays hidden until marked verified)
For each helicopter: name, seats, range, cruise speed, source document or URL, at least two real photos.
- [ ] Aircraft 1 ______ verified   - [ ] Aircraft 2 ______ verified   - [ ] Aircraft 3 ______ verified

### Prices (Prices and Routes screens)
- [ ] Per route or per flight hour price, with currency, and whether it may be shown publicly
- [ ] Lake tour package price and party size (currently 10,500 USD / 8 people: confirm or change)
- [ ] Waiting time, return flight, extra stop and cancellation terms (wording for the offer "terms" box)

### Places and routes (Routes and Destinations screens)
- [ ] Heliports and landing sites with verified coordinates (coordinates are never guessed)
- [ ] Popular routes with real flight times
- [ ] Destination photos you have the right to use

### Contact and legal
- [ ] Office phone, email, address, opening hours
- [ ] Privacy policy and terms reviewed by someone qualified
- [ ] Who receives alerts: names, +976 numbers, emails (Notifications screen)

### People
- [ ] Add every staff member on the Users screen with name, email, phone, role and language; also allow each email in Cloudflare Access
- [ ] Customer list: enter earlier flights by hand for the best-known customers (Customers screen)
- [ ] Open positions, if any (Human resources)

## B. Dress rehearsal (on staging, with test data)

Use a staging database and staging settings, never production. Use your own email and phone as the "client".

### Setup
- [ ] `npm run db:migrate` applied on staging (migrations up to 0016)
- [ ] Settings present: `DATABASE_URL`, Turnstile site and secret key, `RESEND_API_KEY`, `QUOTE_FROM_EMAIL`, `PUBLIC_SITE_URL`, Cloudflare Access values, `ADMIN_ALLOWED_EMAILS`, storage keys
- [ ] A backup was taken (`npm run db:dump`) and a restore into an empty database was tried once

### Steps (write down what actually happened)
1. [ ] Open the site on a phone, in Mongolian, then English. Anything overlapping or cut off?
2. [ ] Use the planner and the home request bar; submit a request with the Turnstile check on.
3. [ ] The staff alert arrives (Telegram now; SMS only once the operator's details are connected). Time it: ____ seconds
4. [ ] Sign in to the admin through Cloudflare Access with a non-owner account (a dispatcher). Is Today correct?
5. [ ] Start review, write the "request received" email to yourself in Mongolian and English. Does it arrive? Is the reply address the sender?
6. [ ] Prepare the offer and send it. Open the private link on a phone; approve it.
7. [ ] Confirm the flight (aircraft with enough seats, verified). Then complete it; check the customer's flight count went up.
8. [ ] Submit a second request that you decline, and one the client declines. Do the states and emails look right?
9. [ ] Submit a job application with a real PDF; open it as HR; send the interview invitation email.
10. [ ] Edit a sentence and replace a photo with the on-site editor; publish; check the public page changes.
11. [ ] Force a failure: wrong email address, then a stopped database. Does the person see a clear message and is nothing lost?
12. [ ] Try to open `/admin` and the admin APIs signed out, and as a content editor: refused?

### Pass rule
Every step works, nothing shows a placeholder to a visitor, and every public claim has a source recorded above.

## C. Watch three outsiders
Ask three people who don't work here to find prices, request a flight and say whether they would trust the company. Watch silently; note where they hesitate. Fix the top three things, then repeat.

## D. After launch
- [ ] Submit the sitemap; check the Mongolian pages in Google
- [ ] Add analytics for request-form drop-off
- [ ] Check the failed-notifications count on Today every morning for the first week
