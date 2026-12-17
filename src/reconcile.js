function normalise(db){
 for(const [id,entry] of Object.entries(db.entries)){
 if(!id.startsWith('x:')||!entry.value?.pay)continue
 entry.value.pay.forEach((p,i)=>{if(!p.uid)p.uid='old-'+i+'-'+p.amount+'-'+p.date})
 }
 return db
}
function fullHistory(a,b){
 if(!a||!b||!['in','out'].includes(a.kind)||['name','currency','kind','amount','date','due','memo','account','trash','photo'].some(k=>a[k]!==b[k]))return
 const cancelled=[...new Set([...(a.cancelled||[]),...(b.cancelled||[])])]
 const map=new Map()
 for(const p of [...a.pay,...b.pay]){
 if(map.has(p.uid)&&JSON.stringify(map.get(p.uid))!==JSON.stringify(p))return
 map.set(p.uid,p)
 }
 const r={...a,pay:[...map.values()].filter(p=>!cancelled.includes(p.uid)),cancelled,history:[...new Set([...(a.history||[]),...(b.history||[])])]}
 try{window.checkExtra(r);return r}catch{return}
}
function reconcile(before,backup){
 const result=merge(before,backup)
 const conflicts=[]
 for(const [id,b] of Object.entries(backup.entries)){
 const a=before.entries[id]
 if(!a||!id.startsWith('x:'))continue
 const same=JSON.stringify(a.value)===JSON.stringify(b.value)
 if(same&&(a.stamp===b.stamp||!a.value?.pay?.some(p=>p.uid.startsWith('old-'))))continue
 result.entries[id]=a
 const union=fullHistory(a.value,b.value)
 conflicts.push({id,a:a.value,b:b.value,union})
 }
 return {result,conflicts}
}
