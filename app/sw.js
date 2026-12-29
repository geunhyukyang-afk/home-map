const V='v105.878.333d1a076ad9';
const name='couple-home-map-'+V;
const scope=self.registration.scope;
const shell=['./','index.html','core.js','priv/core.js','priv/budget.js','priv/finder.js','priv/watch.js','priv/home.js','priv/notice.js','priv/kmap.js','priv/boot.js','faq.js','open-feed.js','big.css','pick-share.js','shop-info.js','shop-base.js','carry.js','perks.js','keep.js','keep-ui.js','draft-keep.js','terms.js','rules.js','loan.js','buy-fee.js','wish.js','deal.js','home-facts.js','apply-facts.js','pick.js','compare.js','town.js','trip.js','map-more.js','arrive.js','sheet.js','record-hub.js','share-in.js','date-media.js','date-budget.js','date-course.js','date-promise.js','date-track.js','grade.js','shop-photos.js','shop-rate.js','weather-food.js','trend.js','meal.js','taste.js','anniv-card.js','two-home.js','live.js','benefits.js','news.js','card-fit.js','sub-score.js','insurance.js','tax.js','tax-ui.js','deed.js','deed-ui.js','rent-guide.js','firebase-config.js','fonts/pretendard.css','manifest.webmanifest','manifest.json','icons/icon-192.png','icon.jpg',
 'icons/icon-192-brand-v67.png','icons/icon-512-brand-v67.png','icons/maskable-512-brand-v67.png','icons/icon-brand-v67.svg','icons/apple-180-brand-v67.png','icons/favicon-16-brand-v67.png','icons/favicon-32-brand-v67.png','icons/favicon-48-brand-v67.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 await c.addAll(shell.filter(p=>p!=='index.html').map(p=>new Request(new URL(p,scope),{cache:'no-cache'})));
 await c.put(new URL('index.html',scope),await c.match(new URL('./',scope)));
 await self.skipWaiting()
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys()){
  if(k.startsWith('couple-home-map-')&&k!==name)await caches.delete(k);
  if(['v99','v100'].includes(k)){const c=await caches.open(k);for(const r of await c.keys())if(r.url.startsWith(scope))await c.delete(r)}
 }
 await self.clients.claim()
})()));
// 저장된 것과 같은 판을 연 창. 그 창의 파일도 저장된 것을 써서 빠르고, 판이 섞이지 않는다.
const same=new Set(),WAIT=1200;
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 // 다른 앱에서 공유받아 열 때는 그 글과 링크를 서버로 보내지 않는다. 화면은 주소에서 직접 읽는다.
 if(r.method==='GET'&&r.mode==='navigate'&&r.url.startsWith(scope)&&['share_title','share_text','share_url'].some(k=>u.searchParams.has(k))){
  e.respondWith(fetch(scope,{cache:'no-cache'}).catch(async()=>await (await caches.open(name)).match(scope)||Response.error()));return
 }
 if(r.method!=='GET'||!r.url.startsWith(scope)||u.search||r.headers.has('Authorization'))return;
 const rel=r.url.slice(scope.length),page=r.mode==='navigate',own=['','index.html',...shell].includes(rel);
 if(!own&&! /^(nat|data|icons)\//.test(rel))return;
 // 서버에 바뀌었는지 늘 묻고, 그대로면 받아 둔 것을 쓴다.
 const net=fetch(r,{cache:r.cache==='reload'?'reload':'no-cache'});
 e.respondWith((async()=>{
 const c=await caches.open(name);
 if(own&&!page&&same.has(e.clientId)){const m=await c.match(r);if(m){net.catch(()=>{});return m}}
 try{
  if(page){
   const m=await c.match(r);
   if(m){
    // 글까지 다 받은 때만 새 화면을 쓴다. 늦으면 저장된 화면을 열고, 새 판은 설치가 끝난 다음에 쓴다.
    const whole=net.then(async a=>{const b=await a.clone().blob();return {a,b}});
    e.waitUntil(whole.catch(()=>{}));
    const got=await Promise.race([whole,new Promise(z=>setTimeout(z,WAIT,null))]);
    if(e.resultingClientId&&(!got||got.a.ok&&await got.b.text()===await m.clone().text()))same.add(e.resultingClientId);
    return got?got.a:m
   }
  }
  const a=await net;
  // 앱 파일은 설치할 때 한꺼번에 저장한 것만 쓴다.
  if(!own&&a.ok&&!a.redirected&&!/no-store|private/i.test(a.headers.get('cache-control')||''))await c.put(r,a.clone()).catch(()=>{});
  return a
 }catch{ return await c.match(r)||Response.error() }
 })())
})
