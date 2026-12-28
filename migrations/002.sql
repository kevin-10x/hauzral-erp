CREATE TABLE IF NOT EXISTS recovery_points (
 slug text NOT NULL, revision integer NOT NULL, object_key text NOT NULL UNIQUE,
 digest text NOT NULL, bytes integer NOT NULL, verified_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(slug,revision)
);
CREATE INDEX IF NOT EXISTS recovery_expiry ON recovery_points(verified_at);
CREATE TABLE IF NOT EXISTS backup_health (
 job text PRIMARY KEY, checked_at timestamptz NOT NULL, pending integer NOT NULL,
 restored_at timestamptz
);
CREATE TABLE IF NOT EXISTS restore_checks (
 slug text PRIMARY KEY, revision integer NOT NULL, book jsonb NOT NULL
);
