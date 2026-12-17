const key='steady.web.v1'
const empty=()=>({version:1,entries:{}})
function readDB(){
 const raw=localStorage.getItem(key)
 return raw===null?empty():validate(JSON.parse(raw))
}
function commit(db){
 const text=JSON.stringify(validate(db))
 localStorage.setItem(key,text)
 if(localStorage.getItem(key)!==text)throw Error('Storage')
}
window.settings={theme:'auto'}
try{Object.assign(window.settings,JSON.parse(localStorage.getItem(key+'.ui')||'{}'))}catch{}
window.sendToFiles=async op=>{
 if(op.prefs){localStorage.setItem(key+'.ui',JSON.stringify(op.prefs));return true}
 const db=readDB()
 if(op.key?.startsWith("x:")&&JSON.stringify(db.entries[op.key]?.value)!==JSON.stringify(op.expected))throw Error("conflict")
 if(op.key)change(db,op,Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
 const rolled=window.rollPlan?.(db,h=>change(db,{key:'h:'+h.id,payload:h},h.id))
 if(rolled||op.key||op.manual||localStorage.getItem(key)===null)commit(db)
 return values(db)
}
window.backupPlan=async(previous=false,password='')=>{
 try{
 const raw=previous?localStorage.getItem(key+'.beforeImport'):JSON.stringify({...readDB(),app:'steady'})
 if(!raw){alert('Копии до переноса пока нет.');return}
 const file=new Blob([password?await window.seal(raw,password):raw],{type:'application/json'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download=(password?'Steady-secure-':previous?'Steady-before-':'Steady-')+new Date().toISOString().slice(0,10)+'.json'
 document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{alert('Не удалось создать копию. Проверь доступ к хранилищу.')}
}
window.importPlan=async file=>{
 if(!file)return
 try{
 if(file.size>10000000)throw Error()
 const backup=validate(JSON.parse(await file.text()))
 if(backup.app!=='steady')throw Error()
 const dateOK=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>='1900-01-01'&&s<='2045-12-31'&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s
 for(const [k,v] of Object.entries(backup.entries)){
  if(!/^\d{1,13}:.+/.test(v.stamp))throw Error()
  if(k.startsWith('h:')){
   const h=v.value
   if((h.from!==undefined&&(typeof h.from!=="string"||!dateOK(h.origin)||!h.once))||!dateOK(h.start)||!h.name.trim()||h.name.length>100||(h.end!==undefined&&!dateOK(h.end))||(h.once!==undefined&&typeof h.once!=='boolean'))throw Error()
   if(![...Object.keys(h.schedule||{}),...Object.keys(h.partHistory||{}),...(h.pauses||[]).flat()].every(dateOK))throw Error()
  }
  if(k.startsWith('d:')&&(!dateOK(k.split(':')[1])||!backup.entries['h:'+k.split(':')[2]]))throw Error()
 }
 if(!confirm('Объединить копию с текущим планом? При совпадении записей сохранится более новое изменение.'))return
 const before=readDB()
 if(Object.keys(before.entries).length)localStorage.setItem(key+'.beforeImport',JSON.stringify({...before,app:'steady'}))
 const combined=merge(before,backup)
 combined.rollDate=before.rollDate||(dateOK(backup.rollDate)?backup.rollDate:undefined)
 commit(combined)
 location.reload()
 }catch{alert('Не удалось загрузить копию. Проверь файл и свободное место.')}
}
if(location.protocol==='https:'&&'serviceWorker' in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('./sw.js').catch(()=>{})
