import {useState,useRef} from 'react'
import {ChevronLeft,ChevronRight,Plus,Trash2,PenLine,Utensils,ArrowUpRight} from 'lucide-react'
type Entry={id:string,date:string,name:string,kcal:number,slot:number}
const slots=['Завтрак','Обед','Ужин','Перекус']
const short=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const num=(n:number)=>n.toLocaleString('ru-RU')
const local=(s:string)=>new Date(s+'T12:00:00Z')
const iso=(d:Date)=>d.toISOString().slice(0,10)
const shift=(s:string,n:number)=>iso(new Date(Date.parse(s)+86400000*n))
const fmt=(s:string,opts:any={day:'numeric',month:'short'})=>local(s).toLocaleDateString('ru',{...opts,timeZone:'UTC'})
export function entries(data:any):Entry[]{return Object.keys(data).filter(k=>k.startsWith('f:')&&data[k]).map(k=>({...data[k],id:k.slice(2)}))}
export function totals(rows:Entry[],s:string,period:number){
 const start=[s,shift(s,-((local(s).getUTCDay()+6)%7)),s.slice(0,7)+'-01',s.slice(0,4)+'-01-01'][period]
 const end=[s,shift(start,6),iso(new Date(Date.UTC(+s.slice(0,4),+s.slice(5,7),0))),s.slice(0,4)+'-12-31'][period]
 const included=rows.filter(r=>r.date>=start&&r.date<=end)
 const sum=included.reduce((a,r)=>a+r.kcal,0),days=new Set(included.map(r=>r.date)).size
 return {start,end,sum,days,avg:days?Math.round(sum/days):0}
}
export function DailyFood({data,today,open}:any){
 const rows=entries(data),total=totals(rows,today,0)
 return <button className="dailyFood" onClick={open}><span><Utensils size={18}/> Питание сегодня<ArrowUpRight size={19}/></span><b>{num(total.sum)} <small>ккал</small></b><span>За неделю · {num(totals(rows,today,1).sum)} ккал</span></button>
}
export function Food({today,data,sync,busy}:any){
 const [day,setDay]=useState(today),[period,range]=useState(0),[edit,setEdit]=useState(''),[name,title]=useState(''),[amount,energy]=useState(''),[slot,meal]=useState(0),[error,warn]=useState('')
 const input=useRef<HTMLInputElement>(null)
 const rows=entries(data),current=rows.filter(x=>x.date===day).sort((a,b)=>a.slot-b.slot)
 const {start,end,sum,days,avg}=totals(rows,day,period)
 const buckets=Array.from({length:period===3?12:period===2?+end.slice(-2):period===1?7:4},(_,i)=>{
 const s=period===3?start.slice(0,5)+String(i+1).padStart(2,'0')+'-01':shift(start,i)
 const value=rows.filter(r=>period===3?r.date.slice(0,7)===s.slice(0,7):period?r.date===s:r.date===day&&r.slot===i).reduce((a,r)=>a+r.kcal,0)
 return {s,value,label:period===3?fmt(s,{month:'short'}).slice(0,3):period===2?i+1:period===1?short[i]:slots[i]}
 })
 const max=Math.max(1,...buckets.map(b=>b.value))
 function reset(){title('');energy('');setEdit('');warn('')}
 function jump(s:string){if(s&&s<=today&&s>='1900-01-01'){reset();setDay(s)}}
 function step(n:number){const d=local(start);if(period===3)d.setUTCFullYear(d.getUTCFullYear()+n);else if(period===2)d.setUTCMonth(d.getUTCMonth()+n);else d.setUTCDate(d.getUTCDate()+n*(period?7:1));return iso(d)}
 const caption=[fmt(day,{day:'numeric',month:'long',year:'numeric'}),fmt(start)+' – '+fmt(end)+' '+end.slice(0,4),fmt(start,{month:'long',year:'numeric'}),start.slice(0,4)][period]
 async function submit(e:any){
  e.preventDefault()
  const kcal=Number(amount)
  if(!Number.isSafeInteger(kcal)||kcal<1||kcal>99999){warn('Укажи целое число от 1 до 99 999 ккал.');return}
  const id=edit||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  if(await sync('f:'+id,{date:day,name:name.trim()||slots[slot],kcal,slot}))reset()
 }
 function modify(row:Entry){setEdit(row.id);title(row.name);energy(String(row.kcal));meal(row.slot);input.current?.focus()}
 return <section className="nutrition">
 <div className="agenda"><h1>Питание</h1><button onClick={()=>{range(0);jump(today)}}>Сегодня</button></div>
 <div className="views">{['День','Неделя','Месяц','Год'].map((t,i)=><button key={i} aria-pressed={i===period} onClick={()=>range(i)}>{t}</button>)}</div>
 <section className="block foodOverview">
 <div className="weekJump"><button aria-label="Назад по периоду" disabled={step(-1)<'1900-01-01'} onClick={()=>jump(step(-1))}><ChevronLeft/></button><b>{caption}</b><button aria-label="Вперёд по периоду" disabled={step(1)>today} onClick={()=>jump(step(1))}><ChevronRight/></button></div>
 <div className="foodTotal"><strong>{num(sum)} <small>ккал</small></strong><span>{period?'В среднем '+num(avg)+' ккал за день с записями · '+days+' дн.':'Записей за день · '+current.length}</span></div>
 <div className={'foodChart chart'+period}>{buckets.map(({s,value,label},i)=><button key={i} title={label+' · '+value+' ккал'} aria-label={label+' · '+value+' ккал'} disabled={period>0&&s>today} onClick={()=>{if(!period){meal(i);input.current?.focus()}else{jump(s);range(period===3?2:0)}}}><small>{period<2&&value?num(value):''}</small><span><i style={{height:(value/max*100)+'%'}}/></span><small>{period===2&&i%5!==0?'':label}</small></button>)}</div>
 </section>
 <div className="foodSplit">
 <form className="block foodForm" onSubmit={submit}>
 <h2>{edit?'Изменить запись':'Добавить калории'}</h2>
 <label>Дата<input type="date" min="1900-01-01" max={today} value={day} onChange={e=>{const s=e.target.value;if(s&&s<=today&&s>='1900-01-01')setDay(s)}}/></label>
 <div className="mealSlots">{slots.map((x,i)=><button key={i} type="button" className={slot===i?'soft':''} aria-pressed={slot===i} onClick={()=>meal(i)}>{x}</button>)}</div>
 <label>Что съел<input ref={input} maxLength={100} value={name} onChange={e=>title(e.target.value)} placeholder="Название по желанию"/></label>
 <label>Калории за порцию<input inputMode="numeric" pattern="[0-9]+" required placeholder="ккал" maxLength={5} value={amount} onChange={e=>energy(e.target.value)}/></label>
 {error&&<p role="alert">{error}</p>}
 <button type="submit" className="primary" disabled={busy}><Plus size={18}/>{edit?'Сохранить':'Добавить'}</button>
 {edit&&<button type="button" onClick={reset}>Отмена</button>}
 </form>
 <section className="block foodLog"><h2>{fmt(day)} · {num(totals(rows,day,0).sum)} ккал</h2>
 {!current.length&&<p>За этот день записей пока нет.</p>}
 {current.map(r=><div className="foodLine" key={r.id}><button onClick={()=>modify(r)}><span>{r.name}<small>{slots[r.slot]} · {num(r.kcal)} ккал</small></span><PenLine size={17}/></button><button aria-label={'Удалить '+r.name} disabled={busy} onClick={async()=>{if(confirm('Удалить «'+r.name+'» за '+fmt(r.date)+'?')&&await sync('f:'+r.id,null)&&r.id===edit)reset()}}><Trash2 size={17}/></button></div>)}
 {rows.some(x=>x.name!==slots[x.slot])&&<><h3>Повторить блюдо</h3>{rows.filter((x,i,a)=>x.name!==slots[x.slot]&&a.findIndex(y=>y.name===x.name&&y.kcal===x.kcal)===i).slice(-5).reverse().map(x=><button key={x.id} className="recent" onClick={()=>{setEdit('');title(x.name);energy(String(x.kcal));meal(x.slot);input.current?.focus()}}>{x.name} · {x.kcal} ккал</button>)}</>}
 </section></div></section>
}
