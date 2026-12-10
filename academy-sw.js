const CACHE_NAME='academy-shell-v2';
self.addEventListener('install',()=>{
 // Deliberately do not cache/replace the app shell or call skipWaiting while
 // this worker is waiting: the currently active version must remain untouched.
});
self.addEventListener('message',event=>{
 if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys();
  await Promise.all(names.filter(name=>name.startsWith('academy-shell-')&&name!==CACHE_NAME).map(name=>caches.delete(name)));
  // Refresh the offline shell only after this worker has become active.
  const cache=await caches.open(CACHE_NAME);
  try{await cache.add(new Request('./',{cache:'reload'}));}catch(error){console.warn('به‌روزرسانی نسخه آفلاین آکادمی انجام نشد:',error);}
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{
   const cache=await caches.open(CACHE_NAME);
   try{
    const response=await fetch(request);
    if(response&&response.ok)await cache.put(request,response.clone());
    return response;
   }catch(error){
    return (await cache.match(request))||(await cache.match('./'))||Response.error();
   }
  })());
 }
});
