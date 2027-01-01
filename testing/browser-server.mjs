import * as work from '../lib/work.js'
import * as pesapal from '../lib/pesapal.js'
import * as oscu from '../lib/oscu.js'
import http from 'node:http'
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import * as book from '../lib/book.js'
const db=new PGlite(),sql=file=>readFileSync(file,'utf8')
for(const n of ['001','002','003','004','005','006'])await db.exec(sql('migrations/'+n+'.sql'))
const compile=(file,vars,suffix='')=>new Function(...Object.keys(vars),sql(file).replace(/^import .*$/gm,'').replace(/export default async function/,'return async function').replaceAll('export ','')+suffix)(...Object.values(vars))
const repo=compile('lib/history.js',{db,...book},';return {state,commit,empty,master,persist}')
const bridge=compile('lib/bridge.js',{db,...work,...book,...repo,...pesapal,...oscu,config:{get:async()=>null}},';return {integrate}')
const handler=compile('api/[action].js',{db,...work,...book,...repo,...bridge})
const paystack=compile('lib/paystack.js',{db,config:{get:async()=>null}},';return {billing,safeError}')
const billing=compile('api/billing/checkout.js',paystack)
http.createServer(async(req,res)=>{
 if(req.url==='/')return res.end(readFileSync('public/index.html'))
 if(req.url.split('?')[0]==='/billing.html')return res.end(readFileSync('public/billing.html'))
 if(!req.url.startsWith('/api/'))return res.end()
 let raw=''; for await(const part of req)raw+=part
 res.json=body=>res.end(JSON.stringify(body))
 res.status=n=>{res.statusCode=n;return res}
 await (req.url==='/api/billing/checkout'?billing:handler)({user:{email:'test@example.com',id:'test'},method:req.method,params:{action:req.url.slice(5)},headers:req.headers,body:JSON.parse(raw)},res)
}).listen(3401,'127.0.0.1')
