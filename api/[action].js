import {workspace,change} from 'lib/work.js'
import {integrate} from 'lib/bridge.js'
import {db} from 'hatchable'
import {create,read,check,mutate} from 'lib/book.js'
import {master,empty,state,commit,persist} from 'lib/history.js'
export const methods=['POST']
export const access='user'
const denied='Access denied. Check your workspace ID and email.'
const parsed=x=>typeof x==='string'?JSON.parse(x):x
async function limit(subject,max,seconds){
 const r=await db.query(`INSERT INTO ht_limits(subject,hits,period) VALUES ($1,1,now())
 ON CONFLICT(subject) DO UPDATE SET
 hits=CASE WHEN ht_limits.period < now()-$2::int*interval '1 second' THEN 1 ELSE ht_limits.hits+1 END,
 period=CASE WHEN ht_limits.period < now()-$2::int*interval '1 second' THEN now() ELSE ht_limits.period END RETURNING hits`,[subject,seconds])
 return r.rows[0].hits<=max
}
export default async function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const email=req.user.email?.toLowerCase(),uid=req.user.id,a=req.params.action,b=req.body||{}
 if(req.method!=='POST'||!email||!uid||req.headers['x-hauzral']!=='1'||req.headers['sec-fetch-site']==='cross-site')return res.status(403).json({error:'Sign in required'})
 if(a==='identity')return res.json({email})
 if(JSON.stringify(b).length>(a==='work'&&b.module==='drive'?92000:6000))return res.status(413).json({error:'Form too large'})
 const slug=b.slug
 if(typeof slug!=='string'||!/^[a-z0-9-]{3,48}$/.test(slug))return res.status(400).json({error:'Check workspace ID'})
 try{
  if(!await limit('api:'+uid,120,60))return res.status(429).json({error:'Too many requests. Wait a minute.'})
  if(a==='signup'){
   check(await limit('signup:'+uid,5,86400),'Workspace creation limit reached')
   const book=create(b,email)
   book.users[0].subject=uid
   const r=await db.query("INSERT INTO businesses(slug,book,counters) VALUES ($1,$2::jsonb,$3::jsonb) ON CONFLICT DO NOTHING RETURNING slug",[slug,JSON.stringify(master(book)),JSON.stringify({orders:0,journal:0,audit:0,receipts:0})])
   check(r.rows.length,'ID unavailable')
   return res.json({ok:true})
  }
  const row=(await db.query('SELECT slug,book,revision,counters FROM businesses WHERE slug=$1',[slug])).rows[0]
  check(row,denied)
  const book=row.book=empty(parsed(row.book))
  row.counters=parsed(row.counters)
  const visible=read(book,email)
  const member=book.users.find(u=>u.id===visible.me.id)
  check(!member.subject||member.subject===uid,denied)
  if(!member.subject){
   member.subject=uid
   const bound=await db.query('UPDATE businesses SET book=$1::jsonb,revision=revision+1 WHERE slug=$2 AND revision=$3 RETURNING revision',[JSON.stringify(master(book)),slug,row.revision])
   check(bound.rows.length,'Membership changed. Refresh.')
   row.revision=bound.rows[0].revision
  }
  if(a==='state'){
   if(b.known===row.revision&&b.member===member.id)return res.json({unchanged:true})
   const result=await state(row,visible,b)
   result.suite=workspace(book,member)
   return res.json(result)
  }
  check(b.revision===row.revision&&b.actor===visible.me.id&&b.workspace===slug,'Workspace changed. Refresh first.')
  if(a==='room'){
   check(member.role!=='Viewer'&&await limit('room:'+uid,20,3600),'Room creation unavailable')
   const room=crypto.randomUUID(),token=crypto.randomUUID(),invite=crypto.randomUUID()
   const hash=async key=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))).toString('hex')
   await db.query('INSERT INTO ht_rooms(room,host_hash,invitation_hash) VALUES($1,$2,$3)',[room,await hash(token),await hash(invite)])
   return res.json({room,token,invite})
  }
  if(a==='work'){
   if(['invoice','receive','fulfil'].includes(b.operation)){
    const hold=await db.query("SELECT seq FROM ht_history WHERE slug=$1 AND kind='orders' AND data ? 'fiscal' AND data->'fiscal'->>'state' NOT IN ('Accepted','Credited') LIMIT 1",[slug])
    check(!hold.rows.length,'Complete pending fiscal updates first')
   }
   change(book,member,b,check,mutate,row.counters)
   return res.json(await persist(row))
  }
  if(a==='pesapal')return res.status(503).json({error:'Merchant payment gateway disabled. No M-Pesa prompt or payment request was sent.'})
  if(a==='oscu'){
   check(await limit('sandbox:'+uid,20,60),'Sandbox request limit reached')
   return res.json(await integrate(row,a,b,visible.me))
  }
  if(a==='export'){
   check(visible.rights.includes('user'),'Administrator required')
   check(await limit('export:'+uid,5,600),'Export limit reached')
   const full=(await db.query('SELECT book FROM ht_complete WHERE slug=$1 AND revision=$2',[slug,row.revision])).rows[0]
   check(full,'Refresh before exporting')
   const copy=empty(parsed(full.book))
   if(copy.work)copy.work=workspace(copy,member).records
   copy.users=copy.users.map(({subject,...u})=>u)
   return res.json(copy)
  }
  return res.json(await commit(row,a,b,email))
 }catch(e){
  const message=e.name==='BusinessError'?e.message:String(e.message).includes('payment_once')?'Payment reference already recorded':'Could not save. Check access and refresh.'
  return res.status(message===denied?403:409).json({error:message})
 }
}
