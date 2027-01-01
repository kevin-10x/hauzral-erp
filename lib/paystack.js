// This pilot supports only Paystack Test Mode and one explicit synthetic workspace.
// A paid test pass never grants live product entitlements.
import {db,config} from 'hatchable'
const callback='https://hauzral-erp.hatchable.site/billing.html'
const prefix='hauzral-erp-'
const refOK=r=>typeof r==='string'&&/^hauzral-erp-[a-f0-9-]{36}$/.test(r)
const fail=(status,message)=>Object.assign(new Error(message),{status,billingError:true})
const must=(ok,status,message)=>{if(!ok)throw fail(status,message)}
export async function settings(){
 try{
  const raw=await config.get('PAYSTACK_SAAS_SANDBOX')
  const c=typeof raw==='string'?JSON.parse(raw):raw
  if(c?.mode!=='test'||!/^sk_test_[A-Za-z0-9]+$/.test(c.key||'')||
     !/^[a-z0-9-]{3,48}$/.test(c.workspace||'')||
     !/^([a-zA-Z0-9._+-]+)@example\.(com|org|net)$/.test(c.testEmail||'')||
     !Number.isSafeInteger(c.amount)||c.amount<100||c.amount>10000000)return null
  return c
 }catch{return null}
}
async function member(req,slug){
 must(req.user?.id&&req.user?.email&&req.headers['x-hauzral']==='1'&&req.headers['sec-fetch-site']!=='cross-site',403,'Sign in required')
 must(typeof slug==='string'&&/^[a-z0-9-]{3,48}$/.test(slug),400,'Invalid workspace')
 const row=(await db.query('SELECT book FROM businesses WHERE slug=$1',[slug])).rows[0]
 const b=typeof row?.book==='string'?JSON.parse(row.book):row?.book
 const email=req.user.email.toLowerCase(),m=b?.users.find(u=>u.active&&u.email===email&&u.subject===req.user.id&&u.role==='Administrator')
 must(m&&b.company.country==='Kenya'&&b.company.currency==='KES',403,'Kenya workspace administrator required')
}
async function limit(uid){
 const r=await db.query(`INSERT INTO ht_limits(subject,hits,period) VALUES ($1,1,now())
 ON CONFLICT(subject) DO UPDATE SET hits=CASE WHEN ht_limits.period<now()-interval '1 minute' THEN 1 ELSE ht_limits.hits+1 END,
 period=CASE WHEN ht_limits.period<now()-interval '1 minute' THEN now() ELSE ht_limits.period END RETURNING hits`,['saas-paystack:'+uid])
 must(r.rows[0].hits<=20,429,'Too many billing requests')
}
async function gateway(c,path,body){
 let r
 try{
  r=await fetch('https://api.paystack.co'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+c.key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),timeout_ms:5000})
  const x=await r.json()
  if(r.ok&&x.status===true&&x.data)return x.data
 }catch{ /* no provider data or credentials in error responses */ }
 throw fail(502,'Paystack sandbox unavailable; verify the existing reference before retrying')
}
function checkoutURL(s){
 try{const u=new URL(s);return u.protocol==='https:'&&u.hostname==='checkout.paystack.com'&&!u.username&&!u.password&&!u.port}catch{return false}
}
async function state(slug,c){
 // One SQL snapshot prevents a concurrent verification from splitting invoice and access state.
 const x=(await db.query(`SELECT a.paid_until,a.paid_until>now() AS active,p.reference,p.checkout_url,p.amount,p.paid_at
 FROM (SELECT $1::text AS slug) w
 LEFT JOIN ht_saas_test_access a ON a.slug=w.slug
 LEFT JOIN ht_saas_test_payments p ON p.slug=w.slug`,[slug])).rows[0]
 must(!!x.paid_at===!!x.paid_until,503,'Payment record under review; contact support before another checkout')
 const pending=x.reference&&!x.paid_at
 return {mode:'test',enabled:!!c,active:!!x.active,completed:!!x.paid_until,
 paidUntil:x.paid_until?new Date(x.paid_until).toISOString():null,amount:c?.amount||null,
 pending:pending?{reference:x.reference,checkoutUrl:c&&checkoutURL(x.checkout_url)?x.checkout_url:null,amount:x.amount}:null,
 receipt:x.paid_at?{reference:x.reference,amount:x.amount,currency:'KES',paidAt:new Date(x.paid_at).toISOString()}:null}
}
async function verify(c,p){
 if(p.paid_at)return {paid:true}
 const d=await gateway(c,'/transaction/verify/'+encodeURIComponent(p.reference))
 if(d.status!=='success')return {paid:false}
 const id=typeof d.id==='number'&&Number.isSafeInteger(d.id)&&d.id>0?String(d.id):typeof d.id==='string'&&/^[1-9][0-9]{0,19}$/.test(d.id)?d.id:''
 must(id&&d.domain==='test'&&d.reference===p.reference&&d.currency==='KES'&&d.amount===p.amount&&d.customer?.email?.toLowerCase()===p.email,409,'Payment verification mismatch; no test access granted')
 // UPDATE claims the reference once; the CTE uses only UPDATE RETURNING, so duplicate callers cannot extend twice.
 await db.query(`WITH claimed AS (
 UPDATE ht_saas_test_payments SET paid_at=now(),provider_id=$2 WHERE reference=$1 AND paid_at IS NULL RETURNING slug
 ) INSERT INTO ht_saas_test_access(slug,paid_until) SELECT slug,now()+interval '30 days' FROM claimed
 ON CONFLICT(slug) DO UPDATE SET paid_until=greatest(ht_saas_test_access.paid_until,now())+interval '30 days'`,[p.reference,id])
 return {paid:true}
}
export async function billing(req){
 const b=req.body||{},slug=b.slug
 must(JSON.stringify(b).length<=4096,413,'Billing request too large')
 await member(req,slug);await limit(req.user.id)
 const config=await settings(),c=config?.workspace===slug?config:null
 if(b.action==='status')return state(slug,c)
 must(c,503,'Test billing is not configured for this workspace')
 if(b.action==='start'){
  const prev=await state(slug,c)
  if(prev.completed||prev.pending)return prev
  const ref=prefix+crypto.randomUUID()
  const r=await db.query('INSERT INTO ht_saas_test_payments(reference,slug,email,amount) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING reference',[ref,slug,c.testEmail.toLowerCase(),c.amount])
  if(!r.rows.length)return state(slug,c)
  const d=await gateway(c,'/transaction/initialize',{email:c.testEmail,amount:c.amount,currency:'KES',reference:ref,callback_url:callback,metadata:JSON.stringify({product:'hauzral-erp',mode:'test',purpose:'saas-30-day-pass'})})
  must(d.reference===ref&&checkoutURL(d.authorization_url),502,'Checkout response invalid; verify reference')
  await db.query('UPDATE ht_saas_test_payments SET checkout_url=$2 WHERE reference=$1',[ref,d.authorization_url])
  return state(slug,c)
 }
 if(b.action==='verify'){
  must(refOK(b.reference),400,'Invalid test reference')
  const p=(await db.query('SELECT * FROM ht_saas_test_payments WHERE reference=$1 AND slug=$2',[b.reference,slug])).rows[0]
  must(p,404,'Reference not found')
  const result=await verify(c,p)
  return {...await state(slug,c),verification:result.paid?'confirmed':'pending'}
 }
 throw fail(400,'Invalid billing operation')
}
export async function webhook(req){
 const c=await settings()
 must(c,503,'Test billing disabled')
 const sig=req.headers['x-paystack-signature']||'',raw=req.rawBody
 must(typeof raw==='string'&&raw.length<=65536&&/^[0-9a-f]{128}$/i.test(sig),400,'Invalid signature')
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(c.key),{name:'HMAC',hash:'SHA-512'},false,['verify'])
 const bytes=new Uint8Array(sig.match(/../g).map(h=>parseInt(h,16)))
 must(await crypto.subtle.verify('HMAC',key,bytes,new TextEncoder().encode(raw)),401,'Invalid signature')
 let e
 try{e=JSON.parse(raw)}catch{throw fail(400,'Invalid event')}
 if(e.event!=='charge.success'||!refOK(e.data?.reference))return {received:true}
 const p=(await db.query('SELECT * FROM ht_saas_test_payments WHERE reference=$1 AND slug=$2',[e.data.reference,c.workspace])).rows[0]
 if(!p)return {received:true}
 const result=await verify(c,p)
 must(result.paid,502,'Waiting for provider verification')
 return {received:true}
}
export function safeError(res,e){
 return res.status(e.billingError===true?e.status:503).json({error:e.billingError===true?e.message:'Test billing temporarily unavailable'})
}
