import {db,config} from 'hatchable'
import {check,mutate} from 'lib/book.js'
import {empty,persist} from 'lib/history.js'
import {client,guid,reconcile} from 'lib/pesapal.js'
import {fiscalPayload,submit} from 'lib/oscu.js'
const parsed=x=>typeof x==='string'?JSON.parse(x):x
const stamp=()=>new Date().toISOString()
const audit=(row,actor,action,record)=>row.book.audit.push({actor,action,record,stamp:stamp()})
async function settings(slug,kra=false){
 const key=kra?'OSCU_SANDBOX':'PESAPAL_SANDBOX'
 let c
 try{c=JSON.parse(await config.get(key))}catch{}
 check(c?.workspace===slug&&c?.mode==='sandbox','Configure '+key+' for this test workspace in Hatchable Setup.')
 if(kra)check(/^[A-Z]\d{9}[A-Z]$/.test(c.tin)&&/^\d{2}$/.test(c.branch)&&c.cmcKey&&Number.isSafeInteger(c.nextInvoice)&&c.nextInvoice>0&&Number.isSafeInteger(c.nextStock)&&c.nextStock>0,'Check OSCU device configuration')
 else check(c.key&&c.secret&&/^[^@\s]+@[^@\s]+$/.test(c.testEmail||''),'Check Pesapal test credentials')
 return c
}
async function loadOrder(slug,id){
 const row=(await db.query("SELECT b.slug,b.revision,b.book,b.counters,h.data FROM businesses b JOIN ht_history h ON h.slug=b.slug WHERE b.slug=$1 AND h.kind='orders' AND h.seq=$2",[slug,id])).rows[0]
 check(row,'Missing invoice')
 row.book=empty(parsed(row.book));row.counters=parsed(row.counters)
 row.book.orders.push(parsed(row.data))
 return row
}
async function reload(slug,id,fn){
 for(let n=0;n<3;n++){
  const row=await loadOrder(slug,id)
  fn(row,row.book.orders[0])
  try{await persist(row);return}catch(e){if(n===2||!e.message?.includes('Refresh'))throw e}
 }
}
async function bank(c){
 try{return await client(c)}catch{check(false,'Pesapal sandbox authentication unavailable. Check the setup and try again.')}
}
export async function verifyPayment(slug,id,tracking){
 const c=await settings(slug),p=await bank(c)
 let s
 try{s=await p.status(tracking)}catch{
  await reload(slug,id,(row,o)=>{
   check(o.gateway?.tracking===tracking)
   o.gateway.due=new Date(Date.now()+3600000).toISOString()
   o.gateway.lastError=stamp()
  })
  check(false,'Unable to verify yet. Check again later.')
 }
 await reload(slug,id,(row,o)=>{
  const g=o.gateway
  check(g?.tracking===tracking,'Checkout changed')
  delete g.lastError
  reconcile(row.book,o,s,c.allowTestCards===true)
 })
}
export async function notification(t,ref){
 if(!guid(t)||typeof ref!=='string'||!/^HT[A-F0-9]{24}$/.test(ref))return false
 const tracking=t.toLowerCase()
 const row=(await db.query("SELECT slug,seq FROM ht_history WHERE kind='orders' AND data ? 'gateway' AND data->'gateway'->>'tracking'=$1 AND data->'gateway'->>'ref'=$2",[tracking,ref])).rows[0]
 if(!row)return false
 const lock=await db.query("INSERT INTO ht_limits(subject,hits,period) VALUES ($1,1,now()) ON CONFLICT(subject) DO UPDATE SET period=now() WHERE ht_limits.period<now()-interval '10 seconds' RETURNING hits",['verify:'+tracking])
 if(lock.rows.length)await verifyPayment(row.slug,row.seq,tracking)
 return true
}
export async function sweep(){
 const rows=(await db.query("SELECT slug,seq,data->'gateway'->>'tracking' AS tracking FROM ht_history WHERE kind='orders' AND data ? 'gateway' AND data->'gateway'->>'due'<=$1 ORDER BY data->'gateway'->>'due' LIMIT 12",[stamp()])).rows
 let errors=0
 for(const r of rows){
  try{await verifyPayment(r.slug,r.seq,r.tracking)}catch{errors++}
 }
 return {checked:rows.length,errors}
}
export async function integrate(source,a,b,me){
 const slug=source.slug,id=b.id,email=me.email
 check(['Administrator','Accountant'].includes(me.role),'Finance access required')
 check(source.book.company.country==='Kenya'&&source.book.company.currency==='KES','Use a Kenyan KES sandbox workspace')
 check(Number.isSafeInteger(id)&&id>0)
 const row=await loadOrder(slug,id),o=row.book.orders[0],book=row.book
 check(row.revision===source.revision,'Refresh workspace first')
 if(a==='pesapal'){
  const c=await settings(slug)
  if(b.step==='register'){
   check(me.role==='Administrator','Administrator required')
   const p=await bank(c)
   if(!book.ipnId)book.ipnId=await p.register()
   audit(row,email,'Sandbox IPN registered',id);return persist(row)
  }
  if(b.step==='recover'){
   check(me.role==='Administrator'&&['Unknown','Starting'].includes(o.gateway?.state)&&guid(b.tracking),'Check tracking ID and role')
   const p=await bank(c),s=await p.status(b.tracking)
   check(s.merchant_reference===o.gateway.ref&&s.order_tracking_id?.toLowerCase()===b.tracking.toLowerCase(),'No matching merchant reference')
   o.gateway.tracking=b.tracking.toLowerCase()
   reconcile(book,o,s,c.allowTestCards===true)
   audit(row,email,'Recovered gateway reference',id)
   return persist(row)
  }
  if(b.step==='verify'){
   check(guid(o.gateway?.tracking),'No tracking ID')
   await verifyPayment(slug,id,o.gateway.tracking);return {ok:true}
  }
  if(b.step==='retry'){
   const g=o.gateway
   check(['Starting','Unknown'].includes(g?.state)&&!o.void&&o.net+o.tax-o.paid===g.amount,'Cannot retry this attempt')
   const ipn=c.ipnId||book.ipnId
   check(guid(ipn),'IPN missing')
   const p=await bank(c),result=await p.checkout(g,ipn)
   Object.assign(g,result,{state:'Waiting',due:stamp()})
   audit(row,email,'Recovered original checkout',id)
   return persist(row)
  }
  check(b.step==='start'&&!o.void&&o.paid<o.net+o.tax,'Invoice unavailable')
  check(!o.fiscal||o.fiscal.state==='Accepted','Finish eTIMS first')
  check(!o.gateway||o.gateway.state==='Failed'||o.gateway.state==='Reversed','Existing checkout requires reconciliation')
  const ipn=c.ipnId||book.ipnId
  check(guid(ipn),'Register a sandbox IPN or configure an existing sandbox IPN ID')
  const p=await bank(c)
  const ref='HT'+crypto.randomUUID().replaceAll('-','').slice(0,24).toUpperCase()
  if(o.gateway)(o.previousPayments??=[]).push(o.gateway)
  const g=o.gateway={ref,amount:o.net+o.tax-o.paid,state:'Starting',created:stamp()}
  audit(row,email,'Sandbox checkout reserved',id)
  await persist(row)
  let result
  try{result=await p.checkout(g,ipn)}catch{}
  await reload(slug,id,(r,x)=>{
   check(x.gateway?.ref===ref&&x.gateway.state==='Starting')
   Object.assign(x.gateway,result?{...result,state:'Waiting',due:stamp()}:{state:'Unknown'})
   audit(r,email,'Sandbox checkout '+x.gateway.state,id)
  })
  return {ok:true}
 }
 check(a==='oscu','Invalid route')
 const c=await settings(slug,true),product=book.products.find(p=>p.id===o.item)
 check(product&&!o.void,'Missing item or void invoice')
 const device=c.tin+'-'+c.branch
 const seq=book.oscuSeq??={device,invoice:c.nextInvoice,stock:c.nextStock}
 check(seq.device===device,'Wrong device')
 let f=o.fiscal
 if(b.step==='begin'||b.step==='credit'){
  const credit=b.step==='credit'
  check(credit?f?.state==='Accepted'&&!o.paid:!f,'Check original or settle reversal first')
  check(!o.gateway||['Paid','Reversed','Failed'].includes(o.gateway.state),'Complete checkout first')
  check(!o.paid||o.paid===o.net+o.tax,'Reconcile partial payments before fiscal submission')
  const pending=(await db.query("SELECT seq FROM ht_history WHERE slug=$1 AND kind='orders' AND data ? 'fiscal' AND data->'fiscal'->>'state' NOT IN ('Accepted','Credited') LIMIT 1",[slug])).rows
  check(!pending.length,'Resolve earlier fiscal submission first')
  const mapping=credit?f.mapping:c.items?.[o.item]
  check(mapping,'Configure OSCU item mapping')
  const buyer=credit?f.buyer:(b.buyer||null)
  check(!buyer||typeof buyer==='string'&&/^[A-Z][0-9]{9}[A-Z]$/.test(buyer),'Check sandbox buyer PIN')
  check(credit||!o.paid||['01','06','07'].includes(b.payment),'Confirm actual payment type')
  f=o.fiscal={credit,started:stamp(),mapping,number:seq.invoice++,stockNumber:seq.stock++,buyer,
   payment:credit?f.payment:o.paid?b.payment:'02',stage:credit||mapping.registered||book.registered?.includes(mapping.code)?'sale':'item',
   balance:product.stock+(credit?o.qty:0),...(credit?{original:f.number,originalStock:f.stockNumber,sale:f,reason:b.reason}:{})}
 }else if(b.step==='resume'){
  const attestation=c.confirmedAbsent
  check(me.role==='Administrator'&&['Rejected','Unknown','Sending'].includes(f?.state)&&attestation?.number===f.number&&attestation.stage===f.stage&&attestation.token===f.attempt&&typeof attestation.ticket==='string'&&attestation.ticket.length>3,'Require confirmation of non-acceptance from KRA for this exact attempt')
  audit(row,email,'OSCU authorized retry '+attestation.ticket.slice(0,50),id)
  if(f.stage==='item'&&!f.credit)f.mapping=c.items[o.item]
  delete f.code
 }else{
  check(b.step==='continue'&&f?.state==='Ready','Only an acknowledged next step can continue')
 }
 const stage=f.stage,number=f.number
 let payload
 try{payload=fiscalPayload(stage,c,o,f)}catch{check(false,'Check tax rate, item mapping, fiscal sequence or credit reason')}
 f.state='Sending';f.attempt=crypto.randomUUID()
 audit(row,email,'OSCU sending '+stage,id)
 await persist(row)
 let answer
 try{answer=await submit(c,payload)}catch{}
 await reload(slug,id,(r,x)=>{
  const current=x.fiscal
  check(current.attempt===f.attempt&&current.number===number&&current.state==='Sending'&&current.stage===stage)
  if(!answer)current.state='Unknown'
  else if(answer.error){current.state='Rejected';current.code=answer.error}
  else{
   if(answer.receipt)current.receipt=answer.receipt
   if(stage==='item')(r.book.registered??=[]).push(current.mapping.code)
   current.stage=({item:'sale',sale:'movement',movement:'balance',balance:'done'})[stage]
   current.state=current.stage==='done'?(current.credit?'Credited':'Accepted'):'Ready'
   if(current.state==='Credited')mutate(r.book,'void',{id},email,r.counters)
  }
  audit(r,email,'OSCU '+stage+' '+current.state,id)
 })
 return {ok:true}
}
