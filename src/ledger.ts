export const currencies=['RUB','USD','EUR','AED','TRY','KZT','GBP','CNY','GEL','KGS','UZS']
export function cents(v:string){
 const m=/^(\d{1,12})(?:[,.](\d{1,2}))?$/.exec(v.trim().replace(/[ \u00a0\u202f]/g,''))
 if(!m)throw Error('Введите сумму с точностью до сотых.')
 const n=Number(m[1])*100+Number((m[2]||'').padEnd(2,'0'))
 if(!n)throw Error('Сумма должна быть больше нуля.')
 return n
}
export function money(v:number|bigint,c:string){
 const n=BigInt(v),a=n<0n?-n:n
 return (n<0n?'−':'')+(a/100n).toLocaleString('ru-RU')+','+String(a%100n).padStart(2,'0')+' '+({RUB:'₽',EUR:'€',USD:'$'}[c]||c)
}
export function left(r){return r.pay.reduce((n,p)=>n-p.amount,r.amount)}
export function summary(rows,c){
 const sum=k=>rows.filter(r=>r.kind===k&&r.currency===c).reduce((a,r)=>a+BigInt(left(r)),0n)
 const incoming=sum('in'),outgoing=sum('out')
 return {incoming,outgoing,net:incoming-outgoing}
}
const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>='1900-01-01'&&d<='9999-12-31'&&new Date(d+'T12:00Z').toISOString().slice(0,10)===d
const validAmount=n=>Number.isSafeInteger(n)&&n>0&&n<1e14
export function check(r){
 if(r===null)return
 const fail=()=>{throw Error('Проверьте значения и дату.')}
 if(!r||!validDate(r.date)||typeof r.name!=='string'||!r.name.trim()||r.name.length>5000)fail()
 switch(r.kind){
 case 'out':case 'in':case 'expense':
 if(!currencies.includes(r.currency)||!validAmount(r.amount)||typeof r.memo!=='string'||!Array.isArray(r.pay)||r.kind==='expense'&&r.pay.length||r.due!==''&&(!validDate(r.due)||r.due<r.date))fail()
 let n=r.amount
 for(const p of r.pay){
 if(!validAmount(p.amount)||!validDate(p.date)||p.date<r.date||typeof p.memo!=='string')fail()
 n-=p.amount
 if(n<0)throw Error('Платёж превышает остаток долга.')
 }
 break
 case 'note':if(typeof r.tag!=='string'||typeof r.pin!=='boolean')fail();break
 case 'goal':if((r.due!==''&&!validDate(r.due))||typeof r.unit!=='string'||![r.start,r.target,r.value].every(Number.isFinite)||r.start===r.target)fail();break
 case 'sport':if(!Number.isInteger(r.sets)||r.sets<1||r.sets>999||!Number.isInteger(r.value)||r.value<1||r.value>99999)fail();break
 case 'water':case 'weight':case 'sleep':if(!Number.isFinite(r.value)||r.value<=0||r.value>(r.kind==='sleep'?24:99999))fail();break
 default:fail()
 }
}
