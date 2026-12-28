import {PGlite} from '@electric-sql/pglite'
import {createHash} from 'node:crypto'
import {readFileSync,mkdirSync,chmodSync} from 'node:fs'
import assert from 'node:assert/strict'
const [file,hash,target]=process.argv.slice(2)
assert(file&&target&&/^[a-f0-9]{64}$/.test(hash),'Use node operations/recover.mjs FILE SHA256 NEW_DIRECTORY')
const bytes=readFileSync(file)
assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,'Checksum mismatch. Stop.')
const {book,slug,format,revision}=JSON.parse(bytes)
assert.equal(format,1)
assert.equal(book.company.slug,slug)
assert(book.users.some(u=>u.active&&u.role==='Administrator'))
for(const k of ['orders','journal','audit','receipts'])book[k]??=[]
const expected=book.stats
delete book.stats
mkdirSync(target,{mode:0o700})
chmodSync(target,0o700)
const db=new PGlite(target)
try{
 const run=n=>db.exec(readFileSync(new URL('../migrations/'+n+'.sql',import.meta.url),'utf8'))
 await run('001');await run('002')
 await db.query('INSERT INTO businesses(slug,book,revision) VALUES ($1,$2::jsonb,$3)',[slug,JSON.stringify(book),revision])
 await run('003')
 const output=(await db.query('SELECT book FROM ht_complete WHERE slug=$1',[slug])).rows[0].book
 for(const k of ['orders','journal','audit','receipts'])output[k]??=[]
 const actual=output.stats
 delete output.stats
 assert.deepEqual(output,book)
 if(expected){
  for(const k of ['sales','count','open','balances','months'])assert.deepEqual(actual[k],expected[k])
 }
 const due=book.orders.reduce((s,o)=>s+(o.void?0:o.net+o.tax-o.paid),0)
 assert.equal(actual.balances.Receivables||0,due)
 assert.equal(Object.values(actual.balances).reduce((a,b)=>a+b,0),0)
 console.log('Verified isolated database. Orders:',book.orders.length,'Journal rows:',book.journal.length)
}finally{await db.close()}
