import {useState} from 'react'
import {money,left,currencies,summary} from './ledger'
const pretty=d=>d.split('-').reverse().join('.')
const key=s=>s.trim().replace(/\s+/g,' ').toLowerCase()
export const accounts=r=>r.account||'Основной'
export const flows=rows=>rows.flatMap(r=>{
 const sign=['in','expense'].includes(r.kind)?-1n:1n
 const line=(x,a)=>({name:r.name,date:x.date,currency:r.currency,amount:a*BigInt(x.amount),account:accounts(r)})
 return [line(r,sign),...r.pay.map(p=>line(p,-sign))]
})
function reminder(r){
 const day=r.due.replaceAll('-','')
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Steady//RU','BEGIN:VEVENT','UID:'+r.id.slice(2)+'@steady','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','DTSTART:'+day+'T100000','SUMMARY:Steady · срок возврата','BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Завтра срок возврата','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='Steady-'+day+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export function Accounts({rows,show,h}){
 const all=flows(rows),names=[...new Set(all.map(x=>x.account))]
 return <><button className="primary" onClick={()=>h.open('income')}>＋ Доход</button> <button className="soft" onClick={()=>h.open('expense')}>＋ Расход</button><p>Движение с нуля по введённым операциям. Для начального остатка внесите доход. Выдача и возврат долга учитываются на счёте этой карточки.</p>
 {names.map(n=><section className="block" key={n}><h2>{n}</h2>{currencies.map(c=>{
 const xs=all.filter(x=>x.account===n&&x.currency===c)
 if(!xs.length)return null
 return <details key={c}><summary>{c} · {show(xs.reduce((a,x)=>a+x.amount,0n),c)}</summary>{xs.sort((a,b)=>b.date.localeCompare(a.date)).map((x,i)=><p key={i}>{pretty(x.date)} · {x.name} · {show(x.amount,c)}</p>)}</details>
 })}</section>)}</>
}
export function People({debts,show,q,h}){
 const names=[...new Set(debts.map(r=>key(r.name)))]
 return <>{names.map(n=>{
 const list=debts.filter(r=>key(r.name)===n)
 if(!list.some(r=>matches(r,q)))return null
 return <details className="block person" key={n}><summary>{list[0].name} · {list.length}</summary>
 {currencies.map(c=>{
 const xs=list.filter(x=>x.currency===c)
 if(!xs.length)return null
 const b=summary(xs,c)
 return <div key={c}><h3>Разница · {show(b.net,c)}</h3><p>Мне должны · {show(b.incoming,c)}<br/>Я должен · {show(b.outgoing,c)}</p>
 {xs.map(r=><section key={r.id}><b>{pretty(r.date)} · {r.kind==='in'?'Выдал':'Получил'} {show(r.amount,c)}</b><p>{r.memo}</p>{r.pay.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(p=><p key={p.uid}>{pretty(p.date)} · Возврат {show(p.amount,c)} {p.memo}</p>)}<p>Остаток · {show(left(r),c)}</p></section>)}</div>
 })}
 {!h.masked&&<button className="soft" onClick={e=>{const el=e.currentTarget.closest('details');el.classList.add('printing');window.addEventListener('afterprint',()=>el.classList.remove('printing'),{once:true});window.print()}}>Выписка · Печать / PDF</button>}
 </details>})}</>
}
export function Calendar({debts,show,today}){
 const [currency,pick]=useState(debts[0]?.currency||'RUB')
 const changes=debts.filter(r=>r.currency===currency).flatMap(r=>[r,...r.pay]).map(r=>r.date)
 const dates=[...new Set(changes)].sort().slice(-12)
 const points=dates.map(d=>summary(debts.filter(r=>r.date<=d).map(r=>({...r,pay:r.pay.filter(p=>p.date<=d)})),currency).net)
 const max=Math.max(1,...points.map(n=>Math.abs(Number(n))))
 return <><h2>Сроки возврата</h2><p>Нажмите на дату, чтобы добавить событие в календарь с напоминанием за сутки. Уведомления зависят от календаря.</p>
 {debts.filter(r=>r.due&&left(r)).sort((a,b)=>a.due.localeCompare(b.due)).map(r=><button key={r.id} className={r.due<today?'late':'soft'} onClick={()=>reminder(r)}>{pretty(r.due)} · {r.name} · {show(left(r),r.currency)} ↗</button>)}
 <h2>Изменения баланса</h2><select aria-label="Валюта графика" value={currency} onChange={e=>pick(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select>
 {dates.map((d,i)=><div key={d}><small>{pretty(d)} · {show(points[i],currency)}</small><div className="zero"><i style={{width:50*Math.abs(Number(points[i]))/max+'%',background:points[i]<0?'#b1634b':'var(--btn)',marginLeft:points[i]<0?(50-50*Math.abs(Number(points[i]))/max)+'%':'50%'}}/></div></div>)}</>
}
export function matches(r,q){
 const s=q.toLowerCase().trim()
 if(!s)return true
 if([r.name,r.memo,r.account,r.currency,...r.pay.map(p=>p.memo)].some(x=>x?.toLowerCase().includes(s)))return true
 return /^[\d .,]+$/.test(s)&&[r.amount,left(r),...r.pay.map(p=>p.amount)].some(x=>Number(s.replace(/ /g,'').replace(',','.'))===x/100)
}
export async function picture(file){
 if(!file?.size)return
 if(file.size>25000000)throw Error('Фото больше 25 МБ.')
 const src=URL.createObjectURL(file)
 try{
 const img=new Image();img.src=src;await img.decode()
 const scale=Math.min(1,1400/Math.max(img.width,img.height)),cv=document.createElement('canvas')
 cv.width=img.width*scale;cv.height=img.height*scale
 cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height)
 return cv.toDataURL('image/jpeg',.76)
 }finally{URL.revokeObjectURL(src)}
}
