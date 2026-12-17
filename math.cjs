const assert=require('node:assert/strict')
function load(entry){
 const mod={}
 const {outputFiles}=require('esbuild').buildSync({entryPoints:['src/'+entry],bundle:true,write:false,platform:'node',packages:'external'})
 new Function('module','require','window','crypto',outputFiles[0].text)(mod,require,{},require('node:crypto').webcrypto)
 return mod.exports
}
const {summary,check,left,cents,money}=load('ledger.ts')
const {seal,unseal}=load('privacy.tsx')
for(const x of ['','0','-1','1,234','1e4','Infinity'])assert.throws(()=>cents(x))
const debt={kind:'in',currency:'RUB',name:'test',date:'2026-02-01',memo:'',due:'',amount:cents('0.30'),pay:[{date:'2026-02-02',memo:'',amount:cents('0,1')}]}
check(debt);assert.equal(left(debt),20)
assert.throws(()=>check({...debt,pay:[{...debt.pay[0],amount:31}]}))
const rows=[debt,{...debt,currency:'EUR'},{...debt,kind:'out',amount:41}]
assert.equal(summary(rows,'RUB').net,-11n);assert.equal(summary(rows,'EUR').net,20n)
assert.equal(money(-11n,'RUB'),'−0,11 ₽')
;(async()=>{
 const raw=JSON.stringify({entries:rows,name:'Проверка'})
 const secret=JSON.parse(await seal(raw,'test password'))
 assert.equal(await unseal(secret,'test password'),raw)
 await assert.rejects(unseal(secret,'wrong password'))
 secret.content='!!'
 await assert.rejects(unseal(secret,'test password'))
 console.log('PASS currencies, rounding, backup')
})()
