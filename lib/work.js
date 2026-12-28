// Schemas contain labels and field types only. The server owns validation and transitions.
const modules={
 calls:['Communications','Call center','call','Queue requests, assign agents, track conversations and schedule follow-ups.','Support Sales','title phone direction queue priority owner date notes','Queued|Callback|Connected|Closed'],
 mailbox:['Communications','Mail','message','Private team correspondence. External delivery requires a configured sender.','*','title owner content','Sent'],
 drive:['Collaboration','Drive','file','Share private downloads with your workspace.','*','title topic','Shared'],
 sign:['Collaboration','Signatures','signature request','Request a named team member’s acknowledgment of a fixed text.','*','title owner content','Pending|Signed|Declined'],
 payroll:['People','Payroll','pay statement','Review entered deductions and calculated net pay. Payroll does not submit statutory returns.','HR Accountant','title employee date gross allowances tax pension other notes','Draft|Submitted|Approved|Paid'],
 claims:['People','Expense claims','claim','Request review before finance reimburses an expense.','*','title date cost notes','Submitted|Approved|Rejected|Paid'],
 listings:['Commerce','Storefront','listing','Publish selected products to your customer catalog.','Sales Inventory','title product content','Draft|Published|Hidden'],
 requests:['Commerce','Online orders','order request','Confirm customer requests and convert accepted lines into invoices.','Sales','title email phone product quantity notes','New|Cancelled'],
 segments:['Sales & marketing','Audience','subscriber','Keep an opt-in register and prepare personalized campaign drafts.','Marketing Sales','title email topic date notes','Opted in|Unsubscribed'],
 sequences:['Sales & marketing','Mail campaigns','template','Use {name} and {email} to prepare messages for opted-in audiences.','Marketing Sales','title topic content date','Draft|Ready|Archived'],
 builder:['Tools','App builder','app','Define a shared table. Use one field per line with a type such as Cost:number or Delivery:date.','','title questions','Draft|Published|Archived'],

 leads:['Sales & marketing','Leads','lead','Capture prospects and convert qualified companies to customers.','Sales Marketing','title email phone source campaign owner date notes','New|Contacted|Qualified|Lost'],
 quotes:['Sales & marketing','Quotes','quote','Prepare a tax-inclusive estimate. Accepted quotes can issue invoices.','Sales','title customer product quantity date notes','Draft|Sent|Accepted|Declined'],
 campaigns:['Sales & marketing','Campaigns','campaign','Track planned spend, reach and attributed leads.','Sales Marketing','title channel owner date budget reach notes','Draft|Scheduled|Active|Complete'],
 events:['Sales & marketing','Events','event','Plan webinars and events with a date, venue and attendance.','Marketing Sales','title date time venue owner capacity attendees notes','Planning|Confirmed|Finished|Cancelled'],
 appointments:['Sales & marketing','Bookings','booking','Schedule customer appointments and prevent double bookings.','Sales Support','title customer owner date time duration notes','Booked|Completed|Cancelled'],
 tickets:['Service','Help desk','ticket','Assign customer issues, set due dates and record resolutions.','Support Sales','title customer priority owner date notes resolution','Open|In progress|Waiting|Resolved'],
 articles:['Service','Knowledge base','article','Publish internal answers and support guides.','Support','title topic content','Draft|Published'],
 visits:['Service','Field service','visit','Assign on-site jobs, locations and service notes.','Sales Support','title customer location owner date time duration notes','Scheduled|On site|Finished|Cancelled'],
 projects:['Projects','Projects','project','Coordinate delivery, ownership and deadlines.','Projects Sales','title customer owner date budget notes','Planned|Active|Paused|Complete'],
 tasks:['Projects','Tasks','task','Track assignments across projects or independent work.','*','title project owner priority date notes','To do|In progress|Blocked|Done'],
 issues:['Projects','Issues','issue','Organize defects and track their resolution.','*','title project priority owner date notes resolution','New|In progress|Resolved'],
 hours:['Projects','Timesheets','time entry','Log minutes against a project for manager review.','*','title project date minutes notes','Submitted|Approved|Rejected'],
 employees:['People','Employees','employee','Maintain the restricted employee directory.','HR','title email phone department position date notes','Active|On leave|Exited'],
 applicants:['People','Recruitment','candidate','Move candidates from application through hiring.','HR','title email phone position department date notes','Applied|Interview|Offer|Hired|Declined'],
 leave:['People','Leave','leave request','Submit personal leave for independent review.','*','title leaveType start end notes','Submitted|Approved|Rejected'],
 attendance:['People','Attendance','attendance entry','Record your daily working hours.','*','title date time finish notes','Recorded'],
 suppliers:['Operations','Suppliers','supplier','Keep purchasing contacts and supplier terms.','Inventory Accountant','title email phone location notes','Active|Inactive'],
 purchases:['Operations','Purchase orders','purchase order','Receive approved stock into inventory once per order.','Inventory Accountant','title supplier product quantity cost date notes','Draft|Ordered|Cancelled'],
 assets:['Operations','Assets','asset','Assign equipment to staff and record maintenance.','Inventory','title serial owner location date notes','Assigned|Maintenance|Retired'],
 contracts:['Operations','Contracts','contract','Track contract value, owner and renewal dates.','Accountant Sales','title customer owner start end value notes','Draft|Active|Expired|Terminated'],
 subscriptions:['Operations','Subscriptions','subscription','Monitor recurring customer commitments and next billing dates.','Accountant Sales','title customer product quantity cycle date notes','Active|Paused|Cancelled'],
 sheets:['Collaboration','Spreadsheets','spreadsheet','Build small shared tables with arithmetic and range formulas.','*','title topic content','Draft|Published'],
 slides:['Collaboration','Presentations','presentation','Separate slides with a line containing three hyphens. Each first line becomes a title.','*','title topic content','Draft|Published'],
 documents:['Collaboration','Documents','document','Write and revise shared internal documents.','*','title topic content','Draft|Published'],
 messages:['Collaboration','Team feed','post','Share updates in channels and reply to teammates.','*','title topic content','Posted'],
 notes:['Collaboration','My notes','note','Keep personal notes separate from the team feed.','*','title content','Active|Archived'],
 meetings:['Collaboration','Meetings','meeting','Coordinate agendas and meeting links.','*','title owner date time duration venue notes','Scheduled|Finished|Cancelled'],
 training:['People','Training','course','Create internal lessons and track individual completions.','HR','title topic content','Draft|Published'],
 forms:['Tools','Forms & surveys','form','Build internal questionnaires with one question per line.','HR Marketing Projects','title questions','Draft|Open|Closed'],
 rules:['Tools','Automation','rule','Automatically assign a follow-up task when a record is created.','','title trigger owner delay','Active|Paused']
}
const fields={gross:'Basic pay',employee:'Employee',allowances:'Allowances',tax:'Income tax',pension:'Pension',other:'Other deductions',direction:'Direction',queue:'Queue',
 campaign:'Campaign',email:'Work email',phone:'Phone',source:'Lead source',owner:'Assigned to',date:'Due date',notes:'Notes',customer:'Customer',product:'Product',quantity:'Quantity',channel:'Channel',budget:'Budget',reach:'People reached',time:'Start time',venue:'Venue or link',capacity:'Capacity',attendees:'Attendance',duration:'Duration in minutes',priority:'Priority',resolution:'Resolution',topic:'Topic or channel',content:'Content',location:'Location',project:'Project',minutes:'Minutes',department:'Department',position:'Position',leaveType:'Leave type',start:'Start date',end:'End date',finish:'Finish time',supplier:'Supplier',cost:'Unit cost',serial:'Asset tag',value:'Value',cycle:'Billing interval',questions:'Questions, one per line',trigger:'When created',delay:'Due after days'
}
const choices={direction:['Inbound','Outbound'],queue:['Support','Sales','Billing'],priority:['Normal','High','Urgent','Low'],channel:['Email','Social','Search','Event','Referral','Other'],cycle:['Monthly','Quarterly','Yearly'],leaveType:['Annual','Sick','Family','Other'],trigger:['leads','tickets','projects','campaigns','appointments','visits']}
const approvals={payroll:'Accountant',claims:'Accountant',hours:'Projects',leave:'HR'}
const staff=(m,role)=>role==='Administrator'||modules[m][4].split(' ').includes(role)
const manager=(m,role)=>role==='Administrator'||role===approvals[m]||m==='attendance'&&role==='HR'
const allowed=(m,u)=>staff(m,u.role)||modules[m][4]==='*'&&u.role!=='Viewer'
const readable=(m,u)=>allowed(m,u)||['drive','builder','training','articles','documents','sheets','slides','messages','forms','projects','tasks'].includes(m)
const own=(r,u)=>r.creator===u.id
function see(m,r,u){
 if(!readable(m,u))return false
 if(m==='builder'&&r.status!=='Published')return staff(m,u.role)
 if(m==='mailbox'||m==='sign')return own(r,u)||r.owner===u.id
 if(m==='payroll')return staff(m,u.role)
 if(m==='notes')return own(r,u)
 if(approvals[m]||m==='attendance')return own(r,u)||manager(m,u.role)
 if(['documents','sheets','slides','training','forms','articles'].includes(m)&&r.status==='Draft')return own(r,u)||staff(m,u.role)
 return true
}
function editable(m,r,u){
 if(['drive','sign','calls','mailbox','requests'].includes(m))return false
 if(!allowed(m,u)||r.locked||approvals[m]||m==='attendance'||m==='messages')return false
 if(m==='forms'&&r.responses?.length)return staff(m,u.role)||own(r,u)
 return staff(m,u.role)||own(r,u)||(['issues','tasks'].includes(m)&&(r.owner===u.id||u.role==='Projects'))
}
export function workspace(book,u){
 const catalog={},records={}
 for(const [m,[group,name,singular,description,,keys,statuses]] of Object.entries(modules)){
  if(!readable(m,u))continue
  const labels={...fields,title:({leads:'Company',employees:'Full name',applicants:'Full name',suppliers:'Supplier name',tickets:'Subject',messages:'Subject'})[m]||'Title'}
  if(['hours','meetings','appointments','attendance','events','visits','employees','applicants'].includes(m))labels.date=m==='employees'?'Joining date':'Date'
  if(m==='subscriptions')labels.date='Next billing date'
  if(m==='quotes')labels.date='Valid through'
  catalog[m]={group,name,singular,description,keys:keys.split(' '),labels:Object.fromEntries(keys.split(' ').map(k=>[k,labels[k]||k[0].toUpperCase()+k.slice(1)])),statuses:statuses.split('|'),create:allowed(m,u)}
  records[m]=(book.work?.[m]||[]).filter(r=>see(m,r,u)).map(r=>{
   const copy={...r,edit:editable(m,r,u),approve:!!approvals[m]&&manager(m,u.role)&&!own(r,u)&&r.submittedBy!==u.id&&r.status==='Submitted'}
   if(m==='drive')delete copy.storageKey
   if(m==='forms'){
    copy.answered=!!r.responses?.some(t=>t.user===u.id)
    if(!staff(m,u.role)&&!own(r,u))delete copy.responses
   }
   if(m==='projects'&&!staff(m,u.role)){delete copy.budget;delete copy.notes;delete copy.customer}
   if(m==='training'&&!staff(m,u.role))copy.completed=(r.completed||[]).filter(id=>id===u.id)
   return copy
  })
 }
 return {catalog,records,choices,employees:staff('payroll',u.role)?(book.work?.employees||[]).map(({id,title})=>({id,title})):[],people:book.users.filter(v=>v.active).map(({id,name,role})=>({id,name,agent:staff('calls',role)}))}
}
export function change(book,u,b,check,mutate,counters){
 const m=b.module,op=b.operation||'save'
 check(typeof m==='string'&&Object.hasOwn(modules,m)&&readable(m,u),'Module unavailable')
 const w=book.work??={},list=w[m]??=[],r=list.find(x=>x.id===b.id),now=new Date().toISOString()
 check(b.id===undefined||r&&see(m,r,u),'Record unavailable')
 const text=(v,max=160)=>{check(typeof v==='string'&&v.trim().length&&v.trim().length<=max,'Complete the required fields within their limits');return v.trim()}
 function add(key,v){
  const a=w[key]??=[]
  const item={id:a.length+1,creator:u.id,created:now,updated:now,...v}
  a.push(item)
  return item
 }
 function log(record,verb){
  book.audit.push({stamp:now,actor:u.email,action:m==='notes'?'Personal note':modules[m][1]+' · '+verb,record:record.id})
 }
 const done=()=>{r.updated=now;log(r,op)}
 if(op!=='save'){
  check(r,'Choose a record')
  if(m==='calls'){
   check(staff(m,u.role),'Agent access required')
   const assigned=r.owner===u.id||u.role==='Administrator'
   if(op==='claim'){
    check(['Queued','Callback'].includes(r.status)&&(!r.claimed||assigned),'Already assigned')
    r.owner=u.id;r.claimed=true
   }else if(op==='route'){
    check(assigned&&!['Connected','Closed'].includes(r.status),'Finish or release this call first')
    const agent=book.users.find(t=>t.id===b.agent&&t.active&&staff(m,t.role))
    check(agent,'Select an agent');r.owner=agent.id;r.claimed=true
   }else if(op==='connect'){
    check(['Queued','Callback'].includes(r.status)&&assigned&&!list.some(t=>t.owner===u.id&&t.status==='Connected'),'A call is already active or assigned elsewhere')
    r.owner=u.id;r.status='Connected';r.started=now;r.claimed=true
   }else if(op==='close'||op==='callback'){
    check(assigned&&r.status!=='Closed','Assigned agent required')
    const outcome=text(b.outcome,800)
    ;(r.history??=[]).push({agent:u.id,outcome,ended:now,seconds:r.started?Math.floor((Date.now()-Date.parse(r.started))/1000):0})
    delete r.started;r.status=op==='callback'?'Callback':'Closed'
    if(op==='callback'){
     check(typeof b.when==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/ .test(b.when)&&Number.isFinite(Date.parse(b.when)),'Enter callback time')
     r.date=b.when.slice(0,10);r.time=b.when.slice(11)
    }
   }else if(op==='ticket'){
    check(!r.ticket&&assigned&&book.customers.some(t=>t.id===b.customer),'Choose a customer or check existing ticket')
    const ticket=add('tickets',{title:r.title,customer:b.customer,owner:u.id,priority:r.priority,date:r.date,notes:'Call #'+r.id+' '+r.notes,resolution:'',status:'Open'})
    r.ticket=ticket.id
   }else check(false)
  }else if(op==='sign'||op==='decline'){
   check(m==='sign'&&r.owner===u.id&&r.status==='Pending','Only the requested signer can respond once')
   if(op==='sign'){check(b.name===u.name,'Type your account name exactly');r.signedBy=u.name;r.signerId=u.id}
   r.status=op==='sign'?'Signed':'Declined';r.locked=true
  }else if(op==='append'){
   check(m==='builder'&&r.status==='Published'&&u.role!=='Viewer','Access denied')
   const defs=r.questions.split('\n')
   check(Array.isArray(b.values)&&b.values.length===defs.length)
   const values=defs.map((line,i)=>{
    const kind=line.split(':')[1],x=text(b.values[i],300)
    if(kind==='number')check(/^-?\d{1,10}(\.\d{1,4})?$/.test(x),'Check number')
    if(kind==='date')check(/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x)),'Check date')
    if(kind==='email')check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x),'Check email')
    return x
   })
   ;(r.rows??=[]).push({values,user:u.id,at:now})
  }else if(op==='submitPay'){
   check(m==='payroll'&&r.status==='Draft'&&staff(m,u.role));r.status='Submitted';r.submittedBy=u.id
  }else if(op==='pay'){
   check(['claims','payroll'].includes(m)&&r.status==='Approved'&&['Administrator','Accountant'].includes(u.role)&&r.creator!==u.id,'A different finance user must confirm payment')
   mutate(book,'expense',{memo:(m==='claims'?'Claim ':'Net pay ')+'#'+r.id,amount:String((m==='claims'?r.cost:r.net)/100)},u.email,counters)
   r.status='Paid';r.paidBy=u.id
  }else if(op==='fulfil'){
   check(m==='requests'&&staff(m,u.role)&&r.status==='New','Request is no longer open')
   const p=book.products.find(t=>t.id===r.product)
   check(p&&p.price===r.price,'Product price changed')
   check(book.customers.some(t=>t.id===b.customer),'Verify the customer first')
   mutate(book,'order',{client:b.customer,item:r.product,qty:r.quantity},u.email,counters)
   r.invoice=book.orders[0].id;r.status='Invoiced';r.locked=true
  }else if(op==='approve'||op==='reject'){

   check(approvals[m]&&manager(m,u.role)&&!own(r,u)&&r.submittedBy!==u.id&&r.status==='Submitted','A different authorized reviewer is required')
   r.status=op==='approve'?'Approved':'Rejected';r.reviewer=u.id
  }else if(op==='answer'){
   check(m==='forms'&&r.status==='Open'&&!r.responses?.some(t=>t.user===u.id),'This form is closed or answered')
   check(Array.isArray(b.answers)&&b.answers.length===r.questions.split('\n').length)
   ;(r.responses??=[]).push({user:u.id,at:now,answers:b.answers.map(t=>text(t,500))})
  }else if(op==='complete'){
   check(m==='training'&&r.status==='Published'&&!r.completed?.includes(u.id))
   ;(r.completed??=[]).push(u.id)
  }else if(op==='reply'){
   check(['tickets','tasks','messages','projects','issues','documents'].includes(m)&&u.role!=='Viewer')
   ;(r.replies??=[]).push({user:u.id,at:now,text:text(b.text,1500)})
  }else{
   check(editable(m,r,u),'Action unavailable')
   if(m==='leads'&&op==='convert'){
    check(r.status==='Qualified'&&!book.customers.some(x=>x.email.toLowerCase()===r.email.toLowerCase()),'Qualify the lead and check existing customer emails')
    mutate(book,'customer',{name:r.title,email:r.email,phone:r.phone},u.email,counters)
    r.customerId=book.customers.at(-1).id;r.status='Converted';r.locked=true
   }else if(m==='applicants'&&op==='hire'){
    check(r.status==='Offer'&&!w.employees?.some(x=>x.email===r.email),'An offer and a new employee email are required')
    add('employees',{title:r.title,email:r.email,phone:r.phone,position:r.position,department:r.department,date:now.slice(0,10),status:'Active',notes:''})
    r.status='Hired';r.locked=true
   }else if(m==='purchases'&&op==='receive'){
    check(r.status==='Ordered','Place the order first')
    const p=book.products.find(v=>v.id===r.product)
    check(p&&p.stock+r.quantity<=9999999,'Check inventory capacity')
    p.stock+=r.quantity;r.status='Received';r.locked=true
   }else if(['subscriptions','quotes'].includes(m)&&op==='invoice'){
    const p=book.products.find(v=>v.id===r.product)
    check(p&&p.price===r.price&&p.category===r.taxCategory&&p.rate===r.taxRate,'Product terms changed. Review the agreement before billing.')
    if(m==='quotes')check(r.status==='Accepted'&&r.date>=now.slice(0,10),'Quote expired or not accepted')
    else check(r.status==='Active'&&r.date<=now.slice(0,10),'Subscription is not due')
    mutate(book,'order',{item:r.product,qty:r.quantity,client:r.customer},u.email,counters)
    r.invoice=book.orders[0].id
    if(m==='quotes'){r.status='Invoiced';r.locked=true}
    else{
     const d=new Date(r.date+'T00:00:00Z'),day=d.getUTCDate()
     d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+({Monthly:1,Quarterly:3,Yearly:12})[r.cycle])
     d.setUTCDate(Math.min(day,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()))
     r.date=d.toISOString().slice(0,10)
    }
   }else check(false,'Action unavailable')
  }
  done();return
 }
 check(r?editable(m,r,u):allowed(m,u),'You cannot change this record')
 const [,,,,,keys,status]=modules[m],f=b.fields
 check(f&&typeof f==='object'&&typeof f.status==='string'&&status.split('|').includes(f.status),'Select a status')
 const v={status:f.status}
 if(approvals[m])check(v.status===(m==='payroll'?'Draft':'Submitted'),'Submit for review first')
 if(m==='applicants')check(v.status!=='Hired','Use Hire from the offer stage')
 const refs={employee:w.employees||[],owner:book.users,customer:book.customers,product:book.products,supplier:w.suppliers||[],project:w.projects||[]}
 for(const k of keys.split(' ')){
  const raw=f[k]
  if(k==='campaign')continue
  if((raw===''||raw==null)&&(['notes','resolution'].includes(k)||k==='project'&&m==='tasks'||k==='customer'&&m==='projects')){v[k]='';continue}
  if(m==='sheets'&&k==='content'){
   check(typeof raw==='string'&&raw.trim().length>0&&raw.length<=3500&&raw.split('\n').length<=25&&raw.split('\n').every(t=>t.split('\t').length<=8),'Sheet exceeds limits')
   v[k]=raw;continue
  }
  let x=text(raw,['notes','content','resolution','questions'].includes(k)?3500:160)
  if(refs[k]){
   const a=refs[k].find(z=>z.id===Number(x))
   check(a&&(k!=='owner'||a.active)&&(k!=='supplier'||a.status==='Active'),'Choose an available '+k)
   x=a.id
  }else if(choices[k])check(choices[k].includes(x),'Choose a valid '+k)
  else if(['start','end','date'].includes(k))check(/^\d{4}-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().startsWith(x),'Check date')
  else if(['time','finish'].includes(k))check(/^([01]\d|2[0-3]):[0-5]\d$/.test(x),'Check time')
  else if(k==='email'){check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x),'Check email');x=x.toLowerCase()}
  else if(['budget','cost','value','gross','allowances','tax','pension','other'].includes(k)){
   check(/^\d{1,8}(\.\d{1,2})?$/.test(x)&&(!['UGX','RWF','BIF'].includes(book.company.currency)||Number.isInteger(+x)),'Check money precision')
   x=Math.round(Number(x)*100)
  }else if(['minutes','quantity','reach','capacity','attendees','duration','delay'].includes(k)){
   check(/^\d{1,6}$/.test(x)&&(+x>0||['delay','reach','attendees'].includes(k)),'Check '+k);x=Number(x)
  }else if(k==='questions'){x=x.split('\n').map(q=>text(q)).join('\n');check(x.split('\n').length<=12,'Use up to twelve questions')}
  v[k]=x
 }
 if(m==='drive'){
  check(list.length<20&&typeof f.bytes==='string'&&f.bytes.length<=87384&&/^[a-zA-Z0-9+/]+={0,2}$/.test(f.bytes)&&Buffer.from(f.bytes,'base64').length<=65536,'Use a nonempty file up to 64 KiB. Limit 20 files.')
  v.bytes=f.bytes
 }
 if(m==='requests')check(v.status==='New')
 if(m==='builder'){
  check(v.questions.split('\n').every(s=>/^[^:]{1,60}:(text|date|number|email)$/.test(s)),'Use one field per line, for example Name:text')
  if(r?.rows?.length)check(v.questions===r.questions,'Field definitions are locked after data entry')
 }
 if(m==='sign')check(v.status==='Pending'&&u.id!==v.owner,'Choose a different signer')
 if(m==='calls'){
  check(v.status==='Queued'&&book.users.some(a=>a.id===v.owner&&a.active&&staff(m,a.role)),'Choose a call agent')
  check(/^\+?[0-9 ()-]{6,24}$/.test(v.phone),'Check the phone number')
 }
 if(m==='segments')check(!list.some(t=>t.id!==r?.id&&t.email===v.email&&t.topic===v.topic),'Subscriber already registered')
 if(m==='payroll'){
  check(!list.some(t=>t.employee===v.employee&&t.date.slice(0,7)===v.date.slice(0,7)&&t.status!=='Rejected'),'Pay period already exists')
  v.net=v.gross+v.allowances-v.tax-v.pension-v.other
  check(v.net>0,'Net pay must be positive')
 }
 if(v.start)check(v.start<=v.end,'End must follow start')
 if(v.status==='Resolved')check(v.resolution,'Enter a resolution')
 if(v.minutes)check(v.minutes<=1440,'Check minutes')
 if(v.capacity)check(v.attendees<=v.capacity,'Attendance exceeds capacity')
 if(v.finish)check(v.finish>v.time&&!list.some(t=>t.date===v.date&&own(t,u)),'Check hours or duplicate attendance')
 if(m==='leave')check(!list.some(t=>t.status!=='Rejected'&&own(t,u)&&v.start<=t.end&&v.end>=t.start),'Leave overlaps an existing request')
 if(m==='forms'&&r?.responses?.length)check(v.questions===r.questions,'Questions are locked after the first response')
 if(m==='quotes'&&r&&r.status==='Accepted')check(v.status==='Draft'||v.status==='Declined','Reopen as a draft before changing terms')
 if(m==='rules')check(v.delay<=365,'Maximum delay is 365 days')
 if(v.duration&&v.status!=='Cancelled'){
  const mins=t=>Number(t.slice(0,2))*60+Number(t.slice(3)),start=mins(v.time)
  check(start+v.duration<=1440,'Finish the same day')
  for(const name of ['meetings','appointments','visits'])check(!(w[name]||[]).some(a=>a!==r&&a.status!=='Cancelled'&&a.owner===v.owner&&a.date===v.date&&mins(a.time)<start+v.duration&&mins(a.time)+a.duration>start),'Assignee has an overlapping booking')
 }
 if(m==='assets')check(!list.some(t=>t.id!==r?.id&&t.serial.toLowerCase()===v.serial.toLowerCase()),'Asset tag already exists')
 if(m==='leads'){
  v.campaign=''
  if(f.campaign){const c=w.campaigns?.find(z=>z.id===+f.campaign);check(c,'Missing campaign');v.campaign=c.id}
 }
 if(v.product){
  const p=book.products.find(x=>x.id===v.product)
  v.price=m==='purchases'?v.cost:p.price;v.taxCategory=p.category;v.taxRate=p.rate
  check(Number.isSafeInteger(v.price*(v.quantity??1)),'Total too large')
 }
 if(['documents','slides','sheets'].includes(m)&&r&&v.content!==r.content)(r.versions??=[]).push({content:r.content,at:r.updated})
 if(m==='training'&&r&&v.content!==r.content)r.completed=[]
 const item=r?Object.assign(r,v,{updated:now}):add(m,v)
 log(item,r?'updated':'created')
 if(!r)for(const rule of w.rules||[]){
  if(rule.status!=='Active'||rule.trigger!==m||!book.users.some(t=>t.active&&t.id===rule.owner))continue
  const task=add('tasks',{title:(rule.title+' · '+v.title).slice(0,160),priority:'Normal',status:'To do',owner:rule.owner,date:new Date(Date.now()+rule.delay*86400000).toISOString().slice(0,10),project:m==='projects'?item.id:'',notes:'From '+modules[m][1]+' #'+item.id})
  book.audit.push({stamp:now,actor:u.email,action:'Automated task',record:task.id})
 }
}
