-- Customers: one record per person or company that has asked for a flight, with how many times they have flown.
--
-- Customers are created from requests (merged by phone number or email) and can also be added by hand. The number of
-- flights is counted from the completed flight legs of their requests plus any earlier flights staff add by hand
-- (customer_flights), since the system is new. Only owners and dispatchers may see this data.

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (length(btrim(full_name)) BETWEEN 1 AND 120),
  phone TEXT NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  email TEXT NOT NULL DEFAULT '' CHECK (length(email) <= 254),
  organization TEXT NOT NULL DEFAULT '' CHECK (length(organization) <= 160),
  -- What a request is matched on: the digits of the phone number (Mongolian numbers without +976) and the lower-case email.
  phone_key TEXT NOT NULL DEFAULT '',
  email_key TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '' CHECK (length(notes) <= 4000),
  created_by TEXT NOT NULL DEFAULT 'system',
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT customers_has_contact CHECK (phone_key <> '' OR email_key <> '')
);
CREATE UNIQUE INDEX customers_phone_key_idx ON customers (phone_key) WHERE phone_key <> '';
CREATE UNIQUE INDEX customers_email_key_idx ON customers (email_key) WHERE email_key <> '';
CREATE INDEX customers_name_idx ON customers (lower(full_name));

-- A request belongs to at most one customer. Erasing a customer unlinks their requests; it never deletes them.
ALTER TABLE quotes ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;
CREATE INDEX quotes_customer_idx ON quotes (customer_id) WHERE customer_id IS NOT NULL;

-- Earlier flights recorded by hand (before the system existed, or flown outside a request).
CREATE TABLE customer_flights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  flown_on DATE,
  flights INTEGER NOT NULL DEFAULT 1 CHECK (flights BETWEEN 1 AND 1000),
  origin TEXT NOT NULL DEFAULT '' CHECK (length(origin) <= 120),
  destination TEXT NOT NULL DEFAULT '' CHECK (length(destination) <= 120),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 500),
  recorded_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX customer_flights_customer_idx ON customer_flights (customer_id, flown_on DESC NULLS LAST);
