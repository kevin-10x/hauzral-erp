// Trust boundary tests for actual ERP signup/membership and independent mock central server.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHmac,createHash} from 'node:crypto'
import {PGlite} from '@electric-sql/pglite'
import * as work from '../lib/work.js'
import * as book from '../lib/book.js'
const db=new PGlite(),sql=file=>readFileSync(file,'utf8')
for(const n of ['001','002','003','004','005','006'])await db.exec(sql('migrations/'+n+'.sql'))
const compile=(file,vars,suffix='')=>new Function(...Object.keys(vars),sql(file).replace(/^import .*$/gm,'').replace(/export default async function/,'return async function').replaceAll('export ','')+suffix)(...Object.values(vars))
const repo=compile('lib/history.js',{db,...book},';return {state,commit,empty,master,persist}')
const action=compile('api/[action].js',{db,...work,...book,...repo,integrate:()=>{throw Error('Merchant integration must not run')}})
const primary='central-test-erp',other='central-test-other',user={id:'subject-account-owner',email:'owner@example.com'}, outsider={id:'other-owner',email:'other@example.com'},key='A'.repeat(43)
const expectedHash=(kind,v)=>'test-'+createHash('sha256').update('test-fixture-project\0erp\0'+kind+'\0'+v).digest('hex')
const cfg={mode:'test',enabled:true,workspace:primary,namespace:'test-fixture-project',testEmail:'erp-central@example.com',origin:'https://billing.example.test'}
let setting=null,secret=null,calls=0,initializations=0,verifyPending=true,lose=true,pending=null,receipt=null,expiresAt=null,fakeLive=false,alterAmount=false,invalidPopup=false
const reference='hzb-test-12345678-1234-1234-1234-123456789abc'
const config={get:async n=>n==='ERP_CENTRAL_BILLING_SANDBOX'?setting:n==='ERP_CENTRAL_TEST_ASSERTION_KEY'?secret:null}
const centralFetch=async(url,options)=>{
 calls++;assert.ok(url.startsWith('https://billing.example.test/v1/products/erp/'));assert.equal(options.method,'POST');assert.equal(options.redirect,'error')
 const jwt=options.headers.Authorization.slice(7).split('.')
 assert.deepEqual(JSON.parse(Buffer.from(jwt[0],'base64url').toString()),{alg:'HS256',typ:'JWT'})
 assert.equal(jwt[2],createHmac('sha256',key).update(jwt[0]+'.'+jwt[1]).digest('base64url'))
 const claims=JSON.parse(Buffer.from(jwt[1],'base64url').toString())
 assert.equal(claims.iss,'erp');assert.equal(claims.aud,'hauzral-central-billing-test');assert.equal(claims.scope,'billing:admin')
 assert.equal(claims.tenant,expectedHash('workspace',primary));assert.equal(claims.sub,expectedHash('actor',user.id));assert.equal(claims.email,cfg.testEmail);assert.equal(claims.exp-claims.iat,90)
 const b=JSON.parse(options.body),op=url.split('/').at(-1)
 if(op==='checkout'){
  assert.deepEqual(Object.keys(b).sort(),['channel','idempotencyKey'])
  if(!pending&&!receipt){initializations++;pending={reference,amountMinor:200000,currency:'KES',channel:b.channel,checkoutUrl:'https://checkout.paystack.com/fixture-only',accessCode:'provider-access-fixture',ownerMayResume:true,popupAvailable:true,status:'awaiting-verification'}}
  if(lose){lose=false;throw Error('mocked disconnect')}
 }else if(op==='verify'){
  assert.deepEqual(b,{reference})
  if(!verifyPending&&!receipt){
   receipt={reference,amountMinor:200000,currency:'KES',channel:pending.channel,verifiedAt:'2027-01-01T09:00:00Z'}
   pending=null;expiresAt='2027-01-31T09:00:00Z'
  }
 }else assert.deepEqual(b,{})
 const body={mode:fakeLive?'live':'test',product:'erp',priceStatus:'approved-private-test-only',amountMinor:alterAmount?1:200000,currency:'KES',intervalDays:30,autoRenew:false,productionEntitlement:fakeLive,testPass:{active:!!receipt,expiresAt},pending:invalidPopup&&pending?{...pending,ownerMayResume:false}:pending,receipt,...(op==='verify'?{verification:receipt?'confirmed':'pending'}:{})}
 return {ok:true,status:200,json:async()=>body}
}
const lib=compile('lib/central-billing.js',{db,config,fetch:centralFetch},';return {centralBilling,safeCentralError}')
const handler=compile('api/billing/central.js',lib)
async function run(func,req,expected=200){
 let body,code=200
 await func(req,{setHeader(){},status(n){code=n;return this},json(x){body=x}})
 assert.equal(code,expected,JSON.stringify(body))
 return body
}
const signup=(slug,u)=>run(action,{user:u,method:'POST',headers:{'x-hauzral':'1'},params:{action:'signup'},body:{slug,name:'Fixture',company:'Fictional business',country:'Kenya',currency:'KES'}})
const call=(action,expected=200,body={},extra={})=>run(handler,{user,method:'POST',headers:{'x-hauzral':'1'},body:{slug:primary,action,...body},...extra},expected)
await signup(primary,user);await signup(other,outsider)
assert.equal((await call('status')).enabled,false);await call('checkout',503,{channel:'card',idempotencyKey:crypto.randomUUID()})
setting={...cfg,mode:'live'};secret=key;assert.equal((await call('status')).enabled,false)
setting=cfg;secret=null;assert.equal((await call('status')).enabled,false)
secret=key
await call('status',403,{}, {user:null})
await call('status',403,{}, {user:outsider})
await call('status',403,{}, {user:{id:'unbound',email:user.email}})
await call('status',403,{}, {headers:{'x-hauzral':'1','sec-fetch-site':'cross-site'}})
assert.equal((await call('status',200,{slug:other},{user:outsider})).enabled,false)
for(const field of ['amount','tenant','account','actor','email','product','mode','accessCode','checkoutUrl'])await call('checkout',400,{channel:'card',idempotencyKey:crypto.randomUUID(),[field]:'attacker'})
assert.equal(calls,0)
assert.equal((await call('status')).amountMinor,200000)
fakeLive=true;await call('status',502);fakeLive=false
alterAmount=true;await call('status',502);alterAmount=false
const idem=crypto.randomUUID()
await call('checkout',502,{channel:'mobile_money',idempotencyKey:idem})
const recovered=await call('status');assert.equal(recovered.pending.reference,reference);assert.equal(recovered.pending.accessCode,'provider-access-fixture');assert.equal(recovered.pending.popupAvailable,true);assert.equal(initializations,1)
invalidPopup=true;await call('status',502);invalidPopup=false
const retry=await call('checkout',200,{channel:'mobile_money',idempotencyKey:idem});assert.equal(retry.pending.reference,reference);assert.equal(initializations,1)
assert.equal((await call('verify',200,{reference})).verification,'pending')
verifyPending=false
const verified=await call('verify',200,{reference})
assert.equal(verified.testPass.active,true);assert.equal(verified.productionEntitlement,false);assert.equal(verified.receipt.amountMinor,200000)
assert.equal((await call('verify',200,{reference})).testPass.expiresAt,verified.testPass.expiresAt)
assert.equal(initializations,1)
assert.equal((await db.query('SELECT count(*)::int n FROM ht_history')).rows[0].n,0)
assert.equal((await db.query('SELECT count(*)::int n FROM ht_saas_test_payments')).rows[0].n,0)
await db.close()
console.log('ERP central adapter: actual workspace signup + subject-bound admin, disabled/live guard, forged identity/price rejection, independent signed contract, stable actor/tenant, lost connection recovery and no merchant ledger or direct Paystack writes passed.')
