// 다녀온 곳 맞히기: 고른 사진의 찍은 때와 자리, 짜 둔 코스로 "여기 맞을까요?"를 만든다. 화면과 떨어져 있어 tests/been.test.js에서 그대로 시험한다.
// 지킬 것: 사진 속 자리와 찍은 때는 이 휴대전화의 메모리에서만 쓴다. 서버, 저장소, 상대에게 보내지 않는다.
// 장소를 찾을 때 카카오에 가는 것은 50m쯤으로 뭉갠 자리(sendPoint)뿐이고, 정확한 거리는 여기서 잰다.
// 남기는 것(toStops)은 본인이 맞다고 한 곳의 종류, 카카오 번호, 직접 쓴 이름, 사진 번호뿐이다.
(root=>{
const MIN=60000,HOUR=60*MIN,DAY=24*HOUR,KST=9*HOUR;
const NEAR=120,SAME=150,GAP=45*MIN,LATE=3*HOUR,AVOID=300,CELL=0.0005,RADIUS=NEAR+40;
// 묻는 갈래는 셋뿐이다. 숙소, 병원, 학교처럼 조심할 곳은 후보에 올리지 않는다.
const ASK=['food','cafe','date'];
const inKorea=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>32&&p[0]<39.5&&p[1]>124&&p[1]<132;
const meters=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),y=(b[0]-a[0])*r;return Math.hypot(x,y)*6371000};
const kst=t=>new Date(t+KST);
// 새벽 다섯 시까지는 전날 데이트로 본다.
const dayOf=t=>kst(t-5*HOUR).toISOString().slice(0,10);
const hourOf=t=>{const d=kst(t);return d.getUTCHours()+d.getUTCMinutes()/60};

// ── 사진 읽기 ──
function tiff(v,at){
 const end=v.byteLength,u16=o=>o+2<=end?v.getUint16(o,le):0,u32=o=>o+4<=end?v.getUint32(o,le):0;
 const mark=at+8<=end?v.getUint16(at):0,le=mark===0x4949;if(!le&&mark!==0x4D4D||u16(at+2)!==42)return null;
 const SIZE={1:1,2:1,3:2,4:4,5:8,7:1,9:4,10:8};
 const dir=o=>{const m=new Map(),n=o?u16(at+o):0;if(!o||n>500)return m;
  for(let i=0;i<n;i++){const e=at+o+2+i*12;if(e+12>end)break;const type=u16(e+2),count=u32(e+4),size=(SIZE[type]||0)*count;if(!size||size>4096)continue;const p=size<=4?e+8:at+u32(e+8);if(p+size<=end)m.set(u16(e),{type,count,p})}
  return m};
 const text=x=>{let s='';if(x?.type===2)for(let i=0;i<x.count;i++){const c=v.getUint8(x.p+i);if(!c)break;s+=String.fromCharCode(c)}return s.trim()};
 const long=x=>x?x.type===3?u16(x.p):u32(x.p):0;
 const nums=x=>x?.type===5?Array.from({length:x.count},(_,i)=>{const d=u32(x.p+i*8+4);return d?u32(x.p+i*8)/d:NaN}):[];
 const top=dir(u32(at+4)),sub=dir(long(top.get(0x8769))),gps=dir(long(top.get(0x8825)));
 // 사진에 시간대가 없으면 우리나라 시각으로 본다.
 const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(text(sub.get(0x9003))||text(sub.get(0x9004))),z=/^([+-])(\d\d):(\d\d)$/.exec(text(sub.get(0x9011)));
 let time=null;if(m){const off=z?(z[1]==='-'?-1:1)*(+z[2]*60+ +z[3])*MIN:KST,t=Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5],+m[6])-off;if(+m[1]>=2000&&Number.isFinite(t))time=t}
 const deg=(k,r,neg)=>{const [d,mi=0,s=0]=nums(gps.get(k));const x=d+mi/60+s/3600;return text(gps.get(r)).toUpperCase()===neg?-x:x};
 const ll=[deg(2,1,'S'),deg(4,3,'W')];
 // 안드로이드가 자리를 가리면 비어 있거나 0으로 온다. 그때는 없는 것으로 둔다.
 return {at:time,ll:ll.every(Number.isFinite)&&(ll[0]||ll[1])?ll:null}
}
function readExif(buf){
 const none={at:null,ll:null};
 try{
  const v=new DataView(buf),n=v.byteLength,tag=o=>o+6<=n&&v.getUint32(o)===0x45786966&&v.getUint16(o+4)===0;
  if(n>4&&v.getUint16(0)===0xFFD8){
   for(let o=2;o+4<=n&&v.getUint8(o)===0xFF;){const k=v.getUint8(o+1);if(k===0xDA||k===0xD9)break;if(k===0xE1&&tag(o+4))return tiff(v,o+10)||none;o+=2+Math.max(2,v.getUint16(o+2))}
   return none
  }
  // 아이폰 원본(HEIC)은 칸의 자리가 정해져 있지 않아 표시를 찾아 읽는다.
  if(n>12&&v.getUint32(4)===0x66747970)for(let o=8;o+14<=n;o++)if(v.getUint8(o)===0x45&&tag(o)){const r=tiff(v,o+6);if(r)return r}
 }catch{}
 return none
}
// 메신저로 받은 사진과 화면 갈무리는 속에 때가 없고 파일 이름에만 있는 일이 많다. 이름의 때는 받은 때일 수 있어 by:'name'으로 갈라 둔다.
function nameTime(name,now=Date.now()){
 const s=String(name||''),ok=t=>Number.isFinite(t)&&t>=Date.UTC(2000,0,1)&&t<=now+DAY?t:null;
 const m=/(?:^|\D)(20\d\d)[-_.]?(0[1-9]|1[0-2])[-_.]?(0[1-9]|[12]\d|3[01])(?:[-_. ]*([01]\d|2[0-3])[-_.]?([0-5]\d)[-_.]?([0-5]\d))?(?=\D|\d{3}(?:\D|$)|$)/.exec(s);
 if(m){const d=new Date(Date.UTC(+m[1],m[2]-1,+m[3]));return d.getUTCDate()===+m[3]?ok(Date.UTC(+m[1],m[2]-1,+m[3],+(m[4]??12),+(m[5]||0),+(m[6]||0))-KST):null}
 const e=/(?:^|\D)(1\d{12})(?=\D|$)/.exec(s);return e?ok(+e[1]):null
}
// 앞부분만 읽고, 한 번에 여섯 장씩 본다. 못 읽은 사진도 빼지 않고 때를 모르는 사진으로 둔다. 원본은 들고 있지 않는다.
async function readShots(files,{tick,live=()=>true}={}){
 const F=[...files],out=Array(F.length);let at=0,done=0;
 const one=async i=>{
  const f=F[i];let x={at:null,ll:null};
  try{x=readExif(await f.slice(0,128*1024).arrayBuffer());if(!x.at&&!x.ll&&/hei[cf]/i.test(f.type+' '+f.name))x=readExif(await f.arrayBuffer())}catch{}
  const t=x.at?null:nameTime(f.name);out[i]={i,at:x.at||t,ll:x.ll,...(t?{by:'name'}:{})};tick?.(++done,F.length)
 };
 await Promise.all(Array.from({length:Math.min(6,F.length)},async()=>{while(at<F.length&&live())await one(at++)}));
 return out.filter(Boolean)
}

// ── 들른 곳으로 묶기 ──
function groupStops(shots){
 const out=[];let c=null;
 for(const s of shots.filter(x=>x.at).sort((a,b)=>a.at-b.at||a.i-b.i)){
  const apart=c&&(c.ll&&s.ll?meters(c.ll,s.ll)>SAME:s.at-c.to>GAP);
  if(!c||apart)out.push(c={from:s.at,to:s.at,ll:null,n:0,shots:[]});
  c.to=s.at;c.shots.push(s.i);
  if(s.ll){c.ll=c.ll?[(c.ll[0]*c.n+s.ll[0])/(c.n+1),(c.ll[1]*c.n+s.ll[1])/(c.n+1)]:s.ll.slice();c.n++}
 }
 return out.map(({from,to,ll,shots})=>({from,to,ll,shots}))
}
function groupDays(shots){
 const m=new Map();for(const s of shots)if(s.at){const k=dayOf(s.at);m.set(k,[...(m.get(k)||[]),s])}
 return {days:[...m].sort((a,b)=>a[0]<b[0]?-1:1).map(([day,L])=>({day,stops:groupStops(L)})),loose:shots.filter(s=>!s.at).map(s=>s.i)}
}

// 지난 사진을 한꺼번에: 날마다 묶고, 다닌 곳의 수와 지도에 찍을 자리를 센다. 집과 직장 둘레는 곳으로 세지 않는다.
function past(shots,{today=dayOf(Date.now()),avoid=[]}={}){
 const {days,loose}=groupDays(shots),spots=[];
 for(const s of shots)if(inKorea(s.ll)&&!avoided(s.ll,avoid)){const o=spots.find(p=>Math.abs(p.ll[0]-s.ll[0])<.002&&meters(p.ll,s.ll)<=SAME);if(o)o.n++;else spots.push({ll:s.ll,n:1})}
 const same=days.filter(d=>d.day<today&&d.day.slice(5)===today.slice(5)).at(-1);
 return {days:days.reverse().map(d=>({...d,shots:d.stops.flatMap(x=>x.shots)})),loose,spots,photos:shots.length,from:days.at(-1)?.day||'',ago:same?{day:same.day,years:+today.slice(0,4)-+same.day.slice(0,4)}:null}
}

// ── 밖으로 나가는 자리 ──
const sendPoint=ll=>ll.map(x=>+(Math.round(x/CELL)*CELL).toFixed(4));
const avoided=(ll,avoid)=>(avoid||[]).some(p=>inKorea(p)&&meters(p,ll)<=AVOID);
// 집과 직장 둘레, 깊은 밤, 나라 밖은 카카오에 묻지도 않는다.
const mayLook=(stop,avoid)=>inKorea(stop?.ll)&&!avoided(stop.ll,avoid)&&!(hourOf(stop.from)>=1&&hourOf(stop.from)<5);

// ── 맞히기 ──
const usual=(k,h)=>k==='food'?h>=11&&h<14.5||h>=17&&h<21.5:k==='cafe'?h>=13&&h<18:k==='date'?h>=10&&h<18:false;
// near: 둘레에서 찾은 곳 [{id,name,lat,lng,group}], known: 전에 갔거나 찜한 카카오 번호.
// how: sure 하나로 묻기, pick 셋 가운데 고르기, open 직접 적기. 비슷한 곳이 여럿이면 하나로 단정하지 않는다.
function guess(stop,{near=[],known=[],avoid=[],used=[]}={}){
 if(!mayLook(stop,avoid))return {how:'open',list:[]};
 const K=new Set(known.map(String)),U=new Set(used.map(String)),h=hourOf(stop.from),seen=new Set(),L=[];
 for(const x of near){
  if(!x?.id||!ASK.includes(x.group)||U.has(String(x.id))||seen.has(String(x.id)))continue;seen.add(String(x.id));
  const m=meters(stop.ll,[+x.lat,+x.lng]);if(!(m<=NEAR))continue;
  L.push({x,m,s:1-m/NEAR+(K.has(String(x.id))?.3:0)+(usual(x.group,h)?.1:0)})
 }
 L.sort((a,b)=>b.s-a.s||a.m-b.m);
 if(!L.length)return {how:'open',list:[]};
 const sure=L[0].m<=60&&L[0].s>=.6&&(L.length<2||L[0].s-L[1].s>=.2);
 return {how:sure?'sure':'pick',list:L.slice(0,3).map(y=>y.x)}
}

// ── 짜 둔 코스와 맞추기 ──
const clock=tm=>{const m=/^(\d\d):(\d\d)$/.exec(tm||'');return m?+m[1]+m[2]/60:null};
// 들른 곳마다 코스의 몇 번째인지. 모르면 -1. 순서는 뒤집지 않는다.
function matchPlan(plan,stops){
 const n=plan.length,m=stops.length,timed=plan.every(p=>clock(p.tm)!=null),cost=(i,j)=>{
  const p=plan[i],s=stops[j],P=[+p.lat,+p.lng];
  if(s.ll&&inKorea(P)){const d=meters(s.ll,P);return d<=SAME?d/SAME:Infinity}
  if(timed){let h=hourOf(s.from);if(h<5)h+=24;const d=Math.abs(h-clock(p.tm))*HOUR;return d<=LATE?d/LATE:Infinity}
  // 시각이 없는 코스는 들른 곳의 수가 같을 때만 차례대로 맞춘다.
  return n===m?i===j?.5:Infinity:Infinity
 };
 // 가장 많이, 그다음 가장 가깝게 맞는 짝.
 const T=Array.from({length:n+1},()=>Array(m+1).fill(0)),W=2;
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)T[i][j]=Math.max(T[i+1][j],T[i][j+1],W-cost(i,j)+T[i+1][j+1]);
 const out=Array(m).fill(-1);
 for(let i=0,j=0;i<n&&j<m;){const c=cost(i,j);if(Number.isFinite(c)&&T[i][j]===W-c+T[i+1][j+1])out[j++]=i++;else if(T[i][j]===T[i+1][j])i++;else j++}
 return out
}
// 코스를 다녀온 날의 줄: 코스는 모두 맞는 것으로 놓고, 코스에 없던 들른 곳은 시간 차례에 끼운다.
function planRows(plan,stops){
 const M=matchPlan(plan,stops),R=[];let i=0;
 stops.forEach((stop,j)=>{
  if(M[j]<0){
   // 이 때보다 먼저 가기로 한 곳을 앞에 둔다. 시각이 없는 코스는 뒤에 맞는 곳이 없으면 코스를 먼저 편다.
   const next=M.slice(j).find(x=>x>=0)??plan.length;let h=hourOf(stop.from);if(h<5)h+=24;
   while(i<next&&(clock(plan[i].tm)==null?next===plan.length:clock(plan[i].tm)<=h))R.push({stop:null,step:plan[i++]});
   R.push({stop,step:null});return
  }
  while(i<M[j])R.push({stop:null,step:plan[i++]});R.push({stop,step:plan[i++]})
 });
 while(i<plan.length)R.push({stop:null,step:plan[i++]});
 return R
}

// ── 남길 값 ── 이 밖의 것은 남지 않는다. 카카오의 이름, 주소, 자리와 사진 속 자리, 찍은 때는 넣지 않는다.
// rows: [{ok:{c,id,w,ll,h,loc}|null, shots:[사진 번호]}]. loc는 사진 속 자리로 찾은 곳이라는 표시이고 저장하지 않는다.
// 사진 속 자리로 찾은 곳은 본인이 저장을 따로 눌렀을 때 상대에게도 보인다(2026-12-27 근혁 님이 정함). 모두에게 보이는 글에서는 h로 이름과 자리를 뺀다.
// 신고 대상이라는 답이 나오면 share를 끈다. 그러면 stops에서 빠지고 mine으로 따로 나오며, mine은 이 휴대전화에만 둔다.
function toStops(rows,{share=true}={}){
 const mine=[],stops=rows.filter(r=>r.ok||r.shots?.length).map((r,i)=>{
  let o=r.ok||{};const id=/^\d{3,15}$/.test(String(o.id||''))?String(o.id):'';
  if(o.loc&&id&&!share){mine.push({i,k:o.c,p:id});return {k:'own',p:'',n:'',t:'',g:(r.shots||[]).slice()}}
  return {k:o.c||'own',p:id,n:id?'':String(o.w||'').trim(),t:'',g:(r.shots||[]).slice(),...(!id&&inKorea(o.ll)?{ll:o.ll.slice()}:{}),...(o.h||o.loc||o.c==='stay'||o.c==='pin'?{h:true}:{})}});
 return {stops,mine}
}
const api={readExif,nameTime,readShots,past,groupStops,groupDays,sendPoint,mayLook,guess,matchPlan,planRows,toStops,dayOf,meters,RADIUS};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Been=api;
})(typeof window==='object'?window:globalThis);
