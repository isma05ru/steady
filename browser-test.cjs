const fs=require('node:fs'),http=require('node:http'),os=require('node:os'),path=require('node:path')
const chrome=process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'steady-test-'))
async function probe(){
const post=(msg)=>fetch('/result',{method:'POST',body:msg})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const yes=(b,msg)=>{if(!b)throw Error(msg)}
try{
const stage=location.search
const q=s=>document.querySelector(s)
const press=async t=>{const el=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);yes(el,t);el.click();await sleep(200)}
window.confirm=()=>true
const set=(name,v)=>{q('.sheet [name='+name+']').value=v}
const load=async()=>{for(let i=0;i<80&&!q('.dailyFood');i++)await sleep(100);yes(q('.dailyFood'),'no data view '+document.body.innerText.slice(0,200))}
if(stage==='?encrypted'||stage==='?merged'){
 await sleep(350);q('.lock input').value='long test password';q('.lock button').click()
}
await load()
yes(document.documentElement.scrollWidth===393,'overflow home')
await press('Финансы')
const amount=()=>q('.wallet b').innerText.replace(/\s/g,'')
if(stage==='?merged'){
 yes(amount()==='5500,00₽','merge failed '+amount())
 return post('PASS migrated 2.0, old payment, new payment, reload, local encryption, 393px, conflict and restore')
}
if(stage==='?encrypted'){
 yes(amount()==='6500,00₽','encrypted data mismatch '+amount())
 yes(!localStorage.getItem('steady.web.v1'),'unencrypted original')
 const copy=JSON.parse(sessionStorage.original)
 copy.app='steady'
 Object.values(copy.entries)[0].value.pay.push({date:'2025-03-01',amount:100000,memo:''})
 window.alert=m=>post('FAIL '+m)
 window.importPlan(new Blob([JSON.stringify(copy)]))
 await sleep(350)
 const union=document.querySelectorAll('input[type=radio]')[2]
 yes(union,'missing import choice')
 union.click()
 await sleep(200)
 history.replaceState(null,'','?merged')
 await press('Применить')
 return
}
if(stage==='?again'){
 yes(amount()==='6500,00₽','reload '+amount())
 await window.vault.protect('long test password')
 location.search='encrypted'
 return
}
yes(amount()==='8000,00₽','old sums '+amount())
yes(localStorage.getItem('steady.web.v1')===sessionStorage.original,'original changed')
await press('Мне вернули');set('amount','1500');await press('Записать возврат')
yes(amount()==='6500,00₽','new payment failed '+document.body.innerText.slice(0,200))
for(const t of ['Люди','Календарь','Счета','Расходы','Заметки','Еда','Спорт','Итоги']){
 await press(t);yes(document.documentElement.scrollWidth===393,'overflow '+t)
}
location.search='again'
}catch(e){post('FAIL '+e.message)}
}
const setup=`if(!location.search){const entry={stamp:'1730000000000:test',value:{kind:'in',name:'Sample',date:'2025-01-01',currency:'RUB',amount:1000000,due:'',memo:'',pay:[{date:'2025-02-01',amount:200000,memo:''}]}};sessionStorage.original=JSON.stringify({version:1,entries:{['x:'+'a'.repeat(32)]:entry}});localStorage.setItem('steady.web.v1',sessionStorage.original)}`
const html=fs.readFileSync('docs/index.html','utf8').replace('<body>','<body><script>'+setup+'</script>').replace('</body>',()=>'<script>('+probe.toString()+')()</script></body>')
let child
function finish(msg){console.log(msg);child?.kill();server.close();process.exitCode=msg.startsWith('PASS')?0:1;clearTimeout(timeout)}
const server=http.createServer((r,s)=>{
 if(r.url==='/result'){let body='';r.on('data',x=>body+=x);r.on('end',()=>{s.end('ok');finish(body)});return}
 s.setHeader('content-type','text/html; charset=utf-8')
 s.end(r.url==='/'?'<iframe width="393" height="852" src="/test"></iframe>':r.url.startsWith('/test')?html:'')
})
const timeout=setTimeout(()=>finish('FAIL timeout'),30000)
server.listen(0,'127.0.0.1',()=>{child=require('node:child_process').spawn(chrome,['--headless','--disable-background-networking','--no-first-run','--user-data-dir='+dir,'http://127.0.0.1:'+server.address().port],{stdio:'ignore'})})
