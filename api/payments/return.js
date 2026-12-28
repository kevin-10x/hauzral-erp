import {notification} from 'lib/bridge.js'
export const access='public'
export const methods=['GET']
export default async function(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Referrer-Policy','no-referrer')
 try{await notification(req.query.OrderTrackingId,req.query.OrderMerchantReference)}catch{}
 res.send('<!doctype html><title>Hauzral ERP</title><main style="max-width:500px;margin:10vh auto;font:18px system-ui;color:#16334a"><h1>Sandbox checkout</h1><p>Return to the invoice and refresh to see the verified payment status. This page does not confirm payment.</p><a href="/">Open Hauzral ERP</a></main>')
}
