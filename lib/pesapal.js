const base='https://cybqa.pesapal.com/pesapalv3/api/'
const site='https://hauzral-erp.hatchable.site'
export const ipnURL=site+'/api/payments/ipn'
export const returnURL=site+'/api/payments/return'
export const guid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
const same=(x,y)=>typeof x==='string'&&x.toLowerCase()===y.toLowerCase()
export async function client(c,transport=fetch){
 const send=async(path,body,token)=>{
  const r=await transport(base+path,{method:body?'POST':'GET',headers:{Accept:'application/json','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},redirect:'error',...(body?{body:JSON.stringify(body)}:{})})
  if(!r.ok)throw Error('Sandbox HTTP error')
  return r.json()
 }
 const t=await send('Auth/RequestToken',{consumer_key:c.key,consumer_secret:c.secret})
 if(!t.token||t.error)throw Error('Sandbox authentication failed')
 return {
  async register(){
   const x=await send('URLSetup/RegisterIPN',{url:ipnURL,ipn_notification_type:'GET'},t.token)
   if(!guid(x.ipn_id)||Number(x.ipn_status)!==1||x.url!==ipnURL||x.error)throw Error('IPN registration not confirmed')
   return x.ipn_id
  },
  async checkout(g,notification_id){
   const x=await send('Transactions/SubmitOrderRequest',{id:g.ref,currency:'KES',amount:g.amount/100,description:'Hauzral ERP sandbox',callback_url:returnURL,notification_id,billing_address:{email_address:c.testEmail,country_code:'KE'}},t.token)
   if(x.error||!guid(x.order_tracking_id)||x.merchant_reference!==g.ref||Number(x.status)!==200)throw Error('Checkout not confirmed')
   const url=new URL(x.redirect_url)
   if(url.origin!=='https://cybqa.pesapal.com'||url.username||url.password||!same(url.searchParams.get('OrderTrackingId'),x.order_tracking_id))throw Error('Unexpected checkout')
   return {tracking:x.order_tracking_id.toLowerCase(),link:url.href}
  },
  status:tracking=>send('Transactions/GetTransactionStatus?orderTrackingId='+encodeURIComponent(tracking),null,t.token)
 }
}
export function assess(g,s,allowCard=false){
 if(Number(s.status_code)===0&&s.error?.message?.toLowerCase()==='pending payment')return 'Waiting'
 if(Number(s.status)!==200||s.error||s.merchant_reference!==g.ref||!same(s.order_tracking_id,g.tracking)||s.currency!=='KES'||!/^\d+(\.\d{1,2})?$/.test(String(s.amount))||Math.round(Number(s.amount)*100)!==g.amount)return 'Review'
 if(s.status_code===2&&!g.posted)return 'Failed'
 if(s.status_code===3){
  if(g.posted&&s.confirmation_code&&String(s.confirmation_code).toUpperCase()!==g.confirmation)return 'Review'
  return 'Reversed'
 }
 if(s.status_code!==1||String(s.payment_status_description).toLowerCase()!=='completed')return 'Review'
 const method=String(s.payment_method).toLowerCase().replace(/[ -]/g,'')
 if(method!=='mpesa'&&!(allowCard&&['visa','mastercard'].includes(method)))return 'Review'
 if(typeof s.confirmation_code!=='string'||!/^[a-z0-9-]{4,50}$/i.test(s.confirmation_code))return 'Review'
 if(g.posted&&s.confirmation_code.toUpperCase()!==g.confirmation)return 'Review'
 return 'Paid'
}
export function reconcile(book,o,s,allowCard=false){
 const g=o.gateway,now=new Date(),date=new Date(+now+10800000).toISOString().slice(0,10)
 const old=g.state
 let result=assess(g,s,allowCard)
 if(g.reversed)return
 if(g.posted&&result==='Waiting')result='Review'
 if(result==='Paid'&&!g.posted&&(o.void||o.net+o.tax-o.paid!==g.amount))result='Review'
 if(result==='Reversed'&&g.posted&&o.paid<g.amount)result='Review'
 const apply=result==='Paid'&&!g.posted,undo=result==='Reversed'&&g.posted
 if(apply||undo){
  const sign=undo?-1:1,amount=sign*g.amount,actor='Pesapal sandbox'
  if(apply){
   g.confirmation=s.confirmation_code.toUpperCase()
   g.method=/^m[ -]?pesa$/i.test(s.payment_method)?'M-Pesa':'Sandbox card'
   g.posted=true
  }
  if(undo)g.reversed=true
  const account=g.method==='M-Pesa'?'Mobile money':'Sandbox card'
  const reference=(undo?'REV-':'')+g.confirmation
  const stats=book.stats
  o.paid+=amount;stats.open-=sign
  stats.balances[account]=(stats.balances[account]||0)+amount
  stats.balances.Receivables-=amount
  if(!Number.isSafeInteger(stats.balances[account])||!Number.isSafeInteger(stats.balances.Receivables))throw Error('Invalid balance')
  book.receipts.push({date,invoice:o.id,method:g.method,reference,amount,actor,tracking:g.tracking})
  book.journal.push({date,actor,memo:actor+' '+reference+' INV-'+o.id,debit:undo?'Receivables':account,credit:undo?account:'Receivables',amount:g.amount})
 }
 if(old!==result)book.audit.push({actor:'Pesapal sandbox',stamp:now.toISOString(),action:'payment '+result,record:o.id})
 g.state=result;g.checked=now.toISOString()
 g.due=['Failed','Reversed'].includes(result)?null:new Date(+now+(result==='Paid'?86400000:3600000)).toISOString()
 if(result==='Paid'&&+now-Date.parse(g.created)>30*86400000)g.due=null
}
