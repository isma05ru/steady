import {useEffect,useState} from 'react'
import {Cat,Sun,Moon,Waves,SunMoon,Check,Pause,Play,RotateCcw,ChevronLeft,ChevronRight,Sunrise} from 'lucide-react'
import type {Habit} from './schedule'
export const themes=['auto','day','night','sea']
export const modes=['План','Фокус','Список']
export function ThemePicker({theme,pick}:{theme:string,pick:(v:string)=>void}){
 return <><p>«Авто» повторяет светлую или тёмную тему устройства.</p><div className="themeOptions">
 {themes.map((v,i)=>{const Icon=[SunMoon,Sun,Moon,Waves][i];return <button key={v} className={'swatch '+v} aria-pressed={theme===v} onClick={()=>pick(v)}>
 <Icon/><span>{['Авто','Шалфей','Ночь','Море'][i]}</span>{theme===v&&<Check size={18}/>}</button>})}</div></>
}
const timerKey="steady.focus.v1"
export function timerData(){try{return JSON.parse(localStorage.getItem(timerKey)||'null')}catch{return null}}
export function clearTimer(id:string){try{if(timerData()?.id===id)localStorage.removeItem(timerKey)}catch{}}
export function Focus({items,finish,busy,edit,kitten,dateKey}:{dateKey:string,kitten:(i:number)=>React.ReactNode,items:Habit[],finish:(h:Habit,rect:DOMRect)=>void,busy:boolean,edit:(h:Habit)=>void}){
 const [index,select]=useState(()=>Math.max(0,items.findIndex(x=>x.id===timerData()?.id)))
 const i=index%items.length,h=items[i]
 const Icon=[Sunrise,Sun,Moon][h.part]
 return <section className={'block focus p'+h.part}>
 <div className="focushead"><button disabled={items.length<2} onClick={()=>select((i+items.length-1)%items.length)} aria-label="Предыдущая привычка"><ChevronLeft/></button><span>Осталось выполнить · {items.length}</span><button aria-label="Следующая привычка" disabled={items.length<2} onClick={()=>select((i+1)%items.length)}><ChevronRight/></button></div>
 {kitten(h.part)??<div className="badge"><Icon size={28}/></div>}
 <h2>{h.name}</h2><p>{['Утро','День','Вечер'][h.part]}</p>
 {h.from&&<p>Перенос за {new Date(h.origin!+'T12:00:00').toLocaleDateString('ru')}</p>}
 <Timer key={h.id} id={h.id} dateKey={dateKey}/>
 <button className="primary" disabled={busy} onClick={e=>finish(h,e.currentTarget.getBoundingClientRect())}><Check size={19}/>Выполнено</button>
 <button className="link" onClick={()=>edit(h)}>Изменить</button></section>
}
export function Timer({id,dateKey}:{id:string,dateKey:string}){
 const saved=timerData(),prev=saved?.id===id&&(saved.date===dateKey||saved.end>Date.now())?saved:null
 const [end,setEnd]=useState(prev?.end||0),[remaining,setTime]=useState(prev?.remaining??600),[length,setLength]=useState(prev?.length||600)
 const [failed,fail]=useState(false)
 function store(end:number,remaining:number,length:number){
  const current=timerData()
  if(end&&current?.id!==id&&current?.end>Date.now()&&!confirm('Другой таймер ещё идёт. Осталось '+Math.ceil((current.end-Date.now())/60000)+' мин. Заменить?'))return
  try{localStorage.setItem(timerKey,JSON.stringify({id,date:dateKey,end,remaining,length}));fail(false)}catch{fail(true)}
  setEnd(end);setTime(remaining);setLength(length)
 }
 useEffect(()=>{if(!end)return
 const tick=()=>{const left=Math.max(0,Math.ceil((end-Date.now())/1000));setTime(left);if(!left)store(0,0,length)}
 const id=setInterval(tick,250);document.addEventListener('visibilitychange',tick);tick()
 return()=>{clearInterval(id);document.removeEventListener('visibilitychange',tick)}
 },[end])
 const pad=(n:number)=>String(n).padStart(2,'0')
 return <div className="timer">
 <div className="timetools">{[5,10,25].map(m=><button key={m} className={length===m*60?'soft':''} disabled={!!end} onClick={()=>{store(0,m*60,m*60)}}>{m} мин</button>)}</div>
 <div className="timeface"><button aria-label="Сбросить таймер" onClick={()=>{store(0,length,length)}}><RotateCcw size={19}/></button>
 <strong>{pad(Math.floor(remaining/60))}:{pad(remaining%60)}</strong>
 <button className="soft" aria-label={end?'Пауза':'Старт'} onClick={()=>{if(end)store(0,Math.max(0,Math.ceil((end-Date.now())/1000)),length);else{const t=remaining||length;store(Date.now()+1000*t,t,length)}}}>{end?<Pause/>:<Play/>}</button></div>
 <small role="status">{failed?'Не удалось сохранить таймер':remaining===0?'Время вышло! Поставь отметку.':end?'Можно закрыть приложение. Отсчёт продолжится.':'Один таймер на все дела. Новый заменит предыдущий.'}</small></div>
}
