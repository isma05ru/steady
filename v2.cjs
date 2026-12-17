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
await wait();await wait();await text('Финансы')
for(const [i,n] of [['Мне должны','185000,01'],['Я должен','42000.02']]){
 await text('＋ '+i);write('name','Тест '+i);write('amount',n);await submit()
}
assert.equal(entries().length,2)
assert(q('.wallet b').textContent.replace(/\s/g,'').includes('142999,99'))
await text('Мне вернули');write('amount','185001');await submit();assert(q('.sheet [role=alert]').textContent.includes('превышает'))
write('amount','15000');await submit()
assert.equal(entries()[0].pay.length,1)
await text('Мне вернули');write('amount','170000,01');await submit()
await text('Закрытые');assert(d.body.innerText||q('main').textContent.includes('Погашено'))
await text('Отменить','.v2 details button');assert.equal(entries()[0].pay.length,1)
await click('.fab');await text('Заметка');write('name','Тестовая задача');await submit()
await text('В задачу ↗');assert.equal(q('dialog input[maxlength="100"]').value,'Тестовая задача')
await click('dialog form .primary');assert(q('.row'))
await text('Спорт');await text('＋ Упражнение');write('name','Приседания');write('sets',3);write('value',12);await submit()
assert(q('.v2 h2').textContent.includes('36'));await text('＋ Подход · 12 раз');assert(q('.v2 h2').textContent.includes('48'))
await text('Итоги');await text('Цели и здоровье ↗');await text('＋ Цель');write('name','Чтение');write('unit','книг');write('target',20);write('value',5);await submit();assert.equal(q('.v2 progress').value,25)
await click('.fab');await text('Вода');write('value',300);await submit();assert(q('.v2').textContent.includes('300 мл'))
assert.equal(JSON.parse(w.localStorage.getItem('steady.web.v1.fallback21')).entries['f:'+'a'.repeat(32)].value.kcal,300)
await click('.fab');await text('Защита');write('pin','123456');write('again','123456')
await submit();await new Promise(r=>setTimeout(r,500))
assert(w.localStorage.getItem('steady.pin.v2'))
w.dispatchEvent(new w.Event('pagehide'));await wait();assert(q('.lock'))
q('.lock input').value='123456';await click('.lock button');await new Promise(r=>setTimeout(r,500));assert(q('.dock'))
console.log('PASS v2',entries().length)
})().catch(err=>{console.error(err,q('.sheet')?.textContent?.slice(0,200),q('main')?.textContent.slice(0,390));process.exitCode=1}).finally(()=>w.close())
