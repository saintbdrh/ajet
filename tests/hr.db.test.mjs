// HR against a real Postgres (lib/hr.ts, migration 0014): the hr role, which postings visitors see, applications with
// private CVs, and erasing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabaseUrl, createTestDatabase } from './helpers/test-db.mjs';

const { getOpenJobs, listJobs, listApplications, listStaff, ulaanbaatarToday } = await import('../lib/hr.ts');

const skip = !testDatabaseUrl && 'TEST_DATABASE_URL is not set';
function suite(name, run) {
  test(name, { skip }, async () => {
    const database = await createTestDatabase();
    try { await run(database); } finally { await database.close(); }
  });
}

const addJob = (pool, title, status, closesOn = null) => pool.query(
  `INSERT INTO job_postings (title_mn, title_en, status, closes_on, published_at, created_by)
   VALUES ($1, $1, $2, $3, CASE WHEN $2 = 'open' THEN now() END, 'hr@example.com') RETURNING id`, [title, status, closesOn],
).then((result) => result.rows[0].id);
let counter = 0;
const addApplication = (pool, jobId = null, extra = '') => pool.query(
  `INSERT INTO career_interests (id, locale, full_name, email, phone, area, experience, job_id) VALUES (gen_random_uuid(), 'mn', $1, $2, '99112233', 0, $3, $4) RETURNING id`,
  [`Applicant ${++counter}${extra}`, `a${counter}@example.com`, 'Pilot, 3000 hours', jobId],
).then((result) => result.rows[0].id);
const pdf = Buffer.from('%PDF-1.7\n%test\n');

suite('The hr role can be given to an admin user, and a made-up role cannot', async ({ pool }) => {
  await pool.query(`INSERT INTO admin_users (email, role, active, created_by, updated_by) VALUES ('hr@example.com', 'hr', 1, 'owner@example.com', 'owner@example.com')`);
  await assert.rejects(pool.query(`INSERT INTO admin_users (email, role, active, created_by, updated_by) VALUES ('x@example.com', 'hacker', 1, 'owner@example.com', 'owner@example.com')`), /admin_users_role_check/);
});

suite('Visitors see only open postings that have not passed their deadline', async ({ db, pool }) => {
  const today = ulaanbaatarToday();
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  await addJob(pool, 'Draft role', 'draft');
  await addJob(pool, 'Closed role', 'closed');
  await addJob(pool, 'Open role', 'open');
  await addJob(pool, 'Open until today', 'open', today);
  await addJob(pool, 'Expired role', 'open', yesterday);
  const shown = (await getOpenJobs(db)).map((job) => job.titleEn).sort();
  assert.deepEqual(shown, ['Open role', 'Open until today']);
  assert.equal((await listJobs(db)).length, 5, 'HR sees every posting');
});

suite('Applications carry their posting, status and CV, and can be filtered', async ({ db, pool }) => {
  const jobId = await addJob(pool, 'Pilot', 'open');
  const forJob = await addApplication(pool, jobId);
  const general = await addApplication(pool);
  await pool.query(`INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES ($1, 'cv.pdf', 'application/pdf', $2, $3)`, [forJob, pdf.length, pdf]);
  await pool.query(`UPDATE career_interests SET status = 'interview', hr_notes = 'Strong' WHERE id = $1`, [forJob]);

  const all = await listApplications(db);
  assert.equal(all.length, 2);
  const mine = all.find((item) => item.id === forJob);
  assert.equal(mine.jobTitle, 'Pilot'); assert.equal(mine.hasCv, true); assert.equal(mine.status, 'interview'); assert.equal(mine.hrNotes, 'Strong');
  assert.equal(all.find((item) => item.id === general).jobTitle, null);
  assert.equal((await listApplications(db, { job: 'general' })).length, 1);
  assert.equal((await listApplications(db, { job: jobId })).length, 1);
  assert.equal((await listApplications(db, { status: 'interview' })).length, 1);
  assert.equal((await listApplications(db, { search: 'applicant 2' })).length, 1);
  assert.equal((await listApplications(db, { status: 'not-a-status' })).length, 2, 'an unknown status is ignored, not used in SQL');
  assert.equal((await listJobs(db))[0].applications, 1);
});

suite('A CV must be a PDF of at most 3 MB, one per application, and goes with the application', async ({ pool }) => {
  const id = await addApplication(pool);
  await assert.rejects(pool.query(`INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES ($1, 'cv.exe', 'application/x-msdownload', 4, $2)`, [id, Buffer.from('MZ..')]), /career_files_content_type_check/);
  await assert.rejects(pool.query(`INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES ($1, 'big.pdf', 'application/pdf', 3145729, $2)`, [id, pdf]), /career_files_size_bytes_check/);
  await pool.query(`INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES ($1, 'cv.pdf', 'application/pdf', $2, $3)`, [id, pdf.length, pdf]);
  await assert.rejects(pool.query(`INSERT INTO career_files (interest_id, filename, content_type, size_bytes, data) VALUES ($1, 'again.pdf', 'application/pdf', $2, $3)`, [id, pdf.length, pdf]), /career_files_interest_id_key/);
  await pool.query('DELETE FROM career_interests WHERE id = $1', [id]);
  assert.equal((await pool.query('SELECT count(*)::int AS n FROM career_files')).rows[0].n, 0, 'erasing the application erases the CV');
});

suite('Removing a posting keeps its applications, which become general interest', async ({ db, pool }) => {
  const jobId = await addJob(pool, 'Engineer', 'draft');
  const application = await addApplication(pool, jobId);
  await pool.query('DELETE FROM job_postings WHERE id = $1', [jobId]);
  const [item] = await listApplications(db);
  assert.equal(item.id, application);
  assert.equal(item.jobId, null);
});

suite('Staff: current people first, and a leaving date before the start date is refused', async ({ db, pool }) => {
  await pool.query(`INSERT INTO staff_members (full_name, started_on, licence_name, licence_expires_on, created_by) VALUES ('Dolgor', '2020-01-01', 'ATPL', '2027-06-01', 'hr@example.com')`);
  await pool.query(`INSERT INTO staff_members (full_name, started_on, ended_on, created_by) VALUES ('Ariun', '2019-01-01', '2021-01-01', 'hr@example.com')`);
  await pool.query(`INSERT INTO staff_members (full_name, licence_expires_on, created_by) VALUES ('Bat', '2026-12-31', 'hr@example.com')`);
  const names = (await listStaff(db)).map((person) => `${person.fullName}:${person.active}`);
  assert.deepEqual(names, ['Bat:true', 'Dolgor:true', 'Ariun:false'], 'current staff by nearest licence expiry, then those who left');
  await assert.rejects(pool.query(`INSERT INTO staff_members (full_name, started_on, ended_on, created_by) VALUES ('X', '2024-01-01', '2023-01-01', 'hr')`), /staff_dates_check/);
});
