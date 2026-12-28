import {sweep} from 'lib/bridge.js'
export const access='scheduler'
export const methods=['POST']
export default async function(req,res){
 const report=await sweep()
 return res.status(report.errors?503:200).json(report)
}
