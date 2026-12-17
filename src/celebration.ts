type Tier='ultra'|'task'|'section'|'day'
export function level(plan:{id:string,part:number}[],part:number,checked:(id:string)=>boolean):Tier{
 if(plan.length&&plan.every(h=>checked(h.id)))return 'day'
 const group=plan.filter(h=>h.part===part)
 return group.length&&group.every(h=>checked(h.id))?'section':'task'
}
let stop:()=>void=()=>{}
export function clearEffect(){stop()}
export function fireworks(tier:Tier,anchor?:DOMRect){
 stop()
 if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio||1,2,1800/Math.max(w,h))
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(!ctx)return
 canvas.setAttribute('aria-hidden','true')
 canvas.dataset.celebration=tier
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:2147483646;pointer-events:none;'
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 ctx.scale(ratio,ratio)
 document.body.appendChild(canvas)
 const cats=document.documentElement.dataset.theme==='cats'
 const accent=getComputedStyle(document.documentElement).getPropertyValue('--btn').trim()||'#7656da'
 const colors=[accent,'#ffb527','#f56776','#0fc6a2','#9573ff','#ff8233','#55befa']
 const duration=tier==='ultra'?3390:tier==='day'?1950:tier==='section'?1190:620
 const cx=anchor?anchor.left+anchor.width/2:w*.5,cy=anchor?anchor.top+anchor.height/2:h*.56
 const size=Math.min(w,h,630)
 const sparks:{x:number,y:number,delay:number,life:number,vx:number,vy:number,r:number,color:string,kind:number}[]=[]
 function burst(x:number,y:number,delay:number,n:number,radius:number,small=false){
  const angle=Math.random()*6
  for(let i=0;i<n;i++){
   const a=angle+Math.PI*2*i/n, speed=radius*(.54+.46*Math.random())
   sparks.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,delay,life:(small?410:720)+Math.random()*(small?175:270),r:(small?2:3)+Math.random()*3,color:colors[i%colors.length],kind:small?1:i%9===1&&cats?3:i%5===0?1:i%3===0?2:0})
  }
 }
 burst(cx,cy,0,12,56,true)
 if(tier!=='task'){
  burst(w*.17,h*.32,10,32,size*.33)
  burst(w*.83,h*.43,180,32,size*.35)
 }
 if(tier==='ultra'){
  const ring=[[.09,.12],[.91,.12],[.94,.76],[.06,.76],[.5,.08],[.5,.93],[.08,.46],[.92,.46],[.24,.23],[.76,.23],[.21,.86],[.79,.86]]
  ring.forEach(([x,y],i)=>burst(x*w,y*h,260+i*178,36,size*.43))
 }
 if(tier==='day'||tier==='ultra'){
  burst(w*.49,h*.17,360,46,size*.39)
  burst(w*.25,h*.65,650,34,size*.34)
  burst(w*.77,h*.6,870,38,size*.4)
 }
 const start=performance.now()
 let frame=0
 function remove(){
  cancelAnimationFrame(frame);canvas.remove()
  document.removeEventListener('visibilitychange',remove)
  if(stop===remove)stop=()=>{}
 }
 stop=remove
 document.addEventListener('visibilitychange',remove)
 function draw(time:number){
  const t=Math.max(0,time-start)
  if(t>=duration){remove();return}
  ctx!.clearRect(0,0,w,h)
  if(t<560){
   const f=t/560
   ctx!.save()
   ctx!.globalAlpha=.48*Math.sin(Math.PI*Math.sqrt(f))
   ctx!.shadowColor=cats?'#ff8b36':accent
   ctx!.shadowBlur=32*ratio
   ctx!.strokeStyle=ctx!.shadowColor;ctx!.lineWidth=14
   ctx!.strokeRect(-6,-6,w+12,h+12)
   ctx!.globalAlpha=.8*(1-f)
   ctx!.shadowBlur=0;ctx!.lineWidth=3*(1-f)
   ctx!.beginPath();ctx!.arc(cx,cy,12+45*(1-(1-f)**3),0,Math.PI*2);ctx!.stroke()
   ctx!.restore()
  }
  for(const s of sparks){
   const f=(t-s.delay)/s.life
   if(f<0||f>=1)continue
   const travel=1-(1-f)**3
   const dx=s.vx*travel,dy=s.vy*travel+size*.22*f*f*s.life/1000
   ctx!.save();ctx!.translate(s.x+dx,s.y+dy)
   ctx!.globalAlpha=Math.min(1,f*12,(1-f)*2.1)
   ctx!.fillStyle=ctx!.strokeStyle=s.color
   const r=s.r*(1-.42*f)
   if(s.kind===0){
    ctx!.lineWidth=r*.76;ctx!.lineCap='round'
    ctx!.beginPath();ctx!.moveTo(0,0);ctx!.lineTo(-s.vx*.15*(1-f)**2,-s.vy*.15*(1-f)**2-r);ctx!.stroke()
   }else if(s.kind===1){
    ctx!.rotate(f*2)
    ctx!.beginPath()
    for(let i=0;i<8;i++){const a=i*Math.PI/4,d=r*(i%2?.48:1.75);ctx!.lineTo(d*Math.cos(a),d*Math.sin(a))}
    ctx!.closePath();ctx!.fill()
   }else if(s.kind===2){
    ctx!.rotate(f*9);ctx!.fillRect(-r/2,-r,r,2*r)
   }else{
    ctx!.rotate(s.vx*.005+f-.5)
    for(const [x,y,k] of [[0,.5,1.05],[-1.2,-.55,.46],[-.44,-1.2,.46],[.44,-1.2,.46],[1.2,-.55,.46]]){
     ctx!.beginPath();ctx!.arc(x*r,y*r,k*r,0,Math.PI*2);ctx!.fill()
    }
   }
   ctx!.restore()
  }
  frame=requestAnimationFrame(draw)
 }
 frame=requestAnimationFrame(draw)
}
