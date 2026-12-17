const {JSDOM}=require('jsdom'),assert=require('node:assert/strict')
let dom=new JSDOM(require('fs').readFileSync('docs/index.html','utf8'),{url:'https://test.invalid/steady/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;Object.defineProperty(w.crypto,'subtle',{value:require('node:crypto').webcrypto.subtle})
const legacy={version:1,entries:{['f:'+'a'.repeat(32)]:{value:{date:'2026-01-01',slot:0,name:'Тест',kcal:300},stamp:'1760000000000:test'}}}
w.localStorage.setItem('steady.web.v1',JSON.stringify(legacy))
w.localStorage.setItem('disciplina.web.v1','original');w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLDialogElement.prototype.showModal=function(){this.open=true}; w.HTMLDialogElement.prototype.close=function(){this.open=false};w.scrollTo=()=>{}; w.confirm=()=>true}})
const w=dom.window,d=w.document,q=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,90))
const click=async s=>{assert(q(s),s);q(s).click();await wait()}
const fill=async (s,v)=>{let el=q(s);Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()}
const text=async (t,s='button')=>{let b=[...d.querySelectorAll(s)].find(x=>x.textContent.trim()===t);assert(b,t);b.click();await wait()}
const write=(k,v)=>{const el=q('.sheet [name='+k+']');assert(el,k);el.value=v}
const submit=()=>click('.sheet form .primary')
const entries=()=>Object.entries(JSON.parse(w.localStorage.getItem('steady.web.v1.fallback21')).entries).filter(([id,r])=>id.startsWith('x:')&&r.value).map(([id,r])=>r.value)
;(async()=>{
await wait();await wait()
await text('Финансы')
await text('＋ Мне должны');write('name','Пример');write('amount','5000');write('date','2025-01-01');write('due','2025-02-01');await submit()
assert(q('.late'))
for(const amount of ['1000','1000','4000']){
 await text('Мне вернули');write('amount',amount);write('date','2025-02-01')
 w.confirm=s=>!s.includes('уже есть')
 await submit()
 if(q('.sheet'))await click('.sheet [aria-label="Закрыть"]')
}
w.confirm=()=>true
assert.equal(entries()[0].pay.length,2)
assert.equal(entries()[0].pay[1].amount,400000)
await text('Отменить','.v2 details button')
assert.equal(q('.v2 .block strong').textContent.replace(/\s/g,''),'1000,00₽')
await click('.tools [aria-label="Удалить"]')
assert(entries()[0].trash)
await text('Корзина · 1')
await text('Восстановить')
assert(!entries()[0].trash)
await click('[aria-label="Скрыть суммы"]');w.confirm=()=>false
await text('Мне вернули');assert(!q('.sheet'))
w.confirm=()=>true
await click('[aria-label="Показать суммы"]')
await text('Счета');await text('＋ Доход')
write('name','Доход');write('amount','1234,56');await submit()
await text('Счета');assert(q('.v2 details summary').textContent.includes('234,56'))
await text('День','nav button')
await click('header .primary');await fill('dialog input[maxlength="100"]','Тренировка');await click('dialog form .primary')
await text('Спорт','nav button')
await text('＋ Упражнение');write('name','Упражнение');write('sets',3);write('value',12);await submit()
await text('Цель на день');write('value',51);write('link',q('[name=link] option:last-child').value);await submit()
await text('+15');assert(q('.v2 h2').textContent.includes('51'))
assert(Object.entries(JSON.parse(w.localStorage.getItem('steady.web.v1.fallback21')).entries).some(([k,v])=>k.startsWith('d:')&&v.value))
await text('Еда','nav button')
await fill('.foodForm input[placeholder="ккал"]','350')
await fill('.foodForm .macros input','12,5');await click('.foodForm .primary')
assert(q('.nutrition').textContent.includes('12,5 г'))
await click('.fab');await text('Защита');write('pin','123456');write('again','123456');await submit();await new Promise(r=>setTimeout(r,600))
await click('.sheet [aria-label="Закрыть"]')
await click('.fab');await text('Заметка','.sheet button');write('name','Черновик')
w.dispatchEvent(new w.Event('pagehide'));await wait();assert(q('.lock'))
q('.lock input').value='123456';await click('.lock button');await new Promise(r=>setTimeout(r,600));assert.equal(q('.sheet textarea').value,'Черновик')
await click('.sheet [aria-label="Закрыть"]')
let msg=''
w.alert=s=>msg=s
const raw=JSON.parse(w.localStorage.getItem('steady.web.v1.fallback21'));raw.app='steady'
Object.values(raw.entries).find(x=>x.value?.pay?.length).value.pay[0].date='2099-01-01'
await w.importPlan({size:3000,text:async()=>JSON.stringify(raw)})
assert(msg.includes('будущую'),msg)
console.log('PASS payment duplicate, undo, trash, privacy, accounts, sports, macros, lock, future import')
})().catch(err=>{console.error(err,q('.sheet')?.textContent?.slice(0,200),q('main')?.textContent.slice(0,540));process.exitCode=1}).finally(()=>w.close())
