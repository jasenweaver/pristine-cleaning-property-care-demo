const version='gsc-planner-10';
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(['./','./index.html','./invoice.js?v=4','./finance.js?v=4','./vault.js?v=3','./pdf-lib.min.js','./icon.svg','./manifest.webmanifest']))));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).catch(()=>caches.open(version).then(cache=>cache.match(e.request,{ignoreSearch:true}))));
});
