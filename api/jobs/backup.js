import {db,storage} from 'hatchable'
import {snapshot,drill} from 'lib/recovery.js'
export const methods=['POST']
export const access='scheduler'
export default async function(req,res){
 await db.query("DELETE FROM ht_rooms WHERE expires<now()")
 await db.query("DELETE FROM ht_limits WHERE period<now()-interval '2 days'")
 const pending=' FROM businesses b WHERE NOT EXISTS (SELECT 1 FROM recovery_points r WHERE r.slug=b.slug AND r.revision=b.revision)'
 const {rows}=await db.query('SELECT b.slug,b.revision'+pending+' ORDER BY b.slug LIMIT 12')
 for(const item of rows){
  const r=await db.query('SELECT slug,revision,book FROM ht_complete WHERE slug=$1',[item.slug])
  if(r.rows.length)await snapshot(r.rows[0])
 }
 const p=(await db.query('SELECT * FROM recovery_points ORDER BY verified_at DESC LIMIT 1')).rows[0]
 if(p)await drill(p)
 const stale=await db.query("SELECT object_key FROM recovery_points r WHERE verified_at < now()-interval '30 days' AND EXISTS(SELECT 1 FROM recovery_points n WHERE n.slug=r.slug AND n.revision>r.revision) ORDER BY verified_at LIMIT 32")
 for(const row of stale.rows){
  await storage.del(row.object_key)
  await db.query('DELETE FROM recovery_points WHERE object_key=$1',[row.object_key])
 }
 const remaining=(await db.query('SELECT count(*)::int AS n'+pending)).rows[0].n
 await db.query("INSERT INTO backup_health(job,checked_at,pending,restored_at) VALUES('hourly',now(),$1,CASE WHEN $2 THEN now() END) ON CONFLICT(job) DO UPDATE SET checked_at=now(),pending=excluded.pending,restored_at=excluded.restored_at",[remaining,!!p])
 return res.json({processed:rows.length,pending:remaining,restoreTest:!!p})
}
