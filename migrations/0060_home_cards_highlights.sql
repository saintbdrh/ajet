-- The aircraft band's facts (home page, #fleet) take added cards too, like the figures band (December 2026): a figure and its caption.
-- Their place and shown/hidden state are the layout scope fleet.highlights (lib/layout-order.ts).
ALTER TABLE home_cards DROP CONSTRAINT IF EXISTS home_cards_list_check;
ALTER TABLE home_cards ADD CONSTRAINT home_cards_list_check CHECK (list IN ('destinations', 'stats', 'highlights'));
