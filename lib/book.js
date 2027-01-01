export const countries={Kenya:'KES',Uganda:'UGX',Tanzania:'TZS',Somalia:'SOS',Rwanda:'RWF',Burundi:'BIF'}
const access={Administrator:'customer deal order product receipt expense void user audit ledger',Sales:'customer deal order',Inventory:'product',Accountant:'receipt expense void ledger',Viewer:'',HR:'',Marketing:'',Projects:'',Support:''}
export function check(ok,message='Invalid entry'){if(!ok)throw Object.assign(new Error(message),{name:'BusinessError'})}
function field(v){check(typeof v==='string'&&v.trim().length&&v.length<=150,'Check required fields');return v.trim()}
function address(v){check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(field(v)),'Check email');return field(v).toLowerCase()}
export function create(b,email){
 check(typeof b.country==='string'&&Object.hasOwn(countries,b.country)&&[...Object.values(countries),'USD'].includes(b.currency))
 return {company:{name:field(b.company),slug:b.slug,country:b.country,currency:b.currency},users:[{id:1,name:field(b.name),email:address(email),role:'Administrator',active:1}],customers:[],products:[],deals:[],journal:[],orders:[],audit:[],receipts:[]}
}
export function read(book,email){
 const me=book.users.find(u=>u.active&&u.email===email)
 check(me,'Access denied. Check your workspace ID and email.')
 const rights=access[me.role].split(' ')
 const {users,journal,audit,receipts,stats,work,...rest}=book
 if(!rights.includes('ledger')){delete rest.ipnId;delete rest.oscuSeq;delete rest.registered}
 const clean=({subject,...u})=>u
 if(['Inventory','Projects','Support','Marketing','HR'].includes(me.role)){
  rest.customers=rest.customers.map(({id,name})=>({id,name,email:'',phone:''}))
  rest.deals=[]
 }
 return {...rest,rights,me:clean(me),roles:Object.keys(access),...(rights.includes('ledger')?{journal,receipts}:{}),...(rights.includes('user')?{users:users.map(clean),audit}:{})}
}
export function mutate(book,a,b,email,counters={}){
 const {rights,me}=read(book,email)
 check(rights.includes(a)&&!!a,'Permission denied')
 check(!b.id||(Number.isSafeInteger(b.id)&&b.id>0))
 const {currency,country}=book.company
 const whole=['UGX','BIF','RWF'].includes(currency)
 const quantum=whole?100:1
 const now=new Date().toISOString(),date=new Date(Date.now()+(['Rwanda','Burundi'].includes(country)?2:3)*3600000).toISOString().slice(0,10)
 const amount=v=>{check(/^\d{1,9}(\.\d{1,2})?$/.test(v)&&Number(v)>0&&(!whole||Number.isInteger(+v)),'Check amount and currency precision');return Math.round(+v*100)}
 const int=(v,min=1)=>{check(/^\d{1,7}$/.test(v)&&+v>=min,'Check quantity or record');return +v}
 const find=(list,id)=>{const o=list.find(x=>x.id===int(id));check(o,'Missing record');return o}
 let id=b.id
 function save(list,v){
  if(id){const o=find(list,id);Object.assign(o,v)}
  else {id=list.length+1;list.push({id,...v})}
 }
 function post(memo,debit,credit,amount){
  if(amount)book.journal.unshift({id:(counters.journal||0)+book.journal.length+1,date,actor:email,memo,debit,credit,amount})
 }
 function sale(o,reverse=false){
  const pair=(credit,n)=>post((reverse?'Reverse ':'')+'INV-'+o.id,reverse?credit:'Receivables',reverse?'Receivables':credit,n)
  pair('Sales revenue',o.net);pair('Tax payable',o.tax)
 }
 switch(a){
 case 'customer':save(book.customers,{name:field(b.name),phone:field(b.phone),email:address(b.email)});break
 case 'deal':
  check(['Lead','Qualified','Proposal','Negotiation','Won','Lost'].includes(b.stage))
  save(book.deals,{name:field(b.name),client:find(book.customers,b.client).id,value:amount(b.value),stage:b.stage});break
 case 'user':{
  const addr=address(b.email)
  if(id)check(find(book.users,id).email===addr,'Disable the old account and add the new email separately')
  check(typeof b.role==='string'&&Object.hasOwn(access,b.role)&&['0','1'].includes(b.active))
  check(+id!==me.id&&!book.users.some(u=>u.email===addr&&u.id!==+id),'Own access or duplicate email')
  save(book.users,{name:field(b.name),email:addr,role:b.role,active:+b.active});break}
 case 'product':{
  check(['Taxable','Zero-rated','Exempt','Outside scope'].includes(b.category))
  const rate=b.category==='Taxable'?amount(b.rate):0
  check(rate<=10000,'Invalid rate')
  save(book.products,{name:field(b.name),price:amount(b.price),stock:int(b.stock,0),category:b.category,rate});break}
 case 'order':{
  const p=find(book.products,b.item),c=find(book.customers,b.client),qty=int(b.qty)
  check(p.stock>=qty,'Insufficient stock')
  const gross=p.price*qty
  check(gross<1e12,'Order too large')
  const tax=Math.round((gross/quantum)*p.rate/(10000+p.rate))*quantum
  id=(counters.orders||0)+book.orders.length+1
  const o={id,date,created:now,client:c.id,customer:c.name,item:p.id,product:p.name,qty,price:p.price,net:gross-tax,tax,category:p.category,rate:p.rate,paid:0,void:0}
  p.stock-=qty;book.orders.unshift(o);sale(o);break}
 case 'void':{
  const o=find(book.orders,id)
  check(!o.paid&&!o.void,'Only open unpaid invoices can be reversed')
  o.void=1;o.reversed=date;find(book.products,o.item).stock+=o.qty;sale(o,true);break}
 case 'receipt':{
  const o=find(book.orders,id),n=amount(b.amount)
  check(!o.void&&n<=o.net+o.tax-o.paid,'Check outstanding amount')
  check(['Cash','M-Pesa','Airtel Money','MTN MoMo','Other mobile money'].includes(b.method))
  check(b.method==='Cash'||b.externalConfirmed===true,'Confirm the outside payment in your own till or bank records before recording')
  const ref=b.method==='Cash'?'':field(b.reference).toUpperCase()
  check(!ref||/^[A-Z0-9-]{4,50}$/.test(ref),'Check provider reference')
  check(!ref||!book.receipts.some(r=>r.method===b.method&&r.reference===ref),'Duplicate payment reference')
  o.paid+=n;book.receipts.unshift({date,invoice:o.id,method:b.method,reference:ref,amount:n,actor:email,source:'manual-external-receipt'})
  post(b.method+' '+ref+' INV-'+o.id,b.method==='Cash'?'Cash':'Mobile money','Receivables',n);break}
 case 'expense':post(field(b.memo),'Operating expenses','Cash',amount(b.amount));id=book.journal[0].id;break
 default:check(false,'Unsupported action')
 }
 book.audit.unshift({actor:email,stamp:now,action:a,record:int(id)})
 const stats=book.stats??={balances:{},months:{},sales:0,count:0,open:0}
 for(const entry of book.journal){
  if(entry.id<=(counters.journal??stats.lastJournal??0))continue
  for(const [k,sign] of [[entry.debit,1],[entry.credit,-1]]){
   stats.balances[k]=(stats.balances[k]||0)+sign*entry.amount
   check(Number.isSafeInteger(stats.balances[k]),'Balance limit reached')
  }
 }
 if(book.journal.length)stats.lastJournal=book.journal[0].id
 if(['order','void','receipt'].includes(a)){
  const o=find(book.orders,id),gross=o.net+o.tax
  if(a==='receipt'){if(o.paid===gross)stats.open--}
  else{
   const sign=a==='order'?1:-1,month=o.date.slice(0,7)
   stats.months[month]=(stats.months[month]||0)+sign*gross
   stats.sales+=sign*gross;stats.count+=sign;stats.open+=sign
   check(Number.isSafeInteger(stats.sales),'Sales limit reached')
  }
 }
}
