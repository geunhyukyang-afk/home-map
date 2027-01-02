// 내 기록으로 코스 짜기. 이 휴대전화 안에서 계산만 하고, 배운 값은 어디에도 저장하거나 보내지 않는다.
// 기록이 적거나 뚜렷한 버릇이 없으면 null을 돌려준다. 그때 화면은 지금처럼 가까운 곳으로 짜고, 배웠다고 말하지 않는다.
(root=>{
const DAY=86400000,KST=9*3600000,LEAST=3,HALF=180*DAY,REST=14*DAY;
const KIND={food:'맛집',cafe:'카페',date:'나들이'};
const day=t=>new Date(t+KST).toISOString().slice(0,10),weekend=t=>[0,6].includes(new Date(t+KST).getUTCDay());
const meters=(a,b)=>{const r=Math.PI/180;return Math.hypot((b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),(b[0]-a[0])*r)*6371000};
const num=p=>/^\d{3,15}$/.test(String(p||''))?String(p):'';
// records: 앱의 기록 그대로. stops가 있으면 코스, place만 있으면 한 곳을 들른 기록이다.
function learn(records,now=Date.now()){
 const places=new Map(),days=new Map();
 const hit=(p,t,k,rt)=>{const x=places.get(p)||{on:new Set(),last:0,k:'',low:false,seen:0};x.on.add(day(t));x.last=Math.max(x.last,t);if(KIND[k])x.k=k;if(rt>0&&t>=x.seen){x.low=rt<=2;x.seen=t}places.set(p,x)};
 for(const r of Array.isArray(records)?records:[]){
  const t=+r?.at;if(!(t>0)||t>now+DAY)continue;
  if(num(r.place)&&!(r.lk&&!r.pics?.length&&!(r.rt>0)))hit(num(r.place),t,'',+r.rt);
  const S=(Array.isArray(r.stops)?r.stops:[]).filter(s=>s&&KIND[s.k]);
  for(const s of S)if(num(s.p))hit(num(s.p),t,s.k,0);
  if(S.length<2)continue;
  // 둘이 같은 날을 따로 남겨도 데이트는 한 번으로 센다.
  const c={t,S:S.map(s=>s.k)},had=days.get(day(t));if(!had||had.S.length<c.S.length)days.set(day(t),c)
 }
 return {now,courses:[...days.values()].sort((a,b)=>b.t-a.t),places}
}
// 자주 간 순서. 두 번 넘게, 다섯 번에 두 번 넘게 나온 것만 버릇으로 본다.
function habit(p,at=p.now){
 const w=weekend(at),same=p.courses.filter(c=>weekend(c.t)===w),own=same.length>=LEAST,C=own?same:p.courses;
 if(C.length<LEAST)return null;
 const G=new Map();for(const c of C){const k=c.S.join('>'),g=G.get(k)||{S:c.S,n:0,w:0};g.n++;g.w+=2**(-(p.now-c.t)/HALF);G.set(k,g)}
 const b=[...G.values()].sort((x,y)=>y.w-x.w||y.n-x.n)[0];
 if(b.n<2||b.n/C.length<.4)return null;
 return {order:b.S,n:b.n,of:C.length,why:(own?w?'주말 ':'평일 ':'')+'데이트 '+C.length+'번 중 '+b.n+'번이 '+b.S.map(k=>KIND[k]).join(', ')+' 순서였어요'}
}
// pool: {food:[{id,name,lat,lng,catShort}],cafe,date} 지금 동네에서 찾은 곳. skip: 이번에 넘긴 곳.
// 돌려주는 값: {why, stops:[{c,id,why}]}. c와 id는 앱의 코스 모양 그대로다.
function plan(p,{pool={},at=p.now,skip=[]}={}){
 const h=habit(p,at);if(!h)return null;
 const no=new Set(skip.map(String)),used=new Set(),taste=new Map(),out=[];let prev=null,back=false;
 const cat=x=>String(x.catShort||'').split(',')[0].trim();
 // 카카오의 분류는 저장하지 않으므로, 지금 찾은 곳 가운데 가 본 곳에서만 입맛을 센다.
 for(const k in KIND)for(const x of pool[k]||[]){const v=places(p,x);if(v&&!v.low&&cat(x))taste.set(k+cat(x),(taste.get(k+cat(x))||0)+v.on.size)}
 for(const c of h.order){
  const L=(pool[c]||[]).filter(x=>num(x.id)&&!used.has(String(x.id))&&!no.has(String(x.id))).map(x=>{
   const v=places(p,x),again=v&&v.on.size>=2&&!v.low&&p.now-v.last>=REST;
   // 한 번 가 본 곳은 빼고, 여러 번 간 곳은 코스에 하나만 넣는다.
   if(v&&(!again||back))return null;
   const n=taste.get(c+cat(x))||0,m=prev?meters([prev.lat,prev.lng],[x.lat,x.lng]):0;
   return {x,v,n,s:(again?.6:0)+Math.min(n,4)*.12-Math.min(m,2000)/1000-(prev&&m<30?.3:0)}
  }).filter(Boolean).sort((a,b)=>b.s-a.s);
  const b=L[0];if(!b)continue;
  used.add(String(b.x.id));if(b.v)back=true;prev=b.x;
  out.push({c,id:String(b.x.id),why:b.v?b.v.on.size+'번 간 곳':b.n>=2?cat(b.x)+' '+b.n+'번 갔어요':''})
 }
 return out.length>=2?{why:h.why,stops:out}:null
}
const places=(p,x)=>p.places.get(String(x.id));
const api={learn,habit,plan,LEAST};
if(typeof module==='object'&&module.exports)module.exports=api;else root.CourseLearn=api;
})(typeof window==='object'?window:globalThis);
