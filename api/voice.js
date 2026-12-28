import {db,events,config} from 'hatchable'
export const access='public'
export const methods=['GET','POST']
const hash=async s=>Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).toString('hex')
export default async function(req,res){
 res.setHeader('Cache-Control','no-store')
 const get=req.method==='GET',p=get?req.query:req.body||{},id=p.room
 const bad=()=>res.status(403).json({error:'Room unavailable, already claimed or expired.'})
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id))return bad()
 const channel='room:'+id
 if(get){
  // The channel only announces a state change. Media and SDP never travel on it.
  if(!(await db.query('SELECT 1 FROM ht_rooms WHERE room=$1 AND expires>now()',[id])).rows.length)return bad()
  return res.json(await events.grant([channel]))
 }
 if(req.headers['x-hauzral']!=='1'||typeof p.token!=='string'||p.token.length>100)return bad()
 const token=await hash(p.token)
 if(p.op==='join'){
  if(typeof p.guest!=='string'||p.guest.length!==36)return bad()
  const r=await db.query('UPDATE ht_rooms SET guest_hash=$3 WHERE room=$1 AND invitation_hash=$2 AND guest_hash IS NULL AND expires>now() RETURNING room',[id,token,await hash(p.guest)])
  if(!r.rows.length)return bad()
 }else{
  const row=(await db.query('SELECT * FROM ht_rooms WHERE room=$1 AND expires>now() AND (host_hash=$2 OR guest_hash=$2)',[id,token])).rows[0]
  if(!row)return bad()
  const host=token===row.host_hash
  if(p.op==='state'){
   let iceServers=[{urls:'stun:stun.l.google.com:19302'}]
   try{const v=JSON.parse(await config.get('WEBRTC_ICE'));if(Array.isArray(v)&&v.length)iceServers=v}catch{}
   return res.json({joined:!!row.guest_hash,sdp:host?row.offer:row.answer,iceServers})
  }
  if(p.op==='end')await db.query('DELETE FROM ht_rooms WHERE room=$1',[id])
  else{
   if(typeof p.sdp!=='string'||p.sdp.length>32000||!p.sdp.startsWith('v=0'))return bad()
   const sql=host?"UPDATE ht_rooms SET answer=$2 WHERE room=$1 AND answer IS NULL AND offer IS NOT NULL RETURNING room":"UPDATE ht_rooms SET offer=$2 WHERE room=$1 AND offer IS NULL RETURNING room"
   if(!(await db.query(sql,[id,p.sdp])).rows.length)return bad()
  }
 }
 try{await events.publish(channel,'change',{changed:true})}catch{}
 return res.json({ok:true})
}
