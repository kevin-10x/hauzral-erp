import {PGlite} from '@electric-sql/pglite'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {create,mutate} from '../lib/book.js'
import assert from 'node:assert/strict'
const db=new PGlite()
const sql=n=>readFileSync('migrations/'+n+'.sql','utf8')
await db.exec(sql('001'));await db.exec(sql('002'))
const slug='fictional',email='qa@example.com',book=create({name:'Owner',company:'Load test',country:'Kenya',currency:'KES',slug},email)
mutate(book,'product',{name:'Sample',price:'116',stock:10000,category:'Taxable',rate:16},email)
mutate(book,'customer',{name:'Buyer',email,phone:'000'},email)
mutate(book,'order',{item:1,client:1,qty:1},email)
book.products[0].stock=0
book.orders=Array.from({length:10000},(_,i)=>({...book.orders[0],id:10000-i}))
book.journal=book.orders.flatMap(o=>book.journal.map((j,i)=>({...j,id:o.id*2-i,memo:'INV-'+o.id})))
delete book.stats
await db.query('INSERT INTO businesses(slug,book) VALUES($1,$2::jsonb)',[slug,JSON.stringify(book)])
await db.exec(sql('003'))
const t=performance.now()
for(let n=0;n<200;n++){
 const rows=(await db.query("SELECT data FROM ht_history WHERE slug=$1 AND kind='orders' AND seq<=$2 ORDER BY seq DESC LIMIT 50",[slug,10000-n*50])).rows
 assert.equal(rows.length,50);assert.equal(rows[0].data.id,10000-n*50)
}
console.log('200 sequential 50-order pages in ms',Math.round(performance.now()-t))
const copy=(await db.query('SELECT book FROM ht_complete WHERE slug=$1',[slug])).rows[0].book
assert.equal(copy.stats.sales,116000000)
assert.equal(copy.stats.balances['Tax payable'],-16000000)
const text=JSON.stringify({format:1,book:copy,slug,revision:2})
if(process.argv[2])writeFileSync(process.argv[2],text,{mode:0o600,flag:'wx'})
console.log(createHash('sha256').update(text).digest('hex'))
await db.close()
