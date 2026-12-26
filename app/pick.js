// 청약과 매매 비교의 판단 기준. 화면과 떨어져 있어 tests/pick.test.js에서 그대로 시험한다.
// 금액은 모두 만원. 평균이나 추정 시세를 만들지 않고, 신고된 중개 거래를 단지마다 한 건씩 세어 비교한다.
(root=>{
const room=ar=>Math.min(5,ar*.07); // 전용면적 차이(㎡). 작은 집은 더 좁게 본다
const CLOSE=3;     // 값을 견줄 때는 전용면적이 이만큼 안에서 비슷한 집만 센다(㎡)
const YOUNG=10;    // 새 아파트로 함께 볼 지은 햇수
const FRESH=5;     // 이 안에 지은 단지가 넉넉하면 그것만 센다
const UNITS=100;   // 이보다 작은 단지는 값이 들쭉날쭉해 세지 않는다
const REACH=3000;  // 같은 동이 아니어도 동네로 볼 직선거리(m)
const NEAR=1500;   // 값을 견줄 때는 같은 동 단지가 모자랄 때만 이 거리까지 넓힌다(m)
const MIN=3;       // 값을 판단할 때 필요한 단지 수
const MOST=.75;    // 이만큼이 한쪽이면 그쪽으로 본다
const ROOM=1.05;   // 5% 안쪽 차이는 층과 집 상태, 확장비로도 나므로 싸다거나 비싸다고 세지 않는다
const HEAVY=.8;    // 전국 시군구 가운데 위에서 20% 안이면 많은 편

const dayOf=(at,months)=>{const d=new Date(Date.UTC(at.getFullYear(),at.getMonth()-months,at.getDate()));return d.toISOString().slice(2,10).replace(/-/g,'.')};
// 직거래와 1·2층은 보통 집의 값으로 보지 않는다.
const plain=t=>Array.isArray(t)&&/^\d\d\.\d\d\.\d\d$/.test(t[0])&&!t[3]&&Number(t[1])>2&&+t[2]>0;
const far=(a,b)=>{const k=Math.PI/180,x=(b[1]-a[1])*k*Math.cos((a[0]+b[0])/2*k),y=(b[0]-a[0])*k;return Math.round(Math.hypot(x,y)*6371000)};
const isLL=p=>Array.isArray(p)&&Number.isFinite(p[0])&&Number.isFinite(p[1]);
const mid=L=>L.slice().sort((a,b)=>a-b)[Math.floor(L.length/2)];
const stem=d=>String(d).replace(/\d*(동|읍|면)$/,'');

// 공고 주소에 나오는 동. 자료에 있는 동 이름만 찾는다. 동이 없으면 "고덕 국제화계획지구"처럼 이름 앞부분으로 찾는다.
function dongs(text,known){
 const s=String(text||''),K=[...new Set(known)].filter(Boolean),clear=K.filter(d=>new RegExp('(^|[\\s,(])'+d.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![가-힣])').test(s));
 if(clear.length)return clear;
 const loose=[...s.matchAll(/([가-힣]{2,}?)(\d+)동(?![가-힣])/g)].map(m=>m[1]+'동').filter(d=>K.includes(d));
 if(loose.length)return loose;
 // 시, 군, 구 이름과 앞부분이 같은 동(평택시의 평택동)은 주소에 늘 들어 있어 뺀다.
 return K.filter(d=>{const w=stem(d);return w.length>1&&s.includes(w)&&!['시','군','구'].some(x=>s.includes(w+x))})
}
// 그 면적에서 가장 최근의 중개 거래 한 건
function lastOf(sizes,ar,from){
 let best=null;
 for(const z of sizes){
  const gap=Math.abs(z.ar-ar);if(gap>room(ar))continue;
  const T=z.tr.filter(t=>plain(t)&&t[0]>=from);if(!T.length)continue;
  if(!best||gap<best.gap)best={gap,ar:z.ar,t:T.at(-1),n:T.length,tr:T,all:z.tr}
 }
 return best
}
// 공고 이름과 단지 이름이 같은 곳인지. 괄호 안의 말, 띄어쓰기, 끝의 '아파트'만 뺀다. '장안솔렌시아6'처럼 한 글자라도 다르면 다른 단지다.
const flat=t=>String(t||'').replace(/\([^)]*\)/g,'').replace(/[\s·-]/g,'').replace(/아파트$/,'').toLowerCase(),sameName=(a,b)=>!!flat(a)&&flat(a)===flat(b);
// 같은 단지, 같은 넓이의 최근 1년 중개 거래. 소수점까지 같은 넓이가 있으면 그것을, 공고가 정수로만 적었으면 같은 정수의 넓이를 본다.
function own(homes,name,ar,at=new Date()){
 const from=dayOf(at,12),L=[];
 for(const h of homes)if(sameName(h.a.n,name))for(const z of h.sizes){
  const T=z.tr.filter(t=>plain(t)&&t[0]>=from);if(T.length&&(Number.isInteger(ar)?Math.floor(z.ar)===ar:Math.abs(z.ar-ar)<.01))L.push({a:h.a,ar:z.ar,gap:0,tr:z.tr,t:T.at(-1),n:T.length,lo:Math.min(...T.map(t=>+t[2])),hi:Math.max(...T.map(t=>+t[2])),direct:z.tr.filter(t=>t[3]&&/^\d\d\.\d\d\.\d\d$/.test(t[0])&&t[0]>=from&&+t[2]>0).at(-1)||null,low:null,same:true,m:0,age:h.a.yr?at.getFullYear()-parseInt(h.a.yr):null,young:true})
 }
 return L.sort((p,q)=>p.t[0]<q.t[0]?1:-1)[0]||null
}
// 최근 여섯 달의 다른 중개 거래보다 모두 싸게 신고된 거래인지. 견줄 거래가 셋은 있어야 한다.
function cheap(tr,from){
 const T=tr.filter(t=>plain(t)&&t[0]>=from);if(T.length<4)return null;
 const t=T.at(-1),rest=T.slice(0,-1),low=Math.min(...rest.map(x=>+x[2]));
 return +t[2]<low?{t,low,gap:low-t[2],pct:Math.round((low-t[2])/low*100),n:rest.length}:null
}
// homes: [{a, sizes:[{ar,tr}]}]. 같은 시군구 아파트만 넣는다. place는 동 이름들.
function near(homes,place,ar,at=new Date()){
 const from=dayOf(at,6),P=homes.filter(h=>place.includes(h.a.um)&&isLL(h.a.ll)),c=P.length?[mid(P.map(h=>h.a.ll[0])),mid(P.map(h=>h.a.ll[1]))]:null,out=[];
 for(const h of homes){
  const same=place.includes(h.a.um),m=c&&isLL(h.a.ll)?far(c,h.a.ll):null;
  if(place.length&&!same&&!(m!=null&&m<=REACH))continue;
  if(!(h.a.hh>=UNITS))continue;
  const b=lastOf(h.sizes,ar,from);if(!b)continue;
  const age=h.a.yr?at.getFullYear()-parseInt(h.a.yr):null;
  out.push({a:h.a,ar:b.ar,gap:b.gap,tr:b.all,t:b.t,n:b.n,low:cheap(b.tr,from),same,m,age,young:age!=null&&age<=YOUNG})
 }
 return out.sort((p,q)=>q.young-p.young||q.same-p.same||(p.t[0]<q.t[0]?1:p.t[0]>q.t[0]?-1:String(p.a.id).localeCompare(String(q.a.id))))
}
// 이미 팔린 집에서 낮게 신고된 값은 층이나 집 상태 때문일 수 있다. 화면에서 지금 살 수 있는 매물처럼 적지 않는다.
// 가장 비슷한 한 집: 같은 동, 면적 차이(2㎡씩 묶음), 새 집, 최근 거래 순서. 값은 보지 않고 고른다.
const closest=L=>L.slice().sort((p,q)=>q.same-p.same||Math.floor((p.gap||0)/2)-Math.floor((q.gap||0)/2)||p.age-q.age||(p.t[0]<q.t[0]?1:p.t[0]>q.t[0]?-1:String(p.a.id).localeCompare(String(q.a.id))))[0]||null;
// 그 집의 지난 거래: 석 달 넘게 앞선 가장 오래된 중개 거래와 최근 거래. 오르내림을 예상하는 데 쓰지 않고 사실만 적는다.
function past(tr){
 const T=(tr||[]).filter(plain),b=T.at(-1);if(!b)return null;
 const d=new Date('20'+b[0].replace(/\./g,'-')+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-3);
 const a=T.find(t=>t[0]<=d.toISOString().slice(2,10).replace(/-/g,'.'));return a?{a,b}:null
}
// 값: 새 아파트 단지마다 최근 거래 한 건씩 세어 분양가와 견준다. dear 분양가가 비쌈, cheap 분양가가 쌈, even 섞임, thin 거래 부족
// 한쪽으로 기울어도 가장 비슷한 한 집(twin)의 값이 같은 쪽이 아니면 even으로 둔다. 화면에 적는 차이(gap)는 늘 이 한 집과의 차이다.
function price(P,L0,local){
 // 같은 동에 셋이 있으면 같은 동만, 아니면 1.5km 안까지 본다. 더 멀면 동네 값이 달라 싸다거나 비싸다고 하지 않는다.
 const L=L0.filter(x=>!(x.gap>CLOSE)),pool=[L.filter(x=>x.same),L.filter(x=>x.same||x.m!=null&&x.m<=NEAR)].map(M=>M.filter(x=>x.young)).find((M,i)=>M.length>=MIN||i),fresh=pool.filter(x=>x.age<=FRESH),Y=fresh.length>=MIN?fresh:pool,within=Y===fresh?FRESH:YOUNG,under=Y.filter(x=>x.t[2]<P/ROOM).length,over=Y.filter(x=>x.t[2]>P*ROOM).length,n=Y.length;
 const old=L.filter(x=>!x.young),oldOver=old.filter(x=>x.t[2]>P*ROOM).length;
 const base={use:Y,within,n,under,over,old:old.length,oldOver};
 if(!local||n<MIN)return {k:'thin',...base};
 const twin=closest(Y),v=twin.t[2];
 return {k:under/n>=MOST&&v<P/ROOM?'dear':over/n>=MOST&&v>P*ROOM?'cheap':'even',...base,twin,gap:v-P}
}
// 이미 지은 집 하나를 비슷한 집과 견준다. 같은 시군구의 단지마다 면적별 최근 중개 거래 한 건씩을 먼저 모아 둔다.
function deals(homes,at=new Date()){
 const from=dayOf(at,6),out=[];
 for(const h of homes){
  if(!(h.a.hh>=UNITS)||!(parseInt(h.a.yr)>1900))continue;
  for(const z of h.sizes){const t=z.tr.filter(t=>plain(t)&&t[0]>=from).at(-1);if(t)out.push({a:h.a,ar:z.ar,t,yr:parseInt(h.a.yr)})}
 }
 return out
}
// 같은 동에 견줄 단지가 넉넉하면 같은 동만, 아니면 3km 안까지 본다. 지은 해가 5년 넘게 다르면 세지 않는다.
// dear 이 집이 비쌈, cheap 이 집이 쌈, even 섞임, thin 견줄 단지 부족
function peers(D,a,P){
 const yr=parseInt(a.yr),near=new Map();
 if(!(yr>1900)||!(P>0)||!(a.ar>0))return {k:'thin',n:0,under:0,over:0,L:[]};
 for(const x of D){
  const gap=Math.abs(x.ar-a.ar);if(x.a.id===a.id||gap>room(a.ar)||Math.abs(x.yr-yr)>FRESH)continue;
  const same=!!a.um&&x.a.um===a.um;if(!same&&!(isLL(a.ll)&&isLL(x.a.ll)&&far(a.ll,x.a.ll)<=REACH))continue;
  const b=near.get(x.a.id);if(!b||gap<b.gap)near.set(x.a.id,{...x,gap,same})
 }
 const all=[...near.values()],own=all.filter(x=>x.same),L=own.length>=MIN?own:all,n=L.length,under=L.filter(x=>x.t[2]<P/ROOM).length,over=L.filter(x=>x.t[2]>P*ROOM).length;
 return {k:n<MIN?'thin':under/n>=MOST?'dear':over/n>=MOST?'cheap':'even',n,under,over,same:L===own,L}
}
// 인구에 견준 물량이 전국에서 어느 쯤인지. rows: [[[시군구, …], 수]]. 구가 있는 시는 시 전체를 한 줄로 받는다.
function heavy(rows,pop,sg){
 const rate=([L,n])=>{const p=L.reduce((s,c)=>s+(pop?.[c]?.[1]||0),0);return p?n/p:null};
 const mine=rows.find(([L])=>L.includes(sg)),me=mine&&rate(mine);
 if(!me)return {n:mine?.[1]||0,heavy:false};
 const all=rows.map(rate).filter(v=>v!=null);
 return {n:mine[1],heavy:all.filter(v=>v<me).length/all.length>=HEAVY}
}
// 앞으로 두 해 동안의 분양 입주 물량
function comingOf(rows,pop,at=new Date()){
 const ym=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),a=ym(at),b=ym(new Date(at.getFullYear(),at.getMonth()+24,1)),M=new Map(Object.keys(pop||{}).map(c=>[c,0]));
 for(const [m,sg,,n,kind] of rows||[])if(kind==='분양'&&sg&&m>=a&&m<b)M.set(sg,(M.get(sg)||0)+n);
 return [...M].map(([c,n])=>[[c],n])
}
/* 결론. 위험부터 센다.
 o.price 분양가, o.near 주변 거래, o.local 동네까지 좁혔는지, o.mon 입주까지 개월(모르면 null)
 o.me 내 돈: null이면 모름. {ok, down 계약금 되는지, short 모자란 돈, pay 매달 갚을 돈이 한도를 넘는지}. ok가 아닌데 셋 다 아니면 예산을 넘은 것
 o.buy 지금 돈으로 살 수 있고 분양가보다 싼 가까운 새 아파트 수, o.old 그런 오래된 집 수(모르면 null), o.unsold/o.coming {n, heavy}, o.miss 이 공고가 미달됐는지
 k: apply 신청, skip 신청하지 않기, buy 매매 먼저, wait 둘 다 기다리기, even 값은 비슷, ask 내 돈부터, thin 판단 안 함 */
function judge(o){
 const v=price(o.price,o.near||[],o.local),me=o.me,why=[],good=[],add=(k,x={})=>why.push({k,...x});
 const poor=!!me&&!me.ok,glut=!!(o.unsold?.heavy&&o.coming?.heavy);
 if(me){if(!me.down)add('down');if(me.short>0)add('short',{v:me.short});else if(me.pay)add('pay');if(!me.ok&&!why.length)add('over')}
 if(v.k==='dear')add('dear',v);
 if(o.miss)add('miss');
 if(o.unsold?.heavy)add('unsold',o.unsold);
 if(o.coming?.heavy)add('coming',o.coming);
 const young=(o.near||[]).filter(x=>x.young),deals=young.reduce((s,x)=>s+x.n,0);
 if(v.k!=='thin'&&deals<young.length*2)add('slow',{n:deals});
 if(o.mon>=12)add('late',{v:o.mon});
 if(v.k==='cheap')good.push({k:'cheap',...v});
 if(v.k==='even')good.push({k:'even',...v});
 if(v.k==='thin'&&v.old>=MIN&&v.oldOver/v.old>=MOST)good.push({k:'oldOver',...v});
 if(me?.ok)good.push({k:'afford'});
 let k;
 // 예산 안에 오래된 집만 있으면 매매가 낫다고 하지 않는다.
 if(poor)k=o.buy>0?'buy':o.buy===0&&!o.old?'wait':'skip';
 else if(v.k==='dear')k=glut?'wait':o.buy>0?'buy':'skip';
 else if(v.k==='thin')k='thin';
 else if(v.k==='even')k='even';
 else if(!me)k='ask';
 // 값이 싸도 미달된 데다 안 팔린 새 집까지 많으면 신청을 권하지 않는다.
 else k=o.miss&&o.unsold?.heavy?'even':'apply';
 return {k,v,why,good}
}
/* 집 하나와 청약 하나. o.sale 이 집 최근 거래, o.age 지은 햇수, o.price 분양가, o.home/o.notice 살 수 있는지(모르면 null)
 k: home 이 집, notice 청약, both 둘 다 기다리기, older 값은 싸지만 오래됨, even 비슷 */
function versus(o){
 const gap=o.price-o.sale,young=o.age!=null&&o.age<=YOUNG;
 if(o.home===false&&o.notice===false)return {k:'both',gap};
 if(o.home&&o.notice===false)return {k:'home',gap,by:'money'};
 if(o.home===false&&o.notice)return {k:'notice',gap,by:'money'};
 if(young)return o.sale<o.price/ROOM?{k:'home',gap,by:'price'}:o.sale>o.price*ROOM?{k:'notice',gap,by:'price'}:{k:'even',gap};
 return o.sale<o.price/ROOM?{k:'older',gap}:o.sale>o.price*ROOM?{k:'notice',gap,by:'price'}:{k:'even',gap}
}
const api={far,sameName,own,CLOSE,NEAR,closest,past,room,UNITS,YOUNG,REACH,MIN,dayOf,plain,dongs,lastOf,cheap,near,deals,peers,price,heavy,comingOf,judge,versus};
if(typeof module==='object'&&module.exports)module.exports=api;else root.HMPick=api;
})(typeof window==='object'?window:globalThis);
