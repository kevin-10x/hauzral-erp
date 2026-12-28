import * as work from '../lib/work.js'
import assert from 'node:assert/strict'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import * as book from '../lib/book.js'
import * as pesapal from '../lib/pesapal.js'
import * as oscu from '../lib/oscu.js'
const db=new PGlite(),sql=file=>readFileSync(file,'utf8')
for(const n of ['001','002','003','004','005'])await db.exec(sql('migrations/'+n+'.sql'))
const compile=(file,vars,suffix='')=>new Function(...Object.keys(vars),sql(file).replace(/^import .*$/gm,'').replace(/export default async function/,'return async function').replaceAll('export ','')+suffix)(...Object.values(vars))
const repo=compile('lib/history.js',{db,...book},';return {state,commit,empty,master,persist}')
const slug='qa-ke',email='admin@example.com',user={id:'owner',email}
const keys={PESAPAL_SANDBOX:{mode:'sandbox',workspace:slug,key:'test',secret:'test',testEmail:'qa@example.com'},OSCU_SANDBOX:{mode:'sandbox',workspace:slug,tin:'A123456789Z',branch:'00',cmcKey:'fixture',nextInvoice:8,nextStock:27,items:{1:{code:'TEST1',classification:'1234567890',type:'2',origin:'KE',unit:'U',pack:'NT'}}}}
const config={get:async n=>JSON.stringify(keys[n])}
let lose=true;let t=crypto.randomUUID(),ref,ipn=crypto.randomUUID(),status,requests=0,last,missing=false
const transport=async(url,options)=>{
 const x=options.body?JSON.parse(options.body):{}
 const ok=y=>({ok:true,json:async()=>y})
 if(url.startsWith('https://etims-api-sbx.kra.go.ke/etims-api/')){
  assert.equal(x.cmcKey,'fixture')
  last=x
  if(missing)throw Error('simulated timeout')
  return ok({resultCd:'000',data:{curRcptNo:73,rcptSign:'signature',intrlData:'data',sdcDateTime:'20261203000000'}})
 }
 assert(url.startsWith('https://cybqa.pesapal.com/pesapalv3/api/'))
 if(url.endsWith('RequestToken'))return ok({token:'sandbox'})
 assert.equal(options.headers.Authorization,'Bearer sandbox')
 if(url.endsWith('RegisterIPN'))return ok({ipn_id:ipn,ipn_status:1,url:x.url})
 if(url.endsWith('SubmitOrderRequest')){
  if(requests===1)assert.equal(x.id,ref)
  ref=x.id;requests++
  if(lose){lose=false;throw Error('lost checkout response')}
  assert.equal(x.notification_id,ipn)
  return ok({status:'200',order_tracking_id:t,merchant_reference:ref,redirect_url:'https://cybqa.pesapal.com/test?OrderTrackingId='+t})
 }
 assert(url.endsWith('GetTransactionStatus?orderTrackingId='+t))
 return ok(status)
}
const bridge=compile('lib/bridge.js',{db,...book,config,...repo,...pesapal,...oscu,client:c=>pesapal.client(c,transport),submit:(c,d)=>oscu.submit(c,d,transport)},';return {integrate,notification,sweep}')
const handler=compile('api/[action].js',{db,...work,...book,...repo,...bridge})
const ipnRoute=compile('api/payments/ipn.js',bridge)
let state
async function call(action,b={},expected=200){
 let result,code=200
 const res={setHeader(){},status(n){code=n;return this},json(v){result=v}}
 await handler({method:'POST',user,headers:{'x-hauzral':'1'},params:{action},body:{slug,workspace:slug,actor:1,revision:state?.revision,...b}},res)
 assert.equal(code,expected,action+JSON.stringify(result).slice(0,120))
 if(action==='state')state=result
 else await call('state')
 return result
}
const fire=async(track=t,reference=ref)=>{
 let code=200
 await ipnRoute({method:'GET',query:{OrderTrackingId:track,OrderMerchantReference:reference,status_code:1}},{setHeader(){},status(n){code=n;return this},json(){}})
 return code
}
await call('signup',{name:'Admin',country:'Kenya',currency:'KES',company:'Sandbox'})
const voice=compile('api/voice.js',{db,events:{publish:async()=>{}},config})
const {room,token,invite}=await call('room')
const guest=crypto.randomUUID()
async function signal(op,key,expected=200,extra={}){
 let status=200,result
 await voice({method:'POST',headers:{'x-hauzral':'1'},body:{room,token:key,op,...extra}},
 {setHeader(){},status(n){status=n;return this},json(x){result=x}})
 assert.equal(status,expected)
 return result
}
await signal('state',invite,403)
await signal('join',invite,200,{guest})
await signal('join',invite,403,{guest:crypto.randomUUID()})
await signal('offer',guest,200,{sdp:'v=0 fake offer'})
assert.equal((await signal('state',token)).sdp,'v=0 fake offer')
await signal('answer',token,200,{sdp:'v=0 fake answer'})
assert.equal((await signal('state',guest)).sdp,'v=0 fake answer')
await signal('end',token)
await signal('state',guest,403)
console.log('Room invitation, signaling and termination passed.')
await call('product',{name:'Sample',stock:8,price:116,category:'Taxable',rate:16})
await call('customer',{name:'Buyer',email:'buyer@example.com',phone:'000'})
const order=()=>call('order',{item:1,qty:1,client:1})
await order()
const pay=(step,expected=200)=>call('pesapal',{id:1,step},expected)
keys.PESAPAL_SANDBOX.workspace='wrong'
await pay('register',409);keys.PESAPAL_SANDBOX.workspace=slug
await pay('register');await pay('start');assert.equal(state.orders[0].gateway.state,'Unknown');await pay('retry');await pay('start',409)
assert.equal(requests,2)
await call('void',{id:1},409)
assert.equal(await fire(crypto.randomUUID()),400)
status={status:'500',status_code:0,error:{message:'Pending Payment'}}
assert.equal(await fire(),200);await call('state')
assert.equal(state.orders[0].paid,0)
const success={status:'200',status_code:1,payment_status_description:'Completed',order_tracking_id:t,merchant_reference:ref,amount:116,currency:'KES',confirmation_code:'DEMO1',payment_method:'M-PESA'}
for(const mismatch of [{amount:117},{currency:'USD'},{merchant_reference:'wrong'},{order_tracking_id:'bad'},{payment_method:'Visa'},{confirmation_code:''}])assert.equal(pesapal.assess(state.orders[0].gateway,{...success,...mismatch}),'Review')
assert.equal(pesapal.assess(state.orders[0].gateway,{...success,status_code:2}),'Failed')
status={...success,amount:117}
await pay('verify');assert.equal(state.orders[0].gateway.state,'Review');assert.equal(state.orders[0].paid,0)
status=success
await db.query("DELETE FROM ht_limits WHERE subject LIKE 'verify:%'")
assert.equal(await fire(),200);await call('state')
assert.equal(state.orders[0].paid,11600)
await pay('verify');assert.equal(state.receipts.length,1);assert.equal(state.stats.balances.Receivables,0)
status={...success,status_code:3,payment_status_description:'Reversed'}
await db.query("UPDATE ht_history SET data=jsonb_set(data,'{gateway,due}',to_jsonb('2020-01-01'::text)) WHERE kind='orders'")
assert.deepEqual(await bridge.sweep(),{checked:1,errors:0})
await call('state')
await pay('verify')
assert.equal(state.orders[0].paid,0);assert.equal(state.receipts.length,2);assert.equal(state.stats.balances['Mobile money'],0)
console.log('Passed checkout, duplicate submission, callback, invalid notification, mismatch, completion, replay and scheduled reversal.')
const kra=(step,id=1,expected=200)=>call('oscu',{step,id,reason:'02'},expected)
await kra('begin');assert.equal(state.orders[0].fiscal.stage,'sale')
await call('void',{id:1},409)
await kra('continue');assert.equal(last.invcNo,8);assert.equal(last.taxAmtB,16)
await kra('continue');assert.equal(last.sarTyCd,'11')
await kra('continue');assert.equal(last.rsdQty,7)
assert.equal(state.orders[0].fiscal.state,'Accepted')
await kra('credit');assert.equal(last.orgInvcNo,8);assert.equal(last.rcptTyCd,'R')
await kra('continue');assert.equal(last.sarTyCd,'03')
await kra('continue');assert.equal(last.rsdQty,8)
assert.equal(state.orders[0].void,1);assert.equal(state.products[0].stock,8);assert.equal(state.stats.sales,0)
await order();missing=true;await kra('begin',2)
assert.equal(state.orders[0].fiscal.state,'Unknown')
await kra('continue',2,409)
await kra('resume',2,409)
const stopped=state.orders[0].fiscal
keys.OSCU_SANDBOX.confirmedAbsent={number:stopped.number,stage:stopped.stage,token:stopped.attempt,ticket:'TEST-123'}
missing=false
await kra('resume',2)
assert.equal(state.orders[0].fiscal.stage,'movement')
console.log('Passed OSCU item, sale, receipt, stock movement, stock master, credit note, local reversal and timeout hold.')
await db.close()
