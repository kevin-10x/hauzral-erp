import {db,storage} from 'hatchable'
const digest=async bytes=>Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex')
export async function verify(key,hash){
 const {buffer}=await storage.get(key)
 if(await digest(buffer)!==hash) throw Error('Snapshot integrity mismatch')
 const copy=JSON.parse(Buffer.from(buffer).toString('utf8'))
 if(copy.format!==1||copy.slug!==copy.book.company.slug||!copy.book.users.some(u=>u.active&&u.role==='Administrator'))throw Error('Invalid snapshot')
 return copy
}
export async function snapshot(row){
 const book=typeof row.book==='string'?JSON.parse(row.book):row.book
 const bytes=Buffer.from(JSON.stringify({format:1,slug:row.slug,revision:row.revision,book}))
 const hash=await digest(bytes)
 const key='recovery/v1/'+row.slug+'/'+row.revision+'-'+hash+'.json'
 await storage.put(key,bytes,'application/json')
 await verify(key,hash)
 await db.query('INSERT INTO recovery_points(slug,revision,object_key,digest,bytes) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',[row.slug,row.revision,key,hash,bytes.length])
}
export async function drill(p){
 const copy=await verify(p.object_key,p.digest)
 if(copy.slug!==p.slug||copy.revision!==p.revision)throw Error('Mismatched revision')
 const r=await db.transaction([
 {sql:'INSERT INTO restore_checks(slug,revision,book) VALUES($1,$2,$3::jsonb) ON CONFLICT(slug) DO UPDATE SET revision=EXCLUDED.revision,book=EXCLUDED.book',params:[p.slug,p.revision,JSON.stringify(copy.book)]},
 {sql:'SELECT book=$1::jsonb AND revision=$2 AS intact FROM restore_checks WHERE slug=$3',params:[JSON.stringify(copy.book),p.revision,p.slug]},
 {sql:'DELETE FROM restore_checks WHERE slug=$1',params:[p.slug]}])
 if(!r.results[1].rows[0]?.intact) throw Error('Restore test failed')
}
