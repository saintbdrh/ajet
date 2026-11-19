-- Admin profiles, editable email templates, and a log of the emails staff send from the admin.
--
--  * admin_profiles: name, phone and language of everyone who signs in to the admin (the access list itself stays in
--    admin_users and the server settings), so people are recognisable and emails can be signed by name.
--  * email_templates: wording owners changed; the built-in templates (both languages) live in lib/email-templates.ts and are
--    used wherever nothing is saved here.
--  * staff_messages: every email a person sends from a request, a customer or an application, with its outcome. It holds personal
--    data, so it is erased with the customer or application it belongs to.

CREATE TABLE admin_profiles (
  email TEXT PRIMARY KEY CHECK (email = lower(btrim(email))),
  full_name TEXT NOT NULL DEFAULT '' CHECK (length(full_name) <= 120),
  phone TEXT NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  locale TEXT NOT NULL DEFAULT 'mn' CHECK (locale IN ('mn', 'en')),
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE email_templates (
  key TEXT NOT NULL CHECK (key ~ '^[a-z0-9_]{2,40}$'),
  locale TEXT NOT NULL CHECK (locale IN ('mn', 'en')),
  subject TEXT NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 200),
  body TEXT NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 4000),
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (key, locale)
);

CREATE TABLE staff_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL CHECK (kind IN ('quote', 'customer', 'application')),
  ref_id TEXT NOT NULL CHECK (length(ref_id) BETWEEN 1 AND 80),
  locale TEXT NOT NULL CHECK (locale IN ('mn', 'en')),
  to_email TEXT NOT NULL CHECK (length(to_email) BETWEEN 3 AND 254),
  subject TEXT NOT NULL CHECK (length(subject) BETWEEN 1 AND 200),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 4000),
  sent_by TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  error TEXT NOT NULL DEFAULT '' CHECK (length(error) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX staff_messages_ref_idx ON staff_messages (kind, ref_id, created_at DESC);
