import {useId} from 'react'
import {LockKeyhole,Flame,Trophy,PenLine,Star,Sun,Check,ChevronRight} from 'lucide-react'
import {awards,plural,type Prize} from './achievements'
const palettes=[['#ffdfae','#e89855','#9e4a28'],['#ffffff','#c3d6ef','#58749b'],['#fff8a5','#ffc339','#ce7313'],['#fbe6ff','#bc8aff','#6331b7'],['#efffff','#5de4f0','#18739d']]
function Badge({p}:{p:Prize}){
 const uid='m'+useId().replace(/[^a-z0-9]/gi,'')
 const [a,b,c]=p.earned?palettes[p.level]:['#fafaff','#d6d7e5','#9392af']
 const Mark=p.icon==='sun'?Sun:p.icon==='fire'?Flame:Star
 return <svg viewBox="0 0 112 108" className="prizeArt" aria-hidden="true">
 <defs><linearGradient id={uid} x1="0" x2="1" y1="0" y2=".5"><stop stopColor={c}/><stop offset=".26" stopColor={a}/><stop offset=".68" stopColor={b}/><stop offset="1" stopColor={c}/></linearGradient></defs>
 <ellipse cx="56" cy="99" rx="33" ry="5" fill="#33265c" opacity=".09"/>
 {p.earned&&<g fill={b}><path d="M12 9l2 7 6 2-6 2-2 7-2-7-6-2 6-2zM94 61l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/><circle cx="23" cy="72" r="3"/><circle cx="96" cy="11" r="3"/></g>}
 {p.icon==='cup'?<>
 <path d="M35 24H13q0 32 31 32M77 24h22q0 32-31 32" stroke={c} strokeWidth="7" strokeLinejoin="round" fill="none"/>
 <path d="M35 22H13q0 32 31 32M77 22h22q0 32-31 32" stroke={b} strokeWidth="4" fill="none"/>
 <path d="M50 54h12q-3 19 10 24H40q13-5 10-24" fill={'url(#'+uid+')'}/>
 <path d="M26 16h60c-2 32-12 49-30 49S28 48 26 16" fill={'url(#'+uid+')'} stroke={c} strokeWidth="1.5"/>
 <rect x="22" y="12" width="68" height="8" rx="4" fill={b} stroke={c}/><path d="M27 14h55" stroke={a} strokeWidth="2"/>
 <Star x="43" y="26" width="26" height="26" color={c} fill={a} strokeWidth={1.4}/>
 <rect x="35" y="76" width="42" height="8" rx="3" fill={b}/><path d="M34 82h44l5 14H29z" fill="#47436f"/><rect x="42" y="85" width="28" height="7" rx="2" fill={b}/>
 </>:<>
 <path d="M35 55L22 96l18-7 9 10 10-37 7 37 10-10 15 7-13-41" fill={p.earned?'#7054c9':'#b9b9cf'}/>
 <circle cx="56" cy="43" r="35" fill={'url(#'+uid+')'} stroke={c} strokeWidth="2"/><circle cx="56" cy="43" r="28" fill={b} stroke={a} strokeWidth="3"/>
 {p.icon==='cat'?<g stroke={p.earned?'#57313c':'#74748d'} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
 <path d="M37 41L38 24L49 32Q56 30 63 32L74 24L75 41C83 68 29 68 37 41Z" fill={p.earned?'#fff5db':'#fff'}/>
 <path d="M41 30L46 34L41 36ZM71 30L66 34L71 36Z" fill={p.earned?'#ff8b89':b} stroke="none"/>
 <path d="M43 45q3-6 7 0M62 45q3-6 7 0M56 49v2q-3 5-6 1M56 51q3 5 6 1M42 49l-9-2M42 52l-8 2M70 49l9-2M70 52l8 2" fill="none"/>
 <path d="M54 48h4l-2 2Z" fill={c}/></g>:<Mark x="38" y="25" width="36" height="36" color={c} fill={a} strokeWidth={1.7}/>}
 </>}
 </svg>
}
function Meter({p}:{p:Prize}){return <div className="meter"><div style={{width:Math.min(100,p.value/p.limit*100)+'%'}}/></div>}
function awardDate(s:string){return new Date(s+'T12:00:00').toLocaleDateString('ru',{day:'numeric',month:'short',year:'numeric'})}
type AwardProps={stats:ReturnType<typeof awards>,name:string,onName:()=>void,onPick:(p:Prize)=>void}
export function Display({stats,name,onName,onPick}:AwardProps){
 const target=stats.prizes.find(p=>p.id==='run'&&!p.earned)
 return <><section className="cabinet">
 <div><small>Личная коллекция</small><button className="owner" onClick={onName}>{name||'Вписать имя'}<PenLine size={17}/></button>
 <strong>{stats.count} из {stats.prizes.length} наград</strong></div>
 <div className="showpiece"><Badge p={stats.prizes.filter(p=>p.earned&&p.icon==='cup').at(-1)||stats.prizes.find(p=>p.earned)||stats.prizes[0]}/></div>
 </section>
 <div className="figures">{[[stats.streak,'дней подряд'],[stats.best,'рекорд'],[stats.active,'активных дней'],[stats.marks,'отметок']].map(([n,label])=><div key={label}><b>{n}</b><small>{label}</small></div>)}</div>
 <p className="rule">Для активного дня достаточно одной отметки. Сегодняшний день можно заполнить до полуночи. После перерыва серия начнётся заново, а рекорд останется.</p>
 {target&&<button className="target" onClick={()=>onPick(target)}><Flame color="#ed752b" fill="#ffdd9e"/><span>Следующая серия · {target.limit} {plural(target.limit)}<div className="meter"><div style={{width:stats.streak/target.limit*100+'%'}}/></div></span><b>{stats.streak}/{target.limit}</b></button>}
 <h2 className="shelfTitle">Все награды</h2>
 <div className="shelf">{stats.prizes.map(p=><button key={p.title} onClick={()=>onPick(p)} className={'award '+(p.earned?'won':'locked')}>
 {p.earned?<Check className="pin" size={17}/>:<LockKeyhole className="pin" size={15}/>}<Badge p={p}/><b>{p.title}</b><span>{p.goal}</span>
 {p.earned?<small>{awardDate(p.earned)}</small>:<div className="remaining"><Meter p={p}/>{p.value} / {p.limit}</div>}
 </button>)}</div></>
}
export function Detail({p,name,onName,fresh}:{p:Prize,name:string,onName:()=>void,fresh:boolean}){
 return <div className={'prizeDetail '+(fresh?'fresh':'')}>
 <div className="glow"><Badge p={p}/></div>
 {p.earned?<strong>{name?name+', ':''}{name?'это твоя награда!':'Награда получена!'}</strong>:<strong>{name?name+', цель рядом':'Цель впереди'}</strong>}
 <h2>{p.title}</h2><p>{p.goal}</p>
 {p.earned?<b>{awardDate(p.earned)}</b>:<><Meter p={p}/><b>{p.id==='run'?'Лучшая серия · ':''}{p.value} из {p.limit}</b></>}
 <button className="link" onClick={onName}><PenLine size={15}/>{name?'Изменить имя':'Вписать имя'}</button>
 </div>
}
