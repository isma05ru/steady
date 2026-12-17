import {useState} from 'react'
import {money,currencies} from './ledger'
import {flows} from './money'
import {entries} from './food'
const shift=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10)
const title=s=>s.split('-').reverse().join('.')
const labels={plan:'План',food:'Питание',budget:'Долги',series:'Серия',shortcuts:'Быстрые действия',training:'Спорт',reminder:'Сроки'}
function load(){
 try{const p=JSON.parse(localStorage.getItem('steady.home')||'null');if(p?.order?.length===Object.keys(labels).length&&p.order.every(x=>labels[x])&&Array.isArray(p.off))return p}catch{}
 return {order:Object.keys(labels),off:['training']}
}
export function Home({h,plan,food,budget,series}){
 const [{order,off},set]=useState(load),[message,notify]=useState('')
 function update(order,off){
 set({order,off});try{localStorage.setItem('steady.home',JSON.stringify({order,off}))}catch{notify('Изменения только до закрытия')}
 }
 function move(i,n){const next=order.slice();next.splice(i+n,0,next.splice(i,1)[0]);update(next,off)}
 const due=h.rows.filter(r=>r.pay&&r.due&&r.due<=shift(h.today,3)&&r.amount>r.pay.reduce((n,x)=>n+x.amount,0))
 const sets=h.rows.filter(r=>r.kind==='sport'&&r.date===h.today)
 const cards={plan,food,budget,series,shortcuts:<div className="fast">{[['note','Заметка'],['expense','Расход'],['sport','Подход'],['timer','Таймер']].map(([k,t])=><button key={k} className="soft" onClick={()=>h.open(k)}>{t}</button>)}</div>,
 training:<button className="dailyFood" onClick={()=>h.go(7)}>Спорт сегодня · {sets.reduce((n,r)=>n+r.value*r.sets,0)} повторений</button>,
 reminder:due.length?<button className="soft" onClick={()=>h.go(5)}>Срок в ближайшие 3 дня или прошёл · {due.length}</button>:null}
 return <><div className="home21">{order.filter(k=>!off.includes(k)&&cards[k]).map(k=><div key={k} className={k}>{cards[k]}</div>)}</div>
 <details className="v2 arrange"><summary>Настроить главный экран</summary>{order.map((k,i)=><div className="line" key={k}><label className="inline"><input type="checkbox" checked={!off.includes(k)} onChange={()=>update(order,off.includes(k)?off.filter(x=>x!==k):[...off,k])}/>{labels[k]}</label><span><button aria-label={'Выше '+labels[k]} disabled={!i} onClick={()=>move(i,-1)}>↑</button><button aria-label={'Ниже '+labels[k]} disabled={i===order.length-1} onClick={()=>move(i,1)}>↓</button></span></div>)}{message}</details></>
}
export function Compare({h,list,done,previous=false}){
 const [month,choose]=useState(false),today=previous?shift(h.today,-((new Date(h.today).getUTCDay()+6)%7)-1):h.today
 const start=month?today.slice(0,7)+'-01':shift(today,-((new Date(today).getUTCDay()+6)%7))
 const prev=month?shift(start,-1).slice(0,7)+'-01':shift(start,-7)
 const end=shift(start,-1),until=shift(prev,(Date.parse(today)-Date.parse(start))/86400000)
 const before=until>end?end:until
 function stats(a,b){
 const within=r=>r.date>=a&&r.date<=b
 const xs=h.rows.filter(within),food=entries(h.data).filter(within)
 let marks=0,total=0
 for(let d=a;d<=b;d=shift(d,1)){const tasks=list(d);marks+=tasks.filter(t=>done(d,t)).length;total+=tasks.length}
 const data={'План':marks+' / '+total,'Повторения':xs.filter(x=>x.kind==='sport').reduce((n,x)=>n+x.sets*x.value,0),'Калории':food.length?food.reduce((n,x)=>n+x.kcal,0):'—','Заметки':xs.filter(x=>x.kind==='note').length}
 for(const [kind,name] of [['water','Вода, мл'],['weight','Вес, кг'],['sleep','Сон, ч']]){
 const metrics=xs.filter(x=>x.kind===kind)
 const days=[...new Map(metrics.slice().reverse().map(x=>[x.date,x.value])).values()]
 if(days.length)data[name]=Number((kind==='weight'?days.at(-1):kind==='sleep'?days.reduce((a,b)=>a+b)/days.length:metrics.reduce((a,x)=>a+x.value,0)).toFixed(2))
 }
 const cash=flows(h.rows.filter(r=>r.pay)).filter(within)
 for(const c of currencies){
 const moves=cash.filter(x=>x.currency===c)
 if(!moves.length)continue
 data['Счета · '+c]=h.masked?'••••':money(moves.reduce((a,r)=>a+r.amount,0n),c)
 for(const [k,t] of [['expense','Расходы'],['income','Доходы']]){
 data[t+' · '+c]=h.masked?'••••':money(xs.filter(r=>r.kind===k&&r.currency===c).reduce((a,r)=>a+BigInt(r.amount),0n),c)
 }
 }
 return data
 }
 const a=stats(start,today),b=stats(prev,before)
 return <section className="block v2"><div className="pair"><button className={month?'soft':'primary'} onClick={()=>choose(false)}>Неделя</button><button className={month?'primary':'soft'} onClick={()=>choose(true)}>Месяц</button></div><p>{title(start)} – {title(today)}<br/>Ранее · {title(prev)} – {title(before)}</p>
 <div className="compare"><b>Показатель</b><b>{previous?'Итог':'Сейчас'}</b><b>Ранее</b></div>
 {[...new Set([...Object.keys(a),...Object.keys(b)])].map(k=><div className="compare" key={k}><span>{k}</span><b>{a[k]??'—'}</b><span>{b[k]??'—'}</span></div>)}<small>Вес — последняя запись, сон — среднее за отмеченные дни. По счетам показано изменение с учётом долгов.</small></section>
}
export function Group({items,children}){
 const moves=items.filter(x=>x.from)
 if(moves.length<3)return <>{items.map(children)}</>
 return <>{items.filter(x=>!x.from).map(children)}<details><summary>Переносы · {moves.length}</summary>{moves.map(children)}</details></>
}
