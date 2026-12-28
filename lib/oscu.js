const actor={regrId:'ERP',regrNm:'Hauzral',modrId:'ERP',modrNm:'Hauzral'}
const time=iso=>new Date(Date.parse(iso)+10800000).toISOString().replace(/\D/g,'').slice(0,14)
const reason=/^0[1-6]$/
export function fiscalPayload(stage,c,o,f){
 const item=f.mapping,credit=f.credit===true
 const code={Taxable:'B','Zero-rated':'C',Exempt:'A','Outside scope':'D'}[o.category]
 if(!code||o.rate!==(code==='B'?1600:0)||o.net+o.tax!==o.price*o.qty||!Number.isSafeInteger(f.number)||f.number<1)throw Error('Unsupported invoice')
 if(!item||!/^\d{10}$/.test(item.classification)||!/^\w{1,20}$/.test(item.code)||![item.unit,item.pack].every(v=>/^[A-Z0-9]{1,5}$/.test(v||''))||!/^\d$/.test(item.type||'')||!/^[A-Z]{2}$/.test(item.origin||''))throw Error('Invalid item mapping')
 if(credit&&(!reason.test(f.reason)||!f.original))throw Error('Credit reason or original missing')
 const total=o.price*o.qty/100,tax=o.tax/100,d=time(credit?f.started:o.created),buyer=f.buyer||null
 const detail={itemCd:item.code,itemClsCd:item.classification,itemNm:o.product,pkgUnitCd:item.pack,qtyUnitCd:item.unit,taxTyCd:code}
 const line={...detail,itemSeq:1,pkg:o.qty,qty:o.qty,prc:o.price/100,splyAmt:total,taxblAmt:total,taxAmt:tax,totAmt:total}
 const common={...actor,totItemCnt:1,totTaxblAmt:total,totTaxAmt:tax,totAmt:total,custTin:buyer,custNm:o.customer.slice(0,60)}
 if(stage==='item')return ['saveItem',{...actor,...detail,itemTyCd:item.type,orgnNatCd:item.origin,dftPrc:line.prc,isrcAplcbYn:'N',useYn:'Y'}]
 if(stage==='movement')return ['insertStockIO',{...common,sarNo:f.stockNumber,orgSarNo:credit?f.originalStock:0,regTyCd:'A',sarTyCd:credit?'03':'11',ocrnDt:d.slice(0,8),itemList:[{...line,totDcAmt:0}]}]
 if(stage==='balance')return ['saveStockMaster',{...actor,itemCd:item.code,rsdQty:f.balance}]
 if(stage!=='sale')throw Error('Unknown fiscal step')
 const body={...common,trdInvcNo:(credit?'CN-':'INV-')+o.id,invcNo:f.number,orgInvcNo:credit?f.original:0,salesTyCd:'N',rcptTyCd:credit?'R':'S',pmtTyCd:f.payment,salesSttsCd:credit?'05':'02',cfmDt:d,salesDt:d.slice(0,8),stockRlsDt:d,rfdDt:credit?d:null,rfdRsnCd:credit?f.reason:null,prchrAcptcYn:'N',receipt:{custTin:buyer,rcptPbctDt:time(f.started),prchrAcptcYn:'N'},itemList:[{...line,dcRt:0,dcAmt:0}]}
 for(const k of 'ABCDE'){
  body['taxblAmt'+k]=k===code?total:0
  body['taxRt'+k]=k==='B'?16:0
  body['taxAmt'+k]=k===code?tax:0
 }
 return ['saveTrnsSalesOsdc',body]
}
export async function submit(c,[method,data],transport=fetch){
 const r=await transport('https://etims-api-sbx.kra.go.ke/etims-api/'+method,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},redirect:'error',body:JSON.stringify({...data,tin:c.tin,bhfId:c.branch,cmcKey:c.cmcKey})})
 if(!r.ok)throw Error('Unconfirmed')
 const result=await r.json()
 if(result.resultCd!=='000'){
  if(!/^\d{3}$/.test(result.resultCd||''))throw Error('Unconfirmed')
  return {error:String(result.resultCd)}
 }
 const d=Object.fromEntries(Object.entries(result.data||{}).map(([k,v])=>[k.trim(),v]))
 if(method==='saveTrnsSalesOsdc'){
  if(!d.rcptSign||!d.intrlData||!d.curRcptNo||!d.sdcDateTime)throw Error('Unconfirmed')
  return {receipt:{number:String(d.curRcptNo),signature:String(d.rcptSign),internal:String(d.intrlData),stamp:String(d.sdcDateTime),totalNumber:String(d.totRcptNo||'')}}
 }
 return {accepted:true}
}
