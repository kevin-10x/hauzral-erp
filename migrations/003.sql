CREATE TABLE IF NOT EXISTS ht_history(
 slug text NOT NULL REFERENCES businesses(slug),
 kind text NOT NULL CHECK(kind IN ('orders','journal','receipts','audit')),
 seq integer NOT NULL CHECK(seq>0), data jsonb NOT NULL,
 PRIMARY KEY(slug,kind,seq)
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_once ON ht_history(slug,(data->>'method'),(data->>'reference'))
 WHERE kind='receipts' AND data->>'reference'<>'';
CREATE TABLE IF NOT EXISTS ht_limits(subject text PRIMARY KEY, hits integer NOT NULL, period timestamptz NOT NULL);
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS counters jsonb;
INSERT INTO ht_history(slug,kind,seq,data)
SELECT b.slug,k.kind,coalesce((r.data->>'id')::int,jsonb_array_length(b.book->k.kind)-r.pos::int+1),r.data
FROM businesses b CROSS JOIN (VALUES('orders'),('journal'),('receipts'),('audit')) AS k(kind)
CROSS JOIN LATERAL jsonb_array_elements(b.book->k.kind) WITH ORDINALITY r(data,pos)
WHERE b.counters IS NULL;
UPDATE businesses SET counters=jsonb_build_object('orders',jsonb_array_length(book->'orders'),'journal',jsonb_array_length(book->'journal'),'receipts',jsonb_array_length(book->'receipts'),'audit',jsonb_array_length(book->'audit')),
 book=book-'orders'-'journal'-'receipts'-'audit',revision=revision+1 WHERE counters IS NULL;
CREATE OR REPLACE VIEW ht_complete AS
 SELECT b.slug,b.revision,b.book||coalesce((SELECT jsonb_object_agg(kind,items) FROM
 (SELECT kind,jsonb_agg(data ORDER BY seq DESC) items FROM ht_history h WHERE h.slug=b.slug GROUP BY kind) t),'{}'::jsonb) AS book FROM businesses b;
UPDATE businesses b SET book=book||jsonb_build_object('stats',jsonb_build_object(
 'sales',coalesce((SELECT sum((data->>'net')::bigint+(data->>'tax')::bigint) FROM ht_history WHERE slug=b.slug AND kind='orders' AND data->>'void'='0'),0),
 'count',(SELECT count(*) FROM ht_history WHERE slug=b.slug AND kind='orders' AND data->>'void'='0'),
 'open',(SELECT count(*) FROM ht_history WHERE slug=b.slug AND kind='orders' AND data->>'void'='0' AND (data->>'paid')::bigint < (data->>'net')::bigint+(data->>'tax')::bigint),
 'months',coalesce((SELECT jsonb_object_agg(ym,gross) FROM (SELECT left(data->>'date',7) AS ym,sum((data->>'net')::bigint+(data->>'tax')::bigint) gross FROM ht_history WHERE slug=b.slug AND kind='orders' AND data->>'void'='0' GROUP BY 1)t),'{}'::jsonb),
 'balances',coalesce((SELECT jsonb_object_agg(account,balance) FROM (SELECT data->>v.side account,sum(v.sign*(data->>'amount')::bigint) balance FROM ht_history CROSS JOIN (VALUES('debit',1),('credit',-1)) v(side,sign) WHERE slug=b.slug AND kind='journal' GROUP BY 1)t),'{}'::jsonb)
)) WHERE NOT (book ? 'stats');
