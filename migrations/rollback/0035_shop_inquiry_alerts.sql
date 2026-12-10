-- Undo 0035 (run by hand): nobody is told about Merch orders or Work With Us enquiries any more, and the recipient default
-- goes back to the four flight-request events. Take a backup first (npm run db:dump).
UPDATE notification_recipients
SET events = events - 'shop_order_received' - 'partner_inquiry_received' - 'investor_inquiry_received';
ALTER TABLE notification_recipients ALTER COLUMN events SET DEFAULT
  '["request_received", "client_approved", "client_declined", "flight_confirmed"]'::jsonb;
DELETE FROM schema_migrations WHERE name = '0035_shop_inquiry_alerts.sql';
