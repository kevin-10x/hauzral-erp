export const access='public'
export const methods=['GET']
export default async function(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Referrer-Policy','no-referrer')
 res.send('<!doctype html><title>Hauzral ERP</title><main style="max-width:500px;margin:10vh auto;font:18px system-ui;color:#16334a"><h1>Sandbox checkout</h1><p>Merchant checkout is disabled. This page confirms no payment. Contact your administrator to reconcile earlier sandbox references.</p><a href="/">Open Hauzral ERP</a></main>')
}
