-- Partner and investor enquiries from the Work With Us section.
--
-- Both are first contact only: a person or organisation introduces itself and the team answers by phone or email.
-- Investor enquiries are confidential business correspondence, so they are visible to owners only (the admin screen checks the
-- kind). consent records that the visitor agreed to be contacted about their enquiry.

CREATE TABLE business_inquiries (
  id TEXT PRIMARY KEY,
  idempotency_key UUID NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('partner', 'investor')),
  locale TEXT NOT NULL CHECK (locale IN ('mn', 'en')),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 2 AND 80),
  organization TEXT NOT NULL DEFAULT '' CHECK (length(organization) <= 160),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 5 AND 120),
  phone TEXT NOT NULL DEFAULT '' CHECK (length(phone) <= 30),
  interest TEXT NOT NULL DEFAULT '' CHECK (length(interest) <= 120),
  message TEXT NOT NULL CHECK (length(btrim(message)) BETWEEN 5 AND 3000),
  consent INTEGER NOT NULL CHECK (consent = 1),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'closed')),
  staff_note TEXT NOT NULL DEFAULT '' CHECK (length(staff_note) <= 2000),
  updated_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX business_inquiries_status_idx ON business_inquiries (status, created_at DESC);
