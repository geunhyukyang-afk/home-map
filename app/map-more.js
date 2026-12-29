// 지도 보기: 지도 종류(일반, 위성, 지형)와 도로 상황, 등산로, 로드뷰, 지적도, 거리 재기를 단추 하나에 모은다.
// 처음에는 모두 꺼져 있고, 켠 것만 받는다. 고른 것은 화면이 열려 있는 동안만 기억한다. 데이트 지도와 부동산 지도가 같은 것을 쓴다.
// 도로 상황과 지형은 카카오 지도가 주는 겹침 지도이고, 등산로는 facts/trail(© OpenStreetMap 기여자, ODbL)이다.
(root=>{
 const START={base:'road',traf:false,trail:false,rv:false,land:false,dist:false};
 const S={...START},T=10000,TRAIL_LV=7,MAXPT=6000;
 // 난이도는 자료에 적힌 것만 색으로 가른다. 적히지 않은 길이 대부분이라 따로 한 색을 둔다.
 const GRADE=[['표시 없음','#6D4C41'],['쉬움','#1B8A4B'],['보통','#C77700'],['어려움','#C62828']];
 const SPEED=[['원활','#2FA84F'],['서행','#F2B705'],['지체','#F07C1F'],['정체','#D93025']];
 const km=m=>m<1000?Math.round(m)+'m':(m/1000).toFixed(m<10000?2:1)+'km';
 function metres(a,b){const r=Math.PI/180,s=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742000*Math.asin(Math.min(1,Math.sqrt(s)))}
 const length=P=>P.reduce((n,p,i)=>i?n+metres(P[i-1],p):0,0);
 // 걷는 시간은 앱의 다른 곳과 같은 1분 67m로 센다.
 const say=m=>km(m)+' · 걸어서 약 '+(n=>n<60?n+'분':Math.floor(n/60)+'시간'+(n%60?' '+n%60+'분':''))(Math.max(1,Math.round(m/67)));
 // 조각 파일의 한 줄을 [위도, 경도] 점으로 되돌린다.
 function line(i,j,d){let y=i*T+d[0],x=j*T+d[1];const P=[[y/1e5,x/1e5]];for(let k=2;k+1<d.length;k+=2){y+=d[k];x+=d[k+1];P.push([y/1e5,x/1e5])}return P}
 const cells=b=>{const L=[];for(let i=Math.floor(b[0]*1e5/T);i<=Math.floor(b[2]*1e5/T);i++)for(let j=Math.floor(b[1]*1e5/T);j<=Math.floor(b[3]*1e5/T);j++)L.push([i,j]);return L};
 // 화면에 걸친 길만, 화면 가운데에서 가까운 것부터 점 수를 넘지 않게 담는다.
 function pick(rows,b,max=MAXPT){
  const c=[(b[0]+b[2])/2,(b[1]+b[3])/2],on=[];
  for(const r of rows){let y0=90,y1=0,x0=180,x1=0;for(const [y,x] of r.p){if(y<y0)y0=y;if(y>y1)y1=y;if(x<x0)x0=x;if(x>x1)x1=x}
   if(y1<b[0]||y0>b[2]||x1<b[1]||x0>b[3])continue;on.push([Math.hypot((y0+y1)/2-c[0],(x0+x1)/2-c[1]),r])}
  on.sort((a,z)=>a[0]-z[0]);const out=[];let n=0;for(const [,r] of on){if(n+r.p.length>max)break;n+=r.p.length;out.push(r)}
  return {rows:out,cut:out.length<on.length}
 }
 if(typeof module!=='undefined'){module.exports={line,cells,pick,length,say,metres,START,GRADE};return}

 const D=root.document,W=new Map(),tile=new Map();
 const get=(i,j)=>{const k=i+'_'+j;if(!tile.has(k))tile.set(k,fetch('facts/trail/'+k+'.json').then(r=>r.ok?r.json():r.status===404?[]:Promise.reject(Error('trail'))).then(L=>L.map(([g,n,d])=>({g,n,p:line(i,j,d)}))).catch(()=>{tile.delete(k);return null}));return tile.get(k)};
 const I=(p,s='')=>'<svg viewBox="0 0 24 24" aria-hidden="true"'+s+'>'+p+'</svg>';
 const ICON={open:I('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),
  traf:I('<rect x="8" y="2.500" width="8" height="19" rx="4"/><circle cx="12" cy="7" r="1.300"/><circle cx="12" cy="12" r="1.300"/><circle cx="12" cy="17" r="1.300"/>'),
  trail:I('<path d="M2.500 20 9 8l4 7 2.500-4 6 9z"/><path d="M9 8V3.500l4 1.700L9 7"/>'),
  rv:I('<circle cx="12" cy="6" r="2.500"/><path d="M8 21l1.500-9h5L16 21M6 14c-2 .7-3 1.600-3 2.600C3 18.500 7 20 12 20s9-1.500 9-3.400c0-1-1-1.900-3-2.600"/>'),
  land:I('<path d="M4 5h16v14H4zM4 12h9M13 5v14M13 9h7"/>'),
  dist:I('<path d="M3 15.500 15.500 3 21 8.500 8.500 21zM7 11.500l2 2M10 8.500l3 3M13 5.500l2 2"/>')};
 const BASE=[['road','일반'],['sky','위성'],['ter','지형']],MORE=[['traf','도로 상황'],['trail','등산로'],['rv','로드뷰'],['dist','거리 재기'],['land','지적도']];
 // 다른 화면이 켜고 끄는 것을 이 창에 더 놓을 때 쓴다. 단추를 지도 위에 따로 늘리지 않는다.
 // MapMore.add({k:'이름표', t:'보일 글', on:()=>켜졌나, tap:()=>바꾸기, svg:'그림', home:false 데이트 지도만 | true 부동산만 | 없으면 둘 다, g:'묶음 제목', leg:()=>'지도에 적을 짧은 설명'})
 // draw(w)를 주면 켜고 끌 때와 지도가 멈출 때마다 불린다(w.map 카카오 지도, w.el 지도 상자). 꺼졌을 때 지우는 일도 draw가 한다.
 // g가 같은 것끼리 제목 아래 한 묶음으로 모인다(여러 개를 함께 고르는 거르기에 쓴다). 켜진 개수와 '모두 끄기'에도 들어간다. std:true면 처음부터 켜진 것이라, 끈 때에 세고 '모두 끄기'가 다시 켠다.
 // 창 밖에서 값이 바뀌면 MapMore.redraw()를 부른다.
 const EXTRA=[],add=x=>{const i=EXTRA.findIndex(y=>y.k===x.k);i<0?EXTRA.push(x):EXTRA[i]=x},extra=home=>EXTRA.filter(x=>x.home==null||x.home===!!home);
 // std:true는 처음부터 켜져 있는 것. 처음과 달라진 것만 센다.
 const moved=x=>!!x.on()!==!!x.std;
 const count=home=>(S.base!=='road')+MORE.filter(([k])=>S[k]).length+extra(home).filter(moved).length;
 const live=()=>{for(const [m,w] of W){if(!w.el.isConnected){wipe(w);W.delete(m)}}return [...W.values()]};
 const wipe=w=>{for(const o of [...w.tr,...w.ms])o.setMap(null);w.tr=[];w.ms=[]};
 function css(){if(D.getElementById('mmCss'))return;const c=D.createElement('style');c.id='mmCss';c.textContent=CSS;D.head.append(c)}

 // 지도 하나에 붙인다. home은 부동산 지도(지적도까지 보인다).
 // 데이트 지도와 부동산 지도는 켠 것을 따로 기억한다. 한쪽에서 켠 것이 다른 쪽을 어지럽히지 않는다.
 const KEEP={};let side=null;const mine=w=>(w.home?'home':'near')===side;
 function turn(home){const s=home?'home':'near';if(s===side)return;if(side)KEEP[side]={...S};Object.assign(S,START,KEEP[s],{dist:false});side=s;D.body.classList.remove('mmRuling')}
 function on(map,el,home){
  css();turn(!!home);const k=root.kakao.maps;let w=W.get(map);
  if(!w){w={map,el,home,tr:[],ms:[],P:[],run:0,has:new Set(),lv:0};W.set(map,w);k.event?.addListener?.(map,'idle',()=>{if(!mine(w))return;if(S.trail)trails(w);extra(w.home).forEach(x=>{if(x.on())x.draw?.(w)})})}
  w.el=el;w.home=home;paint(w)
 }
 // 겹침 지도는 바뀐 것만 붙이고 뗀다.
 function paint(w){
  const M=root.kakao?.maps?.MapTypeId;if(!M||!w.map.setMapTypeId)return;
  const base=S.base==='sky'?M.HYBRID:M.ROADMAP;if(w.base!==base){w.map.setMapTypeId(base);w.base=base}
  for(const [k,on] of [['TERRAIN',S.base==='ter'],['TRAFFIC',S.traf],['USE_DISTRICT',S.land&&w.home],['ROADVIEW',S.rv]]){
   if(on===w.has.has(k))continue;on?(w.map.addOverlayMapTypeId(M[k]),w.has.add(k)):(w.map.removeOverlayMapTypeId(M[k]),w.has.delete(k))}
  if(S.trail)trails(w);else{w.run++;for(const o of w.tr)o.setMap(null);w.tr=[];w.say=''}
  if(!S.dist&&(w.P.length||w.ms.length)){w.P=[];ruler(w)}
  for(const x of extra(w.home))x.draw?.(w);
  legend(w);button(w)
 }
 async function trails(w){
  const k=root.kakao.maps,run=++w.run,lv=w.map.getLevel();
  const clear=()=>{for(const o of w.tr)o.setMap(null);w.tr=[]};
  if(lv>TRAIL_LV){clear();w.say='지도를 더 확대하면 등산로가 나와요';w.key='';legend(w);return}
  const B=w.map.getBounds(),s=B.getSouthWest(),n=B.getNorthEast(),b=[s.getLat(),s.getLng(),n.getLat(),n.getLng()];
  const C=cells(b),got=await Promise.all(C.map(([i,j])=>get(i,j)));
  if(run!==w.run||!S.trail||!w.el.isConnected)return;
  const {rows,cut}=pick(got.flatMap(L=>L||[]),b),at=p=>new k.LatLng(p[0],p[1]);
  clear();
  // 난이도마다 선 하나로 묶어 그린다. 길마다 따로 그리면 지도가 무거워진다.
  GRADE.forEach(([,color],g)=>{const L=rows.filter(r=>r.g===g);if(L.length)w.tr.push(new k.Polyline({map:w.map,path:L.map(r=>r.p.map(at)),strokeWeight:lv<=4?4:3,strokeColor:color,strokeOpacity:.85,strokeStyle:g?'solid':'shortdash'}))});
  if(lv<=5){const seen=new Set();for(const r of rows.filter(r=>r.n&&!/^\d/.test(r.n)).sort((a,z)=>z.p.length-a.p.length)){if(seen.size>=5)break;if(seen.has(r.n))continue;const m=r.p[r.p.length>>1];if(m[0]<b[0]||m[0]>b[2]||m[1]<b[1]||m[1]>b[3])continue;seen.add(r.n);const e=D.createElement('span');e.className='mmTn';e.textContent=r.n;w.tr.push(new k.CustomOverlay({map:w.map,position:at(m),content:e,xAnchor:.5,yAnchor:.5,zIndex:1}))}}
  w.g=[...new Set(rows.map(r=>r.g))].sort();
  w.say=got.includes(null)?'등산로 자료를 불러오지 못했어요. 지도를 조금 움직이면 다시 받아요':!rows.length?'이 화면에는 등산로가 없어요':cut?'길이 많아 가운데만 보여요':'';legend(w)
 }
 // 거리 재기: 누른 자리마다 점을 찍고 이은 길이를 적는다.
 function ruler(w){
  const k=root.kakao.maps,at=p=>new k.LatLng(p[0],p[1]);for(const o of w.ms)o.setMap(null);w.ms=[];
  if(w.P.length>1)w.ms.push(new k.Polyline({map:w.map,path:w.P.map(at),strokeWeight:4,strokeColor:'#1D1B1A',strokeOpacity:.9,strokeStyle:'solid'}));
  w.P.forEach((p,i)=>{const e=D.createElement('span');e.className='mmDot'+(i===w.P.length-1?' end':'');w.ms.push(new k.CustomOverlay({map:w.map,position:at(p),content:e,xAnchor:.5,yAnchor:.5,zIndex:7}))});
  legend(w)
 }
 // 지도의 빈 자리를 눌렀을 때. 여기서 쓴 누름이면 true를 돌려 다른 일이 일어나지 않게 한다.
 function tap(map,ll){
  const w=W.get(map);if(!w)return false;
  if(S.dist){if(w.P.length<30)w.P.push(ll);ruler(w);return true}
  if(S.rv&&root.X_roadview){root.X_roadview(ll);return true}
  return false
 }
 const key=L=>'<span class="mmKey">'+L.map(([t,c])=>'<i style="--c:'+c+'">'+t+'</i>').join('')+'</span>';
 const row=(t,h)=>'<div class="mmRow"><b>'+t+'</b>'+h+'</div>';
 function legend(w){
  let e=w.el.querySelector(':scope>.mmLeg');const L=[];
  if(S.dist)L.push('<div class="mmRule"><b role="status">'+(w.P.length<2?w.P.length?'다음 자리를 눌러 주세요':'잴 곳을 차례로 눌러 주세요':say(length(w.P)))+'</b>'+(w.P.length?'<button type="button" data-mm="undo">한 점 지우기</button>':'')+'<button type="button" data-mm="dist">끝내기</button></div>'+(w.P.length>1?'<small>찍은 점을 곧게 이은 거리예요</small>':''));
  if(S.rv&&!S.dist)L.push('<small>파란 길을 누르면 거리 사진이 열려요</small>');
  if(S.traf)L.push(row('도로',key(SPEED)));
  if(S.trail)L.push((w.say?'<small role="status">'+w.say+'</small>':'')+(w.g?.length&&!/확대|없어요|못했/.test(w.say||'')?row('등산로',key(w.g.map(g=>g?GRADE[g]:['등급 없음',GRADE[0][1]]))):''));
  for(const x of extra(w.home))if(x.leg&&x.on()){const t=x.leg();if(t)L.push('<small>'+t+'</small>')}
  // 출처는 켠 것끼리 한 줄로 모아 지도를 덜 가린다.
  const from=[S.traf&&'카카오 실시간',S.trail&&'© OpenStreetMap 기여자 · 통제는 따로 확인'].filter(Boolean);if(from.length)L.push('<small>'+from.join(' · ')+'</small>');
  if(!L.length){e?.remove();return}
  if(!e){e=D.createElement('div');e.className='mmLeg';w.el.append(e)}
  if(w.home)e.style.bottom=(root.X_mapLow?.()||0)+12+'px';
  const h=L.join('');if(e._h!==h){e._h=h;e.innerHTML=h}
 }
 function button(w){const b=w.el.querySelector('[data-mm=open]'),n=count(w.home);if(!b)return;b.classList.toggle('on',n>0);b.setAttribute('aria-label','지도 보기'+(n?', '+n+'가지 켜짐':''));let i=b.querySelector('em');if(!n)i?.remove();else{if(!i){i=D.createElement('em');b.append(i)}i.textContent=n}}
 const openBtn=(cls='')=>'<button type="button" class="mmBtn '+cls+'" data-mm="open" aria-haspopup="dialog" aria-expanded="false" aria-label="지도 보기">'+ICON.open+'</button>';
 const xb=x=>'<button type="button" data-mm="x-'+x.k+'" aria-pressed="'+!!x.on()+'">'+(x.svg||'')+x.t+'</button>';
 const groups=home=>[...new Set(extra(home).map(x=>x.g).filter(Boolean))].map(g=>'<p class="mmG">'+g+'</p><div class="mmMore mmChips" role="group" aria-label="'+g+'">'+extra(home).filter(x=>x.g===g).map(xb).join('')+'</div>').join('');
 const body=home=>'<div class="mmBase" role="group" aria-label="지도 종류">'+BASE.map(([k,t])=>'<button type="button" data-mm="b-'+k+'" aria-pressed="'+(S.base===k)+'"><i class="mm-'+k+'" aria-hidden="true"></i>'+t+'</button>').join('')+'</div><div class="mmMore" role="group" aria-label="지도에 더 보기">'+MORE.filter(([k])=>k!=='land'||home).map(([k,t])=>'<button type="button" data-mm="'+k+'" aria-pressed="'+S[k]+'">'+ICON[k]+t+'</button>').join('')+extra(home).filter(x=>!x.g).map(xb).join('')+'</div>'+(S.traf?'<a class="mmOut" href="https://www.its.go.kr/" target="_blank" rel="noopener">도로 영상 보기 ↗ 국가교통정보센터</a>':'')+groups(home)+(home?'<div class="mmZoom" role="group" aria-label="크기"><button type="button" data-mzoom="-1" aria-label="지도 확대">+ 확대</button><button type="button" data-mzoom="1" aria-label="지도 축소">− 축소</button></div>':'')+(count(home)?'<button type="button" class="mmOff" data-mm="off">모두 끄기</button>':'');
 const shut=()=>{const p=D.querySelector('.mmPanel');if(!p)return false;p.remove();D.querySelectorAll('[data-mm=open]').forEach(b=>b.setAttribute('aria-expanded','false'));return true};
 // 단추 옆에 펴되 지도와 아래 메뉴 밖으로 나가지 않게 한다. 모자라면 창 안에서 민다.
 const spot=(p,btn)=>{const h=p.offsetParent?.getBoundingClientRect(),r=btn.getBoundingClientRect();if(!h)return;const room=Math.min(h.bottom,innerHeight-(D.querySelector('.bnav')?.offsetHeight||0),p.parentElement.matches('.mapBox')?D.querySelector('.mapSheet')?.getBoundingClientRect().top||1e4:1e4)-h.top;p.style.maxHeight=room-20+'px';p.style.top=Math.max(8,Math.min(r.top-h.top,room-p.offsetHeight-12))+'px';p.style.right=Math.max(8,h.right-r.left+8)+'px'};
 function open(btn){
  css();const w=live().find(w=>w.el.offsetWidth);if(!w)return;if(!mine(w)){turn(!!w.home);paint(w)}
  const p=D.createElement('section');p.className='mmPanel';p.setAttribute('role','dialog');p.setAttribute('aria-label','지도 보기');
  p.innerHTML='<header><b>지도 보기</b><button type="button" data-mm="shut" aria-label="닫기">×</button></header><div class="mmIn">'+body(w.home)+'</div>';
  btn.closest('.rhNearMap,.mapBox')?.append(p);btn.setAttribute('aria-expanded','true');
  spot(p,btn)
 }
 function set(k){
  if(k.startsWith('x-')){const x=EXTRA.find(x=>x.k===k.slice(2));if(!x)return;x.tap()}
  else if(k==='off'){Object.assign(S,START);extra(live().find(w=>w.el.offsetWidth)?.home).forEach(x=>{if(moved(x))x.tap()})}
  else if(k.startsWith('b-'))S.base=k.slice(2);
  else{S[k]=!S[k];if(k==='dist'&&S.dist)S.rv=false;if(k==='rv'&&S.rv)S.dist=false}
  D.body.classList.toggle('mmRuling',S.dist);live().filter(mine).forEach(paint);
  const p=D.querySelector('.mmPanel .mmIn');if(!p)return;
  // 지도를 눌러야 하는 것을 켜면 창을 접어 지도가 보이게 한다.
  if(S[k]&&(k==='dist'||k==='rv')){shut();return}
  p.innerHTML=body(live().find(w=>w.el.offsetWidth)?.home);{const w=p.closest('.mmPanel'),b=w.parentElement.querySelector('[data-mm=open]');if(b)spot(w,b)}p.querySelector('[data-mm="'+k+'"]')?.focus({preventScroll:true})
 }
 D.addEventListener('click',e=>{
  const b=e.target.closest?.('[data-mm]');if(!b){if(!e.target.closest?.('.mmPanel'))shut();return}
  const k=b.dataset.mm;if(k==='open'){if(!shut())open(b)}else if(k==='shut'){shut();D.querySelector('[data-mm=open]')?.focus({preventScroll:true})}
  else if(k==='undo')live().forEach(w=>{if(w.P.length&&w.el.offsetWidth){w.P.pop();ruler(w)}});else set(k)
 });
 D.addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
 const CSS=`
.mmBtn{position:relative;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:rgba(255,255,255,.96);box-shadow:0 2px 8px rgba(36,48,72,.16);display:grid;place-items:center;color:#1D1B1A}
.mmBtn::before{content:"";position:absolute;inset:-3px}
.mmBtn svg,.mmMore svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.800;stroke-linecap:round;stroke-linejoin:round}
.mmBtn em{position:absolute;right:-3px;top:-3px;min-width:17px;height:17px;border-radius:9px;background:#CF3419;color:#fff;font:700 12px/17px Pretendard,sans-serif;text-align:center}
.rhNearMap .mmBtn{position:absolute;right:12px;top:calc(var(--rhTop,45%) - 150px);z-index:6}
.rhNearMap[data-stop=full] :is(.mmBtn,.mmLeg,.mmPanel){visibility:hidden}
.mmPanel{position:absolute;z-index:45;display:flex;flex-direction:column;width:min(264px,calc(100% - 70px));padding:6px 12px 12px;border-radius:18px;background:#fff;box-shadow:0 8px 28px rgba(25,31,40,.24);color:#1D1B1A;box-sizing:border-box}
.mmPanel header{display:flex;align-items:center;justify-content:space-between}.mmPanel header b{font-size:16px;font-weight:700}
.rhNearMap .mmPanel{left:0;right:0!important;top:auto!important;bottom:0;width:auto;max-height:calc(100% - 60px)!important;padding:14px 18px 16px;border-radius:22px 22px 0 0;animation:rhCatUp .24s cubic-bezier(.2,.8,.2,1)}.rhNearMap .mmPanel header b{font-size:17px}
html[data-design] body .mmPanel button:not(#_):not(#__):not(#___){min-width:0!important;margin:0;border:0!important;background:none!important;font-family:inherit;color:#1D1B1A!important;box-shadow:none!important}
html[data-design] body .mmPanel header button:not(#_):not(#__):not(#___){width:44px;height:44px;margin-right:-12px;font-size:20px;color:#716B67!important}
.mmPanel header{flex:none}.mmIn{overflow-y:auto;overscroll-behavior:contain;min-height:0}
.mmBase{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
html[data-design] body .mmPanel .mmBase button:not(#_):not(#__):not(#___){display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;height:auto!important;font-size:13px;font-weight:500}
.mmBase i{display:block;width:100%;height:44px;border-radius:12px;box-sizing:border-box;border:1px solid #EFEBE8}
.mmBase [aria-pressed=true] i{border:2px solid #1D1B1A}html[data-design] body .mmPanel .mmBase button[aria-pressed=true]:not(#_):not(#__):not(#___){font-weight:700}
.mm-road{background:linear-gradient(115deg,#F4F1EC 42%,#FFD98A 42% 52%,#F4F1EC 52%)}.mm-sky{background:linear-gradient(115deg,#3F5B45 42%,#8C8577 42% 50%,#4D6B50 50%)}.mm-ter{background:radial-gradient(circle at 62% 60%,#A9C39A 0 16%,#C3D5B5 16% 34%,#DCE6D2 34% 56%,#EEF1E8 56%)}
.mmMore{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:12px}
html[data-design] body .mmPanel .mmMore button:not(#_):not(#__):not(#___){display:flex;align-items:center;gap:7px;min-height:44px!important;padding:0 10px;border-radius:12px;background:#F7F4F2!important;font-size:14px;font-weight:500;white-space:nowrap}
html[data-design] body .mmPanel .mmMore button[aria-pressed=true]:not(#_):not(#__):not(#___){background:#1D1B1A!important;color:#fff!important;font-weight:700}
html[data-design] body .mmPanel .mmOff:not(#_):not(#__):not(#___){display:block;width:100%;min-height:44px!important;margin-top:4px;font-size:14px;color:#716B67!important}
.mmZoom{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin-top:4px}html[data-design] body .mmPanel .mmZoom button:not(#_):not(#__):not(#___){min-height:44px!important;font-size:14px;color:#716B67!important}
.mmLeg{position:absolute;z-index:6;left:12px;bottom:12px;max-width:calc(100% - 78px);padding:8px 11px;border-radius:13px;background:rgba(255,255,255,.96);box-shadow:0 2px 8px rgba(36,48,72,.16);font-size:13px;line-height:1.35;color:#1D1B1A;box-sizing:border-box;word-break:keep-all}
.mmLeg small{display:block;font-size:12px;color:#716B67}.mmLeg>*+*{margin-top:4px}.mmOut{display:grid;align-items:center;min-height:40px;margin-top:4px;font-size:13px;color:#716B67}.mmChips{display:flex;flex-wrap:wrap;margin-top:0}html[data-design] body .mmPanel .mmChips button:not(#_):not(#__):not(#___){border-radius:22px;padding:0 13px}.mmG{margin:12px 2px 6px;font-size:13px;color:#716B67}.mmRow{display:flex;gap:8px}.mmRow b{flex:none;font-weight:700}
.rhNearMap .mmLeg{bottom:auto;top:calc(var(--rhTop,45%) - 60px);transform:translateY(-100%)}
.mmKey{display:flex;flex-wrap:wrap;gap:2px 10px}.mmKey i{display:inline-flex;align-items:center;gap:4px;font-style:normal;font-weight:500}.mmKey i::before{content:"";width:14px;height:4px;border-radius:2px;background:var(--c)}
.mmRule{display:flex;flex-wrap:wrap;align-items:center;gap:2px 12px}.mmRule b{font-size:14px;font-weight:700}
html[data-design] body .mmRule button:not(#_):not(#__):not(#___){min-width:0!important;min-height:36px!important;height:36px!important;padding:0;border:0!important;background:none!important;font-size:14px;font-weight:700;color:#CF3419!important;box-shadow:none!important}
.mmDot{display:block;width:10px;height:10px;border-radius:50%;background:#fff;border:3px solid #1D1B1A;box-sizing:content-box;pointer-events:none}.mmDot.end{background:#CF3419}
.mmTn{padding:2px 6px;border-radius:7px;background:rgba(255,255,255,.92);font-size:12px;font-weight:700;color:#4E342E;white-space:nowrap;pointer-events:none}
body.mmRuling :is(.rhMiniPins,.housePin,.recPin,.poiPin,.goPin){pointer-events:none!important;opacity:.45}body.mmRuling .rhMiniPins *{pointer-events:none!important}
`;
 const redraw=()=>{live().filter(mine).forEach(w=>{legend(w);button(w)});const p=D.querySelector('.mmPanel .mmIn');if(p)p.innerHTML=body(live().find(w=>w.el.offsetWidth)?.home)};
 root.MapMore={on,add,redraw,now:()=>live().find(w=>w.el.offsetWidth),tap,btn:openBtn,state:S,set,shut};
})(typeof window==='undefined'?globalThis:window);
