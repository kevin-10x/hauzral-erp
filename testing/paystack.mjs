import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHmac} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
const db=new PGlite(),sql=file=>readFileSync(file,'utf8')
for(const n of ['001','002','003','004','005','006'])await db.exec(sql('migrations/'+n+'.sql'))
const slug='erp-sandbox',user={id:'owner',email:'owner@example.com'},testEmail='payer@example.com'
const book={company:{country:'Kenya',currency:'KES'},users:[{id:1,subject:user.id,email:user.email,role:'Administrator',active:1},{id:2,subject:'staff',email:'staff@example.com',role:'Sales',active:1}]}
await db.query('INSERT INTO businesses(slug,book) VALUES ($1,$2::jsonb),($3,$2::jsonb)',[slug,JSON.stringify(book),'other-workspace'])
const cfg={mode:'test',key:'sk_test_fixture',workspace:slug,testEmail,amount:10000}
let setting=null,requests=0,captured,verified,lose=false
const config={get:async()=>setting},fetch=async(url,options)=>{
 requests++;assert.equal(options.headers.Authorization,'Bearer sk_test_fixture')
 if(url.endsWith('/initialize')){
  captured=JSON.parse(options.body);assert.equal(captured.amount,10000);assert.equal(captured.currency,'KES');assert.equal(captured.email,testEmail)
  assert.equal(captured.callback_url,'https://hauzral-erp.hatchable.site/billing.html')
  if(lose)throw Error('simulated loss')
  return {ok:true,json:async()=>({status:true,data:{reference:captured.reference,authorization_url:'https://checkout.paystack.com/sample'}})}
 }
 assert.equal(url,'https://api.paystack.co/transaction/verify/'+captured.reference)
 return {ok:true,json:async()=>({status:true,data:verified})}
}
const compile=(file,vars,suffix='')=>new Function(...Object.keys(vars),sql(file).replace(/^import .*$/gm,'').replace(/export default async function/,'return async function').replaceAll('export ','')+suffix)(...Object.values(vars))
const lib=compile('lib/paystack.js',{db,config,fetch},';return {billing,webhook,safeError}')
const checkout=compile('api/billing/checkout.js',lib),webhook=compile('api/billing/webhook.js',lib)
async function run(handler,req,expected){
 let result,code=200
 await handler(req,{setHeader(){},status(n){code=n;return this},json(v){result=v}})
 assert.equal(code,expected,JSON.stringify(result))
 return result
}
const call=(action,expected=200,body={},extra={})=>run(checkout,{method:'POST',headers:{'x-hauzral':'1'},user,body:{slug,action,...body},...extra},expected)
assert.equal((await call('status')).enabled,false);await call('start',503);assert.equal(requests,0)
setting={...cfg,key:'sk_live_fixture'};await call('start',503);assert.equal(requests,0)
setting=cfg
await call('start',403,{}, {user:{id:'different',email:user.email}})
await call('start',403,{}, {user:{id:'staff',email:'staff@example.com'}})
await call('start',403,{}, {headers:{'x-hauzral':'1','sec-fetch-site':'cross-site'}})
await call('start',503,{slug:'other-workspace'})
assert.equal(requests,0)
const started=await call('start',200,{amount:1,email:'attacker@example.com'})
assert.equal(started.pending.amount,10000);assert.equal(started.active,false)
assert.equal((await call('start')).pending.reference,started.pending.reference);assert.equal(requests,1)
const ref=started.pending.reference
const baseline={id:1234,domain:'test',reference:ref,amount:10000,currency:'KES',customer:{email:testEmail},status:'success'}
await call('verify',404,{reference:'hauzral-erp-'+crypto.randomUUID()})
for(const mismatch of [{amount:1},{currency:'USD'},{domain:'live'},{reference:'wrong'},{customer:{email:'wrong@example.com'}},{id:0}]){
 verified={...baseline,...mismatch};await call('verify',409,{reference:ref})
 assert.equal((await db.query('SELECT count(*)::int count FROM ht_saas_test_access')).rows[0].count,0)
}
verified={...baseline,status:'pending'};{const pending=await call('verify',200,{reference:ref});assert.equal(pending.active,false);assert.equal(pending.verification,'pending');assert.equal(pending.receipt,null)}
const event=JSON.stringify({event:'charge.success',data:{reference:ref}})
const sign=x=>createHmac('sha512',cfg.key).update(x).digest('hex')
await run(webhook,{headers:{'x-paystack-signature':sign(event)},rawBody:event+' '},401)
verified=baseline
await run(webhook,{headers:{'x-paystack-signature':sign(event)},rawBody:event},200)
const status=await call('verify',200,{reference:ref});assert.equal(status.active,true);assert.equal(status.receipt.reference,ref);assert.equal(status.receipt.currency,'KES');assert.equal(status.receipt.amount,10000);assert.equal(status.verification,'confirmed')
await run(webhook,{headers:{'x-paystack-signature':sign(event)},rawBody:event},200)
assert.equal((await call('verify',200,{reference:ref})).paidUntil,status.paidUntil);assert.deepEqual((await call('status')).receipt,status.receipt)
assert.equal((await call('start')).active,true)
assert.deepEqual((await db.query('SELECT count(*)::int count FROM ht_saas_test_payments')).rows[0].count,1)
assert.equal((await db.query('SELECT count(*)::int count FROM ht_saas_test_access')).rows[0].count,1)
assert.deepEqual((await db.query('SELECT book FROM businesses WHERE slug=$1',[slug])).rows[0].book,book)
await db.query("UPDATE ht_saas_test_access SET paid_until=now()-interval '1 day' WHERE slug=$1",[slug])
const expired=await call('status');assert.equal(expired.active,false);assert.equal(expired.completed,true);assert.deepEqual(expired.receipt,status.receipt)
await db.query("DELETE FROM ht_limits WHERE subject='saas-paystack:owner'")
setting={...cfg,workspace:'other-workspace'};lose=true
await call('start',502,{slug:'other-workspace'})
const previousRequests=requests
const held=await call('start',200,{slug:'other-workspace'})
assert(held.pending.reference);assert.equal(held.pending.checkoutUrl,null);assert.equal(requests,previousRequests)
await db.close()
console.log('Paystack sandbox: missing/live configuration, authentication, tenant and CSRF, trusted price, duplicate checkout, reference isolation, verification mismatches, pending status, tampered webhook, verified payment, replay, lost checkout response and ledger isolation passed.')
