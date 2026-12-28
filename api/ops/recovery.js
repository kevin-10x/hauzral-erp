import {db} from 'hatchable'
import {verify,drill} from 'lib/recovery.js'
export const access='admin'
export const methods=['GET','POST']
export default async function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(req.method==='GET'){
  const health=(await db.query("SELECT *,checked_at>now()-interval '2 hours' AND pending=0 AS healthy FROM backup_health WHERE job='hourly'")).rows[0]
  const points=(await db.query("SELECT slug,revision,verified_at,bytes,digest FROM recovery_points WHERE ($1::text='' OR slug=$1) ORDER BY verified_at DESC LIMIT 100",[String(req.query?.slug||'')])).rows
  return res.json({health,points})
 }
 if(req.headers['x-hauzral']!=='1'||req.headers['sec-fetch-site']==='cross-site')return res.status(403).json({error:'Invalid request'})
 const {slug,revision,operation}=req.body||{}
 if(!Number.isInteger(revision)||!['check','download'].includes(operation))return res.status(400).json({error:'Specify revision and operation'})
 const p=(await db.query('SELECT * FROM recovery_points WHERE slug=$1 AND revision=$2',[slug,revision])).rows[0]
 if(!p)return res.status(404).json({error:'No recovery point'})
 if(operation==='check'){
  await drill(p)
  return res.json({restored:true,slug,revision})
 }
 const copy=await verify(p.object_key,p.digest)
 if(copy.slug!==slug||copy.revision!==revision)throw Error('Invalid recovery point')
 res.setHeader('Content-Disposition','attachment; filename="hauzral-'+p.slug+'-'+p.revision+'.json"')
 res.setHeader('Content-Type','application/octet-stream')
 return res.send(Buffer.from(JSON.stringify(copy)))
}
