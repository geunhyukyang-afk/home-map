const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),B=require('../app/date-budget.js'),W=require('../app/weather-food.js');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
const at=(id,name,far,more)=>({id,name,lat:37.5+far/111195,lng:127,cat:'',...more});
const spots={food:[at('f1','밥집',40,{cat:'한식'}),at('f2','국수집',300,{cat:'국수'})],cafe:[at('c1','카페',200,{cat:'카페'})],date:[at('p1','솔밭공원',150),at('p2','호수공원',260),at('m1','동네 박물관',700,{cat:'문화,예술 > 박물관'})]};
const go=wet=>B.plan({budget:100000,start:'12:00',day:3,month:7,spots,...(wet?{wet}:{})});
test('비 예보가 있으면 실내부터, 아니면 원래 순서',()=>{
 const dry=go(false).stops.find(s=>s.c==='date'),wet=go(true).stops.find(s=>s.c==='date');
 A.equal(dry.x.id,'p1');A.equal(wet.x.id,'m1');
});
test('실내가 없으면 빈 코스로 두지 않고 바깥도 넣는다',()=>{
 const P=B.plan({budget:100000,start:'12:00',day:3,month:7,wet:true,spots:{...spots,date:spots.date.slice(0,2)}});
 A.ok(P.ok&&P.stops.some(s=>s.c==='date'));
});
test('실내는 이름이나 갈래에 적힌 곳만',()=>{
 for(const n of ['국립중앙박물관','서울시립미술관','아쿠아플라넷'])A.ok(B.inside({name:n}),n);
 for(const n of ['서울숲','석촌호수','박물관거리','전시광장'])A.ok(!B.inside({name:n}),n);
});
test('예보는 만나는 시각 것이고 늦게 온 예보로 보인 코스를 바꾸지 않는다',()=>{
 A.match(html,/WeatherFood\.at\(d,dHere\(\)\.ll,Date\.parse\(w\.iso\+'T'\+w\.start/);
 A.match(html,/if\(DPK\.key===key&&DPK\.wd===null\)put\('wd',v\|\|false\)/);A.match(html,/setTimeout\(wd,2000\)/);
 A.match(html,/data-ddry/);A.ok(!html.includes('DPK.wx'));
 A.equal(W.at({at:new Date().toISOString(),hours:['2020010100'],cells:{}},[37.5,127]),null);
});
test('놀이공원은 찜했을 때만 한 시간짜리 자리에 넣는다',()=>{
 const S=l=>({...spots,date:[at('b1','롯데월드 어드벤처',90,l?{love:1}:{}),...spots.date]}),has=l=>B.plan({budget:100000,start:'12:00',day:3,month:7,spots:S(l)}).stops.some(s=>s.x.id==='b1');
 A.equal(has(0),false);A.equal(has(1),true);
});
