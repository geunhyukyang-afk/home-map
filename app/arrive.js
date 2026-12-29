// 정류장과 역의 도착 시간, 응급실과 지금 문 연 약국. 지도 보기 창(map-more.js)에서 켤 때만 자리를 그리고, 누른 곳만 묻는다.
// 자료는 중계 서버(worker/route/live.js)가 대신 묻는다. 아직 열리지 않은 자료는 창에 아예 나오지 않는다.
// 출처: 국토교통부, 서울특별시, 국립중앙의료원. 자리는 앱이 받아 둔 공공 자료(facts/near, facts/stations.json)를 쓴다.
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
 if(typeof module!=='undefined'){module.exports={busRow,subRow,subGroups,isOpen};return}

 const D=root.document,ON={stop:false,med:false},say={stop:'',med:''},run={stop:0,med:0};let PIN=[],can=null,asking=null;
 const host=()=>root.ROUTE_HOST;
 async function ask(path){const r=await fetch(host()+'/'+path);if(r.status===404)throw Error('off');if(!r.ok)throw Error(r.status===429?'many':'busy');return r.json()}
 // 열린 자료를 묻는 것은 창이나 정류장을 처음 누를 때 한 번. 30분 동안 외운다.
 function flags(){
  if(can)return Promise.resolve(can);if(asking)return asking;
  try{const v=JSON.parse(sessionStorage.getItem('gb-live')||'null');if(v&&Date.now()-v.t<18e5){can=v.v;menu();return Promise.resolve(can)}}catch(e){}
  if(!host())return Promise.resolve({});
  return asking=ask('on').then(v=>{can=v;try{sessionStorage.setItem('gb-live',JSON.stringify({t:Date.now(),v}))}catch(e){}menu();return v}).catch(()=>({})).finally(()=>{asking=null})
 }
 const I=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>',BUS='<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M8 20v-3M16 20v-3"/>',RAIL='<rect x="6" y="3" width="12" height="14" rx="3"/><path d="M6 11h12M9 21l1.500-4M15 21l-1.500-4"/>',MED='<path d="M9.500 3.500h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',PILL='<path d="M10.500 20.500 20.500 10.500a4.950 4.950 0 0 0-7-7L3.500 13.500a4.950 4.950 0 0 0 7 7zM8.500 8.500l7 7"/>';
 function menu(){
  const M=root.MapMore;if(!M||!can)return;
  if(can.bus||can.sub)M.add({k:'stop',t:'버스·지하철',svg:I(BUS),home:false,on:()=>ON.stop,tap:()=>{ON.stop=!ON.stop},draw:w=>stops(w),leg:()=>say.stop});
  if(can.er||can.ph)M.add({k:'med',t:can.er&&can.ph?'응급실·약국':can.er?'응급실':'약국',svg:I(MED),home:false,on:()=>ON.med,tap:()=>{ON.med=!ON.med},draw:w=>meds(w),leg:()=>say.med});
  M.redraw()
 }
 const wipe=()=>{for(const o of PIN)o.setMap(null);PIN=[]},ART={bus:BUS,sub:RAIL,er:MED,ph:PILL};
 const box=m=>{const B=m.getBounds(),s=B.getSouthWest(),n=B.getNorthEast();return [s.getLat(),s.getLng(),n.getLat(),n.getLng()]};
 const file=p=>root.X_factJSON?root.X_factJSON(p).catch(()=>null):Promise.resolve(null);
 // 안내 글은 몇 초만 보이고 지도를 비운다.
 const timer={},note=(k,t)=>{clearTimeout(timer[k]);if(say[k]!==t){say[k]=t;root.MapMore.redraw()}if(t)timer[k]=setTimeout(()=>note(k,''),5000)};
 const drop=(k,w,t)=>{LIST[k]=[];layout(w);note(k,t)};
 // 켠 것을 한꺼번에 놓는다: 응급실, 역, 약국, 정류장 차례로 가운데에서 가까운 것부터. 핀끼리 겹치면 뒤의 것을 빼고, 이름은 자리가 있을 때만 적는다.
 const RANK={er:0,sub:1,ph:2,bus:3},MAX={er:6,sub:12,ph:10,bus:12},LIST={stop:[],med:[]};
 function layout(w){
  const K=root.kakao.maps,pr=w.map.getProjection(),c=w.map.getCenter(),far=x=>Math.hypot(x.ll[0]-c.getLat(),(x.ll[1]-c.getLng())*.8),taken=[],n={};
  // [가운데 x, 가운데 y, 반 너비, 반 높이]
  const hit=(x,y,a,b)=>taken.some(t=>Math.abs(t[0]-x)<t[2]+a&&Math.abs(t[1]-y)<t[3]+b),L=[];
  for(const x of [...LIST.stop,...LIST.med].sort((a,b)=>RANK[a.kind]-RANK[b.kind]||far(a)-far(b))){
   if((n[x.kind]||0)>=MAX[x.kind])continue;const q=pr.containerPointFromCoords(new K.LatLng(...x.ll));if(hit(q.x,q.y,13,13))continue;
   taken.push([q.x,q.y,13,13]);n[x.kind]=(n[x.kind]||0)+1;L.push([x,q])
  }
  wipe();
  for(const [x,q] of L){
   const wide=x.first?Math.min(120,[...x.n].length*12+10)/2:0,name=x.first&&!hit(q.x,q.y+22,wide,8);if(name)taken.push([q.x,q.y+22,wide,8]);
   const e=D.createElement('button');e.type='button';e.className='arPin ar-'+x.kind;e.innerHTML='<i>'+I(ART[x.kind])+'</i>'+(name?'<span>'+esc(x.n)+'</span>':'');e.setAttribute('aria-label',({bus:'버스정류장 ',sub:'지하철역 ',er:'응급실 ',ph:'지금 문 연 약국 '})[x.kind]+x.n);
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
  note('med',bad?'응급실과 약국 자료를 받지 못했어요':(n?'약국은 지금 문 연 곳만 보여요':'이 화면에는 문 연 곳이 없어요'))
 }
 // 누른 곳의 창. 지도는 그대로 두고 아래에 하나만 뜬다.
 let now=null;const shut=()=>{const c=D.querySelector('.arCard');if(!c)return false;c.remove();now=null;return true};
 const clock=()=>{const k=kst();return k.getUTCHours()+':'+String(k.getUTCMinutes()).padStart(2,'0')};
 function paint(x,body,foot,busy){
  let c=D.querySelector('.arCard');if(!c){css();c=D.createElement('section');c.className='arCard';c.setAttribute('role','dialog');c.setAttribute('aria-label','도착 시간과 장소 정보');D.body.append(c)}
  const live=x.kind==='bus'||x.kind==='sub';
  c.innerHTML='<header><i class="ar-'+x.kind+'">'+I(ART[x.kind])+'</i><b>'+esc(x.kind==='sub'&&!/역$/.test(x.n)?x.n+'역':x.n)+'</b>'+(live?'<button type="button" data-ar="again" aria-label="새로 고침"'+(busy?' disabled':'')+'>↻</button>':'')+'<button type="button" data-ar="shut" aria-label="닫기">×</button></header><div class="arIn" role="status">'+body+'</div>'+(foot?'<small class="arFoot">'+foot+'</small>':'')
 }
 const WHY={many:'오늘 물을 수 있는 횟수를 다 썼어요. 내일 다시 나와요.',off:'아직 볼 수 없는 자료예요.'},why=e=>'<p>'+(WHY[e.message]||'지금은 받지 못했어요. 잠시 뒤 다시 눌러 주세요.')+'</p>';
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
 css();root.Arrive={tap,flags,open,shut}
})(typeof window==='undefined'?globalThis:window);
