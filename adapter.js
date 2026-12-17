const empty=()=>({version:1,entries:{}})
window.settings={theme:'auto'}
try{Object.assign(window.settings,JSON.parse(localStorage.getItem(key+'.ui')||'{}'))}catch{}
window.sendToFiles=async op=>{
 if(op.prefs){localStorage.setItem(key+'.ui',JSON.stringify(op.prefs));return true}
 const {p,db}=await get21()
 const writing=op.key||op.manual
 if(writing&&revision!==p.rev)throw conflict()
 normalise(db)
 if(p.legacy&&rawLegacy()&&p.legacy!==rawLegacy())window.changed20=true
 if(op.key?.startsWith("x:")&&JSON.stringify(db.entries[op.key]?.value)!==JSON.stringify(op.expected))throw Error("conflict")
 if(op.key&&op.payload?.pay&&(op.payload.date>window.date21()||op.payload.pay.some(x=>x.date>window.date21())))throw Error('future')
 if(op.key)change(db,op,Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'))
 const rolled=window.rollPlan?.(db,h=>change(db,{key:'h:'+h.id,payload:h},h.id))
 if(op.key&&op.extra)for(const [key,payload] of op.extra)change(db,{key,payload},randomID())
 revision=rolled||writing||!p.rev?await commit21(p,db):p.rev
 return values(db)
}
window.backupPlan=async(previous=false,password='')=>{
 try{
 const {p,db}=await get21()
 const source=previous==='originalBefore'?await unpack(p,p.originalBefore):previous==='old'?rawLegacy():previous==='legacy'?await unpack(p,p.legacy):previous?await unpack(p,p.before):JSON.stringify(db)
 if(!source){alert('Нет сохранённого снимка.');return}
 if(!password&&!confirm('Этот файл содержит открытые данные. Скачать без пароля?'))return
 const raw=JSON.stringify({...JSON.parse(source),app:'steady'})

 const file=new Blob([password?await window.seal(raw,password):raw],{type:'application/json'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(file)
 a.download=(password?'Steady-secure-':previous?'Steady-before-':'Steady-')+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json'
 document.body.appendChild(a);a.click();a.remove();if(!previous)localStorage.setItem('steady.exported',new Date().toLocaleString('ru'));setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{alert('Не удалось создать копию. Проверь доступ к хранилищу.')}
}
window.importPlan=async file=>{
 if(!file)return
 try{
 if(file.size>64000000)throw Error()
 const backup=normalise(validate(JSON.parse(await file.text())))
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
 const {p,db}=await get21()
 const before=normalise(db)
 for(const [id,e] of Object.entries(backup.entries)){
 const r=e.value
 if(id.startsWith('x:')&&r?.pay&&(r.date>window.date21()||r.pay.some(x=>x.date>window.date21())))throw Error('Копия содержит будущую финансовую операцию. Проверьте даты.')
 }
 if(!p.rev||revision!==p.rev)throw conflict()
 const plan=reconcile(before,backup)
 if(!confirm('Сверка покажет содержимое копии, включая суммы. Открыть?'))return
 const combined=await window.reviewCopy({...plan,before,backup})
 if(!combined)return
 validate(combined)
 await commit21(p,combined,true)
 location.reload()
 }catch(e){alert('Копия не применена. '+(e.message==='conflict'?'Данные изменились, откройте копию повторно.':e.message||'Проверьте файл и свободное место.'))}
}
if(location.protocol==='https:'&&'serviceWorker' in navigator&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('./sw.js').catch(()=>{})
