// 만날 곳과 추천 맛집: 공공 자료의 이름을 먼저 쓰고, 카카오에서 찾은 이름, 자리, 주소는 저장하거나 올리지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),P=require('../app/pick-share.js'),B=require('../app/shop-base.js'),D=require('../app/date-promise.js'),L=require('../app/list-in.js');
const S=require('./_full.js')(),cut=(a,b)=>{const i=S.indexOf(a),j=S.indexOf(b,i);A.ok(i>0&&j>i,a);return S.slice(i,j)};
const m=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*88000),RH={crowMeters:m,inKorea:(a,b)=>a>33&&a<39&&b>124&&b<132};
const kk={id:'123456',name:'카카오가 준 이름',lat:37.501,lng:127.02,addr:'서울 강남구 카카오로 1',group:'food'};
const NAT={d:{서울:{sg:{11680:['강남구',0,37.5,127.03]}}}},T=[['강남',['수도권 2호선'],37.498,127.0276],['강남구청',['수도권 7호선'],37.517,127.041],['시청',['부산 1호선'],35.18,129.07],['시청',['수도권 1호선'],37.565,126.977]];
const world=(o={})=>{
 const W={spot:o.spot||null,toast:[],drawn:0},f=new Function('W','o','RH','NAT','ListIn','ShopBase',`const DATE_SPOT_KEY='s',spOld=()=>false,store={get:()=>W.spot,set:(k,v)=>{W.spot=JSON.parse(JSON.stringify(v))}},toast=t=>W.toast.push(t),spPick=()=>{},RHNEAR={},DPK={},onDate=()=>true,renderApt=()=>W.drawn++,dSetDraw=()=>{},
  dHere=()=>({ll:[37.5,127.03]}),stnName=n=>n+'역',poiFile=async()=>o.T||[],pubFind=async()=>o.B||[],pubOf=async()=>o.pub||null,dcSearch=async()=>{if(!o.K)throw 0;return o.K},plFind=async(q,at,r)=>({p:o.again?.(q,r)||[]});`+
  cut('const PMLL=new Map()','const spKey=')+cut('const spKey=','let SPOLD')+cut('const dSpot=()=>','// 고른 동네가 저장돼')+cut('function dSpotSet(s){','// 달력에 적힌 약속으로')+';return {pmPut,pmFind,pmLive,dSpot,PMLL}');
 return {W,...f(W,o,RH,NAT,L,B)}
};
test('만날 곳: 공공 자료에 있으면 그 이름, 자리, 주소를 적는다',async()=>{
 const w=world({pub:{name:'공공 가게',lat:37.5011,lng:127.0201,addr:'서울 강남구 공공로 2'}});A.equal(await w.pmPut(kk,'친 말'),true);
 A.deepEqual(w.W.spot,{sd:'서울',sg:'11680',n:'공공 가게',ll:[37.5011,127.0201],m:1,u:1,addr:'서울 강남구 공공로 2'});A.equal(D.place(w.W.spot),'공공 가게 · 서울 강남구 공공로 2');
});
test('만날 곳: 거기 없으면 친 말과 번호만 적고, 자리는 켜 둔 동안만 쓴다',async()=>{
 const w=world();await w.pmPut(kk,' 은행골 강남 ');A.deepEqual(w.W.spot,{sd:'서울',sg:'11680',n:'은행골 강남',id:'123456',m:1,u:1});
 A.deepEqual(w.dSpot().ll,[37.501,127.02],'지금 화면에서는 그 자리로 짠다');A.ok(!JSON.stringify(w.W.spot).includes('카카오'));A.equal(D.place(w.W.spot),'은행골 강남');A.match(w.W.toast[0],/은행골 강남/);
});
test('다시 열면 적어 둔 말로 찾아 번호가 같은 곳만 쓰고, 못 찾으면 다시 고르게 한다',async()=>{
 const spot={sd:'서울',sg:'11680',n:'은행골',id:'123456',m:1,u:1},w=world({spot,again:(q,r)=>r?[{...kk,id:'9'},kk]:[]});A.equal(w.pmLive(),true);A.equal(w.pmLive(),true,'찾는 동안 두 번 묻지 않는다');await new Promise(z=>setTimeout(z,5));
 A.deepEqual(w.dSpot().ll,[37.501,127.02]);A.equal(w.pmLive(),false);A.deepEqual(w.W.spot,spot,'찾은 자리를 저장하지 않는다');
 const v=world({spot});v.pmLive();await new Promise(z=>setTimeout(z,5));A.equal(v.pmLive(),false);A.equal(v.dSpot().ll,undefined);A.equal(v.W.toast.length,1);
 A.equal(world({spot:{sd:'서울',sg:'11680',n:'옛 곳',ll:[37.5,127],m:1}}).pmLive(),false,'예전에 적힌 곳은 그대로 쓴다');
});
test('역은 공공 자료에서 먼저 찾고, 같은 이름은 가까운 곳부터, 카카오의 같은 역은 뺀다',async()=>{
 const w=world({T,K:[{id:'1',name:'강남역 2호선',lat:37.4981,lng:127.0277},{id:'2',name:'강남역 아이스링크',lat:37.4982,lng:127.0277},kk]});
 A.deepEqual((await w.pmFind('강남역')).map(x=>x.name),['강남역','강남역 아이스링크',kk.name]);A.deepEqual((await w.pmFind('강남')).slice(0,2).map(x=>x.name),['강남역','강남구청역']);
 A.deepEqual((await w.pmFind('시청역')).slice(0,2).map(x=>x.addr),['수도권 1호선','부산 1호선']);const x=(await w.pmFind('강남역'))[0];await w.pmPut(x,'강남역');A.deepEqual(w.W.spot,{sd:'서울',sg:'11680',n:'강남역',ll:[37.498,127.0276],m:1,u:1,addr:'수도권 2호선'});
 await A.rejects(world().pmFind('없는 곳'),'아무 데서도 받지 못하면 알린다');A.equal((await world({T}).pmFind('강남역')).length,1,'카카오가 멈춰도 역은 고를 수 있다');
});

const AR='서울특별시 강남구',it=o=>({id:'123456',n:kk.name,ar:AR,addr:kk.addr,c:'food',t:'국수',ll:[37.501,127.02],place:kk,nn:null,...o}),G={spots:[],dongs:[],names:['하늘']};
test('이름을 적을 때 연락처, 링크, 사람 이름은 받지 않고, 이름이 비면 올리지 않는다',()=>{
 for(const s of ['','  ','./','https://a.kr','010-1234-5678','@abc','가'.repeat(41),'하늘이네 국수'])A.ok(P.named(s,['하늘']).bad,s);A.deepEqual(P.named('  초록  국수 ',['하늘']),{t:'초록 국수',bad:''});
 const Z=P.sift([it({no:1}),it({n:'공공 가게'})],G);A.deepEqual(Z.ok.map(i=>i.n),['공공 가게']);A.deepEqual(Z.cut,{noname:1});A.equal(P.why(it({no:1}),G,false),'','한 곳씩은 이름을 적어 추천한다');
});
const row=n=>({...P.rowOf(it({n}),1,''),uid:'u',on:1}),view=(M,items,x={})=>{const drop=[];return {drop,V:P.view({mine:async()=>M,drop:async K=>drop.push(...K)},{esc:String,me:()=>'u',ready:()=>true,items:()=>items,guard:async()=>G,names:async()=>new Map(),...x})}};
test('새 이름으로 올린 것도 내 기록과 이어지고, 지운 기록만 내린다',async()=>{
 const own=view([row('공공 가게'),row('지운 집')],[it({nn:{n:'공공 가게',t:'한식'}})]);await own.V.sync();A.deepEqual(own.drop,[P.keyOf('지운 집',AR)]);
 const old=view([row(kk.name)],[it({nn:{n:'공공 가게',t:''}})]);await old.V.sync();A.deepEqual(old.drop,[],'예전에 올린 이름은 그대로 둔다');A.equal(old.V.mineOf(it({nn:{n:'공공 가게'}})).n,kk.name);
 let N=null;const far=view([row('공공 가게')],[it()],{names:async()=>{N={n:'공공 가게',t:''};return new Map()},nn:()=>N});await far.V.sync();A.deepEqual(far.drop,[],'이 기기에 이름이 없으면 받아서 견준다');
 const bad=view([row('공공 가게')],[it()],{names:async()=>{throw Error('names')}});await bad.V.sync();A.deepEqual(bad.drop,[],'자료를 받지 못하면 내리지 않는다');
});
test('공공 자료의 이름은 그 시군구 가운데부터 찾고, 받지 못했으면 멈춘다',async()=>{
 const st={},ask=[];let lost=0;const mk=near=>new Function('store','mk','me','window','ShopBase','ShopRate','NAT','natInit','RH','ListIn','pubOf',cut('const pkNm=','const pkRow=')+';return {pkNames,pkNm}')({get:(k,d)=>st[k]||d,set:(k,v)=>{st[k]=v}},(u,i)=>i==='pl-777'?{i:'',pn:'직접 적은 집'}:{},'u',{ShopBase:{fails:()=>lost}},{near,same:B.same},require('../app/shop-rate.js'),NAT,()=>{},RH,L,async()=>null);
 const shop={name:'카카오가 준 이름 강남점',lat:37.5011,lng:127.0201,addr:'서울 강남구 카카오로 1',catShort:'한식'},w=mk(async(c,r)=>{ask.push([c,r]);return [shop]});
 const R=await w.pkNames([it(),it({id:'777'}),it({id:'b1'})]);A.deepEqual([...R].sort(),[['123456',{n:shop.name,t:'한식'}],['777',{n:'직접 적은 집',t:''}]]);A.deepEqual(ask,[[[37.5,127.03],2000]],'카카오 자리가 아니라 구의 가운데에서 편다');
 A.deepEqual(w.pkNm('123456'),{n:shop.name,t:'한식'},'이 기기에 적어 둔다');delete st['hc-pkn'];await A.rejects(mk(async()=>{lost++;return []}).pkNames([it()]),/names/);
});
test('올리는 자리에서 카카오 이름을 바로 쓰지 않는다',()=>{
 const s=require('fs').readFileSync(require('path').join(__dirname,'../app/pick-share.js'),'utf8');A.ok(s.includes("rowOf({...i,n:name?.n||r.shop,t:name?.t||''},1,r.s)")&&s.includes('return v?{...i,n:v.n,t:v.t}:{...i,no:1}'));A.ok(!/rowOf\(i,1/.test(s));
 A.ok(!/dSpotSet\(\{\.\.\.g,n:x\.name/.test(S));
});
test('추천할 때 적은 이름은 찜을 누르거나 빼도 남고, 그것뿐인 표시는 찜으로 세지 않는다',async()=>{
 const W={items:{}},f=new Function('W',"const Date={now:()=>1},pickSpot=()=>null,displayedNotice=()=>null,noticeState=()=>'',visitStatus=()=>'',visitAudience=null,heartFlip=()=>null,writeMark=async(k,g)=>{W.items=g({items:W.items}).items;return true};"+cut('function saveMine(','async function loadNames(')+';return saveMine')(W);
 await f('pl-1',{i:'',pn:'적은 이름'});A.deepEqual(W.items,{'pl-1':{i:'',pn:'적은 이름',at:1}});await f('pl-1',{i:'yes',q:'친 말',u:1,c:'food'});A.equal(W.items['pl-1'].pn,'적은 이름');
 await f('pl-1',{i:''});A.deepEqual(W.items,{'pl-1':{i:'',pn:'적은 이름',at:1}});await f('pl-2',{i:'yes',q:'가'});await f('pl-2',{i:''});A.ok(!W.items['pl-2'],'적은 이름이 없으면 예전처럼 지운다');
});
