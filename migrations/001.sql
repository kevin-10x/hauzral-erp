CREATE TABLE IF NOT EXISTS businesses (slug text PRIMARY KEY, revision integer NOT NULL DEFAULT 1, book jsonb NOT NULL);
