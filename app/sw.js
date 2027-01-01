const V='v105.982.1859ea124ee7';
const name='couple-home-map-'+V;
const scope=self.registration.scope;
const shell=['./','index.html','core.js','priv/core.js','priv/budget.js','priv/finder.js','priv/watch.js','priv/home.js','priv/notice.js','priv/kmap.js','priv/boot.js','faq.js','open-feed.js','big.css','style.css','pick-share.js','my-spot.js','shop-info.js','shop-base.js','carry.js','perks.js','keep.js','keep-ui.js','draft-keep.js','photo-sort.js','terms.js','rules.js','loan.js','buy-fee.js','wish.js','deal.js','home-facts.js','apply-facts.js','pick.js','compare.js','town.js','trip.js','map-more.js','arrive.js','sheet.js','record-hub.js','share-in.js','list-in.js','date-media.js','date-budget.js','date-course.js','date-promise.js','date-track.js','grade.js','shop-photos.js','shop-rate.js','weather-food.js','trend.js','meal.js','date-ask.js','taste.js','anniv-card.js','two-home.js','live.js','benefits.js','news.js','card-fit.js','sub-score.js','insurance.js','tax.js','tax-ui.js','deed.js','deed-ui.js','rent-guide.js','firebase-config.js','fonts/pretendard.css','manifest.webmanifest','manifest.json','icons/icon-192.png','icon.jpg',
 'icons/icon-192-brand-v67.png','icons/icon-512-brand-v67.png','icons/maskable-512-brand-v67.png','icons/icon-brand-v67.svg','icons/apple-180-brand-v67.png','icons/favicon-16-brand-v67.png','icons/favicon-32-brand-v67.png','icons/favicon-48-brand-v67.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(name);
 await c.addAll(shell.filter(p=>p!=='index.html').map(p=>new Request(new URL(p,scope),{cache:'no-cache'})));
 // 올리는 중이라 앞 판 파일이 섞여 왔으면 이 판을 쓰지 않고 다음에 다시 받는다.
 for(const p of ['./','core.js'])if(!(await (await c.match(new URL(p,scope))).clone().text()).includes(V)){await caches.delete(name);throw Error('mixed')}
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
// 앱 파일은 설치할 때 한꺼번에 저장한 한 판만 쓴다. 통신을 기다리지 않아 바로 열리고, 판이 섞이지 않는다.
// 새 판은 창이 열린 뒤 뒤에서 받아 두고, 다 받은 다음에 바꾼다(core.js의 checkRelease).
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 if(r.method!=='GET'||!r.url.startsWith(scope)||r.headers.has('Authorization'))return;
 // 주소 뒤에 말이 붙어 열려도(공유, 로그인하고 돌아올 때, 전월세 링크) 받아 둔 판을 쓴다. 새 첫 장과 예전 파일이 섞이면 '접속 확인' 화면에서 멈춘다. 붙은 말은 서버로 보내지 않고 화면이 주소에서 직접 읽는다.
 const share=r.mode==='navigate'&&!!u.search&&['','index.html'].includes((u.origin+u.pathname).slice(scope.length));
 if(u.search&&!share)return;
 const rel=share?'':r.url.slice(scope.length),own=['','index.html',...shell].includes(rel);
 if(!own&&! /^(nat|data|icons)\//.test(rel))return;
 const q=share?scope:r;
 e.respondWith((async()=>{
 const c=await caches.open(name),kept=own&&r.cache!=='reload'?await c.match(q):null;
 if(kept)return kept;
 try{
  // 자료는 서버에 바뀌었는지 늘 묻고, 그대로면 받아 둔 것을 쓴다.
  const a=await fetch(q,{cache:r.cache==='reload'?'reload':'no-cache'});
  if(!own&&a.ok&&!a.redirected&&!/no-store|private/i.test(a.headers.get('cache-control')||''))await c.put(r,a.clone()).catch(()=>{});
  return a
 }catch{ return await c.match(q)||Response.error() }
 })())
})
// 휴대전화 알림: 앱이 닫혀 있어도 뜬다. 누르면 열려 있던 앱으로 가고, 없으면 새로 연다.
self.addEventListener('push',e=>{let n={};try{n=e.data.json()}catch{}
 e.waitUntil((async()=>{await self.registration.showNotification(String(n.t||'가보니'),{body:String(n.b||''),icon:'icons/icon-192-brand-v67.png',badge:'icons/icon-192-brand-v67.png',lang:'ko',tag:String(n.k||'gaboni')});
  for(const c of await self.clients.matchAll({type:'window'}))c.postMessage({push:Date.now()})})())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const w=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>c.url.startsWith(scope));return w?w.focus():self.clients.openWindow(scope)})())});
