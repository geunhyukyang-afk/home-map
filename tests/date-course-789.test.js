require('./_page');
// 하루 코스: 중심이 되는 곳 하나를 먼저 정하고, 그 둘레로 밥과 카페와 산책을 잇는다. 둘에게 맞는 동네는 네 갈래로 낸다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../app/date-course.js'),B=require('../app/date-budget.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8');
const T=JSON.parse(read('facts/date-towns.json')),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000});
let no=0;const S=(name,cat,e,n,x={})=>({id:x.id||'k'+(++no),name,cat,...at(e,n),...x});
const food=()=>[S('고깃집','음식점 > 한식 > 육류,고기',150,100),S('파스타집','음식점 > 양식 > 이탈리안',-120,150),S('국수집','음식점 > 한식 > 국수',80,-140),S('초밥집','음식점 > 일식 > 초밥,롤',-200,-60),S('빵집','음식점 > 간식 > 제과,베이커리',20,20),S('맥도날드','음식점 > 패스트푸드',10,10),S('전골집','음식점 > 한식 > 찌개,전골',260,40)];
const cafe=()=>[S('스타벅스','음식점 > 카페',30,30),S('동네 디저트','음식점 > 카페 > 디저트카페',180,60),S('찻집','음식점 > 카페 > 전통찻집',-90,-90)];
const lake=S('은빛호수','',0,0,{id:'t1',co:3}),art=S('시립미술관','',330,140,{id:'t2',co:1}),gal=S('작은갤러리','',-220,140,{id:'t3'}),stone=S('충신 아무개 신도비','',60,60,{id:'t4',co:1}),street=S('은빛길 거리','',120,-250,{id:'t5'}),kids=S('어린이과학관','',90,90,{id:'t6',co:5});
// 고깃집과 파스타집을 둘이 흔히 시키는 값으로 세면(2026-12-30) 10만 원에는 두 끼가 다 들지 않아, 가게 고르는 차례를 볼 때는 20만 원으로 둔다.
const all=()=>[lake,art,gal,stone,street,kids],O=(x={})=>({budget:200000,people:2,start:'12:00',day:3,month:5,from:at(0,0),town:'은빛호수',date:all(),...x});
const go=(x={})=>{const o=O(x),h=x.hub||C.hubs(o)[0];return C.build({...o,hub:h,spots:x.spots||{food:food(),cafe:cafe(),date:all()}})};

test('중심은 이름난 물가나 전시이고, 비석과 어린이 시설은 중심이 되지 않는다',()=>{
  const H=C.hubs(O());A.equal(H[0].name,'은빛호수');A.ok(!H.some(p=>/신도비|어린이/.test(p.name)));A.ok(H.length>1,'다른 코스 보기를 누르면 중심이 바뀐다');
  A.equal(C.hubs(O({wet:'비 예보'}))[0].name,'시립미술관','비가 오면 실내가 중심이다');
});
test('점심, 중심, 카페, 둘러볼 곳, 저녁, 밤 한 곳으로 이어지고 시각이 겹치지 않는다',()=>{
  const P=go();A.ok(P.ok);const K=P.stops.map(s=>s.k);A.equal(K[0],'lunch');A.ok(P.stops[1].hub);A.equal(K.filter(k=>k==='cafe').length,1);A.ok(K.includes('dinner'));A.ok(P.stops.length>=5&&P.stops.length<=7);
  P.stops.forEach((s,i)=>{A.equal(s.end-s.at,s.stay);if(i)A.ok(s.at>=P.stops[i-1].end+s.hop.min-1)});
  const d=P.stops.find(s=>s.k==='dinner');A.ok(d.at>=B.hm('17:30')&&d.at<=B.hm('19:30'),B.clock(d.at));
  A.equal(new Set(P.stops.map(s=>s.x.id)).size,P.stops.length,'같은 곳을 두 번 가지 않는다');
});
test('끼니는 앉아서 먹는 집으로, 가게 점수가 높으면 앞선다',()=>{
  const P=go();for(const s of P.stops)A.ok(!/빵집|맥도날드|스타벅스/.test(s.x.name),s.x.name);
  const F=food(),o={spots:{food:F,cafe:cafe(),date:all()}},id=F[0].id,low=go({...o,pts:{[id]:40}}),hi=go({...o,pts:{[id]:95}});A.ok(!low.stops.some(s=>s.x.id===id));A.ok(hi.stops.some(s=>s.x.id===id));
  A.ok(!go({...o,pts:{[id]:95},skip:new Set([id,F[1].id])}).stops.some(s=>s.x.id===F[1].id),'앞에서 보여 준 가게는 뒤로 보낸다');
});
test('비석에서 한 시간 넘게 머물지 않고, 비가 오면 저녁 뒤에 바깥으로 가지 않는다',()=>{
  const P=C.build({...O(),hub:lake,spots:{food:food(),cafe:cafe(),date:[lake,stone]}}),s=P.stops.find(s=>s.x===stone);if(s)A.ok(s.stay<=30);
  const W=go({wet:'비 예보'}),i=W.stops.findIndex(s=>s.k==='dinner');for(const s of W.stops.slice(i+1))A.ok(!C.kindOf(s.x).out,s.x.name);
});
test('여는 시간과 쉬는 날을 지키고, 저녁에 만나면 저녁밥부터 짠다',()=>{
  const shut={...art,open:{always:0,h:[[600,1080]],off:[3]}};A.ok(!C.build({...O(),hub:lake,spots:{food:food(),cafe:cafe(),date:[lake,shut,street]}}).stops?.some(s=>s.x.id==='t2'&&B.openAt(s.x,s.at,s.stay,3,false,5)===false));
  const E=go({start:'18:30'});A.ok(E.ok);A.equal(E.stops[0].k,'dinner');A.ok(E.stops.some(s=>s.hub));
  A.equal(go({spots:{food:[],cafe:[],date:all()}}).ok,false,'밥집이 없으면 예전 방식으로 넘긴다');
});
test('찜한 곳은 넣고, 다녀온 곳은 새로운 곳 뒤로 보낸다',()=>{
  const F=food();F[6].love=1;A.ok(go({spots:{food:F,cafe:cafe(),date:all()}}).stops.some(s=>s.x.name==='전골집'));
  const base=C.worth(art,{}),old=C.worth({...art,seen:1},{});A.ok(old<base);
  const G=food(),p=go({spots:{food:G,cafe:cafe(),date:all()}}).stops.find(s=>s.k==='dinner').x;const again=go({spots:{food:G.map(x=>x.id===p.id?{...x,seen:1}:x),cafe:cafe(),date:all()}});A.ok(!again.stops.some(s=>s.k==='dinner'&&s.x.id===p.id));
});
test('취향은 기록이 열 곳은 넘어야 쓰고, 취향 게임은 둘이 똑같이 고른 답만 쓴다',()=>{
  A.deepEqual(C.taste(['육류,고기','고기요리']),{});const w=C.taste([...Array(8).fill('육류,고기'),...Array(4).fill('초밥,롤')]);A.ok(w.고기>w.해물);
  A.equal(C.lean([0,0,1,0,0],null),null);A.deepEqual(C.lean([0,0,1,0,0],[1,0,1,0,0]),{eat:false,walk:true,far:false,photo:true});
});
test('동네 자료: 시군구 번호와 자리가 맞고 개인 기록이 섞이지 않는다',()=>{
  const N=JSON.parse(read('nat/index.json')).d,K=new Set(Object.values(N).flatMap(v=>Object.keys(v.sg)));A.ok(T.list.length>300);
  for(const r of T.list){A.ok(K.has(String(r[1])),r[0]);A.ok(r[2]>33&&r[2]<39&&r[3]>124&&r[3]<132)}
  for(const n of ['서울숲','석촌호수','북촌','행궁동'])A.ok(T.list.some(r=>r[0]===n),n);
});
test('네 갈래: 내 쪽은 나에게, 상대 쪽은 상대에게 가깝고, 타협은 더 먼 사람도 크게 손해 보지 않는다',()=>{
  const a=[37.55,126.85],b=[37.51,127.11],mid=[37.53,126.98],M=C.meet(T.list,a,b,mid,'ride');
  A.ok(M.me.ta<M.me.tb&&M.peer.tb<M.peer.ta);A.ok(Math.abs(M.mid.ta-M.mid.tb)<=20);
  if(M.deal){A.ok(Math.max(M.deal.ta,M.deal.tb)<=Math.max(M.mid.ta,M.mid.tb)+25);A.ok(Math.abs(M.deal.ta-M.deal.tb)<=30)}
  A.equal(C.meet(T.list,a,null,mid),null);
});
test('앱에 이어져 있다: 갈래 단추, 상대 동네 바로 고르기, 취향은 그 자리에서만',()=>{
  const c=read('priv/core.js'),sw=read('sw.js'),h=read('index.html');A.ok(sw.includes("'date-course.js'")&&h.includes('src="date-course.js"'));
  for(const t of ["of('mid','둘의 가운데'","of('deal','볼 곳 많은 쪽'","of('me','나와 가깝게'","bigWith(you,'가깝게')"])A.ok(c.includes(t),t);
  const q=c.slice(c.indexOf('const DCQ='),c.indexOf('// 화면의 코스를 같은 셈으로'));A.ok(q.length>2000);A.doesNotMatch(q,/store\.set|localStorage|\.set\(\{|console\./);
});
test('가고 싶지 않은 곳은 찜과 다녀온 기록보다 먼저 빠지고, 자리를 모르면 이름으로 본다',()=>{
  const c=read('priv/core.js'),i=c.indexOf('const dqNo='),f=c.slice(i,c.indexOf('\n',i)),nm=v=>v.replace(/\s/g,''),by=new Map([['닫은집',[{id:'a',ll:null}]],['싫은집',[{id:'b',ll:[37.5,127]}]]]);
  const no=new Function('plNope','me','plNos',f+';return dqNo')(x=>x.id==='b','u',()=>({by,nm}));
  A.ok(no({id:'1',name:'닫은 집'}));A.ok(no({id:'b',name:'싫은집'}));A.ok(!no({id:'2',name:'싫은집'}),'이름만 같고 자리가 다르면 둔다');A.ok(!no({id:'3',name:'새집'}));
  A.ok(c.includes("plLoved(x.id,peerOf())).filter(x=>!dqNo(x))"));A.ok((c.match(/dqNo\((x|p)\)/g)||[]).length>=7);
});
