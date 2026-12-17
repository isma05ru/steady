import {useState,useRef,useEffect} from 'react'
import {Wallet,NotebookPen,Dumbbell,ChartNoAxesColumn,CalendarDays,Utensils,Plus,X,Eye,EyeOff,Pin,LockKeyhole,ArrowDownLeft,ArrowUpRight,Timer as Clock,Goal,Check,Trash2,PenLine} from 'lucide-react'
import {check,cents,money,left,summary,currencies} from './ledger'
import {Timer} from './modes'
import {Security} from './privacy'
window.checkExtra=check
const tags=['Личное','Работа','Идеи','Покупки']
const labels={in:'Мне должны',out:'Я должен',expense:'Расход',note:'Заметка',sport:'Упражнение',goal:'Цель',water:'Вода',weight:'Вес',sleep:'Сон',timer:'Таймер',pay:'Погашение',security:'Защита данных'}
const unit={water:'мл',weight:'кг',sleep:'ч'}
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const fmt=s=>s.split('-').reverse().join('.')
const shift=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)
const total=rows=>rows.reduce((s,r)=>s+r.value*(r.sets||1),0)
const number=v=>Number(v.toFixed(2)).toLocaleString('ru')
const numeric=s=>{if(!/^-?\d{1,10}([.,]\d{1,2})?$/.test(s))throw Error('Введите число с точностью до сотых.');return Number(s.replace(',','.'))}
const actions=[['task','Задача',Check],['note','Заметка',NotebookPen],['in','Мне должны',ArrowDownLeft],['out','Я должен',ArrowUpRight],['expense','Расход',Wallet],['sport','Упражнение',Dumbbell],['food','Калории',Utensils],['timer','Таймер',Clock],['goal','Цель',Goal],['security','Защита',LockKeyhole]]
export function Dock({go,tab,open}){
return <><nav className="dock">{[[0,'День',CalendarDays],[5,'Финансы',Wallet],[6,'Заметки',NotebookPen],[7,'Спорт',Dumbbell],[4,'Еда',Utensils],[1,'Итоги',ChartNoAxesColumn]].map(([i,title,I])=><button key={i} className={(i===tab||i===1&&[2,3,8].includes(tab))?'active':''} onClick={()=>go(i)}><I size={21}/>{title}</button>)}</nav><button className="fab" aria-label="Быстро добавить" onClick={()=>open('menu')}><Plus/></button></>
}
export function useHub({data,sync,today,go,task,busy}){
 const [last,focus]=useState(null)
 const [sheet,set]=useState(null),[masked,hide]=useState(()=>{try{return localStorage.getItem('steady.mask')==='1'}catch{return true}})
 const rows=Object.entries(data).filter(([id,r])=>id.startsWith('x:')&&r).map(([id,r])=>({...r,id})).reverse().sort((a,b)=>b.date.localeCompare(a.date))
 function open(kind,r=null){if(kind==='task')return task();if(kind==='food'){go(4);setTimeout(()=>document.querySelector('.foodForm')?.scrollIntoView(),100);return}
 set({kind,r,old:r?data[r.id]:undefined})}
 async function save(r,v,expected=r?data[r.id]:undefined){
 check(v)
 const key=r?.id||'x:'+uid()
 if(v)delete v.id
 return sync(key,v,undefined,false,expected)
 }
 function toggle(){hide(!masked);try{localStorage.setItem('steady.mask',masked?'0':'1')}catch{}}
 const ctx={last,focus,open,save,today,rows,masked,toggle,go,task,busy}
 return {...ctx,modal:sheet&&<Sheet key={sheet.kind} {...ctx} {...sheet} close={()=>set(null)}/>}
}
function Sheet({focus,kind:k,r,old,open,save,today,rows,go,busy,close}){
 const ref=useRef(null),[err,warn]=useState(''),[pending,wait]=useState(false)
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 const loan=['in','out','expense'].includes(k),pay=k==='pay',goal=k==='goal',sport=k==='sport'
 const date=<label>Дата<input type="date" name="date" min={pay?r.date:'1900-01-01'} max={today} defaultValue={pay?today:r?.date||today} required/></label>
 const field=(title,key,value='',props={})=><label>{title}<input name={key} required maxLength={100} defaultValue={value} {...props}/></label>
 const decimal={inputMode:'decimal',maxLength:15}
 async function submit(e){
 e.preventDefault();if(pending)return
 const f=Object.fromEntries(new FormData(e.currentTarget))
 wait(true);warn('')
 try{
 if((loan||sport||goal||k==='note')&&!f.name.trim())throw Error('Заполните текст.')
 let v={date:f.date,kind:k,name:(f.name||labels[k]).trim().replace(sport?/\s+/g:/$^/g,' ')}
 if(loan||pay){
 const p={amount:cents(f.amount),date:f.date,memo:f.memo.trim()}
 v=pay?{...old,pay:[...old.pay,p]}:{...v,...p,due:f.due||'',currency:f.currency||r?.currency,pay:r?.pay||[]}
 if(v.pay.some(p=>p.date<v.date))throw Error('Дата долга позже платежа.')
 }else if(k==='note')Object.assign(v,{pin:!!f.pin,tag:f.tag})
 else if(goal)Object.assign(v,{start:numeric(f.start),value:numeric(f.value),target:numeric(f.target),unit:f.unit.trim(),due:f.due})
 else if(sport)Object.assign(v,{sets:Number(f.sets),value:Number(f.value)})
 else v.value=numeric(f.value)
 if(await save(r,v,old)){focus(v);close();go({note:6,sport:7,goal:8,weight:8,water:8,sleep:8}[k]??5)}
 else warn('Не удалось сохранить. Обновите данные и проверьте остаток.')
 }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <dialog ref={ref} className="v2 sheet" onCancel={close}><div className="line"><h2>{labels[k]||'Быстро добавить'}</h2><button aria-label="Закрыть" onClick={close}><X/></button></div>
 {k==='menu'?<div className="tiles">{actions.map(([key,title,I])=><button key={key} onClick={()=>{close();open(key)}}><I size={20}/>{title}</button>)}{Object.keys(unit).map(key=><button key={key} onClick={()=>open(key)}>{labels[key]}</button>)}</div>:k==='timer'?<Timer id="free" dateKey={today}/>:k==='security'?<Security/>:<form onSubmit={submit}>
 {loan&&field(k==='expense'?'На что':'Имя', 'name',r?.name)}
 {pay&&<p>{r.name} · осталось {money(left(r),r.currency)}</p>}
 {(loan||pay)&&<>{field(pay?'Сумма возврата':'Сумма','amount',pay?'':r?(r.amount/100).toFixed(2):'',decimal)}
 {loan&&<label>Валюта<select name="currency" defaultValue={r?.currency||'RUB'} disabled={!!r?.pay.length}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>}
 {date}{loan&&k!=='expense'&&<label>Срок возврата · по желанию<input type="date" name="due" defaultValue={r?.due}/></label>}
 {field('Комментарий','memo',pay?'':r?.memo,{required:false,maxLength:250})}</>}
 {k==='note'&&<><textarea aria-label="Текст заметки" name="name" rows={6} maxLength={5000} required placeholder="Записать мысль…" defaultValue={r?.name}/><select aria-label="Категория" name="tag" defaultValue={r?.tag}>{tags.map(t=><option key={t}>{t}</option>)}</select><label className="inline"><input name="pin" type="checkbox" defaultChecked={r?.pin}/>Закрепить</label><input type="hidden" name="date" value={today}/></>}
 {sport&&<>{field('Упражнение','name',r?.name,{list:'ex',placeholder:'Например, отжимания'})}<datalist id="ex">{[...new Set([...rows.filter(x=>x.kind==='sport').map(x=>x.name),'Отжимания','Приседания','Подтягивания'])].map(s=><option key={s}>{s}</option>)}</datalist><div className="pair">{field('Подходов','sets',r?.sets||1,{inputMode:'numeric'})}{field('Раз в каждом','value',r?.value,{inputMode:'numeric'})}</div>{date}</>}
 {goal&&<>{field('Название','name',r?.name)}{field('Единица измерения','unit',r?.unit,{placeholder:'кг, книги, ₽'})}<div className="pair">{field('Старт','start',r?.start??0,decimal)}{field('Цель','target',r?.target,decimal)}</div>{field('Сейчас','value',r?.value??0,decimal)}<label>Срок<input type="date" name="due" defaultValue={r?.due}/></label><input type="hidden" name="date" value={today}/></>}
 {unit[k]&&<>{field(labels[k]+' · '+unit[k],'value',r?.value,decimal)}{date}</>}
 {err&&<p role="alert">{err}</p>}<button disabled={pending||busy} className="primary">{pay?'Записать возврат':'Сохранить'}</button>
 </form>}</dialog>
}
function Tools({r,h}){
 return <div className="tools"><button aria-label="Изменить" onClick={()=>h.open(r.kind,r)}><PenLine size={17}/></button><button aria-label="Удалить" disabled={h.busy} onClick={()=>{if(confirm('Удалить «'+r.name.slice(0,60)+'»'+(r.pay?.length?' вместе с платежами':'')+'?'))h.save(r,null)}}><Trash2 size={17}/></button></div>
}
export function Balance({h,mini=false}){
 const {rows,masked,toggle}=h
 const debts=rows.filter(r=>['in','out'].includes(r.kind)&&(!mini||left(r)>0))
  const codes=[...new Set(debts.map(r=>r.currency))]
 if(mini&&!codes.length)return null
 return <div className="v2">{(codes.length?codes:['RUB']).map((c,i)=>{
 const {incoming,outgoing,net}=summary(debts,c)
 const show=v=>masked?'••••':money(v,c)
 return <section className="wallet" key={c}><div className="line"><button onClick={()=>h.go(5)}>Баланс долгов · {c}</button>{!i&&<button aria-label={masked?'Показать суммы':'Скрыть суммы'} onClick={toggle}>{masked?<EyeOff/>:<Eye/>}</button>}</div><b>{show(net)}</b><div className="pair"><span>Мне должны<strong>{show(incoming)}</strong></span><span>Я должен<strong>{show(outgoing)}</strong></span></div></section>
 })}</div>
}
function Finance({h}){
 const {rows,today,masked,open}=h,[filter,pick]=useState('all'),[q,search]=useState(''),[month,select]=useState(today.slice(0,7))
 useEffect(()=>{const v=h.last;if(!v?.pay)return;pick(v.kind==='expense'?'expense':left(v)?'all':'closed');select(v.date.slice(0,7));search('')},[h.last])
 const show=(a,c)=>masked?'••••':money(a,c)
 const debts=rows.filter(r=>['in','out'].includes(r.kind)),late=r=>r.due&&r.due<today&&left(r)>0
 const costs=rows.filter(r=>r.kind==='expense'&&r.date.startsWith(month))
 const list=(filter==='expense'?costs:debts.filter(r=>filter==='closed'?!left(r):left(r)>0&&(filter==='all'||filter===r.kind||filter==='late'&&late(r)))).filter(r=>r.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>Number(!!late(b))-Number(!!late(a)))
 return <><h1>Финансы</h1><Balance h={h}/><div className="pair">{['in','out'].map(k=><button className="soft" key={k} onClick={()=>open(k)}>＋ {labels[k]}</button>)}</div>
 <div className="chips">{Object.entries({all:'Открытые',in:'Мне должны',out:'Я должен',late:'Просрочено · '+debts.filter(late).length,closed:'Закрытые',expense:'Расходы'}).map(([v,t])=><button key={v} className={filter===v?'primary':'soft'} onClick={()=>{pick(v);search('')}}>{t}</button>)}</div>
 {filter==='expense'&&<section className="block"><div className="line"><input type="month" aria-label="Месяц" value={month} onChange={e=>e.target.value&&select(e.target.value)}/><button onClick={()=>open('expense')}>＋ Расход</button></div>{[...new Set(costs.map(x=>x.currency))].map(c=><h3 key={c}>За месяц · {show(costs.filter(x=>x.currency===c).reduce((a,r)=>a+BigInt(r.amount),0n),c)}</h3>)}</section>}
 <input type="search" placeholder="Поиск по названию или имени" value={q} onChange={e=>search(e.target.value)}/>
 {!list.length&&<p>Здесь пока нет записей.</p>}
 {list.map(r=><section className="block" key={r.id}><div className="line"><small>{labels[r.kind]} · {fmt(r.date)}</small><Tools h={h} r={r}/></div><h2>{r.name}</h2><strong>{show(left(r),r.currency)}</strong><p>{r.memo}</p>
 {r.kind!=='expense'&&<><p className={late(r)?'late':''}>{!left(r)?'Погашено':r.due?(late(r)?'Просрочено · ':'Вернуть до ')+fmt(r.due):'Без срока'}</p>
 <progress max={r.amount} value={r.amount-left(r)}/><details><summary>Платежи · {r.pay.length}</summary><p>Исходная сумма {show(r.amount,r.currency)}</p>{r.pay.map((p,i)=><div className="line" key={i}><span>{fmt(p.date)} · {show(p.amount,r.currency)} {p.memo}</span><button disabled={h.busy} onClick={()=>{if(confirm('Отменить этот платёж и восстановить остаток?'))h.save(r,{...r,pay:r.pay.filter((_,j)=>i!==j)})}}>Отменить</button></div>)}</details>
 {left(r)>0&&<button className="primary" onClick={()=>open('pay',r)}>{r.kind==='in'?'Мне вернули':'Я вернул'}</button>}</>}</section>)}</>
}
function Notes({h}){
 const [q,query]=useState(''),[tag,pick]=useState('Все')
 useEffect(()=>{if(h.last?.kind==='note'){query('');pick('Все')}},[h.last])
 const list=h.rows.filter(r=>r.kind==='note'&&(tag==='Все'||r.tag===tag)&&r.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>+b.pin-+a.pin)
 return <><div className="line"><h1>Заметки</h1><button className="primary" onClick={()=>h.open('note')}>＋ Записать</button></div><input type="search" placeholder="Поиск по заметкам" value={q} onChange={e=>query(e.target.value)}/><div className="chips">{['Все',...tags].map(t=><button className={t===tag?'primary':'soft'} key={t} onClick={()=>pick(t)}>{t}</button>)}</div>{!list.length&&<p>Нет заметок для показа.</p>}
 {list.map(r=><section className="block" key={r.id}><div className="line"><small>{r.tag} · {fmt(r.date)}</small><Tools r={r} h={h}/></div><div style={{whiteSpace:'pre-wrap'}}>{r.name}</div><div className="line"><button onClick={()=>h.save(r,{...r,pin:!r.pin})}><Pin size={16}/>{r.pin?'Открепить':'Закрепить'}</button><button onClick={()=>h.task(r.name.slice(0,100))}>В задачу ↗</button></div></section>)}</>
}
function Sport({h}){
 const rows=h.rows.filter(r=>r.kind==='sport'),[selected,pick]=useState(''),[days,range]=useState(7)
 useEffect(()=>{if(h.last?.kind==='sport')pick(h.last.name)},[h.last])
 const names=[...new Map(rows.map(x=>[x.name.toLowerCase(),x.name])).values()]
 const name=names.includes(selected)?selected:names[0],items=rows.filter(x=>x.name.toLowerCase()===name?.toLowerCase())
 const bars=Array.from({length:days},(_,i)=>{const date=shift(h.today,i-days+1);return {date,n:total(items.filter(r=>r.date===date))}})
 const monday=shift(h.today,-((new Date(h.today).getUTCDay()+6)%7))
 const max=Math.max(1,...bars.map(x=>x.n)),today=items.filter(x=>x.date===h.today)
 return <><div className="line"><h1>Спорт</h1><button className="primary" onClick={()=>h.open('sport')}>＋ Упражнение</button></div>
 {!items.length?<p>Запишите первое упражнение. Например, 3 подхода по 12 отжиманий дадут 36 повторений. Для подходов разной длины добавьте отдельные записи.</p>:<>
 <select aria-label="Упражнение" value={name} onChange={e=>pick(e.target.value)}>{names.map(n=><option key={n}>{n}</option>)}</select>
 <section className="block"><small>Сегодня · подходов {today.reduce((a,x)=>a+x.sets,0)}</small><h2>{total(today)} повторений</h2><p>За неделю · {total(items.filter(x=>x.date>=monday))}　За месяц · {total(items.filter(x=>x.date.startsWith(h.today.slice(0,7))))}</p><div className="pair">{[7,30].map(n=><button key={n} className={days===n?'primary':'soft'} onClick={()=>range(n)}>{n} дней</button>)}</div>
 <div className="trend">{bars.map(x=><div key={x.date} title={fmt(x.date)+' · '+x.n}>{days===7&&x.n||''}<i style={{height:Math.max(2,80*x.n/max)}}/>{days===7?x.date.slice(8):''}</div>)}</div>
 <p>{fmt(bars[0].date)} — {fmt(h.today)}</p><b>Всего за период · {bars.reduce((a,r)=>a+r.n,0)}</b><p>Лучший день за период · {Math.max(...bars.map(x=>x.n))}<br/>Рекорд за подход · {Math.max(...items.map(r=>r.value))}</p>
 <button className="soft" disabled={h.busy} onClick={()=>h.save(null,{...items[0],date:h.today,sets:1})}>＋ Подход · {items[0].value} раз</button></section>
 <h2>История</h2>{items.map(r=><div className="line" key={r.id}><span>{fmt(r.date)}<br/>{r.sets} × {r.value} = {r.value*r.sets}</span><Tools h={h} r={r}/></div>)}</>}</>
}
function Wellness({h}){
 const [key,pick]=useState('water')
 useEffect(()=>{if(unit[h.last?.kind])pick(h.last.kind)},[h.last])
 const items=h.rows.filter(r=>r.kind===key),values=[...new Set(items.map(x=>x.date))].map(d=>({d,n:key==='water'?total(items.filter(x=>x.date===d)):items.find(x=>x.date===d).value}))
 return <><div className="line"><h1>Мои цели</h1><button className="primary" onClick={()=>h.open('goal')}>＋ Цель</button></div>
 {h.rows.filter(r=>r.kind==='goal').map(r=>{const pct=Math.min(100,Math.max(0,100*(r.value-r.start)/(r.target-r.start)));return <section className="block" key={r.id}><div className="line"><h2>{r.name}</h2><Tools h={h} r={r}/></div><p>{r.value} из {r.target} {r.unit} · {Math.floor(pct)}%</p><progress value={pct} max={100}/><small>{pct===100?'Цель достигнута':r.due?'До '+fmt(r.due):'Без срока'}</small></section>})}
 <h2>Самочувствие</h2><div className="chips">{Object.keys(unit).map(k=><button key={k} className={key===k?'primary':'soft'} onClick={()=>pick(k)}>{labels[k]}</button>)}</div>
 <section className="block"><h2>Сегодня · {values[0]?.d===h.today?number(values[0].n)+' '+unit[key]:'—'}</h2><p>{key==='water'?'Порции за день суммируются.':'За день учитывается последняя запись.'}</p><button className="primary" onClick={()=>h.open(key)}>Добавить</button>
 {values.slice(0,14).map(({d,n})=><div key={d}><small>{fmt(d)} · {number(n)} {unit[key]}</small><progress max={Math.max(...values.map(x=>x.n))} value={n}/></div>)}</section>
 <details><summary>Все записи · {items.length}</summary>{items.map(r=><div className="line" key={r.id}>{fmt(r.date)} · {r.value} {unit[key]}<Tools h={h} r={r}/></div>)}</details></>
}
export function Hub({h,tab}){
 const Page={5:Finance,6:Notes,7:Sport,8:Wellness}[tab]
 return <div className="v2"><Page h={h}/></div>
}
export function Best({data}){
 const months=new Map()
 for(const k in data)if(k.startsWith('d:')&&data[k]===true)months.set(k.slice(2,9),(months.get(k.slice(2,9))||0)+1)
 const top=[...months].sort((a,b)=>b[1]-a[1])[0]
 return top?<p>Лучший месяц по отметкам · {top[0].split('-').reverse().join('.')} · {top[1]}</p>:null
}
