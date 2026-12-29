// 정류장과 역의 도착 시간, 응급실과 지금 문 연 약국, 주차장, 미세먼지 예보. 지도 보기 창(map-more.js)에서 켤 때만 자리를 그리고, 누른 곳만 묻는다.
// 자료는 중계 서버(worker/route/live.js)가 대신 묻는다. 아직 열리지 않은 자료는 창에 아예 나오지 않는다.
// 출처: 국토교통부, 서울특별시, 국립중앙의료원, 한국교통안전공단, 한국환경공단 에어코리아, 한국관광공사. 자리는 앱이 받아 둔 공공 자료(facts/near, facts/stations.json)를 쓴다.
(root=>{
 const T=5000,esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const mins=w=>w.m<=0?'곧 도착':w.m+'분';
 // 버스 한 줄: 번호, 방면, 첫 차(몇 정류장 전), 다음 차
 const busRow=b=>'<li><b class="arR">'+esc(b.r)+'</b><span class="arT">'+esc(b.to?b.to+' 방면':'')+'</span><span class="arW">'+(b.w.length?'<strong>'+mins(b.w[0])+'</strong>'+(b.w[0].s?'<small>'+b.w[0].s+'정류장 전</small>':'')+(b.w[1]?'<small>다음 '+mins(b.w[1])+'</small>':''):'<small>'+(b.end?'운행 끝':'정보 없음')+'</small>')+'</span></li>';
 // 지하철은 노선과 방향으로 묶고 두 대까지만 보인다.
 function subGroups(L){const G=new Map();for(const t of L){const k=t.l+' '+t.way;if(!G.has(k))G.set(k,{l:t.l,way:t.way,L:[]});const g=G.get(k);if(g.L.length<2)g.L.push(t)}return [...G.values()]}
 const subSay=t=>t.m!=null?mins(t):/^\[?\d+\]?번째|\d+분/.test(t.say)?t.say.replace(/[[\]]/g,'').replace(/\s*\(.*\)/,''):t.say.replace(/\s*\(.*\)/,'');
 const subRow=g=>'<li class="arS"><b class="arR">'+esc(g.l||'지하철')+'</b><span class="arT">'+esc(g.way)+'</span><span class="arW">'+g.L.map(t=>'<span><strong>'+esc(subSay(t))+'</strong><small>'+esc([t.to,t.x,t.last?'막차':''].filter(Boolean).join(' · '))+'</small></span>').join('')+'</span></li>';
 const hm=v=>v?+v.slice(0,2)+':'+v.slice(2):'';
 // 지금 문을 연 곳인가. 밤을 넘기는 곳(예: 0900~2600, 2200~0600)도 센다. 시간이 적혀 있지 않으면 모른다.
 function isOpen(p,now){if(!p.s||!p.e)return null;const n=now.getUTCHours()*100+now.getUTCMinutes(),s=+p.s,e=+p.e;return e>s?n>=s&&n<e||e>2400&&n<e-2400:n>=s||n<e}
 const kst=()=>new Date(Date.now()+324e5);
 // 주차 요금 한 줄. r: 받아 둔 공영주차장 줄 [이름, 위도, 경도, 기본 분, 기본 원, 추가 분, 추가 원, 하루 원, 기준일]. 모두 0이면 자료에 무료로 적힌 곳이다.
 const won=n=>n.toLocaleString('ko-KR')+'원';
 const fee=r=>!r[4]&&!r[6]&&!r[7]?'무료':'처음 '+r[3]+'분 '+won(r[4])+', 그다음 '+r[5]+'분마다 '+won(r[6])+(r[7]?'<br>하루 최대 '+won(r[7]):'');
 // 요금을 아는 곳(F)과 지금 빈자리가 들어오는 곳(V)을 하나로 묶는다. 두 자료의 좌표가 조금씩 달라 이름이 같거나 아주 가까우면 같은 곳으로 본다.
 function lots(F,V){
  const L=F.map(r=>({kind:'pk',n:r[0],ll:[r[1],r[2]],r})),key=n=>n.replace(/[\s()]|주차장|공영|제(?=\d)/g,''),far=(a,b)=>Math.hypot((a[0]-b[0])*111e3,(a[1]-b[1])*88e3);
  for(const v of V){const m=L.find(x=>x.v==null&&(key(x.n)===key(v.n)&&key(v.n)&&far(x.ll,v.ll)<1500||far(x.ll,v.ll)<40))||(L.push({kind:'pk',n:v.n,ll:v.ll}),L[L.length-1]);m.v=v.v;m.c=v.c;m.a=v.a}
  for(const x of L)if(x.v!=null){x.first=true;x.tag=x.v?'빈자리 '+x.v:'만차'}return L
 }
 // 예보는 경기와 강원을 둘로 나눈다. 두 곳이 같으면 한 번만 적고, 다르면 둘 다 적는다. 어느 쪽인지 짐작하지 않는다.
 const HALF={경기:['경기북부','경기남부'],강원:['영서','영동']};
 function dust(v,sd){const G=(HALF[sd]||[sd]).map(k=>[k,v.pm10?.[k],v.pm25?.[k]]).filter(x=>x[1]||x[2]);if(!G.length)return '';const t=x=>[x[1]&&'미세 '+x[1],x[2]&&'초미세 '+x[2]].filter(Boolean).join(', ');return G.length>1&&t(G[0])===t(G[1])?sd+' '+t(G[0]):G.map(x=>x[0]+' '+t(x)).join(' / ')}
 // 인허가 자료의 '경기 용인시 처인구'를 인구 자료의 '경기도 용인시 처인구'와 맞춰 시군구 번호를 얻는다. 전남과 광주는 예보가 나뉘어 있어 구 이름으로 가른다.
 const SD={충청북도:'충북',충청남도:'충남',경상북도:'경북',경상남도:'경남',전남광주통합특별시:'전남광주'};
 function areaOf(gu,P){const [a,...b]=String(gu||'').split(' '),g=Object.keys(P).find(c=>{const [x,...y]=P[c][0].split(' ');return (SD[x]||x.slice(0,2))===a&&y.join(' ')===b.join(' ')});return g?{g,sd:a==='전남광주'?/구$/.test(b[0]||'')?'광주':'전남':a}:null}
 // 관광지 붐빔 예보 한 줄. 100은 앞으로 30일 가운데 가장 붐비는 날이다. 자료에 있는 이름과 같을 때만 쓴다.
 const plain=n=>String(n||'').replace(/\[[^\]]*\]|\([^)]*\)/g,'').replace(/\s+/g,'');
 const same=(a,b)=>{a=plain(a);b=plain(b);return a.length>2&&a===b};
 function busy(d,day){const t=d.find(x=>x[0]===day),m=d.filter(x=>x[0]>=day).sort((a,b)=>b[1]-a[1])[0];if(!t||!m)return '';const on=x=>+x.slice(4,6)+'월 '+ +x.slice(6)+'일';return m[0]===day?'오늘이 앞으로 한 달 가운데 가장 붐빌 것 같아요':'오늘은 가장 붐비는 날('+on(m[0])+')의 '+Math.round(t[1]/m[1]*100)+'% 정도예요'}
 if(typeof module!=='undefined'){module.exports={busRow,subRow,subGroups,isOpen,fee,lots,dust,areaOf,busy,same};return}

 const D=root.document,ON={stop:false,med:false,pk:false,air:false},say={stop:'',med:'',pk:'',air:''},run={stop:0,med:0,pk:0,air:0};let PIN=[],can=null,asking=null;
 const host=()=>root.ROUTE_HOST;
 async function ask(path){const r=await fetch(host()+'/'+path);if(r.status===404)throw Error('off');if(!r.ok)throw Error(r.status===429?'many':'busy');return r.json()}
 // 열린 자료를 묻는 것은 창이나 정류장을 처음 누를 때 한 번. 30분 동안 외운다.
 function flags(){
  if(can)return Promise.resolve(can);if(asking)return asking;
  try{const v=JSON.parse(sessionStorage.getItem('gb-live')||'null');if(v&&Date.now()-v.t<18e5){can=v.v;menu();return Promise.resolve(can)}}catch(e){}
  if(!host())return Promise.resolve({});
  return asking=ask('on').then(v=>{can=v;try{sessionStorage.setItem('gb-live',JSON.stringify({t:Date.now(),v}))}catch(e){}menu();return v}).catch(()=>({})).finally(()=>{asking=null})
 }
 const I=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>',BUS='<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 20v-3M16 20v-3"/>',RAIL='<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.500-4M15 21l-1.500-4"/>',MED='<path d="M9.500 3.500h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',CAR='<path d="M9 20V4h4.500a4.500 4.500 0 0 1 0 9H9"/>',DUST='<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.500 2.500 0 1 1-2.500 2.500"/>',PILL='<path d="M10.500 20.500 20.500 10.500a4.950 4.950 0 0 0-7-7L3.500 13.500a4.950 4.950 0 0 0 7 7zM8.500 8.500l7 7"/>';
 function menu(){
  const M=root.MapMore;if(!M||!can)return;
  if(can.bus||can.sub)M.add({k:'stop',t:'버스·지하철',svg:I(BUS),home:false,on:()=>ON.stop,tap:()=>{ON.stop=!ON.stop},draw:w=>stops(w),leg:()=>say.stop});
  if(can.er||can.ph)M.add({k:'med',t:can.er&&can.ph?'응급실·약국':can.er?'응급실':'약국',svg:I(MED),home:false,on:()=>ON.med,tap:()=>{ON.med=!ON.med},draw:w=>meds(w),leg:()=>say.med});
  if(can.pk)M.add({k:'pk',t:'주차장',svg:I(CAR),home:false,on:()=>ON.pk,tap:()=>{ON.pk=!ON.pk},draw:w=>parks(w),leg:()=>say.pk});
  if(can.air)M.add({k:'air',t:'미세먼지',svg:I(DUST),home:false,on:()=>ON.air,tap:()=>{ON.air=!ON.air},draw:w=>airs(w),leg:()=>say.air});
  M.redraw()
 }
 const wipe=()=>{for(const o of PIN)o.setMap(null);PIN=[]},ART={bus:BUS,sub:RAIL,er:MED,ph:PILL,pk:CAR};
 const box=m=>{const B=m.getBounds(),s=B.getSouthWest(),n=B.getNorthEast();return [s.getLat(),s.getLng(),n.getLat(),n.getLng()]};
 const file=p=>root.X_factJSON?root.X_factJSON(p).catch(()=>null):Promise.resolve(null);
 // 안내 글은 몇 초만 보이고 지도를 비운다.
 const timer={},note=(k,t)=>{clearTimeout(timer[k]);if(say[k]!==t){say[k]=t;root.MapMore.redraw()}if(t)timer[k]=setTimeout(()=>note(k,''),5000)};
 const drop=(k,w,t)=>{LIST[k]=[];layout(w);note(k,t)};
 // 켠 것을 한꺼번에 놓는다: 응급실, 역, 약국, 정류장 차례로 가운데에서 가까운 것부터. 핀끼리 겹치면 뒤의 것을 빼고, 이름은 자리가 있을 때만 적는다.
 const RANK={er:0,sub:1,pk:2,ph:3,bus:4},MAX={er:6,sub:12,pk:14,ph:10,bus:12},LIST={stop:[],med:[],pk:[]};
 function layout(w){
  const K=root.kakao.maps,pr=w.map.getProjection(),c=w.map.getCenter(),far=x=>Math.hypot(x.ll[0]-c.getLat(),(x.ll[1]-c.getLng())*.8),taken=[],n={};
  // [가운데 x, 가운데 y, 반 너비, 반 높이]
  const hit=(x,y,a,b)=>taken.some(t=>Math.abs(t[0]-x)<t[2]+a&&Math.abs(t[1]-y)<t[3]+b),L=[];
  for(const x of [...LIST.stop,...LIST.med,...LIST.pk].sort((a,b)=>RANK[a.kind]-RANK[b.kind]||!!b.first-!!a.first||far(a)-far(b))){
   if((n[x.kind]||0)>=MAX[x.kind])continue;const q=pr.containerPointFromCoords(new K.LatLng(...x.ll));if(hit(q.x,q.y,13,13))continue;
   taken.push([q.x,q.y,13,13]);n[x.kind]=(n[x.kind]||0)+1;L.push([x,q])
  }
  wipe();
  for(const [x,q] of L){
   const wide=x.first?Math.min(120,[...x.tag||x.n].length*12+10)/2:0,name=x.first&&!hit(q.x,q.y+22,wide,8);if(name)taken.push([q.x,q.y+22,wide,8]);
   const e=D.createElement('button');e.type='button';e.className='arPin ar-'+x.kind;e.innerHTML='<i>'+I(ART[x.kind])+'</i>'+(name?'<span>'+esc(x.tag||x.n)+'</span>':'');e.setAttribute('aria-label',({bus:'버스정류장 ',sub:'지하철역 ',er:'응급실 ',ph:'지금 문 연 약국 ',pk:'주차장 '})[x.kind]+x.n+(x.tag?', '+x.tag:''));
   e.addEventListener('click',ev=>{ev.stopPropagation();open(x)});
   PIN.push(new K.CustomOverlay({map:w.map,position:new K.LatLng(...x.ll),content:e,clickable:true,xAnchor:.5,yAnchor:.5,zIndex:x.first?3:2}))
  }
  // 켜 둔 동안에는 맛집 이름표를 점으로 줄여 켠 것이 눈에 띄게 한다.
  D.body.classList.toggle('arOn',L.length>0);return n
 }
 async function stops(w){
  const my=++run.stop;if(!ON.stop){if(LIST.stop.length)drop('stop',w,'');return}
  const lv=w.map.getLevel(),b=box(w.map),inb=([y,x])=>y>=b[0]&&y<=b[2]&&x>=b[1]&&x<=b[3],L=[];
  if(lv>6)return drop('stop',w,'지도를 더 확대하면 정류장과 역이 나와요');
  if(can.sub)for(const x of await file('stations')||[]){const ll=[x[2],x[3]];if(inb(ll))L.push({kind:'sub',first:true,n:x[0],ll})}
  if(can.bus&&lv<=5)for(let i=Math.floor(b[0]*1e5/T);i<=Math.floor(b[2]*1e5/T);i++)for(let j=Math.floor(b[1]*1e5/T);j<=Math.floor(b[3]*1e5/T);j++)for(const [n,y,x] of (await file('near/'+i+'_'+j))?.b||[]){const ll=[(i*T+y)/1e5,(j*T+x)/1e5];if(inb(ll))L.push({kind:'bus',n,ll})}
  if(my!==run.stop||!ON.stop||!w.el.isConnected)return;LIST.stop=L;const v=layout(w),n=(v.sub||0)+(v.bus||0);
  note('stop',can.bus&&lv>5?'더 확대하면 버스정류장도 나와요':n?'정류장을 누르면 도착 시간이 나와요':'이 화면에는 정류장이 없어요')
 }
 async function meds(w){
  const my=++run.med;if(!ON.med){if(LIST.med.length)drop('med',w,'');return}
  if(w.map.getLevel()>7)return drop('med',w,'지도를 더 확대하면 응급실과 약국이 나와요');
  const c=w.map.getCenter(),at='?at='+c.getLat().toFixed(2)+','+c.getLng().toFixed(2),b=box(w.map),inb=([y,x])=>y>=b[0]&&y<=b[2]&&x>=b[1]&&x<=b[3];let bad=0;
  const [E,P]=await Promise.all([can.er?ask('er'+at).catch(()=>{bad++}):null,can.ph?ask('ph'+at).catch(()=>{bad++}):null]);
  if(my!==run.med||!ON.med||!w.el.isConnected)return;const now=kst();
  LIST.med=[...(E?.list||[]).map(x=>({...x,kind:'er',first:true})),...(P?.list||[]).filter(x=>isOpen(x,now)).map(x=>({...x,kind:'ph'}))].filter(x=>inb(x.ll));const v=layout(w),n=(v.er||0)+(v.ph||0);
  note('med',bad?'응급실과 약국 자료를 불러오지 못했어요':(n?'약국은 지금 문 연 곳만 보여요':'이 화면에는 문 연 곳이 없어요'))
 }
 // 화면 가운데의 시도와 시군구 번호. 카카오 결과를 다른 곳에 묻는 데 쓸 수 없어, 가장 가까운 식당의 시군구(행정안전부 인허가 자료)로 안다.
 const SPOT=new Map();
 function spot(ll){
  const k=ll[0].toFixed(2)+','+ll[1].toFixed(2);if(!SPOT.has(k))SPOT.set(k,(async()=>{const x=(await root.ShopBase?.near(ll,3000,null,1))?.[0],P=x&&await file('population'),r=P&&areaOf(x.jb,P);if(!r)throw Error('spot');return r})().catch(e=>{SPOT.delete(k);throw e}));return SPOT.get(k)
 }
 const mid=w=>{const c=w.map.getCenter();return [c.getLat(),c.getLng()]};
 // 공영주차장 자리와 요금은 받아 둔 자료로 바로 그리고, 지금 빈자리는 들어오는 대로 얹는다.
 const FREE=new Map();
 async function parks(w){
  const my=++run.pk;if(!ON.pk){if(LIST.pk.length)drop('pk',w,'');return}
  if(w.map.getLevel()>6)return drop('pk',w,'지도를 더 확대하면 주차장이 나와요');
  const b=box(w.map),inb=([y,x])=>y>=b[0]&&y<=b[2]&&x>=b[1]&&x<=b[3],T=(await file('cost/park/index'))?.tiles||[],F=[],on=()=>my===run.pk&&ON.pk&&w.el.isConnected;
  for(let i=Math.floor(b[0]*10+1e-6);i<=Math.floor(b[2]*10+1e-6);i++)for(let j=Math.floor(b[1]*10+1e-6);j<=Math.floor(b[3]*10+1e-6);j++)if(T.includes(i+'_'+j))F.push(...await file('cost/park/'+i+'_'+j)||[]);
  if(!on())return;const draw=()=>{LIST.pk=lots(F,[...FREE.values()].filter(v=>Date.now()-v.at<18e4).flatMap(v=>v.list.map(x=>({...x})))).map(x=>({...x,at:FREE.at})).filter(x=>inb(x.ll));return layout(w).pk||0},n=draw();
  note('pk',n?'주차장을 누르면 요금이 나와요':'이 화면에는 공영주차장이 없어요');
  try{const {g}=await spot(mid(w));if(Date.now()-(FREE.get(g)?.at||0)>6e4){const v=await ask('pk?g='+g);FREE.set(g,v);FREE.at=v.at;if(!on())return;const m=draw();note('pk',LIST.pk.some(x=>x.v!=null)?'숫자는 지금 빈자리예요':m?'이 화면에는 빈자리를 알려 주는 곳이 없어요':'이 화면에는 주차장이 없어요')}}catch(e){}
 }
 async function airs(w){
  const my=++run.air,put=t=>{if(say.air!==t){say.air=t;root.MapMore.redraw()}};if(!ON.air)return void(say.air='');
  try{const [v,s]=await Promise.all([DAY&&Date.now()-DAY.t<18e5?DAY.v:ask('air').then(v=>(DAY={t:Date.now(),v},v)),spot(mid(w))]),t=dust(v,s.sd);if(my===run.air&&ON.air)put(t?'오늘 '+t+'<br>'+esc(v.by.replace(/^\S+ /,''))+' 예보, '+esc(v.at.replace(/^\d+-(\d+)-(\d+) (\d+)시.*/,(_,m,d,h)=>+d+'일 '+ +h+'시 발표')):'이 지역 예보가 없어요')}catch(e){if(my===run.air&&ON.air)put('미세먼지 예보를 불러오지 못했어요')}
 }
 let DAY=null;
 // 관광지 창에 넣는 붐빔 예보 한 줄. 자료에 그 이름이 없으면 아무것도 보이지 않는다.
 const BUSY=new Map(),AREA=new Map();
 function crowd(x){
  if(x.group!=='date'||x.point||x.lat==null)return '';const k=plain(x.name);
  if(!BUSY.has(k)){BUSY.set(k,'');flags().then(v=>v.cr?spot([+x.lat,+x.lng]):null).then(s=>{if(!s)return null;if(!AREA.has(s.g))AREA.set(s.g,ask('cr?g='+s.g).catch(e=>{AREA.delete(s.g);throw e}));return AREA.get(s.g)}).then(v=>{const r=v?.list.find(r=>same(r.n,x.name)),t=r?busy(r.d,kst().toISOString().slice(0,10).replace(/-/g,'')):'';if(!t)return;BUSY.set(k,t);D.querySelectorAll('.arBusy').forEach(e=>{if(e.dataset.k===k){e.textContent=t;e.hidden=false}})}).catch(()=>BUSY.delete(k))}
  const t=BUSY.get(k);return '<p class="arBusy" data-k="'+esc(k)+'" title="한국관광공사 예보"'+(t?'':' hidden')+'>'+esc(t)+'</p>'
 }
 // 누른 곳의 창. 지도는 그대로 두고 아래에 하나만 뜬다.
 let now=null;const shut=()=>{const c=D.querySelector('.arCard');if(!c)return false;c.remove();now=null;return true};
 const clock=()=>{const k=kst();return k.getUTCHours()+':'+String(k.getUTCMinutes()).padStart(2,'0')};
 function paint(x,body,foot,busy){
  let c=D.querySelector('.arCard');if(!c){css();c=D.createElement('section');c.className='arCard';c.setAttribute('role','dialog');c.setAttribute('aria-label','도착 시간과 장소 정보');D.body.append(c)}
  const live=x.kind==='bus'||x.kind==='sub';
  c.innerHTML='<header><i class="ar-'+x.kind+'">'+I(ART[x.kind])+'</i><b>'+esc(x.kind==='sub'&&!/역$/.test(x.n)?x.n+'역':x.n)+'</b>'+(live?'<button type="button" data-ar="again" aria-label="새로 고침"'+(busy?' disabled':'')+'>↻</button>':'')+'<button type="button" data-ar="shut" aria-label="닫기">×</button></header><div class="arIn" role="status">'+body+'</div>'+(foot?'<small class="arFoot">'+foot+'</small>':'')
 }
 const WHY={many:'오늘 물을 수 있는 횟수를 다 썼어요. 내일 다시 나와요.',off:'아직 볼 수 없는 자료예요.'},why=e=>'<p>'+(WHY[e.message]||'지금은 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.')+'</p>';
 const go=x=>'<div class="arGo">'+(x.t?'<a href="tel:'+esc(x.t.replace(/[^\d]/g,''))+'">전화</a>':'')+'<button type="button" data-openway="'+esc(JSON.stringify([String(x.n).slice(0,60),x.ll,'']))+'">길찾기</button>'+(x.kind==='er'?'<a href="tel:119" class="arSos">119</a>':'')+'</div>';
 async function open(x){
  root.MapMore?.shut?.();now=x;const same=()=>now===x&&D.querySelector('.arCard');
  if(x.kind==='bus'||x.kind==='sub'){
   paint(x,'<p>도착 시간을 보고 있어요</p>','',true);
   try{
    const v=await ask(x.kind==='bus'?'bus?at='+x.ll.map(n=>n.toFixed(5)).join(','):'sub?n='+encodeURIComponent(x.n.length>2?x.n.replace(/역$/,''):x.n));if(!same())return;
    const L=x.kind==='bus'?v.list.map(busRow):subGroups(v.list).map(subRow);
    paint(x,L.length?'<ul>'+L.join('')+'</ul>':'<p>'+(x.kind==='bus'?'지금 들어오는 버스 정보가 없어요.':'이 역은 실시간 정보가 없거나 운행이 끝났어요.')+'</p>',esc(v.by?v.by+(x.kind==='sub'||v.by==='서울특별시'?' 공공데이터':''):'')+' · '+clock()+' 기준')
   }catch(e){if(same())paint(x,why(e),'')}
   return
  }
  if(x.kind==='pk'){paint(x,'<p>'+[x.v!=null?'<strong>'+(x.v?'지금 빈자리 '+x.v+'대':'지금은 자리가 없어요')+'</strong>'+(x.c?' / 모두 '+x.c+'대':''):'',x.r?fee(x.r):'요금 정보가 없어요'].filter(Boolean).join('<br>')+'</p>'+go(x),[x.v!=null&&x.at?'한국교통안전공단 · '+(d=>d.getUTCHours()+':'+String(d.getUTCMinutes()).padStart(2,'0'))(new Date(x.at+324e5))+'에 받음':'',x.r?'요금은 '+x.r[8]+' 기준':''].filter(Boolean).join(' · '));return}
  const time=x.s&&x.e?+x.s===0&&+x.e>=2359?'오늘 하루 내내 열어요':'오늘 '+hm(x.s)+'~'+hm(x.e):'';
  if(x.kind==='ph'){paint(x,'<p>'+[time,esc(x.a)].filter(Boolean).join('<br>')+'</p>'+go(x),'국립중앙의료원 · 가기 전에 전화로 확인하세요');return}
  const er=v=>paint({...x},'<p>'+(v===undefined?'빈자리를 보고 있어요':v?.n==null?'빈자리 정보가 없어요':v.n?'<strong>응급실 빈자리 '+v.n+'곳</strong>':'<strong>응급실 빈자리가 없어요</strong>')+'<br>'+esc(x.a)+'</p>'+go({...x,t:v?.t||x.t}),'국립중앙의료원'+(v?.at?' · '+(+v.at.slice(8,10))+':'+v.at.slice(10,12)+' 기준':'')+' · 가기 전에 전화로 확인하세요');
  er();const v=await ask('bed?id='+encodeURIComponent(x.id)+'&a='+encodeURIComponent(x.a.split(/\s+/).slice(0,3).filter(s=>/^[가-힣]+$/.test(s)).join(' '))).catch(()=>null);if(same())er(v)
 }
 // 부동산 지도의 '주변 시설'에서 역과 정류장을 눌렀을 때도 같은 창을 쓴다. 열린 자료가 아니면 아무 일도 하지 않는다.
 const tap=(kind,o)=>flags().then(v=>{if(kind==='bus'?v.bus:v.sub)open({kind,n:o.n,ll:o.ll})});
 D.addEventListener('click',e=>{
  if(e.target.closest?.('[data-mm=open]')){shut();flags()}
  const b=e.target.closest?.('[data-ar]');if(b){b.dataset.ar==='shut'?shut():now&&open(now);return}
  if(e.target.closest?.('.tab,[data-openway]'))shut()
 },true);
 D.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
 function css(){if(D.getElementById('arCss'))return;const c=D.createElement('style');c.id='arCss';c.textContent=CSS;D.head.append(c)}
 const CSS=`
html[data-design] body .arPin:not(#_):not(#__):not(#___){display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0!important;min-height:0!important;width:auto;height:auto;padding:5px!important;border:0!important;background:none!important;box-shadow:none!important;color:#1D1B1A}
.arPin i,.arCard header i{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:#3B6FB6;color:#fff;box-shadow:0 0 0 1.500px #fff}
.arPin svg,.arCard header svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.arPin.ar-sub i,.arCard header i.ar-sub{background:#1D1B1A}.arPin.ar-er i,.arCard header i.ar-er{background:#CF3419}.arPin.ar-ph i,.arCard header i.ar-ph{background:#1B8A4B;border-radius:50%}
.arBusy{margin:2px 0 8px;font-size:14px;line-height:1.500;color:#716B67}
.arPin.ar-pk i,.arCard header i.ar-pk{background:#5B4FC7}
.arPin span{position:absolute;top:calc(50% + 12px);left:50%;transform:translateX(-50%);padding:0 5px;border-radius:6px;background:rgba(255,255,255,.94);font-size:12px;line-height:1.400;font-weight:700;white-space:nowrap;max-width:120px;overflow:hidden;text-overflow:ellipsis}
.arCard{position:fixed;z-index:60;left:12px;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));max-width:420px;margin:0 auto;padding:6px 14px 12px;border-radius:18px;background:#fff;color:#1D1B1A;box-shadow:0 8px 28px rgba(25,31,40,.26);box-sizing:border-box;word-break:keep-all}
.arCard header{display:flex;align-items:center;gap:8px}.arCard header b{flex:1;min-width:0;font-size:16px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
html[data-design] body .arCard header button:not(#_):not(#__):not(#___){min-width:40px!important;width:40px;min-height:44px!important;padding:0;border:0!important;background:none!important;box-shadow:none!important;font-size:21px;color:#1D1B1A!important}
.arIn{max-height:min(38vh,300px);overflow:auto}.arIn p{margin:4px 0 6px;font-size:14px;line-height:1.500}.arIn ul{list-style:none;margin:0;padding:0}
.arIn li{display:flex;align-items:center;gap:8px;min-height:40px;border-top:1px solid #F0ECE9}.arIn li:first-child{border:0}
.arR{flex:none;min-width:44px;font-size:15px;font-weight:700}.arT{flex:1;min-width:0;font-size:13px;color:#716B67;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arW{display:flex;align-items:baseline;gap:7px;font-size:15px}.arW strong{font-weight:700;color:#CF3419}.arW small{font-size:12px;color:#716B67}
.arS .arW{flex-direction:column;align-items:flex-end;gap:0;padding:5px 0}.arS .arW>span{display:flex;gap:7px;align-items:baseline}
.arGo{display:flex;gap:8px;margin-top:6px}html[data-design] body .arGo :is(a,button):not(#_):not(#__):not(#___){flex:1;display:grid;place-items:center;min-height:44px!important;padding:0 10px;border:0!important;border-radius:12px;background:#F7F4F2!important;color:#1D1B1A!important;font-size:14px;font-weight:700;text-decoration:none;box-shadow:none!important}
html[data-design] body .arGo a.arSos:not(#_):not(#__):not(#___){background:#FFF1EF!important;color:#CF3419!important}.arFoot{display:block;margin-top:6px;font-size:12px;color:#716B67}
body.mmRuling .arPin{pointer-events:none!important;opacity:.45}body.arOn .rhMiniPins .rhNPin:not(.sel) .rhNPinLab{display:none!important}`;
 css();root.Arrive={tap,flags,open,shut,crowd}
})(typeof window==='undefined'?globalThis:window);
