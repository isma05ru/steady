import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {money,left} from './ledger'
window.date21=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function describe(r){
 if(!r)return 'Удалено'
 if(!r.pay)return [r.name,r.date,r.value,r.unit,r.tag].filter(x=>x!=null).join(' · ')
 return [r.trash?'Корзина':'',r.name,r.account||'Основной',r.date,r.due,r.memo,money(r.amount,r.currency),...r.pay.map(p=>'− '+money(p.amount,r.currency)+' · '+p.date+' '+p.memo),'Итог '+money(left(r),r.currency)].filter(Boolean).join(' / ')
}
function Review({plan,finish}){
 const ref=useRef(null),[choices,choose]=useState({}),[replace,set]=useState(false)
 const {before,backup,result,conflicts}=plan
 useEffect(()=>{ref.current.showModal()},[])
 const count=db=>Object.values(db.entries).filter(e=>e.value!=null).length
 const absent=Object.keys(before.entries).filter(k=>!(k in backup.entries)).length
 const added=Object.keys(backup.entries).filter(k=>!(k in before.entries)).length
 function apply(){
 if(replace){
 if(!confirm('Заменить текущую базу файлом? Новые записи останутся только в снимке до импорта.'))return
 return finish(backup)
 }
 for(const c of conflicts){
 const value=c[choices[c.id]]
 if(value!==undefined&&value!==c.a)result.entries[c.id]={value,stamp:Date.now()+':review'}
 }
 result.rollDate=before.rollDate
 finish(result)
 }
 return <dialog ref={ref} className="sheet v2" onCancel={()=>finish(null)}><h2>Проверка копии</h2>
 <p>На устройстве · {count(before)} записей. В файле · {count(backup)}. Новых ключей · {added}. Только на устройстве · {absent}.</p>
 <p>Снимок текущей базы сохранится до следующего импорта. Перед заменой скачайте копию отдельно.</p>
 <label>Действие<select onChange={e=>set(e.target.value==='replace')}><option value="merge">Объединить</option><option value="replace">Вернуть базу целиком из файла</option></select></label>
 {replace?<p role="alert">Записи, которых нет в файле, исчезнут из активной базы.</p>:<><p>План и питание обновляются по времени записи. По каждой спорной карточке выберите итог. У версии 2.0 нет номеров платежей. В объединённом варианте одинаковые старые платежи на одной позиции учтены один раз. Если это разные операции, внесите вторую вручную после сверки.</p>
 {conflicts.map(c=><section className="block" key={c.id}>{[['a','Оставить'],['b','Взять из файла'],['union','Объединить платежи']].map(([key,title])=>c[key]!==undefined&&<label key={key} className="inline"><input type="radio" name={c.id} onChange={()=>choose({...choices,[c.id]:key})}/><span><b>{title}</b><br/>{describe(c[key])}</span></label>)}</section>)}</>}
 <button onClick={()=>finish(null)}>Отмена</button><button className="primary" disabled={!replace&&conflicts.some(c=>!choices[c.id])} onClick={apply}>Применить</button></dialog>
}
window.reviewCopy=plan=>new Promise(resolve=>{
 const div=document.createElement('div');document.body.appendChild(div)
 const root=createRoot(div)
 root.render(<Review plan={plan} finish={value=>{root.unmount();div.remove();resolve(value)}}/>)
})
