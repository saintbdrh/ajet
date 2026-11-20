-- Customer tags and company accounts.
--
-- Tags are a fixed list (VIP, company, travel agency, government) so the admin can show them in both languages and filter
-- by them. A company is an account that several customers (its contacts) belong to; deleting a company only unlinks its
-- contacts. Only owners and dispatchers see this data, like customers.

CREATE TABLE companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  register_number TEXT NOT NULL DEFAULT '' CHECK (length(register_number) <= 40),
  phone TEXT NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  email TEXT NOT NULL DEFAULT '' CHECK (length(email) <= 254),
  address TEXT NOT NULL DEFAULT '' CHECK (length(address) <= 400),
  notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 4000),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX companies_name_idx ON companies (lower(btrim(name)));

ALTER TABLE customers ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE customers ADD COLUMN tags TEXT[] NOT NULL DEFAULT '{}'
  CHECK (tags <@ ARRAY['vip', 'corporate', 'agency', 'government']::text[]);
CREATE INDEX customers_company_idx ON customers (company_id) WHERE company_id IS NOT NULL;
CREATE INDEX customers_tags_idx ON customers USING gin (tags);
