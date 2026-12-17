const key='steady.web.v1'
// The 2.0 store remains untouched on upgrade. All 2.1 updates compare
// the revision inside the same read/write transaction as the write.
let handle,session,revision
const fallbackKey=key+'.fallback21'
const rawLegacy=()=>localStorage.getItem(key)
const conflict=()=>new Error('conflict')
async function store21(){
 if(!handle)handle=await new Promise((ok,no)=>{
  const request=indexedDB.open('steady.21',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('plans')
  request.onsuccess=()=>ok(request.result)
  request.onerror=()=>no(request.error)
 })
 return handle
}
async function packet(){
 if(!window.indexedDB){
 if(localStorage.getItem('steady.update'))throw Error('IndexedDB недоступна')
 const rev=localStorage.getItem(fallbackKey)
 return {body:rev??rawLegacy(),rev,legacy:rawLegacy(),before:localStorage.getItem(fallbackKey+'.before')}
 }
 const db=await store21()
 return new Promise((ok,no)=>{
 const q=db.transaction('plans').objectStore('plans').get('current')
 q.onsuccess=()=>ok(q.result||{body:localStorage.getItem(fallbackKey)??rawLegacy(),rev:0})
 q.onerror=()=>no(q.error)
 })
}
function randomID(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
async function write21(prev,body,options={}){
 if(!window.indexedDB){
 if(prev.rev!==localStorage.getItem(fallbackKey))throw conflict()
 if(options.before)localStorage.setItem(fallbackKey+'.before',options.before)
 localStorage.setItem(fallbackKey,body)
 return body
 }
 const db=await store21(),rev=randomID()
 const next={...prev,body,rev,...options}
 await new Promise((ok,no)=>{
 const tx=db.transaction('plans','readwrite'),st=tx.objectStore('plans')
 const q=st.get('current')
 let mismatch=false
 q.onsuccess=()=>{
 if((q.result?.rev||0)!==prev.rev||(!prev.rev&&prev.body!==(localStorage.getItem(fallbackKey)??rawLegacy()))){mismatch=true;tx.abort();return}
 if(!prev.rev){next.legacy=rawLegacy();next.before=localStorage.getItem(fallbackKey+'.before')??localStorage.getItem(key+'.beforeImport')}
 st.put(next,'current')
 }
 tx.oncomplete=ok
 tx.onabort=()=>no(mismatch?conflict():tx.error)
 })
 try{localStorage.setItem('steady.update',rev)}catch{}
 return rev
}
const unpack=async(p,x)=>p.encrypted&&x?window.openLocal(JSON.parse(x),session):x
const pack=async(p,x)=>p.encrypted&&x?window.sealLocal(x,session):x
async function get21(){
 const p=await packet()
 const raw=await unpack(p,p.body)
 const db=raw===null?empty():validate(JSON.parse(raw))
 return {p,db}
}
async function commit21(p,db,before=false){
 const text=JSON.stringify(validate(db))
 if(new Blob([text]).size>60000000)throw Error('limit')
 return write21(p,await pack(p,text),before?{before:p.body}:{})
}
window.vault={
 async status(){const p=await packet();return !!p.encrypted&&!session},
 async unlock(password){
 const p=await packet()
 if(!p.encrypted)return
 const token=await window.localKey(password,p.salt)
 validate(JSON.parse(await window.openLocal(JSON.parse(p.body),token)))
 session=token
 },
 async protect(password){
 if(!window.indexedDB)throw Error('Для шифрования нужна IndexedDB.')
 const {p,db}=await get21()
 if(!p.rev||p.encrypted||revision!==p.rev)throw conflict()
 const salt=[...crypto.getRandomValues(new Uint8Array(16))]
 const secret=await window.localKey(password,salt)
 const lock=async x=>{
 if(!x)return x
 const body=await window.sealLocal(x,secret)
 if(await window.openLocal(JSON.parse(body),secret)!==x)throw Error()
 return body
 }
 if(rawLegacy()&&rawLegacy()!==p.legacy)throw Error('Версия 2.0 изменилась. Сначала перенесите её записи.')
 const fallback=localStorage.getItem(fallbackKey)
 const fallbackBefore=localStorage.getItem(fallbackKey+'.before')
 const oldBefore=localStorage.getItem(key+'.beforeImport')

 revision=await write21(p,await lock(JSON.stringify(db)),{encrypted:true,salt,legacy:await lock(p.legacy),before:await lock(p.before),originalBefore:await lock(oldBefore),fallback:await lock(fallback),fallbackBefore:await lock(fallbackBefore)})
 session=secret
 if(fallback&&localStorage.getItem(fallbackKey)===fallback)localStorage.removeItem(fallbackKey)
 if(fallbackBefore&&localStorage.getItem(fallbackKey+'.before')===fallbackBefore)localStorage.removeItem(fallbackKey+'.before')
 if(rawLegacy()===p.legacy)localStorage.removeItem(key)
 if(localStorage.getItem(key+'.beforeImport')===oldBefore)localStorage.removeItem(key+'.beforeImport')
 },
 async encrypted(){return !!(await packet()).encrypted}
}
