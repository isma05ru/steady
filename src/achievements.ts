import {partOn,scheduled} from './schedule'
export type Prize={id:string,title:string,goal:string,level:number,limit:number,value:number,icon:string,earned:string}
export function awards(data:Record<string,any>,today:string){
 const days=new Map<string,Set<string>>(),habits=Object.keys(data).filter(k=>k.startsWith('h:')).map(k=>data[k])
 const byID=new Map(habits.map(h=>[h.id,h]))
 for(const k of Object.keys(data)){
  if(!k.startsWith('d:')||data[k]!==true)continue
  const [,s,id]=k.split(':'),h=byID.get(id)
  if(!h||s>today||s<h.start)continue
  if(!days.has(s))days.set(s,new Set())
  days.get(s)!.add(id)
 }
 const dates=[...days.keys()].sort(), milestones:Prize[]=[]
 const add=(id:string,title:string,goal:string,limit:number,level:number,icon='cup')=>milestones.push({id,title,goal,limit,level,icon,value:0,earned:''})
 add('total','В ритме','Десять выполненных задач',10,2,'star')
 add('total','Первый шаг','Первая отметка',1,0,'star')
 add('run','Искра','3 активных дня подряд',3,0,'fire')
 add('full','Идеальный день','Весь план за один день',1,2)
 add('trio','От рассвета до заката','Отметки утром, днём и вечером в одном плане',1,3,'sun')
 add('run','Бронзовый кубок','7 активных дней подряд',7,0)
 add('total','Коллекционер','50 отметок',50,1,'star')
 add('run','Серебряный кубок','14 активных дней подряд',14,1)
 add('same','Сила привычки','Одна привычка 21 раз подряд по плану',21,3,'fire')
 add('full','Семь побед','7 дней с полным планом',7,2,'sun')
 add('total','Сотня','100 отметок',100,2,'star')
 add('run','Золотой кубок','30 активных дней подряд',30,2)
 add('return','Снова в деле','Первая отметка после перерыва',1,4,'star')
 add('days','Марафон','50 активных дней за всё время',50,4,'fire')
 add('run','Аметистовый кубок','60 активных дней подряд',60,3)
 add('ultra','Ударная неделя','Семь полных дней подряд',7,4,'fire')
 add('run','Алмазный кубок','100 активных дней подряд',100,4)
 const stats:Record<string,number>={ultra:0,total:0,run:0,full:0,trio:0,same:0,return:0,days:0}
 const chains=new Map<string,[number,number]>()
 let last=0,streak=0,previousFull=0,perfectRun=0
 for(const s of dates){
  const marks=days.get(s)!,day=Date.parse(s)/86400000
  if(stats.days&&day-last>1)stats.return=1
  streak=day===last+1?streak+1:1
  last=day
  stats.run=Math.max(stats.run,streak)
  stats.total+=marks.size;stats.days++
  const parts=new Set<number>()
  for(const id of marks){
   parts.add(partOn(byID.get(id),s))
   const prev=chains.get(id)
   let length=1
   if(prev){
    let continuous=true
    for(let d=prev[0]+1;d<day;d++){
     if(scheduled(byID.get(id),new Date(d*86400000).toISOString().slice(0,10))){continuous=false;break}
    }
    if(continuous)length=prev[1]+1
   }
   chains.set(id,[day,length]);stats.same=Math.max(stats.same,length)
  }
  if(parts.size===3)stats.trio=1
  const plan=habits.filter(h=>scheduled(h,s))
  if(plan.length&&plan.every(h=>marks.has(h.id))){
   stats.full++
   perfectRun=previousFull+1===day?perfectRun+1:1
   previousFull=day
   stats.ultra=Math.max(stats.ultra,perfectRun)
  }
  for(const p of milestones){
   p.value=stats[p.id]
   if(!p.earned&&p.value>=p.limit)p.earned=s
  }
 }
 if(Date.parse(today)/86400000-last>1)streak=0
 return {streak,best:stats.run,active:dates.length,marks:stats.total,prizes:milestones,count:milestones.filter(p=>p.earned).length}
}
export function plural(n:number){
 return n%100>=11&&n%100<=14?'дней':n%10===1?'день':[2,3,4].includes(n%10)?'дня':'дней'
}
