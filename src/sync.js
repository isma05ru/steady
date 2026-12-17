function validate(db) {
 if(!db||db.version!==1||!db.entries||typeof db.entries!=="object"||Array.isArray(db.entries))throw Error("Некорректный файл")
 for(const [k,v] of Object.entries(db.entries)){
  if(k==='nutrition'&&typeof v?.stamp==='string'&&Number.isInteger(v.value)&&v.value>=0&&v.value<=99999)continue
  if(/^x:[a-f0-9]{32}$/.test(k)){if(typeof v?.stamp!=="string")throw Error();window.checkExtra(v.value);continue}
  if(/^f:[a-f0-9]{32}$/.test(k)){
   const r=v?.value
   if(r?.macro!==undefined&&(!Array.isArray(r.macro)||r.macro.length!==3||!r.macro.every(n=>Number.isFinite(n)&&n>=0&&n<10000)))throw Error('Проверь БЖУ')
   if(typeof v?.stamp!=='string'||(r!==null&&(!r||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||new Date(r.date+'T12:00:00Z').toISOString().slice(0,10)!==r.date||!Number.isInteger(r.kcal)||r.kcal<1||r.kcal>99999||typeof r.name!=='string'||r.name.length>100||![0,1,2,3].includes(r.slot))))throw Error('Проверь запись питания')
   continue
  }
  if(k==="profile"&&typeof v?.stamp==="string"&&typeof v.value==="string"&&v.value.length<=32)continue
  if(k.startsWith("h:")&&v?.value){
   const {partHistory,pauses}=v.value
   const validDate=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)
   if(partHistory!==undefined&&(!partHistory||typeof partHistory!=="object"||Array.isArray(partHistory)||Object.entries(partHistory).some(([s,p])=>!validDate(s)||![0,1,2].includes(p))))throw Error("Некорректная история")
   if(pauses!==undefined&&(!Array.isArray(pauses)||pauses.some(p=>!Array.isArray(p)||p.length!==2||!p.every(validDate)||p[0]>=p[1])))throw Error("Некорректная пауза")
  }
  if(k.startsWith("h:")&&v?.value?.schedule!==undefined){
   const plan=v.value.schedule
   if(!plan||typeof plan!=="object"||Array.isArray(plan)||Object.entries(plan).some(([s,days])=>!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Array.isArray(days)||!days.length||days.some(d=>!Number.isInteger(d)||d<0||d>6)))throw Error("Некорректное расписание")
  }
  if(!v||typeof v.stamp!=="string"||!(/^(h:|d:\d{4}-\d\d-\d\d:)[a-f0-9-]{32,36}$/.test(k)))throw Error("Повреждённая запись")
  if(k.startsWith("d:")?typeof v.value!=="boolean":(!v.value||typeof v.value.name!=="string"||v.value.id!==k.slice(2)||![0,1,2].includes(v.value.part)))throw Error("Ошибка данных")
 }
 return db
}
function merge(a,b){
 const entries={...validate(a).entries}
 for(const [k,v] of Object.entries(validate(b).entries))if(!entries[k]||entries[k].stamp<v.stamp)entries[k]=v
 return {version:1,entries}
}
function change(db,op,uuid){
 if(op.key){
 const prev=db.entries[op.key]
 const stamp=String(Math.max(Date.now(),prev?Number(prev.stamp.split(":")[0])+1:0))+":"+uuid
 db.entries[op.key]={stamp,value:op.payload}
 }
 return validate(db)
}
function values(db){
 const result={}
 for(const [k,v] of Object.entries(db.entries))result[k]=v.value
 return result
}
