const version='gsc-planner-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(cache=>cache.addAll(['./','./index.html','./icon.svg','./manifest.webmanifest']))));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(!url.href.startsWith(self.registration.scope)||e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
