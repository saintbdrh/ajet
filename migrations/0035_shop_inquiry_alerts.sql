-- Staff alerts for Merch order requests and Work With Us enquiries (lib/notification-templates.ts: shop_order_received,
-- partner_inquiry_received, investor_inquiry_received). Until now these were saved but nobody was told.
--
-- Everyone who is already told about new flight requests is now also told about Merch orders and partnership enquiries; the
-- owner can untick either on the admin Notifications screen. Investor enquiries are confidential, so nobody gets them until an
-- owner ticks them for a person (with nobody ticked, they go to QUOTE_TO_EMAIL, the company's own mailbox).
UPDATE notification_recipients
SET events = events || (
  SELECT coalesce(jsonb_agg(event), '[]'::jsonb)
  FROM jsonb_array_elements_text('["shop_order_received", "partner_inquiry_received"]'::jsonb) AS added(event)
  WHERE NOT notification_recipients.events ? added.event
)
WHERE events ? 'request_received';

ALTER TABLE notification_recipients ALTER COLUMN events SET DEFAULT
  '["request_received", "client_approved", "client_declined", "flight_confirmed", "shop_order_received", "partner_inquiry_received"]'::jsonb;
