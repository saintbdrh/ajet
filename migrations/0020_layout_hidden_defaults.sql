-- Hidden sections can now have defaults in code (lib/layout-order.ts defaultHidden): the home page starts minimal and an
-- editor can show any section again from the website editor.
--
-- hidden_ids NULL means "nobody chose yet, use the default"; an array (even an empty one) is what an editor chose. Rows
-- saved before this only hid sections when the array was not empty, so empty arrays become NULL (the default).

ALTER TABLE layout_orders ALTER COLUMN hidden_ids DROP NOT NULL;
ALTER TABLE layout_orders ALTER COLUMN hidden_ids SET DEFAULT NULL;
UPDATE layout_orders SET hidden_ids = NULL WHERE hidden_ids = '[]'::jsonb;
