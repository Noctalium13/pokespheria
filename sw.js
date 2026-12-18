const CACHE='living-dex-shell-v116';
const SCRIPT='./tcg-browser.js?v=b9ed2730';
const ASSETS=[SCRIPT,'./tcg-catalog.js','./tcg-sync.js','./assets/explorer/places.json','./assets/explorer/scenes.webp','./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./assets/pokespheria-logo.png','./assets/explorer/categories.svg'];
const urlFor=path=>new URL(path,self.registration.scope).href;
const scripts=new Set([SCRIPT,'./tcg-catalog.js','./tcg-sync.js'].map(urlFor));
const start=urlFor('./'),index=urlFor('./index.html');

self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await cache.addAll(ASSETS.map(path=>new Request(urlFor(path),{cache:'reload'})));
 await self.skipWaiting();
})()));

self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();
 await Promise.all(names.filter(k=>k.startsWith('living-dex-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));

// Revalidate the page and its executable dependencies together on each opening.
// Only store successful application responses, never a redirected sign-in page.
async function fresh(request,key){
 const cache=await caches.open(CACHE);
 let response;
 try{response=await fetch(request,{cache:'no-cache'})}
 catch(error){const saved=await cache.match(key);if(saved)return saved;throw error}
 if(response.status>=500)return await cache.match(key)||response;
 const type=response.headers.get('content-type')||'';
 if(response.ok&&!response.redirected&&(key===index?type.includes('text/html'):type.includes('javascript'))){
  try{await cache.put(key,response.clone())}catch{/* The online page remains usable if storage is full. */}
 }
 return response;
}
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin)return;
 const path=url.origin+url.pathname;
 if(request.mode==='navigate'&&(path===start||path===index)){
  event.respondWith(fresh(request,index));return;
 }
 if(scripts.has(request.url)){
  event.respondWith(fresh(request,request.url));return;
 }
 event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(request)||fetch(request)));
});
