-- Staff accounts managed from the admin "Users" screen (owners only).
-- Cloudflare Access (or another identity provider) still decides who can sign in at all;
-- this table assigns the role. Emails in the ADMIN_ALLOWED_EMAILS / ADMIN_ROLE_MAPPINGS
-- settings keep working and take precedence, so a deployment can never lock itself out.

CREATE TABLE admin_users (
  email TEXT PRIMARY KEY CHECK (email = lower(btrim(email)) AND email ~ '^[^@[:space:]]+@[^@[:space:]]+$'),
  role TEXT NOT NULL CHECK (role IN ('owner', 'dispatcher', 'content_editor')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Who changed which account, and how. Kept when an account is deactivated.
CREATE TABLE admin_user_events (
  id BIGSERIAL PRIMARY KEY,
  email TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('added', 'role_changed', 'deactivated', 'reactivated')),
  role TEXT NOT NULL CHECK (role IN ('owner', 'dispatcher', 'content_editor')),
  actor TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX admin_user_events_email_idx ON admin_user_events (email, created_at DESC);
