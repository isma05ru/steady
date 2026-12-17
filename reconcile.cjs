const assert=require('node:assert/strict')
// Run from checkout with Node, esbuild and jsdom installed.
const fs=require('node:fs'),req=require('node:module').createRequire(process.cwd()+'/package.json')
const {outputFiles}=req('esbuild').buildSync({entryPoints:['src/ledger.ts'],bundle:true,write:false,platform:'node'})
const mod={}
new Function('module',outputFiles[0].text)(mod)
const {summary,cents,left,check,currencies}=mod.exports
const {merge}=new Function('window',fs.readFileSync('src/sync.js','utf8')+';return {merge}')({checkExtra:check})
let seed=101
const rand=n=>{seed=seed*16807%2147483647;return seed%n}
const debt={kind:'in',currency:'RUB',date:'2025-01-01',name:'A',amount:1000000,due:'',memo:'',pay:[]}
const payment=amount=>({date:'2025-02-01',amount,memo:''})
const rows=[],expected={}
let count=0
for(let i=0;i<10000;i++){
 const currency=currencies[rand(11)],kind=['out','in','expense'][rand(3)]
 const units=BigInt(rand(1000000))*1000000n+BigInt(rand(1000000)),fraction=String(1+rand(99)).padStart(2,'0')
 let balance=units*100n+BigInt(fraction)
 const r={...debt,currency,kind,pay:[],amount:cents(units.toString()+(i%2?',':'.')+fraction)}
 assert.equal(BigInt(r.amount),balance)
 if(kind!=='expense'){
 for(let j=0;j<4&&balance;j++){const v=balance*BigInt(rand(101))/100n;if(!v)break;balance-=v;r.pay.push(payment(Number(v)));count++}
 if(i%5===0&&balance){r.pay.push(payment(Number(balance)));count++;balance=0n}
 assert.throws(()=>check({...r,pay:[...r.pay,payment(Number(balance+1n))]}))
 }
 check(r);assert.equal(BigInt(left(r)),balance)
 const b=expected[currency]??={incoming:0n,outgoing:0n}
 if(kind==='in')b.incoming+=balance
 if(kind==='out')b.outgoing+=balance
 rows.push(r)
}
for(const c of currencies){const b=expected[c];assert.deepEqual(summary(rows,c),{...b,net:b.incoming-b.outgoing})}
console.log('PASS',rows.length,'records',count,'payments',currencies.length,'currencies')
assert.throws(()=>cents('1 2,3 4'))
assert.equal(cents('1 200,01'),120001)
const {reconcile,normalise}=new Function('window',fs.readFileSync('src/sync.js','utf8')+';'+fs.readFileSync('src/reconcile.js','utf8')+';return {reconcile,normalise}')({checkExtra:check})
const id='x:'+'a'.repeat(32)
const db=value=>normalise({version:1,entries:{[id]:{stamp:'1700000000000:test',value}}})
const a=db({...debt,pay:[payment(200000)]}),b=db({...debt,pay:[payment(300000)]})
const combine=(a,b)=>reconcile(a,b).conflicts[0]?.union||a.entries[id].value
const both=combine(a,b)
assert.equal(left(both),500000)
assert.equal(left(combine(db(both),a)),500000)
const undo={...both,pay:both.pay.slice(1),cancelled:[both.pay[0].uid]}
assert.equal(left(combine(db(undo),db(both))),700000)
assert.equal(reconcile(db(null),a).conflicts[0].b.amount,1000000)
assert.equal(reconcile(a,db({...debt,pay:[payment(900000)]})).conflicts[0].union,undefined)
console.log('PASS snapshots, conflict, reimport, reversal, overpayment, input')
