-- Separate test-mode SaaS billing from all tenant sales, invoices and ledger data.
CREATE TABLE IF NOT EXISTS ht_saas_test_payments (
 reference text PRIMARY KEY,
 slug text NOT NULL REFERENCES businesses(slug),
 email text NOT NULL,
 amount integer NOT NULL CHECK (amount > 0),
 currency text NOT NULL DEFAULT 'KES' CHECK (currency = 'KES'),
 checkout_url text,
 provider_id text UNIQUE,
 paid_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK ((paid_at IS NULL) = (provider_id IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS ht_saas_test_one_pass ON ht_saas_test_payments(slug);
CREATE TABLE IF NOT EXISTS ht_saas_test_access (
 slug text PRIMARY KEY REFERENCES businesses(slug),
 paid_until timestamptz NOT NULL
);
