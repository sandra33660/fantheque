// Cache du shell seulement. Ne jamais mettre en cache requêtes avec
// paramètres de partage ni données Supabase, ni un HTML pour une ressource JS.
const CACHE = "fantheque-v6";
const root = new URL("./", self.location.href);
const absolute = path => new URL(path,root).href;

self.addEventListener("install", e => {
  e.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const precache=await fetch(absolute("precache.json"),{cache:"reload"});
    if(!precache.ok)throw new Error("Liste des ressources indisponible.");
    const assets=await precache.json();
    const paths=["./","index.html","manifest.webmanifest","icons/icon-192.png","icons/icon-512.png",...assets];
    await cache.addAll(paths.map(path=>new Request(absolute(path),{cache:"reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("fantheque-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const request=e.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return;
  if(url.search && request.mode!=="navigate")return;
  const navigation=request.mode==="navigate";
  const cacheable=navigation ? !url.search : url.pathname.startsWith(new URL("assets/",root).pathname)||["manifest.webmanifest","recolte.js","icons/icon-180.png","icons/icon-192.png","icons/icon-512.png"].some(p=>url.href===absolute(p));
  if(!cacheable&&!navigation)return;
  e.respondWith(fetch(request).then(response=>{
    if(response.ok && cacheable){
      const copy=response.clone();
      e.waitUntil(caches.open(CACHE).then(c=>c.put(navigation?absolute("index.html"):request,copy)));
    }
    return response;
  }).catch(async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(navigation?absolute("index.html"):request)||Response.error();
  }));
});
