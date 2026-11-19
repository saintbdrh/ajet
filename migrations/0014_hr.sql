-- Human resources (Хүний нөөц): job postings, applications with a status flow and private CVs, and staff records.
--
-- Job postings are written by HR (or an owner) and the open ones appear on the public Careers page. A person applies
-- to a posting (or registers general interest) through the existing career form; their CV, if they attach one, is kept
-- in this database (career_files), never in the public file bucket, and is only served to HR and owners.
-- Staff records are internal. Only the new "hr" role and owners can see any of this.

-- The "hr" admin role.
ALTER TABLE admin_users DROP CONSTRAINT admin_users_role_check;
ALTER TABLE admin_users ADD CONSTRAINT admin_users_role_check CHECK (role IN ('owner', 'dispatcher', 'content_editor', 'hr'));
ALTER TABLE admin_user_events DROP CONSTRAINT admin_user_events_role_check;
ALTER TABLE admin_user_events ADD CONSTRAINT admin_user_events_role_check CHECK (role IN ('owner', 'dispatcher', 'content_editor', 'hr'));

CREATE TABLE job_postings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title_mn TEXT NOT NULL CHECK (length(btrim(title_mn)) BETWEEN 1 AND 120),
  title_en TEXT NOT NULL CHECK (length(btrim(title_en)) BETWEEN 1 AND 120),
  department_mn TEXT NOT NULL DEFAULT '' CHECK (length(department_mn) <= 120),
  department_en TEXT NOT NULL DEFAULT '' CHECK (length(department_en) <= 120),
  location_mn TEXT NOT NULL DEFAULT '' CHECK (length(location_mn) <= 120),
  location_en TEXT NOT NULL DEFAULT '' CHECK (length(location_en) <= 120),
  summary_mn TEXT NOT NULL DEFAULT '' CHECK (length(summary_mn) <= 600),
  summary_en TEXT NOT NULL DEFAULT '' CHECK (length(summary_en) <= 600),
  description_mn TEXT NOT NULL DEFAULT '' CHECK (length(description_mn) <= 8000),
  description_en TEXT NOT NULL DEFAULT '' CHECK (length(description_en) <= 8000),
  employment_type TEXT NOT NULL DEFAULT 'full_time' CHECK (employment_type IN ('full_time', 'part_time', 'contract', 'internship')),
  -- draft: not shown; open: shown until the optional deadline; closed: not shown, applications kept.
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  closes_on DATE,
  published_at TIMESTAMPTZ,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX job_postings_status_idx ON job_postings (status, closes_on);

-- Applications are the existing career interests, now optionally for one posting and with an HR status and notes.
ALTER TABLE career_interests ADD COLUMN job_id UUID REFERENCES job_postings(id) ON DELETE SET NULL;
ALTER TABLE career_interests ADD COLUMN status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'interview', 'offer', 'hired', 'rejected'));
ALTER TABLE career_interests ADD COLUMN hr_notes TEXT NOT NULL DEFAULT '' CHECK (length(hr_notes) <= 4000);
ALTER TABLE career_interests ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX career_interests_job_idx ON career_interests (job_id, created_at DESC) WHERE job_id IS NOT NULL;
CREATE INDEX career_interests_status_idx ON career_interests (status, created_at DESC);

-- One private CV (PDF, up to 3 MB) per application. Deleted together with the application.
CREATE TABLE career_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  interest_id UUID NOT NULL UNIQUE REFERENCES career_interests(id) ON DELETE CASCADE,
  filename TEXT NOT NULL CHECK (length(filename) BETWEEN 1 AND 200),
  content_type TEXT NOT NULL CHECK (content_type = 'application/pdf'),
  size_bytes INTEGER NOT NULL CHECK (size_bytes BETWEEN 1 AND 3145728),
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Our own employees and crew, with licence dates so HR can see what is about to expire.
CREATE TABLE staff_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 120),
  role_title TEXT NOT NULL DEFAULT '' CHECK (length(role_title) <= 120),
  phone TEXT NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  email TEXT NOT NULL DEFAULT '' CHECK (length(email) <= 254),
  started_on DATE,
  ended_on DATE,
  licence_name TEXT NOT NULL DEFAULT '' CHECK (length(licence_name) <= 160),
  licence_expires_on DATE,
  notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 4000),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT staff_dates_check CHECK (ended_on IS NULL OR started_on IS NULL OR ended_on >= started_on)
);
CREATE INDEX staff_members_name_idx ON staff_members (lower(full_name));
