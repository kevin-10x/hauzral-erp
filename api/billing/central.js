import {centralBilling,safeCentralError} from 'lib/central-billing.js'
export const access='user'
export const methods=['POST']
export default async function(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 try{return res.json(await centralBilling(req))}catch(e){return safeCentralError(res,e)}
}
