// Network-first document navigation. Never cache sessions, game code, saves or models.
const cacheName='eden-reconnect-v1';
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(['/offline.html','/eden-192.png']);
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('eden-reconnect-')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.pathname==='/eden-192.png'||(e.request.mode==='navigate'&&['/','/index.html'].includes(url.pathname))){
    e.respondWith(fetch(e.request).catch(async()=>{
      const cache=await caches.open(cacheName);
      return await cache.match(url.pathname==='/eden-192.png'?url.pathname:'/offline.html')||Response.error();
    }));
  }
});
