-- Combined roles: a staff account keeps its main role and may also act as a dispatcher, content editor or HR.
--
-- Owners set this on the admin Users screen. Owner is never an extra (an owner already passes every check), and the
-- server only ever reads known roles from here (lib/admin-dev.ts cleanExtraRoles), so this only widens access in the
-- ways listed. A change of extras is recorded in admin_user_events as 'role_changed', with the extras at that time.

ALTER TABLE admin_users ADD COLUMN extra_roles TEXT[] NOT NULL DEFAULT '{}'
  CHECK (extra_roles <@ ARRAY['dispatcher', 'content_editor', 'hr']::text[]);

ALTER TABLE admin_user_events ADD COLUMN extra_roles TEXT[] NOT NULL DEFAULT '{}';
