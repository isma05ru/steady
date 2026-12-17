import {scheduled} from './schedule'
import {People,Accounts,Calendar,matches,picture} from './money'
import {useState,useRef,useEffect} from 'react'
import {Wallet,NotebookPen,Dumbbell,ChartNoAxesColumn,CalendarDays,Utensils,Plus,X,Eye,EyeOff,Pin,LockKeyhole,ArrowDownLeft,ArrowUpRight,Timer as Clock,Goal,Check,Trash2,PenLine} from 'lucide-react'
import {check,cents,money,left,summary,currencies} from './ledger'
import {Timer} from './modes'
import {Security} from './privacy'
window.checkExtra=check
const tags=['Личное','Работа','Идеи','Покупки']
const labels={in:'Мне должны',out:'Я должен',expense:'Расход',income:'Доход',target:'План упражнения',note:'Заметка',sport:'Упражнение',goal:'Цель',water:'Вода',weight:'Вес',sleep:'Сон',timer:'Таймер',pay:'Погашение',security:'Защита данных'}
const unit={water:'мл',weight:'кг',sleep:'ч'}
const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const fmt=s=>s.split('-').reverse().join('.')
const shift=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)
const total=rows=>rows.reduce((s,r)=>s+r.value*(r.sets||1),0)
const number=v=>Number(v.toFixed(2)).toLocaleString('ru')
const numeric=s=>{if(!/^-?\d{1,10}([.,]\d{1,2})?$/.test(s))throw Error('Введите число с точностью до сотых.');return Number(s.replace(',','.'))}
const actions=[['task','Задача',Check],['note','Заметка',NotebookPen],['in','Мне должны',ArrowDownLeft],['out','Я должен',ArrowUpRight],['expense','Расход',Wallet],['income','Доход',Wallet],['sport','Упражнение',Dumbbell],['food','Калории',Utensils],['timer','Таймер',Clock],['goal','Цель',Goal],['security','Защита',LockKeyhole]]
export function Dock({go,tab,open}){
return <><nav className="dock">{[[0,'День',CalendarDays],[5,'Финансы',Wallet],[6,'Заметки',NotebookPen],[7,'Спорт',Dumbbell],[4,'Еда',Utensils],[1,'Итоги',ChartNoAxesColumn]].map(([i,title,I])=><button key={i} className={(i===tab||i===1&&[2,3,8].includes(tab))?'active':''} onClick={()=>go(i)}><I size={21}/>{title}</button>)}</nav><button className="fab" aria-label="Быстро добавить" onClick={()=>open('menu')}><Plus/></button></>
}
export function useHub({data,sync,today,go,task,busy}){
 const [last,focus]=useState(null)
 const [sheet,set]=useState(null),[masked,hide]=useState(()=>{try{return localStorage.getItem('steady.mask')==='1'}catch{return true}})
 const allRows=Object.entries(data).filter(([id,r])=>id.startsWith('x:')&&r).map(([id,r])=>({...r,id})).reverse().sort((a,b)=>b.date.localeCompare(a.date))
 const rows=allRows.filter(r=>!r.trash&&(!r.pay||r.date<=today)).map(r=>r.pay?.some(p=>p.date>today)?{...r,futurePay:true,pay:r.pay.filter(p=>p.date<=today)}:r)
 const habits=Object.entries(data).filter(([id,h])=>id.startsWith('h:')&&!h.once&&!h.end).map(([id,h])=>h)
 function open(kind,r=null){if(masked&&['in','out','expense','income','pay'].includes(kind)){
 if(!confirm('Показать суммы для этой операции?'))return
 toggle()
 }
 if(kind==='task')return task();if(kind==='food'){go(4);setTimeout(()=>document.querySelector('.foodForm')?.scrollIntoView(),100);return}
 set({kind,r,old:r?data[r.id]:undefined})}
 async function save(r,v,expected=r?data[r.id]:undefined){
 if(r?.futurePay){alert('В записи есть будущие платежи. Изменения заблокированы до сверки дат.');return false}
 if(r&&v===null&&r.pay)v={...r,trash:true}
 if(v?.pay||v?.kind==='goal'){
 const action=v.trash?'В корзину':r?.trash?'Восстановление':!r?'Создание':v.pay?.length>r.pay?.length?'Возврат':v.pay?.length<r.pay?.length?'Отмена платежа':'Изменение'
 const detail=x=>x?.pay?x.name+' · '+money(x.amount,x.currency)+' · остаток '+money(left(x),x.currency)+' · '+x.date+' '+(x.due||'')+' '+(x.account||'Основной')+' '+x.memo:x?x.value+' '+x.unit:''
 v.history=[...(r?.history||[]),new Date().toLocaleString('ru')+' · '+action+' · '+(r?detail(r)+' → ':'')+detail(v)+(v.event?' · '+v.event:'')]
 delete v.event
 }
 check(v)
 const key=r?.id||'x:'+uid()
 if(v)delete v.id
 const extra=[]
 if(v&&!v.trash&&['sport','target'].includes(v.kind)){
 const same=x=>x.name.toLowerCase()===v.name.toLowerCase()
 const target=v.kind==='target'?v:rows.find(x=>x.kind==='target'&&same(x))
 const count=total(rows.filter(x=>x.id!==key&&x.kind==='sport'&&x.date===today&&same(x)))+(v.kind==='sport'&&v.date===today?v.value*v.sets:0)
 const habit=habits.find(x=>x.id===target?.link)
 if(target&&count>=target.value&&habit&&scheduled(habit,today)&&!data['d:'+today+':'+habit.id])extra.push(['d:'+today+':'+habit.id,true])
 }
 return sync(key,v,undefined,false,expected,extra)
 }
 function toggle(){hide(!masked);try{localStorage.setItem('steady.mask',masked?'0':'1')}catch{}}
 async function renameSport(name){
 const next=prompt('Новое название. Введите существующее для объединения.',name)?.trim().replace(/\s+/g,' ')
 if(!next||next===name||next.length>100)return
 const group=rows.filter(x=>['target','sport'].includes(x.kind)&&x.name.toLowerCase()===name.toLowerCase())
 if(rows.some(x=>x.kind==='target'&&x.name.toLowerCase()===next.toLowerCase()&&!group.includes(x))&&group.some(x=>x.kind==='target'))return alert('Сначала удалите одну из двух дневных целей.')
 if(!confirm('Перенести записей в «'+next+'» — '+group.length+'?'))return
 const updates=group.map(x=>[x.id,{...data[x.id],name:next}])
 if(await sync(group[0].id,updates[0][1],undefined,false,data[group[0].id],updates.slice(1)))focus({kind:'sport',name:next})
 }
 const ctx={habits,renameSport,data,allRows,last,focus,open,save,today,rows,masked,toggle,go,task,busy}
 return {...ctx,modal:sheet&&<Sheet key={sheet.kind} {...ctx} {...sheet} close={()=>set(null)}/>}
}
function Sheet({habits,focus,kind:k,r,old,open,save,today,rows,go,busy,close}){
 const ref=useRef(null),[err,warn]=useState(''),[pending,wait]=useState(false)
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close()},[])
 function insert(prefix,suffix=''){
 const el=ref.current.querySelector('textarea')
 el.setRangeText(prefix+el.value.slice(el.selectionStart,el.selectionEnd)+suffix,el.selectionStart,el.selectionEnd,'end')
 el.focus()
 }
 function dismiss(){
 if(k==='note'){
 const el=ref.current.querySelector('textarea')
 if(el&&el.value.trim()&&el.value!==r?.name&&!confirm('Закрыть без сохранения изменений?'))return
 }
 if(!pending)close()
 }
 const flow=['income','expense'].includes(k),loan=['in','out','expense','income'].includes(k),pay=k==='pay',goal=k==='goal',sport=k==='sport'
 const date=<label>Дата<input type="date" name="date" min={pay?r.date:'1900-01-01'} max={today} defaultValue={pay?today:r?.date||today} required/></label>
 const field=(title,key,value='',props={})=><label>{title}<input name={key} required maxLength={100} defaultValue={value} {...props}/></label>
 const decimal={inputMode:'decimal',maxLength:28}
 async function submit(e){
 e.preventDefault();if(pending)return
 const f=Object.fromEntries(new FormData(e.currentTarget))
 wait(true);warn('')
 try{
 if((loan||sport||goal||k==='note')&&!f.name.trim())throw Error('Заполните текст.')
 let v={date:f.date,kind:k,name:sport?f.name.trim().replace(/\s+/g,' '):(f.name||labels[k]).trim()}
 if(loan||pay){
 const p={uid:uid(),amount:cents(f.amount),date:f.date,memo:f.memo.trim()}
 if(p.date>today)throw Error('Дата операции ещё не наступила.')
 if(loan&&!r&&rows.some(x=>x.kind===k&&x.date===p.date&&x.currency===f.currency&&x.amount===p.amount&&x.name.toLowerCase()===v.name.toLowerCase())&&!confirm('Уже есть похожая запись за этот день. Добавить ещё одну?'))return
 if(pay){
 const remaining=left(old)-p.amount
 if(remaining<0)throw Error('Платёж превышает остаток долга.')
 const duplicate=old.pay.some(x=>x.date===p.date&&x.amount===p.amount)
 if(!confirm((duplicate?'Такой платёж уже есть. Подтвердите повтор.\n':'')+old.name+' · '+fmt(p.date)+'\n'+money(left(old),old.currency)+' − '+money(p.amount,old.currency)+' = '+money(remaining,old.currency)))return
 }
 v=pay?{...old,pay:[...old.pay,p],event:fmt(p.date)+' '+money(p.amount,old.currency)+' '+p.memo}:{...v,...p,account:f.account.trim()||'Основной',cancelled:r?.cancelled||[],photo:f.clear?undefined:await picture(f.photo)||r?.photo,due:f.due||'',currency:f.currency||r?.currency,pay:r?.pay||[]}
 if(v.pay.some(p=>p.date<v.date))throw Error('Дата долга позже платежа.')
 }else if(k==='note')Object.assign(v,{pin:!!f.pin,tag:f.tag,photo:f.clear?undefined:await picture(f.photo)||r?.photo})
 else if(goal)Object.assign(v,{start:numeric(f.start),value:numeric(f.value),target:numeric(f.target),unit:f.unit.trim(),due:f.due})
 else if(k==='target')Object.assign(v,{name:r.name,value:Number(f.value),link:f.link})
 else if(sport)Object.assign(v,{sets:Number(f.sets),value:Number(f.value)})
 else v.value=numeric(f.value)
 if(await save(r,v,old)){focus(v);close();go({note:6,sport:7,target:7,goal:8,weight:8,water:8,sleep:8}[k]??5)}
 else warn('Не удалось сохранить. Обновите данные и проверьте остаток.')
 }catch(e){warn(e.message)}finally{wait(false)}
 }
 return <dialog ref={ref} className="v2 sheet" onCancel={e=>{e.preventDefault();dismiss()}}><div className="line"><h2>{labels[k]||'Быстро добавить'}</h2><button aria-label="Закрыть" onClick={dismiss}><X/></button></div>
 {k==='menu'?<div className="tiles">{actions.map(([key,title,I])=><button key={key} onClick={()=>{close();open(key)}}><I size={20}/>{title}</button>)}{Object.keys(unit).map(key=><button key={key} onClick={()=>open(key)}>{labels[key]}</button>)}</div>:k==='timer'?<Timer id="free" dateKey={today}/>:k==='security'?<Security/>:<form onSubmit={submit}>
 {loan&&field(flow?'Назначение':'Имя', 'name',r?.name)}
 {pay&&<p>{r.name} · осталось {money(left(r),r.currency)}</p>}
 {(loan||pay)&&<>{field(pay?'Сумма возврата':'Сумма','amount',pay?'':r?(r.amount/100).toFixed(2):'',decimal)}
 {loan&&<label>Валюта<select name="currency" defaultValue={r?.currency||'RUB'} disabled={!!r?.pay.length}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>}
 {date}{loan&&!flow&&<label>Срок возврата · по желанию<input type="date" name="due" defaultValue={r?.due}/></label>}
 {loan&&<>{field('Счёт','account',r?.account||'Основной',{list:'accounts'})}<datalist id="accounts">{[...new Set(rows.map(x=>x.account).filter(Boolean))].map(x=><option key={x}>{x}</option>)}</datalist><label>Фото чека или расписки<input type="file" accept="image/*" name="photo"/></label>{r?.photo&&<label className="inline"><input name="clear" type="checkbox"/>Убрать фото</label>}</>}
 {field('Комментарий','memo',pay?'':r?.memo,{required:false,maxLength:250})}</>}
 {k==='note'&&<><div className="pair"><button type="button" className="soft" onClick={()=>insert('**','**')}>Жирный</button><button type="button" className="soft" onClick={()=>insert('• ')}>Пункт списка</button></div><textarea aria-label="Текст заметки" name="name" rows={6} maxLength={5000} required placeholder="Записать мысль…" defaultValue={r?.name}/><label>Вложить фото<input type="file" accept="image/*" name="photo"/></label>{r?.photo&&<label className="inline"><input name="clear" type="checkbox"/>Убрать фото</label>}<select aria-label="Категория" name="tag" defaultValue={r?.tag}>{tags.map(t=><option key={t}>{t}</option>)}</select><label className="inline"><input name="pin" type="checkbox" defaultChecked={r?.pin}/>Закрепить</label><input type="hidden" name="date" value={today}/></>}
 {k==='target'&&<><h3>{r.name}</h3>{field('Повторений за день','value',r?.value,{inputMode:'numeric'})}<input type="hidden" name="date" value={today}/><label>Отмечать при достижении<select name="link" defaultValue={r.link||''}><option value="">Не связывать с привычкой</option>{habits.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label><small>В дни по расписанию. Уже поставленные отметки при исправлении повторений сохраняются.</small></>}
 {sport&&<>{field('Упражнение','name',r?.name,{list:'ex',placeholder:'Например, отжимания'})}<datalist id="ex">{[...new Set([...rows.filter(x=>x.kind==='sport').map(x=>x.name),'Отжимания','Приседания','Подтягивания'])].map(s=><option key={s}>{s}</option>)}</datalist><div className="pair">{field('Подходов','sets',r?.sets||1,{inputMode:'numeric'})}{field('Раз в каждом','value',r?.value,{inputMode:'numeric'})}</div>{date}</>}
 {goal&&<>{field('Название','name',r?.name)}{field('Единица или валюта','unit',r?.unit,{placeholder:'кг, книги, ₽',list:'units'})}<datalist id="units">{currencies.map(c=><option key={c}>{c}</option>)}</datalist><div className="pair">{field('Старт','start',r?.start??0,decimal)}{field('Цель','target',r?.target,decimal)}</div>{field('Сейчас','value',r?.value??0,decimal)}<label>Срок<input type="date" name="due" defaultValue={r?.due}/></label><input type="hidden" name="date" value={today}/></>}
 {unit[k]&&<>{field(labels[k]+' · '+unit[k],'value',r?.value,decimal)}{date}</>}
 {err&&<p role="alert">{err}</p>}<button disabled={pending||busy} className="primary">{pay?'Записать возврат':'Сохранить'}</button>
 </form>}</dialog>
}
function Tools({r,h}){
 if(r.futurePay)return <small>Будущий платёж</small>
 if(r.trash)return <button className="soft" onClick={async()=>{if(await h.save(r,{...r,trash:false}))h.focus({...r,trash:false})}}>Восстановить</button>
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
 useEffect(()=>{const v=h.last;if(!v?.pay)return;pick(['expense','income'].includes(v.kind)?v.kind:left(v)?'all':'closed');select(v.date.slice(0,7));search('')},[h.last])
 const show=(a,c)=>masked?'••••':money(a,c)
 const debts=rows.filter(r=>['in','out'].includes(r.kind)),late=r=>r.due&&r.due<today&&left(r)>0
 const flow=['expense','income'].includes(filter)
 const costs=rows.filter(r=>r.kind===filter&&r.date.startsWith(month))
 const trash=h.allRows.filter(r=>r.trash&&r.pay)
 const list=(flow?costs:filter==='trash'?trash:debts.filter(r=>filter==='closed'?!left(r):left(r)>0&&(filter==='all'||filter===r.kind||filter==='late'&&late(r)))).filter(r=>matches(r,q)).sort((a,b)=>Number(!!late(b))-Number(!!late(a)))
 const sum=(arr,c)=>show(arr.filter(x=>x.currency===c).reduce((a,r)=>a+BigInt(r.amount),0n),c)
 async function cancel(r,p){
 if(r.futurePay)return
 if(masked){alert('Сначала покажите суммы.');return}
 if(confirm('Отменить '+show(p.amount,r.currency)+' от '+fmt(p.date)+'? Остаток '+show(left(r)+p.amount,r.currency))){
 if(await h.save(r,{...r,pay:r.pay.filter(x=>x.uid!==p.uid),cancelled:[...(r.cancelled||[]),p.uid],event:fmt(p.date)+' '+show(p.amount,r.currency)+' '+p.memo})){
 pick('all');search('');setTimeout(()=>document.getElementById(r.id)?.scrollIntoView?.({block:'center'}),80)
 }
 }
 }
 return <><h1>Финансы</h1>{h.allRows.some(r=>r.pay&&(r.date>today||r.pay.some(p=>p.date>today)))&&<p role="alert">Будущие операции исключены из текущего баланса. Проверьте даты.</p>}<Balance h={h}/><div className="pair">{['in','out'].map(k=><button className="soft" key={k} onClick={()=>open(k)}>＋ {labels[k]}</button>)}</div>
 <div className="chips">{Object.entries({all:'Открытые',in:'Мне должны',out:'Я должен',late:'Просрочено · '+debts.filter(late).length,closed:'Закрытые',people:'Люди',calendar:'Календарь',accounts:'Счета',income:'Доходы',expense:'Расходы',trash:'Корзина · '+trash.length}).map(([v,t])=><button key={v} className={filter===v?'primary':'soft'} onClick={()=>{pick(v);search('')}}>{t}</button>)}</div>
 {filter==='accounts'?<Accounts rows={rows.filter(r=>r.pay)} show={show} h={h}/>:filter==='calendar'?<Calendar debts={debts} show={show} today={today}/>:<>
 {flow&&<section className="block"><div className="line"><input type="month" aria-label="Месяц" value={month} onChange={e=>e.target.value&&select(e.target.value)}/><button onClick={()=>open(filter)}>＋ {labels[filter]}</button></div>{[...new Set(costs.map(x=>x.currency))].map(c=><h3 key={c}>За месяц · {sum(costs,c)}{q&&<p>По поиску · {sum(list,c)}</p>}</h3>)}</section>}
 <input type="search" placeholder="Имя, сумма или комментарий" value={q} onChange={e=>search(e.target.value)}/>
 {filter==='people'?<People debts={debts} show={show} q={q} h={h}/>:<>
 {!list.length&&<p>Здесь пока нет записей.</p>}
 {list.map(r=><section className="block" id={r.id} key={r.id}><div className="line"><small>{labels[r.kind]} · {fmt(r.date)}</small><Tools h={h} r={r}/></div><h2>{r.name}</h2><strong>{show(left(r),r.currency)}</strong><p>{r.memo} · {r.account||'Основной'}</p>{!masked&&r.photo&&<details><summary>Фото</summary><img src={r.photo} alt="Документ" width="100%"/></details>}
 {!masked&&r.history?.length>0&&<details><summary>Журнал изменений</summary>{r.history.slice().reverse().map((t,i)=><p key={i}>{t}</p>)}</details>}
 {!r.trash&&!flow&&<><p className={late(r)?'late':''}>{!left(r)?'Погашено':r.due?(late(r)?'Просрочено · ':'Вернуть до ')+fmt(r.due):'Без срока'}</p>
 <progress max={r.amount} value={r.amount-left(r)}/><details><summary>Платежи · {r.pay.length}</summary><p>Исходная сумма {show(r.amount,r.currency)}</p>{r.pay.slice().sort((a,b)=>a.date.localeCompare(b.date)).map((p,i)=><div className="line" key={i}><span>{fmt(p.date)} · {show(p.amount,r.currency)} {p.memo}</span><button disabled={h.busy} onClick={()=>cancel(r,p)}>Отменить</button></div>)}</details>
 {!r.futurePay&&left(r)>0&&<button className="primary" onClick={()=>open('pay',r)}>{r.kind==='in'?'Мне вернули':'Я вернул'}</button>}</>}</section>)}</>}</>}</>
}
function Notes({h}){
 const [q,query]=useState(''),[tag,pick]=useState('Все')
 useEffect(()=>{if(h.last?.kind==='note'){query('');pick('Все')}},[h.last])
 const list=h.rows.filter(r=>r.kind==='note'&&(tag==='Все'||r.tag===tag)&&r.name.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>+b.pin-+a.pin)
 return <><div className="line"><h1>Заметки</h1><button className="primary" onClick={()=>h.open('note')}>＋ Записать</button></div><input type="search" placeholder="Поиск по заметкам" value={q} onChange={e=>query(e.target.value)}/><div className="chips">{['Все',...tags].map(t=><button className={t===tag?'primary':'soft'} key={t} onClick={()=>pick(t)}>{t}</button>)}</div>{!list.length&&<p>Нет заметок для показа.</p>}
 {list.map(r=><section className="block" key={r.id}><div className="line"><small>{r.tag} · {fmt(r.date)}</small><Tools r={r} h={h}/></div><div style={{whiteSpace:'pre-wrap'}}>{r.name.split('**').map((x,i)=>i%2?<b key={i}>{x}</b>:x)}</div>{r.photo&&<img width="100%" src={r.photo} alt="Фото заметки"/>}<div className="line"><button onClick={()=>h.save(r,{...r,pin:!r.pin})}><Pin size={16}/>{r.pin?'Открепить':'Закрепить'}</button><button onClick={()=>{const name=r.name.length>100?prompt('Короткий заголовок. Оригинал останется в заметках.',r.name.slice(0,100)):r.name;if(name)h.task(name.slice(0,100),r.id)}}>В задачу ↗</button></div></section>)}</>
}
function Sport({h}){
 const rows=h.rows.filter(r=>r.kind==='sport'),[selected,pick]=useState(''),[days,range]=useState(7)
 useEffect(()=>{if(h.last?.kind==='sport')pick(h.last.name)},[h.last])
 const names=[...new Map(rows.map(x=>[x.name.toLowerCase(),x.name])).values()]
 const name=names.includes(selected)?selected:names[0],items=rows.filter(x=>x.name.toLowerCase()===name?.toLowerCase())
 const bars=Array.from({length:days},(_,i)=>{const date=shift(h.today,i-days+1);return {date,n:total(items.filter(r=>r.date===date))}})
 const target=h.rows.find(r=>r.kind==='target'&&r.name.toLowerCase()===name?.toLowerCase())
 const monday=shift(h.today,-((new Date(h.today).getUTCDay()+6)%7))
 const max=Math.max(1,...bars.map(x=>x.n)),today=items.filter(x=>x.date===h.today)
 return <><div className="line"><h1>Спорт</h1><button className="primary" onClick={()=>h.open('sport')}>＋ Упражнение</button></div>
 {!items.length?<p>Запишите первое упражнение. Например, 3 подхода по 12 отжиманий дадут 36 повторений. Для подходов разной длины добавьте отдельные записи.</p>:<>
 <select aria-label="Упражнение" value={name} onChange={e=>pick(e.target.value)}>{names.map(n=><option key={n}>{n}</option>)}</select>
 <div className="chips"><button className="soft" onClick={()=>h.open('target',target||{name})}>Цель на день</button><button onClick={()=>h.renameSport(name)}>Переименовать</button></div>
 <section className="block"><small>Сегодня · подходов {today.reduce((a,x)=>a+x.sets,0)}</small><h2>{total(today)} повторений</h2>{target&&<><progress max={target.value} value={total(today)}/><div className="line"><b>{total(today)>=target.value?'Цель достигнута!':'Осталось '+(target.value-total(today))+' из '+target.value}</b><Tools r={target} h={h}/></div></>}<div className="pair">{[5,10,15,20].map(v=><button key={v} className="soft" disabled={h.busy} onClick={()=>h.save(null,{kind:'sport',date:h.today,name,sets:1,value:v})}>+{v}</button>)}</div><p>За неделю · {total(items.filter(x=>x.date>=monday))}　За месяц · {total(items.filter(x=>x.date.startsWith(h.today.slice(0,7))))}</p><div className="pair">{[7,30].map(n=><button key={n} className={days===n?'primary':'soft'} onClick={()=>range(n)}>{n} дней</button>)}</div>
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
 {h.rows.filter(r=>r.kind==='goal').map(r=>{const fixed=x=>Math.round(x*100),pct=Math.min(100,Math.max(0,100*(fixed(r.value)-fixed(r.start))/(fixed(r.target)-fixed(r.start))));return <section className="block" key={r.id}><div className="line"><h2>{r.name}</h2><Tools h={h} r={r}/></div><p>{r.value} из {r.target} {r.unit} · {Math.floor(pct)}%</p><progress value={pct} max={100}/><small>{pct===100?'Цель достигнута':r.due?'До '+fmt(r.due):'Без срока'}</small>{r.history?.length>0&&<details><summary>История цели</summary>{r.history.map((s,i)=><p key={i}>{s}</p>)}</details>}</section>})}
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
