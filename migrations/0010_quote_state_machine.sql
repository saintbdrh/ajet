-- The request lifecycle enforced in the database (mirrors lib/quote-state.ts).
-- Any UPDATE that changes quotes.status must be one of the listed pairs; anything else is refused.

CREATE TABLE quote_status_transitions (
  from_status TEXT NOT NULL,
  to_status TEXT NOT NULL,
  PRIMARY KEY (from_status, to_status)
);

INSERT INTO quote_status_transitions (from_status, to_status) VALUES
  ('requested', 'in_review'),
  ('requested', 'closed'),
  ('in_review', 'quoted'),
  ('in_review', 'closed'),
  ('quoted', 'approved'),
  ('quoted', 'declined'),
  ('quoted', 'expired'),
  ('quoted', 'closed'),
  ('approved', 'confirmed'),
  ('approved', 'closed'),
  ('declined', 'closed'),
  ('expired', 'closed'),
  ('confirmed', 'completed');

CREATE FUNCTION enforce_quote_status_transition() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     -- Escape hatch for a deliberate data repair or a migration rollback, set per transaction:
     --   SELECT set_config('app.allow_status_repair', 'on', true);
     AND COALESCE(current_setting('app.allow_status_repair', true), '') <> 'on'
     AND NOT EXISTS (
       SELECT 1 FROM quote_status_transitions
       WHERE from_status = OLD.status AND to_status = NEW.status
     ) THEN
    RAISE EXCEPTION 'Request % cannot move from "%" to "%".', OLD.id, OLD.status, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER quotes_status_transition
BEFORE UPDATE OF status ON quotes
FOR EACH ROW EXECUTE FUNCTION enforce_quote_status_transition();

-- Only one offer can be open per request. Repair any request that was left with two "sent"
-- revisions (possible before this migration when a client answered while a new offer was being
-- sent): the newest stays open, older ones become superseded.
UPDATE quote_revisions older SET status = 'superseded'
WHERE older.status = 'sent'
  AND EXISTS (
    SELECT 1 FROM quote_revisions newer
    WHERE newer.quote_id = older.quote_id AND newer.status = 'sent' AND newer.revision > older.revision
  );

CREATE UNIQUE INDEX quote_revisions_one_open_offer_idx ON quote_revisions (quote_id) WHERE status = 'sent';
