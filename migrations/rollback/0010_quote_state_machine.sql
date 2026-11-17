-- Undoes migration 0010. Run this before rolling back 0006: that rollback moves completed
-- flights back to "confirmed", which the transition trigger refuses.
DROP INDEX quote_revisions_one_open_offer_idx;
DROP TRIGGER quotes_status_transition ON quotes;
DROP FUNCTION enforce_quote_status_transition();
DROP TABLE quote_status_transitions;
DELETE FROM schema_migrations WHERE name = '0010_quote_state_machine.sql';
