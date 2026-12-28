import {notification} from 'lib/bridge.js'
export const access='public'
export const methods=['GET','POST']
export default async function(req,res){
 res.setHeader('Cache-Control','no-store')
 const p=req.method==='POST'?req.body:req.query
 const t=p?.OrderTrackingId,ref=p?.OrderMerchantReference
 try{
  if(!await notification(t,ref))return res.status(400).json({status:500})
  return res.json({orderNotificationType:'IPNCHANGE',orderTrackingId:t,orderMerchantReference:ref,status:200})
 }catch{return res.status(503).json({status:500})}
}
