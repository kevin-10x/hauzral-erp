import {db} from 'hatchable'
import {check,read,mutate} from 'lib/book.js'
const kinds=['orders','journal','receipts','audit']
const parse=v=>typeof v==='string'?JSON.parse(v):v
export function empty(book){
 for(const k of kinds)book[k]??=[]
 return book
}
export function master(book){
 const {orders,journal,receipts,audit,...rest}=book
 return rest
}
const refresh='Workspace changed. Refresh first.'
export async function state(row,visible,b){
 const offset=Number.isSafeInteger(b.offset)&&b.offset>=0&&b.offset<=1000000?b.offset:0
 if(['HR','Marketing','Projects','Support'].includes(visible.me.role)){
  visible.products=[]
  if(['HR','Marketing'].includes(visible.me.role))visible.customers=[]
  return {...visible,totals:{},revision:row.revision,offset,stats:{}}
 }
 const names=['orders']
 if(visible.rights.includes('ledger'))names.push('journal','receipts')
 if(visible.rights.includes('user'))names.push('audit')
 const totals=Object.fromEntries(names.map(k=>[k,row.counters[k]]))
 const records=await db.query(`SELECT k.kind,h.data FROM jsonb_array_elements_text($2::jsonb) k(kind)
 CROSS JOIN LATERAL (SELECT data,seq FROM ht_history WHERE slug=$1 AND kind=k.kind AND seq<=($4::jsonb->>k.kind)::integer-$3::integer ORDER BY seq DESC LIMIT 50) h ORDER BY k.kind,h.seq DESC`,[row.slug,JSON.stringify(names),offset,JSON.stringify(totals)])
 for(const r of records.rows){
  const rec=parse(r.data)
  if(r.kind==='orders'&&!visible.rights.includes('ledger')){delete rec.gateway;delete rec.fiscal;delete rec.previousPayments}
  visible[r.kind].push(rec)
 }
 if((await db.query('SELECT revision FROM businesses WHERE slug=$1',[row.slug])).rows[0]?.revision!==row.revision)check(false,refresh)
 const stats={...row.book.stats}
 if(!visible.rights.includes('ledger'))delete stats.balances
 return {...visible,totals,revision:row.revision,offset,stats}
}
export async function commit(row,a,b,email){
 const {book,slug,counters}=row
 if(['product','order','void'].includes(a)){
  const blocked=await db.query("SELECT seq FROM ht_history WHERE slug=$1 AND kind='orders' AND data ? 'fiscal' AND data->'fiscal'->>'state' NOT IN ('Accepted','Credited') LIMIT 1",[slug])
  check(!blocked.rows.length,'Resolve pending fiscal stock updates first')
 }
 if(['receipt','void'].includes(a)){
  check(Number.isSafeInteger(b.id)&&b.id>0)
  const o=(await db.query("SELECT data FROM ht_history WHERE slug=$1 AND kind='orders' AND seq=$2",[slug,b.id])).rows[0]
  check(o,'Invoice unavailable')
  book.orders.push(parse(o.data))
 }
 const o=book.orders[0]
 if(o){
  check(!o.gateway||['Failed','Reversed'].includes(o.gateway.state),'Reconcile the linked checkout first')
  check(!o.fiscal||a!=='void','Use the fiscal credit workflow')
  check(!o.fiscal||o.fiscal.state==='Accepted','Complete fiscal submission first')
 }
 mutate(book,a,b,email,counters)
 return persist(row)
}
export async function persist(row){
 const {book,slug,counters}=row
 const delta=[]
 for(const k of kinds){
  for(const rec of [...book[k]].reverse()){
   const seq=rec.id||counters[k]+1
   if(k==='journal')rec.id=seq
   counters[k]=Math.max(counters[k],seq)
   delta.push({kind:k,seq,data:rec})
  }
 }
 const m=master(book)
 check(JSON.stringify(m).length<1500000,'Directory size limit. Contact your administrator.')
 const r=await db.query(`WITH locked AS (
 UPDATE businesses SET book=$1::jsonb,counters=$2::jsonb,revision=revision+1 WHERE slug=$3 AND revision=$4 RETURNING slug
 ) INSERT INTO ht_history(slug,kind,seq,data)
 SELECT l.slug,t.kind,t.seq,t.data FROM locked l CROSS JOIN jsonb_to_recordset($5::jsonb) t(kind text,seq integer,data jsonb)
 ON CONFLICT(slug,kind,seq) DO UPDATE SET data=excluded.data WHERE ht_history.kind='orders'
 RETURNING seq`,[JSON.stringify(m),JSON.stringify(counters),slug,row.revision,JSON.stringify(delta)])
 check(r.rows.length,refresh)
 return {ok:true}
}
