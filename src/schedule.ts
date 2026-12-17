export type Habit={id:string,name:string,part:number,start:string,once?:boolean,from?:string,origin?:string,voided?:boolean,end?:string,pauses?:[string,string][],partHistory?:Record<string,number>,schedule?:Record<string,number[]>}
export const all=[0,1,2,3,4,5,6]
export function weekdays(h:Habit,s:string){
 const key=Object.keys(h.schedule||{}).filter(k=>k<=s).sort().pop()
 return key?h.schedule![key]:all
}
export function scheduled(h:Habit,s:string){
 return (!h.once||s===h.start)&&s>=h.start&&(!h.end||s<h.end)&&!h.pauses?.some(([a,b])=>a<=s&&s<b)&&weekdays(h,s).includes((new Date(s+'T12:00:00').getDay()+6)%7)
}
export function restore(h:Habit,today:string):Habit{
 const pauses:[string,string][]=[...(h.pauses||[])]
 if(h.end&&h.end<today)pauses.push([h.end,today])
 return {...h,pauses,end:undefined}
}
export function partOn(h:Habit,s:string){
 const key=Object.keys(h.partHistory||{}).filter(k=>k<=s).sort().pop()
 return key?h.partHistory![key]:h.part
}
export function withPartHistory(h:Habit,prior:Habit|undefined,today:string):Habit{
 if(!prior||prior.part===h.part)return h
 return {...h,partHistory:{[prior.start]:prior.part,...prior.partHistory,[today]:h.part}}
}
