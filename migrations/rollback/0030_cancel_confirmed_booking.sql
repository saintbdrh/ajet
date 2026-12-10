-- Undo 0030 (run by hand): confirmed bookings can no longer be cancelled. Also revert lib/quote-state.ts.
DELETE FROM quote_status_transitions WHERE from_status = 'confirmed' AND to_status = 'closed';
DELETE FROM schema_migrations WHERE name = '0030_cancel_confirmed_booking.sql';
