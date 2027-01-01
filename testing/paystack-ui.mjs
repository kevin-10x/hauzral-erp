// Execute the exact page script with an isolated fake DOM/fetch; no provider or browser needed.
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const html=readFileSync('public/billing.html','utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
assert.match(html,/name="viewport"/);assert.match(html,/min-height:48px/);assert.match(html,/aria-live="polite"/);assert.match(html,/name="robots" content="noindex/)
assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href=.*https:/)
const reference='hauzral-erp-00000000-0000-4000-8000-000000000001'
const pending={mode:'test',enabled:true,active:false,completed:false,paidUntil:null,amount:10000,pending:{reference,checkoutUrl:null,amount:10000},receipt:null}
const paid={...pending,active:true,completed:true,paidUntil:'2027-01-31T08:48:56Z',pending:null,receipt:{reference,currency:'KES',amount:10000,paidAt:'2027-01-01T08:48:56Z'}}
const els=Object.fromEntries(['price','start','verify','check','message','reference','referenceValue'].map(k=>[k,{disabled:true,textContent:'',hidden:false}]))
let response=pending,disconnect=false
const calls=[],context=vm.createContext({document:{querySelector:id=>els[id.slice(1)]},sessionStorage:{htid:'erp-sandbox'},Intl,Date,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,confirm:()=>true,history:{replaceState(){}},location:{search:'',assign(){throw Error('No external navigation in tests')}},fetch:async(path,opts)=>{assert.equal(path,'/api/billing/checkout');calls.push(JSON.parse(opts.body));if(disconnect)throw new TypeError('Network');return {ok:true,redirected:false,json:async()=>response}},TypeError})
vm.runInContext(script,context)
await new Promise(r=>setTimeout(r,0))
assert.equal(els.price.textContent,'Test pass · KSh 100.00 (KES)')
assert.equal(els.referenceValue.textContent,reference)
assert.equal(els.start.disabled,true);assert.equal(els.verify.disabled,false)
disconnect=true;await els.verify.onclick()
assert.match(els.message.textContent,/Connection interrupted/);assert.equal(els.check.disabled,false);assert.equal(els.verify.disabled,true);assert.equal(els.start.disabled,true)
disconnect=false;await els.check.onclick();assert.equal(els.referenceValue.textContent,reference)
response={...pending,verification:'pending'};await els.verify.onclick();assert.match(els.message.textContent,/not verified this payment as successful/)
response=paid;await els.verify.onclick();assert.match(els.message.textContent,/TEST payment verified: KSh 100.00/);assert.match(els.message.textContent,/EAT/);assert.equal(els.referenceValue.textContent,reference);assert.equal(els.start.disabled,true);assert.equal(els.verify.disabled,true)
assert.deepEqual(calls.map(x=>x.action),['status','verify','status','verify','verify'])
console.log('Exact page JS: KSh/EAT, pending recovery, disconnected status, verified receipt, no duplicate checkout; responsive/48px/accessibility static checks passed.')
