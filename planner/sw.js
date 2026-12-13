const version='gsc-planner-11';
const assets=['./','./index.html','./invoice.js?v=4','./finance.js?v=4','./vault.js?v=3','./pdf-lib.min.js','./icon.svg','./manifest.webmanifest'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(version);await cache.addAll(assets);await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const names=await caches.keys();await Promise.all(names.filter(name=>name.startsWith('gsc-planner-')&&name!==version).map(name=>caches.delete(name)));await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(url.origin!==self.location.origin||request.method!=='GET')return;
 if(request.mode==='navigate'){
  event.respondWith((async()=>{const cache=await caches.open(version);try{const response=await fetch(request);if(response.ok)await cache.put('./index.html',response.clone());return response}catch{return await cache.match(request)||await cache.match('./index.html')||new Response('Planner unavailable offline.',{status:503,headers:{'Content-Type':'text/plain'}})}})());
  return;
 }
 event.respondWith((async()=>{const cache=await caches.open(version),cached=await cache.match(request,{ignoreSearch:true});if(cached){fetch(request).then(response=>{if(response.ok)cache.put(request,response.clone())}).catch(()=>{});return cached}try{const response=await fetch(request);if(response.ok)await cache.put(request,response.clone());return response}catch{return new Response('',{status:503})}})());
});
