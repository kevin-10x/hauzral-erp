import {create,read,mutate,countries} from '../lib/book.js'
import assert from 'node:assert/strict'
const email='owner@example.com'
for(let [country,currency] of Object.entries(countries)){
 const book=create({slug:'example',company:'Test',country,currency,name:'Owner'},email)
 const save=(a,b)=>mutate(book,a,b,email)
 assert.throws(()=>read(book,'other@example.com'))
 save('user',{name:'Test',role:'Sales',active:'1',email:'sales@example.com'})
 assert.throws(()=>mutate(book,'receipt',{},'sales@example.com'))
 save('product',{name:'Test',price:'116',stock:'3',category:'Taxable',rate:'16'})
 save('customer',{name:'Sample',phone:'0000',email:'customer@example.com'})
 save('order',{item:1,client:1,qty:1})
 assert.equal(book.orders[0].tax,1600)
 save('void',{id:1})
 assert.equal(book.products[0].stock,3)
 save('order',{item:1,client:1,qty:2})
 let r={id:2,method:'M-Pesa',externalConfirmed:true,amount:'100',reference:'TESTREF'}
 save('receipt',r)
 assert.throws(()=>save('receipt',r))
 assert.throws(()=>save('receipt',{...r,reference:'SECOND',amount:'133'}))
 let bal={}
 for(const j of book.journal)for(const [k,s] of [['debit',1],['credit',-1]])bal[j[k]]=(bal[j[k]]||0)+s*j.amount
 assert.deepEqual(bal,{'Tax payable':-3200,'Sales revenue':-20000,Receivables:13200,'Mobile money':10000})
 console.log(country,'OK')
}
