// 실제 이동 시간. 카카오 길찾기에 두 곳의 위치만 보내 묻고, 받은 값은 이 화면이 열려 있는 동안에만 쓴다.
// 카카오는 길찾기 결과를 저장하거나 공개하는 것을 허락하지 않는다. 기기, 서버, 파일 어디에도 남기지 말 것.
// 그래서 같은 두 곳을 다시 묻지 않게 하는 기억(seen)도 메모리에만 두고, 화면을 닫으면 사라지게 한다. 30분이 지나면 새로 묻는다.
// 하루 무료 횟수(2026-12-24 확인, https://developers.kakao.com/docs/latest/ko/getting-started/quota):
// 자동차(시각 지정, future/directions) 5,000번, 자동차(지금, directions) 10,000번, 카카오맵 도보와 대중교통 각각 1,000번.
// 자동차 길은 먼저 실시간 추천 하나만 묻는다(순위를 세울 때 횟수를 세 배로 쓰지 않으려고). 사용자가 고른 집만 more()로 큰길 우선과 거리 우선을 더 묻는다(한 짝당 2번 더).
// 2026-12-24 확인: 이 열쇠로 RECOMMEND, TIME, DISTANCE, MAIN_ROAD가 모두 오고, alternatives=true는 이름 없는 길을 하나 더 줄 뿐이라 쓰지 않는다. 큰길 우선이 오지 않으면 그 후보만 뺀다.
// 유료 사용을 켜지 않았으므로 넘으면 답이 오지 않을 뿐 돈은 들지 않는다. 답이 없으면 화면이 직선거리로 대신하고, 실제 경로가 아니라고 밝힌다.
(root=>{
 const KEEP=30*60000,CAP=150,CAPCAR=450,HOST='https://apis-navi.kakaomobility.com/v1/';
 // 공개돼도 되는 주소. 우리 앱 주소에서 온 물음만 받고, 위치도 답도 남기지 않는다(worker/route).
 if(root.ROUTE_HOST===undefined&&typeof root.document!=='undefined')root.ROUTE_HOST='https://izip-route.geunhyukyang.workers.dev';
 const seen=new Map(),line=[];let running=0;
 const kst=t=>new Date(t+32400000);
 // 다가오는 평일의 그 시각에 출발한다고 묻는다. 물을 때마다 달라지지 않게 날과 시각을 정해 둔다.
 // 날짜까지 고른 때(202612300800)는 그대로 묻는다.
 function depart(clock='08:00',t=Date.now()){
  if(/^\d{12}$/.test(clock))return clock;
  const [h,m]=clock.split(':').map(Number),d=kst(t);d.setUTCHours(h,m,0,0);
  while(d.getTime()<=t+32400000+600000||[0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);
  return d.toISOString().slice(0,16).replace(/[-T:]/g,'')
 }
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>32&&p[0]<39.5&&p[1]>124&&p[1]<132;
 const xy=p=>p[1].toFixed(6)+','+p[0].toFixed(6),keyOf=(a,b,clock)=>xy(a)+'>'+xy(b)+'@'+clock;
 // 답에서 쓸 것만 추린다. 시간은 올림한 분, 길은 [위도, 경도] 줄.
 function readRoute(r){
  const s=r?.summary;
  if(r?.result_code===104)return {min:1,m:0,toll:0,path:[]};
  if(r?.result_code!==0||!(s?.duration>0)||!(s?.distance>=0))return null;
  const path=[];
  for(const x of r.sections||[])for(const d of x.roads||[])for(let i=0;i+1<d.vertexes.length;i+=2)path.push([d.vertexes[i+1],d.vertexes[i]]);
  return {min:Math.max(1,Math.ceil(s.duration/60)),m:s.distance,toll:s.fare?.toll||0,taxi:s.fare?.taxi||0,path,got:s.priority||''}
 }
 function read(j){
  const r=j?.routes?.[0];const v=readRoute(r);return v?{min:v.min,m:v.m,toll:v.toll,...(v.taxi?{taxi:v.taxi}:{}),path:v.path}:null
 }
 // 자동차 후보: 보낸 우선순위와 카카오가 밝힌 우선순위가 다르면 그 이름을 붙이지 않고 카카오가 밝힌 이름을 쓴다.
 const PRIO={RECOMMEND:'실시간 추천',MAIN_ROAD:'큰길 우선',DISTANCE:'거리 우선',TIME:'최단 시간'};
 const CARP=['RECOMMEND','MAIN_ROAD','DISTANCE'];
 function readAll(j,prio){
  const out=[];
  for(const r of j?.routes||[]){const v=readRoute(r);if(!v)continue;
   const kind=v.got||prio,label=PRIO[kind]||'';
   out.push({min:v.min,m:v.m,toll:v.toll,path:v.path,kind,name:label})
  }
  return out
 }
 async function ask(url,kakao){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(url,{headers:kakao?{Authorization:'KakaoAK '+root.KAKAO_NAVI_KEY}:{},signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});return r.ok?await r.json():null}finally{clearTimeout(t)}
 }
 function pump(){while(running<4&&line.length){running++;line.shift()().finally(()=>{running--;pump()})}}
 // 도보와 대중교통은 카카오가 화면에서 바로 부르지 못하게 해서 우리 중계 서버(worker/route)를 거친다. 거기에도 남기지 않는다.
 const line2=L=>(L||[]).filter(p=>Array.isArray(p)).map(p=>[p[1],p[0]]),mins=s=>Math.max(1,Math.ceil(s/60));
 function readWalk(j){
  if(j?.status==='SAME_POINT')return {min:1,m:0,path:[]};
  const p=j?.route?.properties;if(j?.status!=='OK'||!(p?.totalTime>0))return null;
  return {min:mins(p.totalTime),m:p.totalDistance,path:(j.route.legs||[]).flatMap(l=>(l.steps||[]).flatMap(x=>line2(x.path?.points)))}
 }
 // 대중교통은 길이 여럿이다. 빠른 순으로 여덟 개까지 쓰고, 맨 앞의 것이 대표다.
 function readTransit(j){
  if(j?.status!=='OK')return null;
  const L=(j.routes||[]).filter(r=>r?.properties?.totalTime>0).map(r=>{
   const p=r.properties,steps=(r.steps||[]).map(x=>{const q=x.properties||{};return {type:q.type,min:mins(q.time||0),sec:q.time||0,m:q.distance||0,say:q.guidance||'',stops:(q.stops||[]).map(v=>v.name).filter(Boolean),cars:(q.vehicles||[]).filter(v=>v?.name).map(v=>({n:v.name,t:v.type||''})),path:line2(x.path?.points)}});
   const ride=steps.filter(x=>x.type!=='WALKING').reduce((n,x)=>n+x.sec,0),walk=steps.filter(x=>x.type==='WALKING').reduce((n,x)=>n+x.sec,0);
   return {min:mins(p.totalTime),m:p.totalDistance||0,change:p.transfers||0,fare:p.fare?.value??p.fare?.min??null,fareMax:p.fare?.value==null?p.fare?.max??null:null,walk:walk?mins(walk):0,rest:Math.max(0,Math.round((p.totalTime-ride-walk)/60)),steps,path:steps.flatMap(x=>x.path)}
  }).sort((a,b)=>a.min-b.min||a.change-b.change).slice(0,8);
  return L.length?{...L[0],routes:L}:null
 }
 const carUrl=(a,b,clock,prio)=>HOST+'future/directions?origin='+xy(a)+'&destination='+xy(b)+'&departure_time='+depart(clock)+'&priority='+prio;
 const WAY={
  car:{cap:CAPCAR,url:carUrl,read},
  // 집과 집 사이처럼 떠나는 시각이 없는 길. 지금 기준으로 묻는다.
  road:{cap:60,url:(a,b)=>HOST+'directions?origin='+xy(a)+'&destination='+xy(b)+'&priority=TIME',read},
  walk:{cap:40,url:(a,b)=>root.ROUTE_HOST+'/walk?from='+xy(a)+'&to='+xy(b),read:readWalk},
  // 두 사람에게 맞는 집은 한 번 찾을 때 서른 번 남짓 묻는다. 중계 서버는 한 곳에서 1분에 40번까지 받는다.
  transit:{cap:120,url:(a,b)=>root.ROUTE_HOST+'/transit?from='+xy(a)+'&to='+xy(b),read:readTransit}
 };
 const own=way=>way==='car'||way==='road',free={car:5000,road:10000,walk:1000,transit:1000};
 const used={},ready=way=>own(way)?!!root.KAKAO_NAVI_KEY:!!root.ROUTE_HOST,tag=(way,a,b,clock)=>way+' '+keyOf(a,b,way==='car'?clock:'');
 // 큰길 우선이 이 열쇠로 오는지 한 번 보면 기억한다. 오지 않으면 그 뒤로는 묻지 않는다.
 let mainRoad=null;
 // 우선순위마다 한 번씩 묻는다. 무료 횟수를 지키려고 이번에 쓸 몫(CAPCAR)을 넘으면 묻지 않는다.
 async function carAsk(a,b,clock,prios){
  const groups=await Promise.all(prios.map(async p=>{
   if((used.car||0)>=CAPCAR)return [];
   used.car=(used.car||0)+1;
   let j=null;try{j=await ask(carUrl(a,b,clock,p),true)}catch{}
   const L=readAll(j,p).slice(0,1);
   if(p==='MAIN_ROAD'&&!L.some(x=>x.kind==='MAIN_ROAD'))mainRoad=false;
   return L
  }));
  return groups.flat()
 }
 const same=v=>[v.m,v.min,v.toll,v.path.length].join('|');
 // 대표는 실시간 추천 하나. 모든 집을 같은 잣대로 견주려고 대표는 나중에 후보가 늘어도 바뀌지 않는다.
 async function carAll(a,b,clock){
  const [v]=await carAsk(a,b,clock,['RECOMMEND']);
  return v?{...v,routes:[v]}:null
 }
 // 고른 집의 후보를 더 받는다. 같은 길(거리, 시간, 통행료, 길 길이)은 하나로 합치고, 대표 뒤에 빠른 순으로 둔다. 후보는 세 개까지.
 function more(a,b,clock='08:00'){
  return get('car',a,b,clock).then(v=>{
   const row=seen.get(tag('car',a,b,clock));if(!v||!row||row.value!==v)return v;
   return row.more||(row.more=carAsk(a,b,clock,CARP.filter(p=>p!=='RECOMMEND'&&(p!=='MAIN_ROAD'||mainRoad!==false))).then(L=>{
    const at=new Map(v.routes.map(x=>[same(x),x])),rest=[];
    for(const x of L){const o=at.get(same(x));if(o){if(!o.name&&x.name)o.name=x.name;continue}at.set(same(x),x);rest.push(x)}
    rest.sort((x,y)=>x.min-y.min||CARP.indexOf(x.kind)-CARP.indexOf(y.kind));
    v.routes=[v.routes[0],...rest].slice(0,3);return v
   }))
  })
 }
 function get(way,a,b,clock='08:00'){
  const W=WAY[way];if(!ready(way)||!point(a)||!point(b))return Promise.resolve(null);
  const key=tag(way,a,b,clock),old=seen.get(key);
  if(old&&Date.now()-old.at<KEEP)return old.job;
  if((used[way]||0)>=W.cap)return Promise.resolve(null);
  const row={at:Date.now(),value:undefined};
  row.job=new Promise(done=>{line.push(async()=>{
   let v=null;
   try{
    if(way==='car')v=await carAll(a,b,clock);
    else{used[way]=(used[way]||0)+1;v=W.read(await ask(W.url(a,b,clock),own(way)))}
   }catch{}
   row.value=v;done(v)
  });pump()});
  seen.set(key,row);
  // 못 받은 것은 잠시 뒤 다시 물을 수 있게 한다.
  row.job.then(v=>{if(!v)setTimeout(()=>{if(seen.get(key)===row)seen.delete(key)},60000)});
  return row.job
 }
 // 이미 받은 값. 아직이면 undefined, 못 받았으면 null.
 function look(way,a,b,clock='08:00'){
  if(!point(a)||!point(b))return null;
  const r=seen.get(tag(way,a,b,clock));return r&&Date.now()-r.at<KEEP?r.value:undefined
 }
 const car=(a,b,clock)=>get('car',a,b,clock),peek=(a,b,clock)=>look('car',a,b,clock);
 root.Trip={car,peek,get,look,more,depart,read,readAll,readWalk,readTransit,used,free,full:way=>(used[way]||0)>=WAY[way].cap,get ready(){return ready('car')},get wide(){return ready('walk')}};
 if(typeof module!=='undefined')module.exports=root.Trip
})(typeof window==='undefined'?globalThis:window);
