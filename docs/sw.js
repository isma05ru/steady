const key='steady-app-v2.1.0'
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(key)
 await c.addAll(['./','./icon.png','./steady-180.png','./steady-192.png','./manifest.webmanifest'].map(path=>new Request(path,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
  const cache=await caches.open(key)
  const fallback=async()=>await cache.match(req)||(req.mode==='navigate'?await cache.match('./'):null)
  try{
   const r=await fetch(req,{cache:'no-cache'})
   if(!r.ok)return await fallback()||r
   return r
  }catch{return await fallback()||Response.error()}
 })())
})
