-- Request throttling shared by every app instance (Workers isolates, several VPS processes).
-- `key` is a SHA-256 hash of the client address, never the address itself.
-- Fixed windows; rows older than a day are deleted by the app as it goes.

CREATE TABLE rate_limits (
  bucket TEXT NOT NULL,
  key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL,
  hits INTEGER NOT NULL DEFAULT 1 CHECK (hits > 0),
  PRIMARY KEY (bucket, key, window_start)
);

CREATE INDEX rate_limits_window_idx ON rate_limits (window_start);
