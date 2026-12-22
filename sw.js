const CACHE_NAME='pdfway-shell-v14';
const APP_SHELL=['./','./index.html','./styles.css','./pdfway-extras.css','./app.js','./pdfway-extras.js','./assistant-widget.js','./auth.js','./supabase-config.js','./manifest.webmanifest','./icons/icon.svg'];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const results=await Promise.allSettled(APP_SHELL.map(path=>cache.add(path)));
    const failed=results
      .map((result,index)=>result.status==='rejected'?APP_SHELL[index]:null)
      .filter(Boolean);
    if(failed.length) console.warn('[PDFWay] Some optional app-shell assets were not cached:',failed);
  })());
});

self.addEventListener('message',event=>{
  if(event.data&&event.data.type==='SKIP_WAITING')self.skipWaiting();
});

self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(
    keys.filter(key=>key.startsWith('pdfway-shell-')&&key!==CACHE_NAME).map(key=>caches.delete(key))
  )).then(()=>self.clients.claim()));
});

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  const shellPaths=new Set(APP_SHELL.map(path=>new URL(path,self.registration.scope).pathname));
  if(request.mode==='navigate'||shellPaths.has(url.pathname)){
    event.respondWith(fetch(request).then(response=>{
      if(response&&response.ok){
        const copy=response.clone();
        event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.put(request,copy)));
      }
      return response;
    }).catch(async()=>{
      const cached=await caches.match(request);
      return cached||caches.match(new URL('./index.html',self.registration.scope).href);
    }));
  }
});
