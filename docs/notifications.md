# Notifications

How the site tells people things, what is guaranteed, and what is still needed from the SMS operator.

## What is sent

| Event | To | Channels |
|---|---|---|
| New request (`request_received`) | Staff | SMS and/or email per recipient, Telegram while it is switched on |
| Client approved / declined a quote | Staff | same |
| Booking confirmed (`flight_confirmed`) | Client, and staff | client: email; staff: as above |
| Offer sent | Client | email only, sent once, never stored (it contains the private link) |
| Merch order request (`shop_order_received`; not sent since the shop's order form was removed in December 2026) | Staff | SMS and/or email per recipient, Telegram while it is switched on |
| Partnership enquiry (`partner_inquiry_received`) | Staff | same |
| Investor enquiry (`investor_inquiry_received`) | Staff ticked for it | SMS (reference only, no name or number) and/or email; never Telegram |

Call sites say what happened, nothing more: `notifyStaff(db, env, event, data)`, `notifyClient(...)`, `sendOfferEmail(...)` in `lib/notifications.ts`. Which channel, language and text is decided there.

## Guarantees

- **Saved first.** Every message is written to `notification_outbox` before anything is sent. A request or an answer is never lost or blocked because a message failed.
- **Retried.** A failed send is retried after 30 s, 2 min, 10 min, 1 h, 6 h (SMS gives up after 4 attempts, email after 6). Retries run when staff open the admin, after each new request, and on the scheduled Cloudflare Worker or a VPS call to `POST /api/notifications/run`.
- **Never twice.** Each message has an idempotency key (event, request, revision, channel, recipient). Submitting the same request again, retrying the event, or two servers running the retry job together cannot send the same message twice.
- **SMS falls back to email.** The first time an SMS fails, the same person gets the alert by email (their own address, otherwise `QUOTE_TO_EMAIL`), once. If the SMS is retried and arrives later, they get both. That is deliberate: a missed alert costs more than a duplicate.
- **Logged.** Every attempt is a row in `quote_notification_attempts`; the owner sees the latest messages and their status on the admin **Notifications** screen.
- **Honest about set-up.** If nobody is set up to receive alerts, `POST /api/quote` still saves the request and answers `notification_not_configured`, so the client is told to keep the reference.

## Setting it up

1. **Recipients** (admin, owners only, Notifications): name, phone (`+976` and 8 digits, any way of typing it), email, language, SMS and/or email, and which events. Until the first recipient is added, alerts go to `QUOTE_TO_EMAIL` as before. New recipients get every event except investor enquiries, which an owner ticks per person; migration 0035 gave everyone who was told about new requests the Merch order and partnership enquiry alerts too. With nobody ticked for an event, it goes to `QUOTE_TO_EMAIL`. Merch orders and enquiries are not quotes, so their outbox rows have no `quote_id`, and their form still succeeds when no alert channel is set up (the order or enquiry is saved and shows in the admin).
2. **SMS texts** (admin, Text, group "Staff alerts"): one per event and language. Placeholders `{id} {name} {phone} {date} {route} {revision} {aircraft}`.
3. **Settings** (server environment, see `.env.example`): `SMS_PROVIDER` (`mock` or `operator`), `SMS_API_BASE_URL`, `SMS_API_KEY` or `SMS_API_USERNAME` + `SMS_API_PASSWORD`, `SMS_SENDER`, and `NOTIFY_CRON_SECRET` for the scheduler.
4. **Scheduler** (safety net for quiet periods), every 1 to 2 minutes:

   - On Cloudflare, deploy the standalone Cron Worker with `npm run cf:deploy:notifications`; it reads the outbox directly and needs its own `DATABASE_URL` (or Hyperdrive) and delivery-channel bindings.
   - On a VPS, schedule a `curl` POST to `/api/notifications/run` with `Authorization: Bearer $NOTIFY_CRON_SECRET`. Store the secret in the service's protected environment, not in the crontab. Without `NOTIFY_CRON_SECRET` the endpoint does not exist.
   - Use one scheduler per database environment. The outbox uses row locks to prevent duplicate sends if jobs overlap.

`SMS_PROVIDER=mock` accepts every SMS and keeps it on the server, so the whole flow can be tried end to end with nothing leaving the building. With no `SMS_PROVIDER`, SMS is off and recipients who chose SMS are emailed instead.

## SMS length and cost

Mongolian Cyrillic is sent as UCS-2: **70 characters per SMS** (67 per part when split). Latin text is 160 (153). One Cyrillic letter turns the whole message into UCS-2, including a Latin name inside it. Texts are cut to at most two segments, and `tests/notifications.test.mjs` prints the segment count of every built-in text with realistic values:

| Alert | Mongolian | English |
|---|---|---|
| New request | 2 segments | 2 segments (a Cyrillic customer name makes it UCS-2) |
| Approved / declined | 1 | 1 |
| Booking confirmed | 1 | 1 |

## TODO: what is needed from the operator before SMS can go live

The operator adapter (`operatorSmsTransport` in `lib/notification-channels.ts`) is a stub that reports "not connected" and does not guess anything. To write and switch it on, get these from the operator:

1. **API documentation**: endpoint URL(s), request and response formats, error codes.
2. **Authentication method**: API key header, basic auth, token exchange, IP allow-list.
3. **Sender**: the dedicated number or sender ID, and whether it must be registered per message.
4. **Delivery reports**: webhook URL format, payload, and how to verify a callback is genuine (then add a route that updates `notification_outbox.status`).
5. **Rate limits**: messages per second and per day, and what a throttled response looks like (it should map to a retryable failure).
6. **Cost**: price per segment, and whether Cyrillic (UCS-2) is billed per 70-character segment.
7. **Reach and rules**: whether numbers on other Mongolian operators are reachable, and any quiet-hours or content rules.

Then: implement `send()` against that API (return `{ ok: false, retryable: true }` for timeouts, 429 and 5xx; `retryable: false` for rejected numbers or content), set `SMS_PROVIDER=operator` and the `SMS_*` settings, and test with the mock transport's test cases against the operator's sandbox.

## Retiring Telegram

Telegram still receives every staff alert while `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` are set, so nothing is lost while SMS is being verified. When SMS has been verified end to end (a real request, an approval, a confirmation, and one forced failure that fell back to email):

1. Remove `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` from the server settings. The alerts stop and nothing else changes.
2. Later, with the owner's approval, delete `telegramAdapter` in `lib/notification-channels.ts`, the two keys in `lib/env.ts`, `telegram` from the channel lists, and add a migration that drops `'telegram'` from the two channel `CHECK` constraints once no rows use it.

## Looking at problems

- Owner: admin, **Notifications**, "Latest messages" (status, attempts, last error).
- Database: `SELECT * FROM notification_outbox WHERE status <> 'sent' ORDER BY id DESC;`
- Re-send now: call the scheduler endpoint, or open the admin.
