import {useState,useEffect,useRef} from 'react'
const storage='steady.pin.v2'
const salt=()=>crypto.getRandomValues(new Uint8Array(16))
async function derive(secret,s){
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveBits'])
 return crypto.subtle.deriveBits({name:'PBKDF2',salt:new Uint8Array(s),iterations:600000,hash:'SHA-256'},base,256)
}
async function aes(password,s){return crypto.subtle.importKey('raw',await derive(password,s),'AES-GCM',false,['encrypt','decrypt'])}
export async function seal(raw,password){
 const s=salt(),iv=crypto.getRandomValues(new Uint8Array(12))
 const bytes=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},(typeof password==='string'?await aes(password,s):password),new TextEncoder().encode(raw)))
 let base=''
 for(let i=0;i<bytes.length;i+=8192)base+=String.fromCharCode(...bytes.slice(i,i+8192))
 return JSON.stringify({steadyEncrypted:1,salt:[...s],iv:[...iv],content:btoa(base)})
}
export async function unseal(obj,password){
 const buf=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(obj.iv)},(typeof password==='string'?await aes(password,obj.salt):password),Uint8Array.from(atob(obj.content),c=>c.charCodeAt(0)))
 return new TextDecoder().decode(buf)
}
window.seal=seal;window.openLocal=unseal;window.localKey=aes;window.sealLocal=seal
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
function Cover({unlock}){
 const dialog=useRef(null)
 useEffect(()=>{dialog.current.showModal()},[])
 return <dialog ref={dialog} className="v2 lock" onCancel={e=>e.preventDefault()}><h1>Steady</h1><Pass unlock={unlock}/></dialog>
}
export function Gate({children}){
 const [locked,set]=useState(()=>!!configured()),[mounted,mount]=useState(!locked),[vault,status]=useState('wait'),[msg,note]=useState('')
 useEffect(()=>{window.vault.status().then(x=>status(x?'ask':'ok')).catch(()=>status('failed'))
 const lock=()=>{if(configured())set(true)}
 const hide=()=>{if(document.hidden)lock()}
 const change=e=>{if(e.key===storage)set(!!configured())}
 addEventListener('pagehide',lock);document.addEventListener('visibilitychange',hide);addEventListener('storage',change)
 return()=>{removeEventListener('pagehide',lock);document.removeEventListener('visibilitychange',hide);removeEventListener('storage',change)}},[])
 return <>{mounted&&<div hidden={locked}>{vault==='ok'?children:<main className="v2 lock"><h1>Steady</h1>{vault==='ask'?<form onSubmit={async e=>{
 e.preventDefault()
 try{await window.vault.unlock(new FormData(e.currentTarget).get('secret'));status('ok')}catch{note('Не удалось открыть базу. Проверьте пароль.')}
 }}><input type="password" name="secret" placeholder="Пароль базы" required/><button className="primary">Открыть базу</button>{msg}</form>:vault==='failed'?<p>Хранилище недоступно. Закройте другие вкладки и откройте снова. Не очищайте данные сайта.</p>:'Открываем данные…'}</main>}</div>}{locked&&<Cover unlock={()=>{mount(true);set(false)}}/>}</>
}
function Vault(){
 const [active,set]=useState(null),[msg,note]=useState(''),[busy,wait]=useState(false)
 useEffect(()=>{window.vault.encrypted().then(set)},[])
 return <details><summary>Шифрование базы · {active?'включено':'настройки'}</summary>
 {active?<p>Для нового запуска нужен пароль базы. PIN и настройки интерфейса хранятся отдельно.</p>:<form onSubmit={async e=>{
 e.preventDefault()
 const f=new FormData(e.currentTarget),password=f.get('password')
 if(password!==f.get('again'))return note('Пароли различаются')
 if(!confirm('Включить шифрование базы и её снимков? После проверки открытый оригинал 2.0 будет удалён с этого устройства. Без пароля открыть базу невозможно.'))return
 wait(true)
 try{await window.vault.protect(password);set(true)}catch(e){note('Не получилось. '+e.message)}finally{wait(false)}
 }}>
 <p>Сначала сохраните внешнюю копию с паролем. Пароль базы понадобится после полного закрытия. Восстановить пароль нельзя.</p>
 <input type="password" name="password" minLength={10} required placeholder="Пароль базы · от 10 символов"/><input type="password" name="again" required placeholder="Повторите пароль"/>
 <label className="inline"><input required type="checkbox"/>Сохранил резервную копию</label>
 <button className="primary" disabled={busy}>Зашифровать базу</button>{msg}</form>}</details>
}
export function Security(){
 const [msg,note]=useState('')
 return <><p>PIN блокирует экран при сворачивании. Шифрование базы включается отдельно. Если забудете PIN, восстановить его нельзя.</p><Pass/>
 <Vault/><h2>Копия с паролем</h2><p>Последняя выгрузка · {localStorage.getItem("steady.exported")||"нет сведений"}</p><p>Сохраните пароль отдельно. Он понадобится для восстановления.</p>
 <form onSubmit={async e=>{e.preventDefault();const form=e.currentTarget,f=new FormData(form)
 try{
 if(f.get('secret')!==f.get('confirm'))throw Error('Пароли не совпали')
 await window.backupPlan(false,f.get('secret'));form.reset()
 }catch(e){note(e.message)}}}>
 <input name="secret" type="password" minLength={10} required placeholder="Пароль · от 10 символов"/><input name="confirm" type="password" required placeholder="Повторите пароль"/><button className="primary">Скачать зашифрованную копию</button></form>
 <form onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget)
 try{const file=f.get('file');if(file.size>90000000)throw Error()
 const raw=await unseal(JSON.parse(await file.text()),f.get('password'))
 await window.importPlan(new Blob([raw]))
 }catch{note('Проверьте пароль и файл копии.')}}}>
 <label>Восстановить зашифрованную копию<input name="file" type="file" required/></label><input type="password" name="password" placeholder="Пароль копии" required/><button className="soft">Восстановить</button></form><p role="alert">{msg}</p></>
}
