import {Home,Compare,Group} from './insights'
import "./restore"
import {Dock,Hub,Balance,useHub,Best} from './hub'
import {Gate} from './privacy'
"use client"
import {useMemo,useState,useEffect,useRef} from "react"
import {Utensils,Palette,Rows3,Scan,LayoutDashboard,Trophy,Flame,PenLine,Sunrise,Sun,Moon,Check,Plus,ChevronLeft,ChevronRight,ChartNoAxesColumn,CalendarDays,Ellipsis,Archive,RotateCcw,X,BookOpen,RefreshCw,Save,AlertCircle,LoaderCircle} from "lucide-react"
import {awards,plural,type Prize} from './achievements'
import {Display,Detail} from './prizes'
import sets from "./app/sets.json"
import {fireworks,level,clearEffect} from "./celebration"
import {Food,DailyFood} from "./food"
import {Landscape} from './scene'
import {Planner,limit} from "./planner"
import {Drive,CatReport,carry} from "./drive"
import {Focus,clearTimer,ThemePicker,modes,themes} from './modes'
import {all,restore,partOn,withPartHistory,scheduled,weekdays,type Habit} from './schedule'
const shorts=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const demo=(window as any).isDemo
const prefs=(window as any).settings||{}
type Data=Record<string,any>
const parts=["Утро","День","Вечер"],hours=["до 12:00","12:00–18:00","с 18:00"],icons=[Sunrise,Sun,Moon]
function day(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function shift(s:string,n:number){let d=new Date(s+"T12:00:00");d.setDate(d.getDate()+n);return day(d)}
const date=(s:string)=>new Date(s+"T12:00:00")
const fmt=(s:string)=>date(s).toLocaleDateString("ru",{day:"numeric",month:"long"})
;(window as any).rollPlan=(db:any,write:any)=>carry(db,day(),write)
const blank={name:"",part:0,id:"",start:""}
export default function App(){
const [today,T]=useState(""),[selected,S]=useState(""),[data,D]=useState<Data>({}),[error,E]=useState(""),[ready,R]=useState(false),[busy,B]=useState(false),[tab,A]=useState(0),[form,F]=useState<Habit>(blank),[modal,M]=useState(""),[set,U]=useState(0)
const [saved,stamp]=useState(""),[offline,localMode]=useState(false)
const [theme,paint]=useState<string>(themes.includes(prefs.theme)?prefs.theme:'auto'),[mode,setMode]=useState<number>([0,1,2].includes(prefs.mode)?prefs.mode:0)
const [repeat,daysOn]=useState<number[]>(all)
const [period,range]=useState(30)
const [problem,report]=useState(false)
useEffect(()=>{
 const mq=matchMedia("(prefers-color-scheme: dark)")
 function apply(){document.documentElement.dataset.theme=theme==='auto'?(mq.matches?'night':'day'):theme}
 apply();mq.addEventListener('change',apply);return()=>mq.removeEventListener('change',apply)
},[theme])
function customize(t:string,v:number){
 paint(t);setMode(v);report(false)
 ;(window as any).sendToFiles({prefs:{theme:t,mode:v}}).catch(()=>report(true))
}
const writing=useRef(false),serial=useRef(0),dialog=useRef<HTMLDialogElement>(null)
const [draft,rename]=useState(""),[chosen,pick]=useState(""),[fresh,celebrate]=useState<string[]>([])
const [cheer,say]=useState("")
useEffect(()=>{if(!cheer)return;const id=setTimeout(()=>say(""),3800);return()=>clearTimeout(id)},[cheer])
const name:string=data.profile||""
const stats=useMemo(()=>awards(data,today),[data,today])
const prize=stats.prizes.find(p=>p.title===chosen)
const fromPrize=useRef(false)
function profile(){fromPrize.current=modal==="award";rename(name);M("profile")}
function showPrize(p:Prize){pick(p.title);celebrate([]);M("award")}
function go(i:number){A(i);if(!i)S(today);window.scrollTo(0,0)}
async function sync(key?:string,payload?:any,anchor?:DOMRect,manual=false,expected?:any,extra?:any){
 if(writing.current)return
 if(key||manual){writing.current=true;B(true)}
 const id=++serial.current
 try{
 const state=await (window as any).sendToFiles({key,payload,manual,expected,extra})
 if(id===serial.current){
 D((prev:Data)=>JSON.stringify(prev)===JSON.stringify(state)?prev:state);E("");R(true)
 localMode(Boolean((window as any).localOnly))
 if(key||manual)stamp(new Date().toLocaleTimeString("ru",{hour:"2-digit",minute:"2-digit",second:"2-digit"}))
 if(key==="profile"){M(chosen&&modal==="profile"&&fromPrize.current?"award":"");fromPrize.current=false}
 else if(key&&!key.startsWith("f:")&&!key.startsWith("x:")){
  if(key.startsWith("d:")){
   const habit=items.find(h=>check(selected,h)===key)
   if(payload===true&&state[key]===true&&habit&&!done(selected,habit)){
    const plan:Habit[]=Object.keys(state).filter(k=>k.startsWith('h:')).map(k=>({...state[k],part:partOn(state[k],selected)})).filter(h=>scheduled(h,selected)||state[check(selected,h)]===true)
    clearTimer(habit.id)
    const after=awards(state,today)
    const full=level(plan,habit.part,id=>!!state["d:"+selected+":"+id])
    const ultra=after.prizes.some(p=>p.earned&&p.level>=3&&!stats.prizes.find(q=>q.title===p.title)?.earned)||after.streak>stats.streak&&after.streak%7===0||full==='day'&&plan.length>=5
    const tier=ultra?'ultra':full
    say(ultra?'Новый рубеж. Отличная работа!':full==='day'?'План на день выполнен':habit.from?'Перенос закрыт':full==='section'?'Блок завершён':'Ещё один шаг к цели')
    try{fireworks(tier,anchor)}catch{clearEffect()}
   }else {clearEffect();say("")}
  }
  const before=new Set(stats.prizes.filter(p=>p.earned).map(p=>p.title))
  const unlocked=awards(state,today).prizes.filter(p=>p.earned&&!before.has(p.title)).map(p=>p.title)
  if(key.startsWith("d:")&&payload===true&&unlocked.length){celebrate(unlocked);pick(unlocked[0]);M("award")}
  else M("")
 }
 }
 return true
 }catch(err){if(id===serial.current)E(err?.message==="limit"?"Достигнут предел базы в 60 МБ. Уберите часть фотографий.":err?.message==="conflict"?"Запись изменилась в другой вкладке. Обновите список.":key||manual?"Запись не подтверждена. Проверь свободное место и повтори действие.":"Хранилище недоступно. Открой сайт в обычной вкладке Safari.")}
 finally{if(key||manual){writing.current=false;B(false)}}
}
useEffect(()=>{
 let last=day();T(last);S(last);sync()
 function refresh(){if(document.hidden)return;let now=day();if(now!==last){S(s=>s===last?now:s);T(now);last=now}sync()}
 window.addEventListener("storage",refresh);const t=setInterval(refresh,15000);document.addEventListener("visibilitychange",refresh);window.addEventListener("online",refresh)
 return()=>{clearInterval(t);window.removeEventListener("storage",refresh);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("online",refresh)}
},[])
useEffect(()=>{if(modal)dialog.current?.showModal();else dialog.current?.close()},[modal])
useEffect(()=>{
 if(!ready||!today||modal||tab!==0||selected!==today)return
 const monday=shift(today,-((date(today).getDay()+6)%7))
 try{
  const k="steady.weekReport"
  const last=localStorage.getItem(k)
  if(last===monday)return
  localStorage.setItem(k,monday)
  if((last||Object.keys(data).some(key=>key.startsWith("d:")&&data[key]===true&&key.slice(2,12)>=shift(monday,-7)&&key.slice(2,12)<monday))&&Object.keys(data).some(k=>k.startsWith("h:")))M("report")
 }catch{}
},[ready,today])
const hub=useHub({data,sync,today,go,busy,task:(name='',noteId='')=>edit({...blank,name,noteId,start:today,once:true})})
if(!today)return null
const habits:Habit[]=Object.keys(data).filter(k=>k.startsWith("h:")).map(k=>({...data[k],id:k.slice(2)}))
const active=habits.filter(h=>!h.end)
const list=(s:string)=>habits.filter(h=>scheduled(h,s)||data["d:"+s+":"+h.id]===true)
const check=(s:string,h:Habit)=>"d:"+s+":"+h.id
const done=(s:string,h:Habit)=>!!data[check(s,h)]
const items=list(selected).map(h=>({...h,part:partOn(h,selected)})),n=items.filter(h=>done(selected,h)).length,pct=items.length?Math.round(n/items.length*100):0
const week=Array.from({length:7},(_,i)=>shift(selected,i-(date(selected).getDay()+6)%7))
const future=selected>today
const shownMode=future&&mode===1?0:mode
const mark=(s:string)=>{const a=list(s);return !a.length?"":a.every(h=>done(s,h))?"finished":"planned"}
const target=tab===0?selected:today
const movable=!form.id||(!completedLater(form)&&!done(form.start,form)&&(form.once||form.start>today))
const outside=!form.once&&movable&&!!form.start&&repeat.length>0&&!repeat.some(i=>shift(form.start,(i-(date(form.start).getDay()+6)%7+7)%7)<=limit)
const effective=form.start>today?form.start:today
function edit(h:Habit={...blank,start:target}){h=habits.find(x=>x.id===h.id)||h;daysOn(weekdays(h,h.start>today?h.start:today));F(h);M("edit")}
function applyEdit(){
 const next=form.once?{...form,schedule:undefined}:movable?{...form,schedule:{[form.start]:repeat}}:repeat.join()!==weekdays(form,effective).join()?{...form,schedule:{...form.schedule,[effective]:repeat}}:form
 save(next,movable)
}
function save(h:Habit,jump=false){if(!jump)h=withPartHistory(h,habits.find(x=>x.id===h.id),today);const id=h.id||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");sync("h:"+id,{...h,id,name:h.name.trim()}).then(ok=>{
 if(ok&&jump){let s=h.start;for(let i=0;i<7&&!scheduled(h,s);i++)s=shift(s,1);A(0);S(s>limit?h.start:s)}
})}
const days=Array.from({length:period},(_,i)=>shift(today,i-period+1))
const missed=active.filter(h=>h.once&&!h.from&&!habits.some(x=>x.from===h.id&&!x.voided)&&h.start<today&&!done(h.start,h)).sort((a,b)=>a.start.localeCompare(b.start))
const upcoming=active.filter(h=>h.once&&h.start>today).sort((a,b)=>a.start.localeCompare(b.start)||a.part-b.part)
const offPlan=active.filter(h=>!h.once&&!items.some(x=>x.id===h.id))
function kitten(i:number){return null}
const pending=items.filter(h=>!done(selected,h)&&!completedLater(h)).sort((a,b)=>a.part-b.part)
const debtCount=pending.filter(h=>h.from).length
function completedLater(h:Habit){return habits.some(x=>x.from===h.id&&x.origin===selected&&done(x.start,x))}
const weeklyProps={today,list,done,name,stats}
const lastWeek=days.slice(-7).map(s=>{const plan=list(s);return {s,total:plan.length,n:plan.filter(h=>done(s,h)).length}})
const preset=<button className="soft" onClick={()=>M("sets")}><BookOpen size={19}/>Готовые наборы</button>
const status=error?<button className="warn" onClick={()=>sync()}><AlertCircle/>{error} Повторить</button>:null
const add=<button className="primary" disabled={!ready||busy} onClick={()=>edit()}><Plus size={20}/>Добавить</button>
return <main>
{cheer&&!modal&&<div role="status" className="shout">{cheer}</div>}
<header><strong className="brand"><img src="/favicon.svg" width="36" alt=""/>Steady<small className="version">2.1</small></strong><button onClick={()=>sync()} aria-label={demo?"Обновить":"Обновить план"} className="cloud" title={demo?"Обновить":"Обновить план"}>{busy||!ready?<LoaderCircle className="spin"/>:error?<AlertCircle/>:<RefreshCw size={21}/>}</button><button className="palette" title="Оформление" aria-label="Оформление" onClick={()=>M("style")}><Palette size={22}/></button>{tab===0?add:<button className="soft" onClick={()=>hub.open('menu')}>＋</button>}</header>
<Dock tab={tab} go={go} open={hub.open}/>{hub.modal}
{status}
{problem&&<p role="alert">Оформление изменено до закрытия трекера. Сохранить его на устройстве не удалось.</p>}
{!ready?<p>{error?"":"Загружаем привычки…"}</p>:tab>=5?<Hub h={hub} tab={tab}/>:tab===4?<Food key={today} today={today} data={data} busy={busy} sync={sync}/>:tab===0?<>
<Home h={hub} plan={<section className="hero">
<Landscape/>
<div className="daycopy"><small>{selected===today?"Сегодня":date(selected).toLocaleDateString("ru",{weekday:"long"})}, {fmt(selected)}</small>
<h1>{n} из {items.length}</h1><span>{items.length&&n===items.length?"План выполнен":future?"в плане":"выполнено"}</span></div>
<div className="ring" style={{background:'conic-gradient(#fff '+pct+'%,#ffffff38 0)'}}><b>{pct}%</b></div></section>} food={<DailyFood data={data} today={today} open={()=>go(4)}/>} budget={<Balance h={hub} mini/>} series={<Drive streak={stats.streak} best={stats.best} marked={list(today).some(h=>done(today,h))} open={()=>go(2)}/>}/>
{!(window as any).Telegram&&<div className="saveDay">
<span role="status">{demo?"Демоверсия":busy?"Сохраняю…":error?"Проверь сохранение":offline?"Сохранено на устройстве":saved?"Сохранено · "+saved:"Автосохранение включено"}
<small>{demo?"Отметки временные":offline?"На устройстве":"На этом устройстве"}</small></span>
<button type="button" disabled={busy||demo} onClick={()=>sync(undefined,undefined,undefined,true)}><Save size={18}/>Сохранить</button>
</div>}

<div className="quick">
 <button onClick={()=>M("report")}><ChartNoAxesColumn size={18}/>Отчёт</button>
 <button onClick={()=>go(2)}><Trophy size={18} color="currentColor"/>{stats.count}/{stats.prizes.length}</button>
 <button onClick={profile}><PenLine size={15}/><span>{name||"Моё имя"}</span></button>
 </div>
<div className="views">{modes.map((x,i)=>{const I=[LayoutDashboard,Scan,Rows3][i];return <button key={x} disabled={future&&i===1} title={future&&i===1?"Фокус доступен в день выполнения":x} aria-pressed={shownMode===i} onClick={()=>customize(theme,i)}><I size={17}/>{x}</button>})}</div>
<Planner selected={selected} today={today} mark={mark} choose={S} add={()=>edit({...blank,once:true,start:selected})}>
<div className="week"><button aria-label="Предыдущая неделя" disabled={week[0]<="1900-01-01"} onClick={()=>S(shift(selected,-7))}><ChevronLeft/></button>
{week.map((s,i)=><button key={s} disabled={s>limit} className={selected===s?"chosen":s===today?"today":""} onClick={()=>S(s)}><small>{["Пн","Вт","Ср","Чт","Пт","Сб","Вс"][i]}</small>{date(s).getDate()}<i className={mark(s)}/></button>)}
<button aria-label="Следующая неделя" disabled={week[6]>=limit} onClick={()=>S(shift(selected,7)>limit?limit:shift(selected,7))}><ChevronRight/></button></div>
</Planner>
{debtCount>0&&<div className="owed">Перенесено · {debtCount} <small>Уже в плане на этот день</small></div>}

{!items.length&&<div className="intro"><h2>{selected!==today?"На этот день пока нет планов":active.some(h=>!h.once||h.start>=today)?"Сегодня день отдыха":"С чего начнём?"}</h2>{selected===today&&<><p>Добавьте свою привычку или выберите из 25 готовых.</p><button className="soft" onClick={()=>M("sets")}><BookOpen size={19}/>Готовые наборы</button></>}</div>}
{mode===1&&!future&&items.length>0?(pending.length?<Focus dateKey={selected} kitten={kitten} key={selected} items={pending} busy={busy} edit={edit} finish={(h,rect)=>sync(check(selected,h),true,rect)}/>:<div className="intro"><h2>{n===items.length?"План выполнен":"Остальные дела выполнены позже"}</h2><button className="link" onClick={()=>customize(theme,0)}>Посмотреть отметки</button></div>):<div className={mode===2?"compact":"fullPlan"}>{parts.map((p,i)=>{const Icon=icons[i],group=items.filter(h=>h.part===i);if(!group.length&&(selected<today||mode===2))return null
return <section className={"block p"+i} key={p}><div className="heading">{kitten(i)??<span className="badge"><Icon size={22}/></span>}<h2>{p}</h2><small>{hours[i]}</small><b>{group.filter(h=>done(selected,h)).length}/{group.length}</b></div>
<Group items={group}>{h=><div key={h.id} className="row"><button className={future?"futureTask":""} disabled={busy||future||completedLater(h)||!!(h.end&&selected>=h.end)} aria-pressed={done(selected,h)} onClick={e=>sync(check(selected,h),!done(selected,h),e.currentTarget.querySelector(".box")?.getBoundingClientRect())}><span className="box">{future?<CalendarDays size={18}/>:done(selected,h)&&<Check size={18}/>}</span><span className="taskText">{h.name}{h.from?<small className="carryTag">За {fmt(h.origin!)}</small>:completedLater(h)?<small>Выполнено позже</small>:h.once&&<small>Разовое дело</small>}</span></button><button aria-label={"Изменить "+h.name} onClick={()=>edit(h)}><Ellipsis size={20}/></button></div>}</Group>
{selected>=today&&<button className="link" onClick={()=>edit({...blank,part:i,start:selected})}><Plus size={18}/>Добавить</button>}</section>})}</div>}
{selected===today&&missed.length>0&&<details className="block resting nextTasks"><summary>Без отметки за прошлые дни · {missed.length}</summary>{missed.map(h=><button key={h.id} onClick={()=>edit(h)}><span>{h.name}<small>{fmt(h.start)} · Перенести или убрать в архив</small></span><PenLine size={17}/></button>)}</details>}
{selected===today&&upcoming.length>0&&<details className="block resting nextTasks"><summary>Ближайшие дела · {upcoming.length}</summary>{upcoming.map(h=><button key={h.id} onClick={()=>{S(h.start);document.querySelector(".calendarBar")?.scrollIntoView({block:"start"})}}><span>{h.name}<small>{date(h.start).toLocaleDateString("ru",{day:"numeric",month:"long",year:"numeric"})} · {parts[h.part]}</small></span><ChevronRight size={20}/></button>)}</details>}
{selected===today&&offPlan.length>0&&<details className="block resting"><summary>В другие дни · {offPlan.length}</summary>
{offPlan.map(h=><button key={h.id} onClick={()=>edit(h)}><span>{h.name}<small>{(h.start>today?"С "+fmt(h.start)+" · ":"")+weekdays(h,h.start>today?h.start:today).map(v=>shorts[v]).join(' · ')}</small></span><PenLine size={17}/></button>)}</details>}
{items.length>0&&preset}
</>:tab===1?<><h1>Прогресс</h1><div className="v2"><div className="tiles">{[[8,"Цели и здоровье"],[7,"Упражнения"],[2,"Награды"],[3,"Архив"]].map(([i,title])=><button key={i} onClick={()=>go(i)}>{title} ↗</button>)}</div><Best data={data}/><Compare h={hub} list={list} done={done}/></div><h2>Итоги недели</h2><CatReport {...weeklyProps} initial={0}/>
<section className="block overview"><h2>Последние 7 дней</h2><p>Нажми на столбец, чтобы открыть день.</p>
<div className="bars">{lastWeek.map(({s,n,total})=><button key={s} onClick={()=>{go(0);S(s);customize(theme,0)}} aria-label={fmt(s)+' · '+n+' из '+total}><b>{total?n+'/'+total:'—'}</b><span><i style={{height:(total?n/total*100:0)+'%'}}/></span><small>{shorts[(date(s).getDay()+6)%7]} {date(s).getDate()}</small></button>)}</div></section>
<div className="views">{[7,30,90].map(t=><button key={t} aria-pressed={period===t} onClick={()=>range(t)}>{t} дней</button>)}</div><p>{fmt(days[0])} — {fmt(today)}</p>
{!active.some(h=>!h.once&&h.start<=today)&&<p>Здесь появится статистика ваших привычек.</p>}
{active.filter(h=>!h.once&&h.start<=today).map(h=>{let eligible=days.filter(s=>scheduled(h,s)||done(s,h)),total=eligible.filter(s=>done(s,h)).length
let streak=0;for(let s=done(today,h)?today:shift(today,-1);s>=h.start;s=shift(s,-1)){if(done(s,h))streak++;else if(scheduled(h,s))break}
return <section className="block" key={h.id}><div className="heading"><h2>{h.name}</h2><button aria-label={"Расписание "+h.name} onClick={()=>edit(h)}><PenLine size={17}/></button></div><p>Выполнено {total} из {eligible.length} · Серия по плану — {streak}</p><div className="grid" style={{gridTemplateColumns:"repeat("+(period===7?7:15)+",1fr)"}}>{days.map(s=><i key={s} title={fmt(s)} className={done(s,h)?"yes":!scheduled(h,s)?"before":""}/>)}</div></section>})}</>:tab===2?<Display stats={stats} name={name} onName={profile} onPick={showPrize}/>:<><h1>Архив</h1>{!habits.some(h=>h.end&&!h.voided)&&<p>Здесь будут привычки, которые вы уберёте из плана.</p>}{habits.filter(h=>h.end&&!h.voided).map(h=><div className="block" key={h.id}><h2>{h.name}</h2><button className="link" disabled={busy} onClick={()=>save(restore(h,h.once?h.end!:today))}><RotateCcw size={16}/>Вернуть в план</button></div>)}</>}
<footer>{window.changed20&&<button onClick={()=>window.backupPlan("old")}>База 2.0 изменилась · скачать для сверки</button>}<button className="soft" onClick={()=>hub.open("security")}>Защита и копия с паролем</button><details className="backups"><summary>Открытые копии и восстановление</summary><button onClick={()=>window.backupPlan("legacy")}>Снимок до обновления 2.1</button><button onClick={()=>window.backupPlan("originalBefore")}>Архив импорта 2.0</button><p>Все записи хранятся на устройстве. Копии ниже содержат открытые данные, включая финансы. Сохрани файл в «Файлы» для переноса или восстановления.</p><button className="soft" onClick={()=>window.backupPlan()}>Скачать копию</button><button className="soft" onClick={()=>document.getElementById("loadCopy").click()}>Загрузить копию</button><button className="soft" onClick={()=>window.backupPlan(true)}>Копия до переноса</button><input id="loadCopy" hidden type="file" accept=".json,application/json" onChange={e=>{window.importPlan(e.target.files?.[0]);e.target.value=""}}/></details></footer>
<dialog ref={dialog} onCancel={()=>M("")}><div className="heading"><h2>{modal==="report"?"Итоги недели":modal==="style"?"Оформление":modal==="profile"?"Имя на наградах":modal==="award"?(fresh.length?"Новая награда":"Мои награды"):modal==="sets"?"Готовые наборы":form.once?(form.id?"Изменить дело":"Новое дело"):form.id?"Изменить привычку":"Новая привычка"}</h2><button aria-label="Закрыть" onClick={()=>M("")}><X/></button></div>
{status}
{modal==="report"?<><Compare previous h={hub} list={list} done={done}/><CatReport {...weeklyProps}/></>:modal==="style"?<><ThemePicker theme={theme} pick={v=>customize(v,mode)}/><p>Оформление и вид плана выбираются отдельно на каждом устройстве.</p><button className="primary nextPrize" onClick={()=>M("")}>Готово</button></>:modal==="profile"?<form onSubmit={e=>{e.preventDefault();sync("profile",draft.trim())}}>
<label>Как тебя зовут?<input placeholder="Имя или псевдоним" maxLength={32} value={draft} onChange={e=>rename(e.target.value)}/></label>
<p>{draft.trim()?draft.trim()+", это твоя награда!":"Имя появится на всех наградах."}</p>
<button className="primary" disabled={busy}>Сохранить</button>
</form>:modal==="award"&&prize?<>{fresh.length>0&&cheer&&<div className="catSays">{cheer}</div>}<Detail p={prize} name={name} onName={profile} fresh={fresh.length>0}/>
<button className="primary nextPrize" onClick={()=>{if(fresh.length>1){pick(fresh[1]);celebrate(fresh.slice(1))}else M("")}}>{fresh.length>1?"Следующая награда":"Готово"}</button></>:modal==="sets"?<><div className="chips">{Object.keys(sets).map((s,i)=><button className={set===i?"soft":""} key={s} onClick={()=>U(i)}>{s}</button>)}</div>
{Object.values(sets)[set].map(([name,part])=><button className="choice" key={name} onClick={()=>edit({...blank,name:String(name),part:Number(part),start:target})}>{name}<Plus size={17}/></button>)}</>:<form onSubmit={e=>{e.preventDefault();if(!outside&&form.name.trim()&&repeat.length)applyEdit()}}>
{!form.id&&<div className="kindPick">{["Привычка","Разовое дело"].map((v,i)=><button type="button" className={!!form.once===!!i?"picked":""} key={v} onClick={()=>{F({...form,once:!!i});if(i)daysOn(all)}}>{v}</button>)}</div>}
{movable&&<label>{form.once?"Дата дела":"Начать с"}<input type="date" required min={form.from?today:"1900-01-01"} max={limit} value={form.start} onChange={e=>F({...form,start:e.target.value})}/></label>}
{form.noteId&&data[form.noteId]?.kind==='note'&&<details><summary>Исходная заметка</summary><p>{data[form.noteId].name}</p></details>}<label>Название<input maxLength={100} required placeholder="Например, читать 10 страниц" value={form.name} onChange={e=>F({...form,name:e.target.value})}/></label>
<label>Время суток</label><div className="segments">{parts.map((p,i)=><button key={p} type="button" className={form.part===i?"soft":""} onClick={()=>F({...form,part:i})}>{p}</button>)}</div>
{!form.once&&<><label>Дни недели</label>
<div className="repeat">{shorts.map((w,i)=><button type="button" aria-pressed={repeat.includes(i)} key={w} onClick={()=>daysOn(repeat.includes(i)?repeat.filter(d=>d!==i):[...repeat,i].sort())}>{w}</button>)}</div>
<div className="presets">{["Каждый день","Будни","Выходные"].map((x,i)=><button type="button" key={x} onClick={()=>daysOn(i===0?all:i===1?all.slice(0,5):[5,6])}>{x}</button>)}</div>
<p>{outside?"До конца 2045 года таких дней уже нет":!repeat.length?"Выбери хотя бы один день":!movable?"Новое расписание действует с сегодняшнего дня.":hours[form.part]}</p></>}
<button className="primary" disabled={outside||!form.start||!form.name.trim()||!repeat.length||busy}>Сохранить</button>
{form.id&&!form.end&&<button type="button" className="link" disabled={busy} onClick={()=>save({...habits.find(h=>h.id===form.id)!,end:form.once?habits.find(h=>h.id===form.id)!.start:today})}>Перенести в архив</button>}
</form>}</dialog>
</main>}

import {createRoot} from "react-dom/client";createRoot(document.getElementById("root")!).render(<Gate><App/></Gate>);