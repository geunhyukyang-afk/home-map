const test=require('node:test'),A=require('node:assert/strict'),C=require('../app/date-course.js');
const at=(id,name,m,more={})=>({id,name,lat:37.5,lng:127+m/88200,group:'date',...more}),hub=at('h','달빛호수',0);
const date=[at('d1','별빛미술관',250),at('d2','돌담길',400),at('d3','바람소품샵',500),at('d4','동네책방',-300)],cafe=[at('c1','찻집1',200,{group:'cafe',cat:'카페'}),at('c2','찻집2',-200,{group:'cafe',cat:'카페'}),at('c3','찻집3',450,{group:'cafe',cat:'카페'})];
const F=(id,name,m,cat)=>at(id,name,m,{group:'food',cat:'음식점 > '+cat,sit:1}),near=[F('n1','가까운국수',150,'한식 > 국수'),F('n2','가까운파스타',300,'양식 > 이탈리안'),F('n3','가까운덮밥',-250,'일식 > 덮밥')],meat=F('m1','먼고기집',3200,'한식 > 육류,고기'),mid=F('m2','조금먼고기집',950,'한식 > 육류,고기');
const go=(way,T,food,o={})=>C.build({hub,budget:200000,people:2,start:'12:00',day:6,month:5,taste:T,spots:{food,cafe,date},...(way?{way}:{}),...o}),ids=p=>p.stops.map(s=>s.x.id);
test('좋아하는 음식집이 멀리 있으면 차로 갈 때만 코스에 넣는다',()=>{
 const T=C.taste([],[],['고기']);A.ok(T['고기']>1);
 const c=go('car',T,[...near,meat]);A.ok(c.ok&&ids(c).includes('m1'),ids(c).join());A.deepEqual(c.liked,['고기']);A.equal(C.why(c),'달빛호수를 중심으로 차로 이어요 · 좋아하는 고기 넣음');
 A.ok(!ids(go('walk',T,[...near,meat])).includes('m1'));A.ok(!ids(go('car',{},[...near,meat])).includes('m1'),'취향이 아니면 멀리 가지 않는다');
 A.ok(ids(go('walk',T,[...near,mid])).includes('m2'),'걸을 만하면 좋아하는 집까지 걷는다');A.ok(!ids(go('walk',{},[...near,mid])).includes('m2'));
});
test('걷기만 고르면 밥집과 카페 사이는 길 따라 1km, 좋아하는 음식이면 1.4km를 넘지 않는다',()=>{
 for(const T of [{},{고기:1}]){const p=go('walk',T,[...near,mid,meat]);A.ok(p.ok);for(const s of p.stops)if(s.c!=='date')A.ok(s.hop.m<=(T['고기']?1400:1000),s.x.name+' '+s.hop.m)}
});
test('중심은 걷기면 가깝게, 차면 멀리까지 고른다',()=>{
 const D=[at('a','가까운호수',1000,{co:1}),at('b','한옥마을',6000,{co:5}),at('c','둘째호수',2000,{co:1})],h=way=>C.hubs({start:'12:00',from:hub,date:D,...(way?{way}:{})}).map(p=>p.id);
 A.deepEqual(h('walk'),['a']);A.deepEqual(h(''),['a','c']);A.ok(h('car').includes('b'));
 A.deepEqual(C.hubs({start:'12:00',from:hub,way:'walk',date:[D[2]]}).map(p=>p.id),['c'],'걸어갈 만한 데에 없으면 조금 더 본다');
 A.ok(C.reach({way:'car',lean:{far:true}}).hubAt>C.reach({way:'car'}).hubAt);
});
test('취향은 직접 고른 음식이 먼저고, 낮은 점수를 준 갈래는 피한다',()=>{
 const cats=[...Array(8).fill(['한식 > 육류,고기',5]),...Array(4).fill(['일식 > 초밥',2])],w=C.taste(cats);A.ok(w['고기']>.9);A.ok(w['해물']<0);A.deepEqual(C.likes(w),['고기']);
 const p=C.taste(cats,[],['양식','없는것']);A.ok(p['양식']>1);A.ok(p['고기']<=.3);A.deepEqual(C.likes(p),['양식']);A.deepEqual(C.likes(C.taste([])),[]);
});
test('길거리 간식집은 좋아하는 갈래여도 한 끼로 넣지 않는다',()=>{
 const st=F('t1','별난타코야끼',100,'일식 > 일식집'),real=F('t2','조용한초밥',700,'일식 > 초밥,롤'),other=near.slice(0,2),T=C.taste([],[],['일식']);
 for(const L of [[...other,st],[...other,st,real]])for(const way of ['walk','car'])A.ok(!ids(go(way,T,L)).includes('t1'),way);
 A.ok(ids(go('walk',T,[...other,{...st,love:1}])).includes('t1'),'직접 찜한 집은 그대로 둔다');
});
test('직접 고른 음식은 갈래 이름이 달라도 넓게 알아보고, 못 넣으면 그렇다고 적는다',()=>{
 for(const [f,cat] of [['일식','일식 > 초밥,롤'],['일식','일식 > 일본식라면'],['닭','한식 > 육류,고기 > 닭요리'],['양식','양식 > 스테이크,립']]){
  const T=C.taste([],[],[f]),L=[F('n1','가까운국밥',150,'한식 > 국밥'),F('n2','가까운백반',300,'한식 > 백반'),F('p1','고른집',800,cat)],c=go('walk',T,L);A.ok(ids(c).includes('p1'),f+' '+ids(c).join());A.ok(c.liked.includes(f));A.deepEqual(c.lack,[]);
 }
 const no=go('walk',C.taste([],[],['중식']),near);A.deepEqual(no.lack,['중식']);A.match(C.why(no),/중식 음식은 이번 코스에 못 넣었어요$/);A.deepEqual(go('walk',{},near).lack,[]);
});
test('가려진 화면에서는 지도를 맞추지 않고 칸이 보일 때 그린다',()=>{
 const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/priv/core.js'),'utf8');A.match(s,/if\(sizeWait\(slot,dMiniMount\)\)return;/);
});
// 2026-12-30: 한겨울 코스가 구간마다 14분씩 걷게 나오던 것.
require('node:test').test('추운 날에는 비슷한 가게 가운데 덜 걷는 쪽을 고른다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),hub={id:'h',name:'은빛호수',group:'date',...at(0,0),co:3};
 const S=(id,cat,e,n,x)=>({id,name:'집'+id,cat:'음식점 > '+cat,group:'food',...at(e,n),...x}),spots={food:[S('near','일식 > 초밥,롤',150,0,{sit:1}),S('far','일식 > 초밥,롤',620,0,{sit:1})],cafe:[],date:[hub]};
 const go=cold=>C.build({hub,spots,budget:200000,people:2,start:'18:30',day:6,month:1,cold,pts:{near:70,far:90}}).stops[0].x.id;
 A.equal(go(false),'far');A.equal(go(true),'near');
});
// 2026-12-30: 일식을 고르면 점심도 저녁도 일식으로 나오던 것.
require('node:test').test('좋아하는 음식을 골라도 두 끼를 같은 음식으로 채우지 않는다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),D=(id,name,e,n)=>({id,name,group:'date',...at(e,n),co:2}),hub=D('h','은빛호수',0,0);
 const S=(id,cat,e,n)=>({id,name:'집'+id,cat:'음식점 > '+cat,group:'food',...at(e,n),sit:1}),food=[S('j1','일식 > 돈까스,우동',100,0),S('j2','일식',-120,0),S('j3','일식 > 덮밥',0,150),S('k1','한식 > 육류,고기',150,90),S('w1','양식 > 이탈리안',-100,120)];
 const P=C.build({hub,spots:{food,cafe:[{...S('c1','카페',60,60),group:'cafe'}],date:[hub,D('d1','은빛미술관',200,0),D('d2','은빛길',-200,60)]},budget:200000,people:2,start:'12:00',day:6,month:5,taste:C.taste([],[],['일식'])}),F=P.stops.filter(s=>s.c==='food');
 A.equal(F.length,2);A.equal(F.filter(s=>/일식/.test(s.x.cat)).length,1,F.map(s=>s.x.cat).join());A.deepEqual(P.liked,['일식']);
});
// 2026-12-30: 북촌에서 2km 떨어진 청계천에 갔다가 인사동으로 되돌아오고, 밤 10시에 산책을 하나 더 넣던 것.
require('node:test').test('멀리 갔다 되돌아오는 곳과 밤늦은 산책은 넣지 않는다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),D=(id,name,e,n,x)=>({id,name,group:'date',...at(e,n),co:1,fee:0,...x}),hub=D('h','은빛한옥마을',0,0,{co:4});
 const S=(id,cat,e,n,g='food')=>({id,name:'집'+id,cat:'음식점 > '+cat,group:g,...at(e,n),sit:1}),spots={food:[S('f1','한식 > 국수',90,0),S('f2','한식 > 육류,고기',-150,60),S('f3','양식',140,-90)],cafe:[S('c1','카페',60,80,'cafe')],date:[hub,D('near','은빛미술관',260,60),D('far','은빛천',2000,0,{co:5,tour:1}),D('sq','은빛광장',-120,-160)]};
 const L=C.build({hub,spots,budget:200000,people:2,start:'12:00',day:6,month:1,way:'car',sun:1051}).stops.map(s=>s.x.id),i=L.indexOf('far');A.ok(i<0||i===L.length-1,L.join());
 for(const start of ['12:00','15:00','18:30','19:30'])for(const cold of [false,true])for(const s of C.build({hub,spots,budget:200000,people:2,start,day:6,month:1,cold}).stops||[])if(s.k==='night')A.ok(s.at<=(cold?1260:1290),start+' '+s.at);
});
require('node:test').test('이름난 물가라도 2km를 갔다가 되돌아오거나 추운 밤에 차로 가지 않는다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),D=(id,name,e,n,x)=>({id,name,group:'date',...at(e,n),co:1,fee:0,...x}),S=(id,cat,e,n,g='food')=>({id,name:'집'+id,cat:'음식점 > '+cat,group:g,...at(e,n),sit:1});
 {const hub=D('h','은빛한옥마을',0,0,{co:4,tour:1}),spots={food:[S('f1','한식 > 국수',90,0),S('f2','한식 > 육류,고기',-450,60),S('f3','양식',-440,-90)],cafe:[S('c1','카페',60,80,'cafe')],date:[hub,D('near','은빛미술관',260,60,{co:0}),D('far','은빛천',1600,0,{co:5,tour:1,open:{always:1}}),D('sq','은빛광장',-520,-160,{co:0})]};
  const L=C.build({hub,spots,budget:200000,people:2,start:'12:00',day:6,month:1,way:'car',cold:true,sun:1051}).stops.map(s=>s.x.id);A.ok(!L.includes('far'),L.join());A.ok(L.includes('f1')&&L.includes('f3')&&L.includes('sq'),L.join());}
});
require('node:test').test('다른 음식점이 조금 멀어도 두 끼를 돈까스와 일식으로 채우지 않는다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),D=(id,name,e,n)=>({id,name,group:'date',...at(e,n),co:2}),hub=D('h','은빛호수',0,0),S=(id,cat,e,n,x)=>({id,name:'집'+id,cat:'음식점 > '+cat,group:'food',...at(e,n),sit:1,...x});
 const P=C.build({hub,spots:{food:[S('j1','일식 > 돈까스,우동',100,0,{photo:1}),S('j2','일식',-120,0,{photo:1}),S('w1','양식 > 이탈리안',-900,300)],cafe:[{...S('c1','카페',60,60),group:'cafe'}],date:[hub,D('d1','은빛미술관',200,0),D('d2','은빛길',-200,60)]},pts:{j1:80,j2:78,w1:60},budget:200000,people:2,start:'12:00',day:6,month:1,way:'car',cold:true,taste:C.taste([],[],['일식'])}),F=P.stops.filter(s=>s.c==='food');
 A.deepEqual(F.map(s=>s.x.id).sort().slice(-1),['w1'],F.map(s=>s.x.id).join());
});
require('node:test').test('볼 곳이 많은 동네는 그 안에서 짜고, 적은 동네는 넓게 짠다',()=>{
 const A=require('node:assert/strict'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),D=(id,name,e,n,x)=>({id,name,group:'date',...at(e,n),co:1,fee:0,...x}),S=(id,cat,e,n,g='food')=>({id,name:'집'+id,cat:'음식점 > '+cat,group:g,...at(e,n),sit:1});
 const hub=D('h','은빛한옥마을',0,0,{co:4,tour:1}),food=[S('f1','한식 > 국수',90,0),S('f2','한식 > 육류,고기',-450,60),S('f3','양식',-440,-90)],cafe=[S('c1','카페',60,80,'cafe')],far=[D('w1','은빛역사공원',2300,0,{co:5,tour:1}),D('w2','은빛천',2000,300,{co:5,tour:1})],names=['미술관','박물관','광장','전시관','기념관','골목','거리','갤러리'];
 const go=n=>C.build({hub,spots:{food,cafe,date:[hub,...names.slice(0,n).map((v,i)=>D('n'+i,'은빛'+v,-600+i*170,i%2?300:-300,{co:0})),...far]},budget:200000,people:2,start:'12:00',day:6,month:1,way:'car',cold:true,sun:1051}).stops.map(s=>s.x.id);
 const many=go(8);A.ok(!many.some(id=>/^w/.test(id)),many.join());A.ok(many.length>=6,many.join());A.ok(go(1).some(id=>/^w/.test(id)),go(1).join());
});
test('차로 가도 첫 코스는 고른 동네에서 짜고, 먼 곳은 다른 코스로 남는다',()=>{
 const D=[at('a','가까운호수',800,{co:1}),at('b','남쪽전망대',3500,{co:5})],h=o=>C.hubs({start:'17:00',from:hub,way:'car',date:D,...o}).map(p=>p.id);
 A.deepEqual(h({}),['a','b']);
 A.deepEqual(h({lean:{far:true}}),['b','a'],'멀리 가는 것을 둘 다 좋아하면 먼 곳부터');
 A.equal(h({date:[D[0],{...D[1],love:1}]})[0],'b','저장해 둔 곳은 멀어도 먼저');
 A.deepEqual(h({date:[D[1]]}),['b'],'동네에 갈 곳이 없으면 먼 곳으로');
});
