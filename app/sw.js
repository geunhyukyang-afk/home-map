const V='v104.64.ca07a9ff0a01';
const name='couple-home-map-'+V;
const scope=self.registration.scope;
const shell=['./','index.html','manifest.webmanifest','icons/icon-192.png','icon.jpg'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 await c.addAll(shell.map(p=>new Request(new URL(p,scope),{cache:'reload'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()){
  if(k.startsWith('couple-home-map-')&&k!==name)await caches.delete(k);
  if(['v99','v100'].includes(k)){const c=await caches.open(k);for(const r of await c.keys())if(r.url.startsWith(scope))await c.delete(r)}
 }
 await self.clients.claim()
})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||!r.url.startsWith(scope)||u.search||r.headers.has('Authorization'))return;
 const rel=r.url.slice(scope.length);
 if(!['','index.html',...shell].includes(rel)&&! /^(nat|data|icons)\//.test(rel))return;
 e.respondWith((async()=>{
 const c=await caches.open(name);
 try{
  const a=await fetch(r,{cache:r.mode==='navigate'||r.cache==='reload'?'reload':'no-cache'});
  if(a.ok&&!a.redirected&&!/no-store|private/i.test(a.headers.get('cache-control')||''))await c.put(r,a.clone()).catch(()=>{});
  return a
 }catch{ return await c.match(r)||Response.error() }
 })())
})
