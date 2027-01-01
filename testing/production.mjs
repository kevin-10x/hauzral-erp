import * as work from '../lib/work.js'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {create,mutate} from '../lib/book.js'
const db=new PGlite(),sql=file=>readFileSync(file,'utf8')
async function load(path,bindings){
 const text=sql(path).replace(/^import .*$/gm,'').replace(/export default async function/,'return async function').replaceAll('export ','')
 return new Function(...Object.keys(bindings),text)(...Object.values(bindings))
}
const book=await import('../lib/book.js')
const repo=new Function('db','check','mutate',sql('lib/history.js').replace(/^import .*$/gm,'').replaceAll('export ','')+';return {state,commit,empty,master}')(db,book.check,mutate)
const handler=await load('api/[action].js',{db,...work,...book,...repo})
let owner='admin@example.com',slug='business',user={id:'id1',email:owner}
async function api(action,b={},status=200){
 let response={status:200},res={setHeader(){},status(n){response.status=n;return this},json(body){response.body=body}}
 await handler({user,params:{action},headers:{'x-hauzral':'1'},method:'POST',body:{slug,...b}},res)
 assert.equal(response.status,status,JSON.stringify(response.body).slice(0,100))
 return response.body
}
for(let file of ['001','002'])await db.exec(sql('migrations/'+file+'.sql'))
const company={slug,name:'Admin',company:'Sample',country:'Kenya',currency:'KES'}
const legacy=create(company,owner)
mutate(legacy,'product',{name:'Item',stock:'500',category:'Taxable',price:'116',rate:'16'},owner)
mutate(legacy,'customer',{name:'Buyer',email:'buyer@example.com',phone:'123'},owner)
for(let n=0;n<55;n++)mutate(legacy,'order',{item:1,client:1,qty:1},owner)
delete legacy.stats
await db.query('INSERT INTO businesses(slug,book) VALUES ($1,$2::jsonb)',[slug,JSON.stringify(legacy)])
for(let n=0;n<2;n++)await db.exec(sql('migrations/003.sql'))
let x=await api('state')
assert.equal(x.orders.length,50)
assert.equal(x.stats.sales,638000)
assert.equal(x.stats.balances['Tax payable'],-88000)
assert.equal((await api('state',{offset:50})).orders.length,5)
const auth=()=>({actor:1,workspace:slug,revision:x.revision})
const save=async(a,b)=>{await api(a,{...auth(),...b});x=await api('state')}
let stale=auth()
await save('order',{item:1,client:1,qty:1})
await api('order',{...stale,item:1,client:1,qty:1},409)
await save('void',{id:56})
let receipt={id:55,method:'M-Pesa',externalConfirmed:true,reference:'TEST123',amount:'10'}
await save('receipt',receipt)
await api('receipt',{...auth(),...receipt},409)
assert.equal((await api('state')).stats.balances['Mobile money'],1000)
await save('user',{name:'Staff',email:'staff@example.com',role:'Sales',active:'1'})
const full=await api('export',auth())
assert.equal(full.journal.length,115)
assert.equal(full.orders.length,56)
assert.equal(full.users[0].subject,undefined)
assert.equal((await api('state',{known:x.revision,member:1})).unchanged,true)
user={id:'id2',email:owner}
await api('state',{},403)
user.email='staff@example.com'
let staff=await api('state')
assert.equal(staff.journal,undefined)
assert.equal(staff.stats.balances,undefined)
await api('export',{workspace:slug,actor:2,revision:staff.revision},409)
await api('signup',{...company,slug:'second'})
slug='second'
x=await api('state')
assert.equal(x.orders.length,0)
await save('expense',{memo:'Expense',amount:'50'})
assert.equal(x.stats.balances.Cash,-5000)
console.log('Migration, paging, totals, conflict rollback, identity binding, permissions and tenant isolation passed.')
await db.close()
