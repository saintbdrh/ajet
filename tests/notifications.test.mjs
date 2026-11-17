// Notification building blocks that need no database: Mongolian phone numbers, SMS length and
// cost, the alert texts, the SMS adapter, and date formatting in emails.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { normalizeMnPhone, isMnPhone } = await import('../lib/phone.ts');
const { smsSize, fitSms, fillTemplate } = await import('../lib/sms-text.ts');
const { staffSms, staffEmail, staffEvents, smsTemplateDefaults, smsTemplateKeys } = await import('../lib/notification-templates.ts');
const { smsAdapter, mockSmsTransport, operatorSmsTransport, smsTransportFor, emailAdapter } = await import('../lib/notification-channels.ts');
const { formatDay, formatMoment } = await import('../lib/format.ts');

test('Phone numbers normalize to +976 and 8 digits, and everything else is refused', () => {
  for (const input of ['99112233', '9911 2233', '9911-2233', '+976 9911 2233', '+976-99112233', '976 99112233', '00976 99112233', '(976) 9911-2233', ' 99112233 ']) {
    assert.equal(normalizeMnPhone(input), '+97699112233', `"${input}"`);
  }
  for (const input of ['', '9911223', '991122334', '+97699112', '+7 912 345 6789', '+1 202 555 0100', 'abcdefgh', '+976', '9911 22 33 44', '99112233; DROP TABLE']) {
    assert.equal(normalizeMnPhone(input), null, `"${input}" is not a Mongolian mobile number`);
  }
  assert.ok(isMnPhone('+97699112233'));
  assert.ok(!isMnPhone('99112233') && !isMnPhone('+9769911223') && !isMnPhone('+976991122334'));
});

test('SMS segments: 70 characters in Cyrillic, 160 in Latin, and a longer text costs by part', () => {
  const latin = (n) => 'a'.repeat(n);
  const cyrillic = (n) => 'я'.repeat(n);
  assert.deepEqual(smsSize(latin(160)), { encoding: 'GSM-7', length: 160, segments: 1, perSegment: 160 });
  assert.equal(smsSize(latin(161)).segments, 2);
  assert.equal(smsSize(latin(306)).segments, 2);
  assert.equal(smsSize(latin(307)).segments, 3);
  assert.deepEqual(smsSize(cyrillic(70)), { encoding: 'UCS-2', length: 70, segments: 1, perSegment: 70 });
  assert.equal(smsSize(cyrillic(71)).segments, 2);
  assert.equal(smsSize(cyrillic(134)).segments, 2);
  assert.equal(smsSize(cyrillic(135)).segments, 3);
  // One Cyrillic letter turns the whole message into UCS-2; a GSM extension character counts twice.
  assert.equal(smsSize(`${latin(69)}ө`).encoding, 'UCS-2');
  assert.equal(smsSize(`${latin(79)}ө${latin(0)}`).segments, 2);
  assert.equal(smsSize('[]').length, 4);
  assert.equal(smsSize('').segments, 0);
});

test('Every alert SMS fits in two segments with realistic values, in both languages', (t) => {
  const data = {
    quoteId: 'Q-20261120-AB12CD34', name: 'Бат-Эрдэнэ Жамбалдорж', phone: '+97699112233',
    date: '2026-11-20', route: 'Улаанбаатар → Хөвсгөл', revision: 2, aircraft: 'Airbus EC145',
  };
  const report = [];
  for (const event of staffEvents) {
    for (const locale of ['mn', 'en']) {
      const text = staffSms(event, locale, data);
      const size = smsSize(text);
      report.push(`${event}/${locale}: ${size.length} chars, ${size.segments} segment(s), ${size.encoding}`);
      assert.ok(size.segments >= 1 && size.segments <= 2, `${event}/${locale} is ${size.segments} segments: ${text}`);
      assert.ok(text.includes(data.quoteId), `${event}/${locale} must name the request`);
    }
  }
  t.diagnostic(`SMS cost with realistic values:\n  ${report.join('\n  ')}`);
  console.log(`SMS cost with realistic values:\n  ${report.join('\n  ')}`);
  // The shortest alerts are one segment even in Mongolian.
  assert.equal(smsSize(staffSms('client_approved', 'mn', data)).segments, 1);
  assert.equal(smsSize(staffSms('client_declined', 'mn', data)).segments, 1);
});

test('A long name or an over-long edited template never costs more than two segments', () => {
  const data = { quoteId: 'Q-20261120-AB12CD34', name: 'Х'.repeat(200), phone: '+97699112233', date: '2026-11-20' };
  assert.ok(smsSize(staffSms('request_received', 'mn', data)).segments <= 2);
  const templates = structuredClone(smsTemplateDefaults);
  templates.smsRequestReceived.mn = 'Шинэ хүсэлт {id}. '.repeat(30);
  const text = staffSms('request_received', 'mn', data, templates);
  assert.ok(smsSize(text).segments <= 2);
  assert.ok(text.endsWith('…'));
  assert.equal(fitSms('short'), 'short');
});

test('Edited SMS texts replace the built-in ones; a blank edit falls back to the built-in text', () => {
  const data = { quoteId: 'Q-1', name: 'Бат', phone: '+97699112233', date: '2026-11-20' };
  const edited = structuredClone(smsTemplateDefaults);
  edited.smsRequestReceived.en = 'NEW {id} from {name} ({phone}) on {date}';
  assert.equal(staffSms('request_received', 'en', data, edited), 'NEW Q-1 from Бат (+97699112233) on 2026-11-20');
  edited.smsRequestReceived.en = '   ';
  assert.equal(staffSms('request_received', 'en', data, edited), staffSms('request_received', 'en', data));
  // Every event has a template key, and each key has a text in both languages.
  for (const event of staffEvents) {
    const key = smsTemplateKeys[event];
    assert.ok(smsTemplateDefaults[key].mn.trim() && smsTemplateDefaults[key].en.trim(), `${key} needs both languages`);
  }
  assert.equal(fillTemplate('Hi {name}, {unknown} {id}.', { name: 'A', id: 5 }), 'Hi A, 5.');
});

test('Staff emails list every known fact in the recipient language', () => {
  const data = { quoteId: 'Q-1', name: 'Бат', phone: '+97699112233', service: 'Charter', route: 'UB -> Terelj', date: '2026-11-20', time: '09:00', passengers: 3, requestLocale: 'mn' };
  const en = staffEmail('request_received', 'en', data);
  assert.equal(en.subject, 'Service request Q-1');
  assert.match(en.body, /^Service request Q-1\nName: Бат\nPhone: \+97699112233\nService: Charter\nRoute \/ location: UB -> Terelj\nDate: 2026-11-20 09:00\nPassengers \/ guests: 3\nLanguage: mn$/);
  const mn = staffEmail('client_approved', 'mn', { quoteId: 'Q-1', revision: 2 });
  assert.match(mn.subject, /Q-1/);
  assert.match(mn.body, /2-р хувилбар/);
  assert.doesNotMatch(staffEmail('flight_confirmed', 'en', { quoteId: 'Q-1', service: 'Charter', actor: 'ops@example.com' }).body, /Service: /);
});

test('The SMS adapter refuses numbers that are not +976, reports a missing operator honestly, and uses the mock for tests', async () => {
  const { transport, sent } = mockSmsTransport();
  const adapter = smsAdapter(transport);
  assert.equal(adapter.configured({}), true);
  const env = { SMS_SENDER: 'AJET' };
  assert.deepEqual(await adapter.send({ to: '99112233', subject: '', body: 'hi' }, env), { ok: false, error: 'Not a +976 number.', retryable: false });
  assert.deepEqual(await adapter.send({ to: '+97699112233', subject: '', body: 'hi' }, env), { ok: true });
  assert.deepEqual(sent, [{ to: '+97699112233', text: 'hi', sender: 'AJET' }]);

  const failing = smsAdapter(mockSmsTransport(() => ({ ok: false, error: 'busy', retryable: true })).transport);
  assert.equal((await failing.send({ to: '+97699112233', subject: '', body: 'x' }, env)).retryable, true);
  const throwing = smsAdapter({ name: 'broken', send: async () => { throw new Error('socket hang up'); } });
  assert.deepEqual(await throwing.send({ to: '+97699112233', subject: '', body: 'x' }, env), { ok: false, error: 'socket hang up', retryable: true });

  // Nothing guesses the operator's API: until it is written, sending fails, and says why, without retrying.
  const operator = await operatorSmsTransport().send({ to: '+97699112233', text: 'x', sender: 'AJET' });
  assert.equal(operator.ok, false);
  assert.equal(operator.retryable, false);
  assert.match(operator.error, /not connected/);
});

test('SMS is only active when asked for in settings', () => {
  assert.equal(smsTransportFor({}), null);
  assert.equal(smsTransportFor({ SMS_PROVIDER: 'operator' }), null, 'the operator needs its address, sender and credentials');
  assert.equal(smsTransportFor({ SMS_PROVIDER: 'mock' })?.name, 'mock');
  assert.equal(smsTransportFor({ SMS_PROVIDER: 'operator', SMS_API_BASE_URL: 'https://sms.example', SMS_SENDER: 'AJET', SMS_API_KEY: 'k' })?.name, 'operator');
  assert.equal(smsAdapter().configured({}), false);
  assert.equal(emailAdapter.configured({}), false);
  assert.equal(emailAdapter.configured({ RESEND_API_KEY: 'k', QUOTE_FROM_EMAIL: 'a@b.mn' }), true);
});

test('Dates in messages are read the way people read them, in Ulaanbaatar time', () => {
  assert.equal(formatDay('2026-11-20', 'mn'), '2026 оны 11-р сарын 20, Баасан');
  // Newer locale data writes "Friday, 20 November 2026"; older writes no comma. Either reads correctly.
  assert.match(formatDay('2026-11-20', 'en'), /^Friday,? 20 November 2026$/);
  assert.equal(formatDay('2026-02-31', 'en'), '2026-02-31', 'an impossible date is shown as typed');
  assert.equal(formatDay('soon', 'mn'), 'soon');
  assert.equal(formatMoment('2026-11-20T10:00:00.000Z', 'mn'), '2026 оны 11-р сарын 20, 18:00 (Улаанбаатарын цагаар)');
  assert.equal(formatMoment(new Date('2026-11-20T17:30:00Z'), 'en'), '21 November 2026, 01:30 (Ulaanbaatar time)');
  assert.equal(formatMoment('not a date', 'en'), 'not a date');
});
