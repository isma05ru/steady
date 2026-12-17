export const currencies=['RUB','USD','EUR','AED','TRY','KZT','GBP','CNY','GEL','KGS','UZS']
export function cents(v:string){
 if(!/^(?:\d{1,12}|\d{1,3}(?:[ \u00a0\u202f]\d{3}){1,3})(?:[,.]\d{1,2})?$/.test(v.trim()))throw Error('Проверьте разделители и копейки.')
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
 if(r.history!==undefined&&(!Array.isArray(r.history)||!r.history.every(x=>typeof x==='string')))fail()
 if(r.trash!==undefined&&typeof r.trash!=='boolean')fail()
 if(r.photo!==undefined&&(typeof r.photo!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo)))fail()
 switch(r.kind){
 case 'income':case 'out':case 'in':case 'expense':
 if(r.account!==undefined&&typeof r.account!=='string')fail()

 if(r.cancelled!==undefined&&(!Array.isArray(r.cancelled)||!r.cancelled.every(x=>typeof x==='string')))fail()
 if(!currencies.includes(r.currency)||!validAmount(r.amount)||typeof r.memo!=='string'||!Array.isArray(r.pay)||['expense','income'].includes(r.kind)&&r.pay.length||r.due!==''&&(!validDate(r.due)||r.due<r.date))fail()
 let n=r.amount;const seen=new Set()
 for(const p of r.pay){
 if(!validAmount(p.amount)||!validDate(p.date)||p.date<r.date||typeof p.memo!=='string')fail()
 if(p.uid!==undefined){if(typeof p.uid!=='string'||seen.has(p.uid)||r.cancelled?.includes(p.uid))fail();seen.add(p.uid)}
 n-=p.amount
 if(n<0)throw Error('Платёж превышает остаток долга.')
 }
 break
 case 'target':if(!Number.isInteger(r.value)||r.value<1||r.value>999999||typeof r.link!=='string')fail();break
 case 'note':if(typeof r.tag!=='string'||typeof r.pin!=='boolean')fail();break
 case 'goal':if((r.due!==''&&!validDate(r.due))||typeof r.unit!=='string'||![r.start,r.target,r.value].every(Number.isFinite)||r.start===r.target)fail();break
 case 'sport':if(!Number.isInteger(r.sets)||r.sets<1||r.sets>999||!Number.isInteger(r.value)||r.value<1||r.value>99999)fail();break
 case 'water':case 'weight':case 'sleep':if(!Number.isFinite(r.value)||r.value<=0||r.value>(r.kind==='sleep'?24:99999))fail();break
 default:fail()
 }
}
