// 실제 이동 시간. 카카오 길찾기에 두 곳의 위치만 보내 묻고, 받은 값은 이 화면이 열려 있는 동안에만 쓴다.
// 카카오는 길찾기 결과를 저장하거나 공개하는 것을 허락하지 않는다. 기기, 서버, 파일 어디에도 남기지 말 것.
// 하루 무료 횟수: 자동차(시각 지정) 5,000번, 자동차(지금) 10,000번. 넘으면 답이 오지 않을 뿐 돈은 들지 않는다.
(root=>{
 const KEEP=30*60000,CAP=150,HOST='https://apis-navi.kakaomobility.com/v1/';
 const seen=new Map(),line=[];let running=0,used=0;
 const kst=t=>new Date(t+32400000);
 // 다가오는 평일의 그 시각에 출발한다고 묻는다. 물을 때마다 달라지지 않게 날과 시각을 정해 둔다.
 function depart(clock='08:00',t=Date.now()){
  const [h,m]=clock.split(':').map(Number),d=kst(t);d.setUTCHours(h,m,0,0);
  while(d.getTime()<=t+32400000+600000||[0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()+1);
  return d.toISOString().slice(0,16).replace(/[-T:]/g,'')
 }
 const point=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>32&&p[0]<39.5&&p[1]>124&&p[1]<132;
 const xy=p=>p[1].toFixed(6)+','+p[0].toFixed(6),keyOf=(a,b,clock)=>xy(a)+'>'+xy(b)+'@'+clock;
 // 답에서 쓸 것만 추린다. 시간은 올림한 분, 길은 [위도, 경도] 줄.
 function read(j){
  const r=j?.routes?.[0],s=r?.summary;
  if(r?.result_code===104)return {min:1,m:0,toll:0,path:[]};
  if(r?.result_code!==0||!(s?.duration>0)||!(s?.distance>=0))return null;
  const path=[];
  for(const x of r.sections||[])for(const d of x.roads||[])for(let i=0;i+1<d.vertexes.length;i+=2)path.push([d.vertexes[i+1],d.vertexes[i]]);
  return {min:Math.max(1,Math.ceil(s.duration/60)),m:s.distance,toll:s.fare?.toll||0,path}
 }
 async function ask(url){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch(url,{headers:{Authorization:'KakaoAK '+root.KAKAO_NAVI_KEY},signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});return r.ok?await r.json():null}finally{clearTimeout(t)}
 }
 function pump(){while(running<4&&line.length){running++;line.shift()().finally(()=>{running--;pump()})}}
 function car(a,b,clock='08:00'){
  if(!root.KAKAO_NAVI_KEY||!point(a)||!point(b))return Promise.resolve(null);
  const key=keyOf(a,b,clock),old=seen.get(key);
  if(old&&Date.now()-old.at<KEEP)return old.job;
  if(used>=CAP)return Promise.resolve(null);
  used++;
  const row={at:Date.now(),value:undefined};
  row.job=new Promise(done=>{line.push(async()=>{
   let v=null;
   try{v=read(await ask(HOST+'future/directions?origin='+xy(a)+'&destination='+xy(b)+'&departure_time='+depart(clock)+'&priority=TIME'))}catch{}
   row.value=v;done(v)
  });pump()});
  seen.set(key,row);
  // 못 받은 것은 잠시 뒤 다시 물을 수 있게 한다.
  row.job.then(v=>{if(!v)setTimeout(()=>{if(seen.get(key)===row)seen.delete(key)},60000)});
  return row.job
 }
 // 이미 받은 값. 아직이면 undefined, 못 받았으면 null.
 function peek(a,b,clock='08:00'){
  if(!point(a)||!point(b))return null;
  const r=seen.get(keyOf(a,b,clock));return r&&Date.now()-r.at<KEEP?r.value:undefined
 }
 root.Trip={car,peek,depart,read,get ready(){return !!root.KAKAO_NAVI_KEY}};
 if(typeof module!=='undefined')module.exports=root.Trip
})(typeof window==='undefined'?globalThis:window);
