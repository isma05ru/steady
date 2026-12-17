import {useState,useEffect} from 'react'
const storage='steady.pin.v2'
const salt=()=>crypto.getRandomValues(new Uint8Array(16))
async function derive(secret,s){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveBits'])
 return crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(s),iterations:600000,hash:'SHA-256'},base,256)
}
async function aes(password,s){return crypto.subtle.importKey('raw',await derive(password,s),'AES-GCM',false,['encrypt','decrypt'])}
export async function seal(raw,password){
 const s=salt(),iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(password,s),new TextEncoder().encode(raw)))
 let base=''
 for(let i=0;i<bytes.length;i+=8192)base+=String.fromCharCode(...bytes.slice(i,i+8192))
 return JSON.stringify({steadyEncrypted:1,salt:[...s],iv:[...iv],content:btoa(base)})
}
export async function unseal(obj,password){
 const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(obj.iv)},await aes(password,obj.salt),Uint8Array.from(atob(obj.content),c=>c.charCodeAt(0)))
 return new TextDecoder().decode(buf)
}
window.seal=seal
function configured(){try{return localStorage.getItem(storage)}catch{return null}}
async function verify(pin){
 const {s,d}=JSON.parse(configured())
 return d===String(new Uint8Array(await derive(pin,s)))
}
function Pass({unlock=null}){
 const enabled=!!configured(),[msg,note]=useState(''),[busy,wait]=useState(false)
 return <form onSubmit={async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),pin=f.get('pin')
 wait(true)
 try{
 if(enabled){if(!await verify(pin))throw Error('Неверный PIN')
 if(unlock)return unlock()
 localStorage.removeItem(storage);note('Блокировка выключена')
 }else{
 if(pin!==f.get('again'))throw Error('Коды не совпали')
 const s=[...salt()]
 localStorage.setItem(storage,JSON.stringify({s,d:String(new Uint8Array(await derive(pin,s)))}));note('PIN установлен')
 }
 e.target.reset()
 }catch(e){note(e.message)}finally{wait(false)}
 }}>
 <label>{enabled?'Введите PIN':'Новый PIN · 6 цифр'}<input type="password" inputMode="numeric" name="pin" pattern="[0-9]{6}" maxLength={6} required/></label>
 {!enabled&&<label>Повторите PIN<input type="password" inputMode="numeric" name="again" maxLength={6} required/></label>}
 <button disabled={busy} className="primary">{unlock?'Открыть':enabled?'Отключить PIN':'Установить PIN'}</button><p role="status">{msg}</p>
 </form>
}
export function Gate({children}){
 const [locked,set]=useState(()=>!!configured())
 useEffect(()=>{const lock=()=>{if(configured())set(true)}
 const hide=()=>{if(document.hidden)lock()}
 const change=e=>{if(e.key===storage)set(!!configured())}
 addEventListener('pagehide',lock);document.addEventListener('visibilitychange',hide);addEventListener('storage',change)
 return()=>{removeEventListener('pagehide',lock);document.removeEventListener('visibilitychange',hide);removeEventListener('storage',change)}},[])
 return locked?<main className="v2 lock"><h1>Steady</h1><Pass unlock={()=>set(false)}/></main>:children
}
export function Security(){
 const [msg,note]=useState('')
 return <><p>PIN блокирует экран при сворачивании. Данные в браузере остаются незашифрованными. Если забудете PIN, восстановить его нельзя.</p><Pass/>
 <h2>Копия с паролем</h2><p>Сохраните пароль отдельно. Он понадобится для восстановления.</p>
 <form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form)
 try{
 if(f.get('secret')!==f.get('confirm'))throw Error('Пароли не совпали')
 await window.backupPlan(false,f.get('secret'));form.reset()
 }catch(e){note(e.message)}}}>
 <input name="secret" type="password" minLength={10} required placeholder="Пароль · от 10 символов"/><input name="confirm" type="password" required placeholder="Повторите пароль"/><button className="primary">Скачать зашифрованную копию</button></form>
 <form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget)
 try{const file=f.get('file');if(file.size>14000000)throw Error()
 const raw=await unseal(JSON.parse(await file.text()),f.get('password'))
 await window.importPlan(new Blob([raw]))
 }catch{note('Проверьте пароль и файл копии.')}}}>
 <label>Восстановить зашифрованную копию<input name="file" type="file" required/></label><input type="password" name="password" placeholder="Пароль копии" required/><button className="soft">Восстановить</button></form><p role="alert">{msg}</p></>
}
