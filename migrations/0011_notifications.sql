-- Reliable notifications: a queue with retry, SMS as a channel, and recipients managed in the admin.

-- SMS joins email and Telegram in the per-request delivery log.
ALTER TABLE quote_notification_attempts DROP CONSTRAINT quote_notification_attempts_channel_check;
ALTER TABLE quote_notification_attempts ADD CONSTRAINT quote_notification_attempts_channel_check
  CHECK (channel IN ('telegram', 'email', 'sms'));

-- Every message is saved here before it is sent (lib/notifications.ts).
CREATE TABLE notification_outbox (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  quote_id TEXT REFERENCES quotes(id) ON DELETE CASCADE,
  event TEXT NOT NULL,
  audience TEXT NOT NULL CHECK (audience IN ('staff', 'client')),
  channel TEXT NOT NULL CHECK (channel IN ('sms', 'email', 'telegram')),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  -- event + request + revision + channel + recipient: queuing the same message twice is a no-op.
  idempotency_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 6 CHECK (max_attempts > 0),
  next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- Set while one server is sending the message, so another does not send it too.
  locked_until TIMESTAMPTZ,
  last_error TEXT NOT NULL DEFAULT '',
  provider_message_id TEXT,
  -- Email to send to the same person if this (SMS) message fails: {"to", "subject", "body"}.
  fallback JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  sent_at TIMESTAMPTZ
);

CREATE INDEX notification_outbox_due_idx ON notification_outbox (next_attempt_at) WHERE status = 'pending';
CREATE INDEX notification_outbox_quote_idx ON notification_outbox (quote_id, id DESC);

-- Staff who receive alerts, and for which events (admin: Notifications).
CREATE TABLE notification_recipients (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  -- Always +976 and 8 digits (lib/phone.ts), or empty.
  phone TEXT NOT NULL DEFAULT '' CHECK (phone = '' OR phone ~ '^\+976[0-9]{8}$'),
  email TEXT NOT NULL DEFAULT '' CHECK (email = '' OR (email = lower(btrim(email)) AND email ~ '^[^@[:space:]]+@[^@[:space:]]+$')),
  locale TEXT NOT NULL DEFAULT 'mn' CHECK (locale IN ('mn', 'en')),
  sms INTEGER NOT NULL DEFAULT 1 CHECK (sms IN (0, 1)),
  email_enabled INTEGER NOT NULL DEFAULT 0 CHECK (email_enabled IN (0, 1)),
  events JSONB NOT NULL DEFAULT '["request_received", "client_approved", "client_declined", "flight_confirmed"]'::jsonb
    CHECK (jsonb_typeof(events) = 'array'),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (phone <> '' OR email <> ''),
  CHECK (sms = 0 OR phone <> ''),
  CHECK (email_enabled = 0 OR email <> '')
);
