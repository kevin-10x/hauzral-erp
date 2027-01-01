import {billing,safeError} from 'lib/paystack.js'
export const access='user'
export const methods=['POST']
export default async function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 try{return res.json(await billing(req))}catch(e){return safeError(res,e)}
}
