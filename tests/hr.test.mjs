// HR rules: what counts as a PDF, safe file names, when a posting is open, and which licences need attention.
import test from 'node:test';
import assert from 'node:assert/strict';
import './helpers/ts-resolve.mjs';

const { looksLikePdf, safeFilename, jobIsOpen, daysUntil, licenceNeedsAttention, MAX_CV_BYTES, applicationStatuses } = await import('../lib/hr-shared.ts');

test('A CV must really start like a PDF, whatever it claims to be', () => {
  assert.equal(looksLikePdf(new TextEncoder().encode('%PDF-1.7\n...')), true);
  assert.equal(looksLikePdf(new TextEncoder().encode('<html><script>alert(1)</script>')), false);
  assert.equal(looksLikePdf(new Uint8Array([0x25, 0x50, 0x44, 0x46])), false, 'too short to be a PDF');
  assert.equal(looksLikePdf(new Uint8Array()), false);
  assert.equal(MAX_CV_BYTES, 3 * 1024 * 1024);
});

test('File names are safe to put in a download header', () => {
  assert.equal(safeFilename('Bat CV.pdf'), 'Bat CV.pdf');
  assert.equal(safeFilename('C:\\Users\\bat\\cv.pdf'), 'cv.pdf');
  assert.equal(safeFilename('../../etc/passwd'), 'passwd.pdf');
  assert.equal(safeFilename('a"b\r\nSet-Cookie: x.pdf'), 'abSet-Cookie x.pdf');
  assert.equal(safeFilename(''), 'cv.pdf');
  assert.equal(safeFilename('cv'), 'cv.pdf');
  assert.ok(safeFilename('x'.repeat(500) + '.pdf').length <= 124);
  assert.doesNotMatch(safeFilename('"><script>.pdf'), /["<>]/);
});

test('A posting is open only when published, and through its deadline day', () => {
  const today = '2026-11-20';
  assert.equal(jobIsOpen({ status: 'open', closesOn: null }, today), true);
  assert.equal(jobIsOpen({ status: 'open', closesOn: '2026-11-20' }, today), true, 'the deadline day itself is still open');
  assert.equal(jobIsOpen({ status: 'open', closesOn: '2026-11-19' }, today), false);
  assert.equal(jobIsOpen({ status: 'draft', closesOn: null }, today), false);
  assert.equal(jobIsOpen({ status: 'closed', closesOn: '2030-01-01' }, today), false);
});

test('Licence dates: expired and the next 60 days need attention', () => {
  const today = '2026-11-20';
  assert.equal(daysUntil('2026-11-30', today), 10);
  assert.equal(daysUntil('2026-11-19', today), -1);
  assert.equal(daysUntil(null, today), null);
  assert.equal(licenceNeedsAttention('2026-11-01', today), true);
  assert.equal(licenceNeedsAttention('2027-01-19', today), true);
  assert.equal(licenceNeedsAttention('2027-01-20', today), false, '61 days away');
  assert.equal(licenceNeedsAttention(null, today), false);
});

test('Applications move through the agreed statuses', () => {
  assert.deepEqual([...applicationStatuses], ['new', 'reviewing', 'interview', 'offer', 'hired', 'rejected']);
});
