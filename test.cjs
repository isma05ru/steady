const {JSDOM}=require('jsdom'),assert=require('node:assert/strict')
let dom=new JSDOM(require('fs').readFileSync('docs/index.html','utf8'),{url:'https://test.invalid/steady/',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.localStorage.setItem('disciplina.web.v1','original');w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLDialogElement.prototype.showModal=function(){this.open=true}; w.HTMLDialogElement.prototype.close=function(){this.open=false};w.scrollTo=()=>{}; w.confirm=()=>true}})
const w=dom.window,d=w.document,q=s=>d.querySelector(s),wait=()=>new Promise(r=>setTimeout(r,90))
const click=async s=>{assert(q(s),s);q(s).click();await wait()}
const fill=async (s,v)=>{let el=q(s);Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()}
;(async()=>{await wait();await wait(); console.log(q('main')?.textContent.slice(0,240));await click('.dailyFood');const kcal='.foodForm input[placeholder="ккал"]';await fill(kcal,'350');await click('.foodForm .primary'); assert(q('.foodTotal').textContent.includes('350'));assert(w.localStorage.getItem('steady.web.v1.fallback21').includes('350'));await click('.foodLine button:first-child');await fill(kcal,'410');await click('.foodForm .primary');for(let i=2;i<=4;i++){await click('.nutrition .views button:nth-child('+i+')');assert(q('.foodTotal').textContent.includes('410'))}await click('.foodLine button:last-child');assert(!q('.foodLine'));assert.equal(w.localStorage.getItem('disciplina.web.v1'),'original');console.log('PASS')})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>w.close())
const {outputFiles}=require('esbuild').buildSync({entryPoints:['src/food.tsx'],bundle:true,write:false,platform:'node',packages:'external'})
const food={}
new Function('module','require',outputFiles[0].text)(food,require)
const rows=['2026-12-27','2026-12-28','2027-01-03','2027-01-03','2027-01-04','2024-02-29'].map((date,i)=>({date,kcal:100*(i+1)}))
assert.deepEqual(food.exports.totals(rows,'2027-01-01',1),{start:'2026-12-28',end:'2027-01-03',sum:900,avg:450,days:2})
assert.equal(food.exports.totals(rows,'2024-02-02',2).sum,600)
