import {useState} from 'react'
import {ChevronLeft,ChevronRight,Flame} from 'lucide-react'
import {scheduled,partOn,type Habit} from './schedule'
import {plural} from './achievements'
export function shiftDay(s:string,n:number){return new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)}
function label(s:string){return new Date(s+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'short'})}
export function carry(db:any,today:string,write:(h:Habit)=>void){
 const rows=db.entries,all:Habit[]=Object.keys(rows).filter(k=>k.startsWith('h:')).map(k=>rows[k].value)
 const debts=new Map(all.filter(h=>h.from).map(h=>[h.from+':'+h.origin,h]))
 const checked=(id:string,s:string)=>rows['d:'+s+':'+id]?.value===true
 let changed=false
 function save(h:Habit){write(h);changed=true}
 const yesterday=shiftDay(today,-1)
 const since=db.rollDate&&db.rollDate<=today?shiftDay(db.rollDate,-1):yesterday
 for(const h of all){
  if(h.from||h.end)continue
  for(let s=h.start>since?h.start:since;s<today;s=shiftDay(s,1)){
   if(!scheduled(h,s)||checked(h.id,s)||debts.has(h.id+':'+s))continue
   const id=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
   save({id,name:h.name,once:true,part:partOn(h,s),start:today,from:h.id,origin:s})
  }
 }
 for(const h of debts.values()){
  if(checked(h.id,h.start))continue
  const parent=rows['h:'+h.from]?.value
  if(h.voided){
   if(parent&&!parent.end&&scheduled(parent,h.origin!)&&!checked(h.from!,h.origin!))save({...h,voided:false,end:undefined,start:today})
   continue
  }
  if(h.end)continue
  if(!parent||parent.end||!scheduled(parent,h.origin!)||checked(h.from!,h.origin!))save({...h,end:h.start,voided:true})
  else if(h.start<today)save({...h,start:today})
 }
 if(db.rollDate!==today){db.rollDate=today;changed=true}
 return changed
}
export function CatReport({today,list,done,name,stats,initial=-1}:any){
 const [week,move]=useState(initial)
 const monday=shiftDay(today,-((new Date(today+'T12:00:00').getDay()+6)%7)+7*week)
 const days=Array.from({length:7},(_,i)=>{
  const s=shiftDay(monday,i),items:Habit[]=s>today?[]:list(s),completed=items.filter(h=>done(s,h))
  return {s,n:completed.length,total:items.length,debts:completed.filter(h=>h.from).length}
 })
 const sum=(key:'n'|'total'|'debts')=>days.reduce((a,d)=>a+d[key],0)
 const n=sum('n'),total=sum('total'),best=days.reduce((a,d)=>d.n>a.n?d:a)
 const perfect=days.filter(d=>d.n&&d.n===d.total).length
 const prizes=stats.prizes.filter((p:any)=>p.earned>=monday&&p.earned<=days[6].s)
 return <section className="catReport">
 <div className="weekJump"><button aria-label="Неделей раньше" onClick={()=>move(week-1)}><ChevronLeft/></button><b>{label(monday)} — {label(days[6].s)} · {days[6].s.slice(0,4)}</b><button aria-label="Неделей позже" disabled={!week} onClick={()=>move(week+1)}><ChevronRight/></button></div>
 <div className="catSays"><div><b>{name?name+', ':''}{!n?'Начало недели':n===total?'План закрыт!':'Хороший темп!'}</b><br/>{!total?'На эти дни пока ничего не запланировано.':!n?'Давай начнём с одной маленькой победы.':n===total?'Выполнены все запланированные дела.':'Больше всего отметок — '+label(best.s)+'. Ты можешь ещё больше!'}</div></div>
 <div className="weekStrip">{days.map((d,i)=><div key={i} className={d.n===d.total&&d.n?'win':d.n?'some':''}><small>{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]}</small><b>{d.total?d.n+'/'+d.total:'—'}</b></div>)}</div>
 <p>Выполнено {n} из {total} · {total?Math.round(n/total*100):0}%{!week?' к сегодняшнему дню':''}</p>
 <p>Полных дней — {perfect} · Закрыто переносов — {sum('debts')}</p>
 {prizes.length>0&&<p>🏆 {prizes.map((p:any)=>p.title).join(' · ')}</p>}
 </section>
}
export function Drive({streak,best,marked,open}:any){
 const goal=[3,7,14,30,60,100].find(x=>x>streak)||Math.floor(streak/10)*10+10
 return <button className="drive" onClick={open}><Flame size={26} color="var(--accent)"/><span><b>Серия · {streak} {plural(streak)}</b><small>{marked?'Сегодня засчитано!':streak?'Сохрани серию до полуночи':'Первая отметка начнёт серию'} · Рекорд {best}</small><i><em style={{width:100*streak/goal+'%'}}/></i></span><b>{streak}/{goal}</b></button>
}
