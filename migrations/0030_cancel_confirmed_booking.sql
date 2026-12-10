-- A dispatcher can cancel a confirmed booking (client brief 10.1: Pending, Confirmed, Cancelled; a cancellation frees the time).
-- Mirrors lib/quote-state.ts (confirmed -> closed); tests/quote-state.test.mjs keeps the two equal. The helicopter time held by the
-- booking (quotes.booked_from / booked_until) stops counting as soon as the status is no longer confirmed or completed.
INSERT INTO quote_status_transitions (from_status, to_status) VALUES ('confirmed', 'closed') ON CONFLICT DO NOTHING;
