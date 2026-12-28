CREATE UNIQUE INDEX IF NOT EXISTS ht_pesa_tracking ON ht_history((data->'gateway'->>'tracking')) WHERE kind='orders' AND data ? 'gateway';
CREATE UNIQUE INDEX IF NOT EXISTS ht_pesa_reference ON ht_history((data->'gateway'->>'ref')) WHERE kind='orders' AND data ? 'gateway';
CREATE INDEX IF NOT EXISTS ht_pesa_due ON ht_history((data->'gateway'->>'due')) WHERE kind='orders' AND data ? 'gateway';
CREATE INDEX IF NOT EXISTS ht_kra_progress ON ht_history(slug,(data->'fiscal'->>'state')) WHERE kind='orders' AND data ? 'fiscal';
