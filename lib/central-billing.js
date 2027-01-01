// ERP is the trusted app server. Central billing never accepts identity from browser data.
import {db,config} from 'hatchable'
const encoder=new TextEncoder(),REF=/^hzb-test-[a-f0-9-]{36}$/,OPAQUE=/^test-[A-Za-z0-9][A-Za-z0-9_-]{1,80}$/
const fail=(status,message)=>Object.assign(new Error(message),{billingError:true,status})
const check=(ok,status,message)=>{if(!ok)throw fail(status,message)}
export async function settings(){
 try{
  const raw=await config.get('ERP_CENTRAL_BILLING_SANDBOX')
  const c=typeof raw==='string'?JSON.parse(raw):raw
  if(c?.mode!=='test'||c.enabled!==true||!/^central-test-[a-z0-9-]{3,32}$/.test(c.workspace||'')||!OPAQUE.test(c.namespace||'')||!/^[A-Za-z0-9._+-]+@example\.(com|org|net)$/.test(c.testEmail||''))return null
  const u=new URL(c.origin)
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/'||u.search||u.hash||!u.hostname.includes('.'))return null
  const key=await config.get('ERP_CENTRAL_TEST_ASSERTION_KEY')
  if(typeof key!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(key))return null
  return {origin:u.origin,key,workspace:c.workspace,namespace:c.namespace,testEmail:c.testEmail.toLowerCase()}
 }catch{return null}
}
async function member(req,slug){
 check(req.user?.id&&req.user?.email&&req.headers['x-hauzral']==='1'&&req.headers['sec-fetch-site']!=='cross-site',403,'Sign in required')
 check(typeof slug==='string'&&/^[a-z0-9-]{3,48}$/.test(slug),400,'Invalid workspace')
 const row=(await db.query('SELECT slug,book FROM businesses WHERE slug=$1',[slug])).rows[0]
 const b=typeof row?.book==='string'?JSON.parse(row.book):row?.book
 const email=req.user.email.toLowerCase(),m=b?.users?.find(u=>u.active&&u.email===email&&u.subject===req.user.id&&u.role==='Administrator')
 check(m&&b.company.country==='Kenya'&&b.company.currency==='KES',403,'Kenya workspace administrator required')
 return {slug:row.slug,subject:req.user.id}
}
// Encode without Node/browser-only APIs so WebCrypto/V8 hosts use the same JWT contract.
function b64url(bytes){
 const abc='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
 let out=''
 for(let i=0;i<bytes.length;i+=3){
  const a=bytes[i],b=bytes[i+1],c=bytes[i+2]
  out+=abc[a>>2]+abc[((a&3)<<4)|((b??0)>>4)]
  if(b!==undefined)out+=abc[((b&15)<<2)|((c??0)>>6)]
  if(c!==undefined)out+=abc[c&63]
 }
 return out
}
async function opaque(namespace,kind,value){
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(namespace+'\0erp\0'+kind+'\0'+value)))
 return 'test-'+Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')
}
async function assertion(c,identity){
 const now=Math.floor(Date.now()/1000),tenant=await opaque(c.namespace,'workspace',identity.slug),sub=await opaque(c.namespace,'actor',identity.subject)
 const h=b64url(encoder.encode(JSON.stringify({alg:'HS256',typ:'JWT'})))
 const p=b64url(encoder.encode(JSON.stringify({iss:'erp',aud:'hauzral-central-billing-test',scope:'billing:admin',tenant,sub,email:c.testEmail,jti:'test-'+crypto.randomUUID(),iat:now,exp:now+90})))
 const key=await crypto.subtle.importKey('raw',encoder.encode(c.key),{name:'HMAC',hash:'SHA-256'},false,['sign'])
 return h+'.'+p+'.'+b64url(new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(h+'.'+p))))
}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT/.test(s)&&Number.isFinite(Date.parse(s))
const validLink=s=>{try{const u=new URL(s);return u.protocol==='https:'&&u.hostname==='checkout.paystack.com'&&!u.port&&!u.username&&!u.password}catch{return false}}
const payChannel=x=>['card','mobile_money'].includes(x)
const validAccessCode=s=>typeof s==='string'&&/^(?!sk_|pk_|whsec_)[A-Za-z0-9_-]{8,128}$/.test(s)
function clean(x){
 check(x?.mode==='test'&&x.product==='erp'&&x.priceStatus==='approved-private-test-only'&&x.productionEntitlement===false&&x.currency==='KES'&&x.amountMinor===200000&&x.intervalDays===30&&x.autoRenew===false,502,'Unexpected central billing response; no payment is presumed')
 const pass=x.testPass
 check(typeof pass?.active==='boolean'&&(pass.expiresAt===null||validDate(pass.expiresAt)),502,'Invalid central billing state')
 let receipt=null,pending=null
 if(x.receipt){
  const r=x.receipt;check(REF.test(r.reference||'')&&r.currency==='KES'&&r.amountMinor===200000&&payChannel(r.channel)&&validDate(r.verifiedAt),502,'Invalid central receipt')
  receipt={reference:r.reference,amountMinor:r.amountMinor,currency:'KES',channel:r.channel,verifiedAt:r.verifiedAt}
 }
 check(!pass.active||receipt&&validDate(pass.expiresAt),502,'No verified receipt for test access')
 if(x.pending){
  const p=x.pending;check(REF.test(p.reference||'')&&p.currency==='KES'&&p.amountMinor===200000&&payChannel(p.channel)&&['awaiting-verification','initialization-uncertain'].includes(p.status)&&(p.checkoutUrl===null||validLink(p.checkoutUrl)),502,'Invalid pending payment')
  check(typeof p.ownerMayResume==='boolean'&&typeof p.popupAvailable==='boolean'&&
   (p.accessCode===null||validAccessCode(p.accessCode))&&
   (!p.ownerMayResume?(p.checkoutUrl===null&&p.accessCode===null&&!p.popupAvailable):true)&&
   (p.popupAvailable?(p.ownerMayResume&&validAccessCode(p.accessCode)&&validLink(p.checkoutUrl)&&p.status==='awaiting-verification'):p.accessCode===null)&&
   (p.status!=='initialization-uncertain'||(p.checkoutUrl===null&&p.accessCode===null&&!p.popupAvailable)),502,'Invalid Popup ownership or session')
  pending={reference:p.reference,amountMinor:p.amountMinor,currency:'KES',channel:p.channel,status:p.status,checkoutUrl:p.checkoutUrl,accessCode:p.accessCode,ownerMayResume:p.ownerMayResume,popupAvailable:p.popupAvailable}
 }
 check(!(pass.active&&pending),502,'Conflicting central payment state')
 return {mode:'test',enabled:true,product:'erp',productionEntitlement:false,amountMinor:x.amountMinor,currency:'KES',intervalDays:30,autoRenew:false,testPass:{active:pass.active,expiresAt:pass.expiresAt},receipt,pending,...(['confirmed','pending'].includes(x.verification)?{verification:x.verification}:{})}
}
export async function centralBilling(req){
 const b=req.body||{}
 check(JSON.stringify(b).length<=4096,413,'Billing request too large')
 check(b&&typeof b==='object'&&!Array.isArray(b),400,'Invalid billing request')
 const identity=await member(req,b.slug)
 const allowed={status:['slug','action'],checkout:['slug','action','channel','idempotencyKey'],verify:['slug','action','reference']}
 check(Object.hasOwn(allowed,b.action)&&Object.keys(b).every(k=>allowed[b.action].includes(k)),400,'Unexpected billing fields')
 const c=await settings()
 if(!c||c.workspace!==identity.slug){
  if(b.action==='status')return {mode:'test',enabled:false,productionEntitlement:false,product:'erp',message:'Central test billing not configured for this workspace'}
  throw fail(503,'Central test billing not configured for this workspace')
 }
 let payload={}
 if(b.action==='checkout'){
  check(payChannel(b.channel)&&typeof b.idempotencyKey==='string'&&/^[A-Za-z0-9_-]{16,100}$/.test(b.idempotencyKey),400,'Payment channel and idempotency key required')
  payload={channel:b.channel,idempotencyKey:b.idempotencyKey}
 }
 if(b.action==='verify'){
  check(typeof b.reference==='string'&&REF.test(b.reference),400,'Invalid central reference')
  payload={reference:b.reference}
 }
 let r,x
 try{
  r=await fetch(c.origin+'/v1/products/erp/'+b.action,{method:'POST',headers:{Authorization:'Bearer '+await assertion(c,identity),'Content-Type':'application/json'},body:JSON.stringify(payload),timeout_ms:12000,redirect:'error'})
  x=await r.json()
 }catch{throw fail(502,'Central billing connection interrupted. Check status before retrying; do not start another payment')}
 if(!r.ok){
  const status=[400,401,403,404,409,429,502,503].includes(r.status)?r.status:502
  throw fail(status,status===404?'Payment reference unavailable in this workspace.':status===409?'Payment state requires review. Verify the existing reference first.':status===429?'Too many attempts. Wait and check status.':'Central billing unavailable. Check status before retrying; no payment presumed.')
 }
 return clean(x)
}
export function safeCentralError(res,e){
 return res.status(e.billingError===true?e.status:503).json({error:e.billingError===true?e.message:'Central test billing unavailable; no payment or access presumed'})
}
