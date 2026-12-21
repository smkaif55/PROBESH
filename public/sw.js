const cacheName='probesh-public-5.3'
const shell=['/','/index.html','/style.css','/demo.js','/match.js','/dates.js','/planner.js','/catalogue.js','/profile.js','/gate.svg','/campus.svg','/app.webmanifest','/gate192.png','/gate512.png','/manrope.woff2','/hind.woff2','/cormorant.woff2']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys()) if(name.startsWith('probesh-public-') && name!==cacheName) await caches.delete(name)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(event.request.method!=='GET'||url.origin!==location.origin||!shell.includes(url.pathname)) return
  if(url.search && event.request.mode!=='navigate') return
  event.respondWith(fetch(event.request).catch(async()=>{
    const cache=await caches.open(cacheName)
    return await cache.match(url.pathname) ?? Response.error()
  }))
})
