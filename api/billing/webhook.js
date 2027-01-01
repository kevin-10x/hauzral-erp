import {webhook,safeError} from 'lib/paystack.js'
export const access='public'
export const methods=['POST']
export default async function(req,res){
 res.setHeader('Cache-Control','no-store')
 try{return res.json(await webhook(req))}catch(e){return safeError(res,e)}
}
