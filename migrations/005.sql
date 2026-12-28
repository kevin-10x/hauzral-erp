CREATE TABLE IF NOT EXISTS ht_rooms(
 room text PRIMARY KEY, host_hash text NOT NULL, invitation_hash text NOT NULL,
 guest_hash text, offer text, answer text,
 created timestamptz NOT NULL DEFAULT now(), expires timestamptz NOT NULL DEFAULT now()+interval '90 minutes'
);
CREATE INDEX IF NOT EXISTS ht_rooms_expiry ON ht_rooms(expires);
