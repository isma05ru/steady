import {useState,useRef} from 'react'
import {CalendarDays,ChevronLeft,ChevronRight,ChevronDown,Plus} from 'lucide-react'
export const limit="2045-12-31"
const months="Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ")
const pad=(n:number)=>String(n).padStart(2,'0')
export function monthGrid(cursor:string){
 const [y,m]=cursor.split('-').map(Number)
 return {offset:(new Date(y,m-1,1).getDay()+6)%7,days:Array.from({length:new Date(y,m,0).getDate()},(_,i)=>cursor+'-'+pad(i+1))}
}
export function Planner({selected,today,choose,mark,add,children}:any){
 const [open,set]=useState(false),[cursor,move]=useState(selected.slice(0,7))
 const touch=useRef<number[]>([])
 const [y,m]=cursor.split('-').map(Number),grid=monthGrid(cursor)
 function step(n:number){
  const d=new Date(y,m-1+n,1)
  if(d.getFullYear()>=1900&&d.getFullYear()<=2045)move(d.getFullYear()+'-'+pad(d.getMonth()+1))
 }
 function jump(s:string){choose(s);set(false)}
 return <div className="planner">
 <div className="calendarBar">
 <button aria-expanded={open} onClick={()=>{move(selected.slice(0,7));set(!open)}}><CalendarDays size={21}/>{months[+selected.slice(5,7)-1]} {selected.slice(0,4)}<ChevronDown size={16}/></button>
 <button onClick={()=>jump(today)}>Сегодня</button></div>
 {open?<div className="monthPanel" onTouchStart={e=>{touch.current=[e.touches[0].clientX,e.touches[0].clientY]}} onTouchEnd={e=>{const [x,y]=touch.current,t=e.changedTouches[0],dx=t.clientX-x;if(Math.abs(dx)>55&&Math.abs(dx)>2*Math.abs(t.clientY-y))step(dx<0?1:-1)}}>
 <div className="monthTools"><button aria-label="Предыдущий месяц" disabled={cursor==='1900-01'} onClick={()=>step(-1)}><ChevronLeft/></button>
 <select aria-label="Месяц" value={m} onChange={e=>move(y+'-'+pad(+e.target.value))}>{months.map((name,i)=><option key={i} value={i+1}>{name}</option>)}</select>
 <select aria-label="Год" value={y} onChange={e=>move(e.target.value+'-'+pad(m))}>{Array.from({length:146},(_,i)=><option key={i}>{1900+i}</option>)}</select>
 <button aria-label="Следующий месяц" disabled={cursor==='2045-12'} onClick={()=>step(1)}><ChevronRight/></button></div>
 <div className="monthGrid">{['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=><b key={x}>{x}</b>)}
 {grid.days.map((s,i)=><button key={s} aria-label={new Date(s+'T12:00:00').toLocaleDateString('ru',{dateStyle:'full'})} aria-current={s===today?'date':undefined} className={s===selected?'picked':''} style={i===0?{gridColumnStart:grid.offset+1}:undefined} onClick={()=>jump(s)}>{i+1}<i className={mark(s)}/></button>)}</div>
 <div className="legend"><i className="planned"/>В плане<i className="finished"/>Всё готово</div></div>:children}
 <div className="agenda"><b>{new Date(selected+'T12:00:00').toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long'})}</b><button onClick={add}><Plus size={19}/>Дело</button></div>
 </div>
}
