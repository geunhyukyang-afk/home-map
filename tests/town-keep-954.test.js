// 고른 동네는 직접 바꾸기 전까지 남는다. 내 위치, 직장 가운데, 늦게 온 목록이 이것을 밀어내지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('./_full.js')(),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const N={d:{'서울':{sg:{'11440':['마포구',0,37.56,126.91],'11110':['종로구',0,37.58,126.98]}}}};
const here=(spot,{near={},nat=N,geo=null,mid=null,left=1,view={v:'near'},meet=null}={})=>{const D={'uriteo-date-spot':spot,'hc-live':Date.now()-left*6e4},store={get:(k,v)=>D[k]??v,set:(k,v)=>{D[k]=v}};
 const f=new Function('RHNEAR','RH','NAT','GEOL','store','hMidInfo','ridePoint','planToday','dView','dMeet',cut('function rhCenterSync(){','function rhCenterLabel(){')+cut("const DATE_SPOT_KEY=",'const dHere=')+'return {c:dCenter,off:dSpotOff,wait:dWait,pick:spPick}')(near,RH,nat,{ll:geo},store,()=>mid,l=>!!l,()=>'2027-01-01',()=>view.v,()=>meet);return {...f,D}};
const JAM=[37.5113,127.098];
test('동네를 골라 뒀으면 내 위치를 알아도, 큰 지도에서 내 위치를 눌러도 그 동네다',()=>{
 for(const s of [{sd:'서울',sg:'11440'},{sd:'서울',sg:'11110',n:'북촌'}]){const c=here(s,{near:{src:'geo',ll:JAM},geo:JAM}).c();A.equal(c.src,'area');A.equal(c.name,s.n||'마포구')}
});
test('동네 목록이 늦게 와도 그동안 다른 자리로 옮기지 않는다',()=>{
 const o={nat:null,geo:JAM,near:{src:'geo',ll:JAM},mid:{kind:'mid',ll:JAM,name:'송파구'}};
 A.equal(here({sd:'서울',sg:'11110',n:'북촌'},o).c().name,'북촌');
 const g=here({sd:'서울',sg:'11440',g:[37.56,126.91],t:'마포구'},o).c();A.deepEqual([g.src,g.name,g.ll],['area','마포구',[37.56,126.91]]);
 A.notEqual(here({sd:'서울',sg:'11440'},o).c().src,'geo');
});
test('내 위치를 직접 고르면 예전 동네를 잊어, 다시 열어도 예전 동네로 돌아가지 않는다',()=>{
 const x=here({sd:'서울',sg:'11440'},{geo:JAM});A.equal(x.c().name,'마포구');x.off();A.equal(x.c().src,'geo');A.equal(x.wait(),null);
 A.ok(cut("if(b.hasAttribute('data-dloc'))",'rhNearGeocode(()=>dPaint())').includes('dSpotOff();'));
 A.ok(cut("if(b.hasAttribute('data-dloc'))",'navigator').includes('rhNearMyLocation(dSpotOff)'));
});
test('상대가 출발 동네를 바꿔도 고른 동네를 저절로 옮기지 않는다',()=>{
 A.ok(!html.includes('mwFollow'));A.ok(cut("db.collection('datefrom').onSnapshot(",'},()=>{});').indexOf('mwSet')<0);
 A.ok(cut('function geoArrived(){','renderApt').includes('!dSpot()&&!dWait()'));
});
test('동네도 위치도 없으면 직장 가운데로 옮기지 않고 동네를 고르게 한다. 날이 바뀌어도 같다',()=>{
 const o={mid:{kind:'mid',ll:JAM,name:'송파구'}},c=here(null,o).c();A.equal(c.src,'start');A.notEqual(c.name,'송파구');A.notEqual(c.name,'석촌호수');
 A.equal(here(null,{geo:JAM,...o}).c().src,'geo');A.ok(html.includes("h.src==='start'?'동네 고르기'"));A.ok(!/DTAT=\(\)=>[^;,]*planToday/.test(html));
});
test('30분 넘게 떠났다 열면 내 위치부터 보인다. 전에 고른 동네는 지우지 않고, 위치를 모르면 그 동네다',()=>{
 const s={sd:'서울',sg:'11440'},x=here(s,{geo:JAM,left:31});A.equal(x.c().src,'geo');A.deepEqual(x.D['uriteo-date-spot'],s);A.equal(here(s,{geo:JAM,left:29}).c().name,'마포구');
 x.pick(s);A.equal(x.c().name,'마포구');A.equal(here(s,{left:999}).c().name,'마포구');A.equal(here(s,{left:999,nat:null,geo:JAM}).wait(),null);
});
test('약속 장소와 둘의 가운데는 하루 코스에만 쓰고, 맛집에서 내 위치를 골라도 지우지 않는다',()=>{
 for(const s of [{sd:'서울',sg:'11110',n:'잠실역 2호선',ll:JAM,m:1},{sd:'서울',sg:'11110',by:'mid'}]){const view={v:'near'},x=here(s,{geo:[37.4,127.1],view,meet:{t:'19:00'}});
  A.equal(x.c().src,'geo');view.v='date';A.equal(x.c().src,'area');view.v='near';x.pick(s);A.equal(x.c().src,'area');x.off();A.equal(x.c().src,'geo');A.deepEqual(x.D['uriteo-date-spot'],s)}
});
test('내 위치를 받은 뒤 첫 화면을 맞추는 일은 앱의 값이 보이는 자리에 있다',()=>{
 // 큰 묶음 밖에 있으면 dSpot, RHNEAR를 몰라 아무 일도 하지 않은 채 조용히 끝난다.
 const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/priv/core.js'),'utf8'),end=s.lastIndexOf('\n}\n\ndocument.addEventListener(');
 A.ok(end>0);for(const k of ['function geoArrived(){','function dLocHTML(){','const geoOpen='])A.ok(s.indexOf(k)>0&&s.indexOf(k)<end,k);
});
