// 정한 예산은 가장 많이 나올 때의 값이 닿을 위쪽이다. 12만 원이면 12만 9천 원까지.
const test=require('node:test'),A=require('node:assert/strict'),C=require('../app/date-course.js'),B=require('../app/date-budget.js');
const at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000}),S=(id,cat,e,n,g='food')=>({id,name:'가게'+id,cat:'음식점 > '+cat,group:g,sit:1,...at(e,n)}),D=(id,name,e,n,x={})=>({id,name,cat:'',group:'date',...at(e,n),...x});
const food=[S('meat','한식 > 육류,고기',150,100),S('pasta','양식 > 이탈리안',-120,150),S('noodle','한식 > 국수',80,-140),S('sushi','일식 > 초밥,롤',-200,-60),S('snack','분식',30,60),S('pot','한식 > 찌개,전골',260,40),S('pork','일식 > 돈까스,우동',-60,-200),S('cow','한식 > 육류,고기 > 한우',20,20),S('pho','아시아음식 > 베트남음식',90,200)];
const cafe=[S('sweet','카페 > 디저트카페',180,60,'cafe'),S('tea','카페',-90,-90,'cafe'),{...S('star','카페',60,30,'cafe'),name:'스타벅스 시험점'}],date=[D('h','은빛호수',0,0,{co:3,fee:0}),D('a','은빛미술관',330,140,{co:1,fee:3000}),D('b','은빛거리',120,-250),D('c','달빛광장',-250,120)];
const go=(budget,o={})=>C.build({hub:date[0],spots:{food,cafe,date},budget,fit:1,people:2,start:'12:00',day:3,month:5,...o});
test('가장 많이 나올 때의 값도 정한 예산을 8% 넘게 넘지 않는다',()=>{
 for(const b of [50000,80000,120000,200000])for(const start of ['12:00','15:00','18:00'])for(const day of [3,6])for(const way of ['','walk']){
  const P=go(b,{start,day,way}),say=[b,start,day,way,P.sum?.hi].join();A.ok(P.ok&&P.stops.length>2,say);A.ok(P.sum.hi<=b*1.08,say);A.equal(P.short,0);A.doesNotMatch(B.head(P),/더 들어요|값 모르는/,say);
  A.ok(P.stops.every(s=>s.x.id!=='cow'),'값을 어림할 수 없는 집은 넣지 않는다');
 }
});
test('예산이 크면 그만큼 넉넉하게, 12만 원이면 12만 원 가까이 짠다',()=>{
 const h=b=>go(b).sum.hi;A.ok(h(50000)<h(80000)&&h(80000)<h(120000)&&h(120000)<h(200000));A.ok(h(120000)>=105000,h(120000));A.ok(go(120000).sum.hi-go(120000).sum.lo<=25000);
});
test('값만 깎지 않고 시킨 것을 함께 적는다. 줄마다 적은 값의 합이 모두 더한 값과 같다',()=>{
 const P=go(120000),t=B.tally({stops:B.fromPlan(P),day:3,month:5,budget:120000,people:2});A.deepEqual(t.stops.map(s=>[s.cost.lo,s.cost.hi]),P.stops.map(s=>[s.cost.lo,s.cost.hi]));
 for(const s of P.stops)if(s.c!=='date'){const L=B.orders(s.x,s.c,2,{day:3},s.at);A.ok(L.some(c=>c.hi===s.cost.hi&&c.say===s.cost.say));A.ok(s.cost.say)}
 A.equal(B.orders(food[0],'food',2,{},720)[0].say,'고기 2인분+찌개');
});
test('메뉴 값을 아는 가게는 시킬 것을 정해 값이 하나다',()=>{
 const o=(menu,cat='한식')=>B.orders({name:'가',cat,menu},'food',2,{},720).map(c=>[c.lo,c.hi,c.say]);
 A.deepEqual(o([['비빔밥',9000],['칼국수',8000],['공기밥',1000]]),[[17000,17000,'비빔밥+칼국수']]);A.deepEqual(o([['삼겹살(200g)',12000]],'한식 > 육류,고기'),[[36000,36000,'삼겹살 3인분']]);A.deepEqual(o([['국밥',9000]]),[[18000,18000,'국밥 2개']]);
});
test('못 맞추는 동네면 맞춘 척하지 않고 모자란 돈을 적는다',()=>{
 const P=C.build({hub:D('h','은빛전망대',0,0,{co:3,fee:30000}),spots:{food:[food[3]],cafe,date},budget:50000,fit:1,people:2,start:'12:00',day:6,month:5});
 A.ok(P.ok);A.equal(P.budget,50000);A.ok(P.short>0);A.equal(P.short,P.sum.hi-50000);A.match(B.head(P),/예산보다 [\d,]+원쯤 더 들어요/);
 const t=B.tally({stops:B.fromPlan(P),day:6,month:5,budget:50000,people:2});A.match(B.lines(t).over,/더 들어요/);
});
test('쓸 돈을 정하지 않으면 예전처럼 짠다',()=>{const P=go(500000,{fit:undefined});A.ok(P.ok&&P.stops.every(s=>s.cost.tier==null&&!('od' in s)))});
test('예산의 절반이 넘게 드는 곳은 하루의 중심으로 삼지 않는다',()=>{
 const T=[D('sky','서울스카이 전망대',100,0,{co:5}),D('h','은빛호수',200,0,{co:1,fee:0})],h=b=>C.hubs({start:'12:00',from:at(0,0),date:T,people:2,budget:b,fit:1}).map(p=>p.id);
 A.ok(!h(50000).includes('sky'));A.ok(h(50000).includes('h'));A.ok(h(200000).includes('sky'));A.deepEqual(C.hubs({start:'12:00',from:at(0,0),date:[T[0]],people:2,budget:50000,fit:1}).map(p=>p.id),['sky']);
});
test('곳마다 왜 골랐는지는 셈에 쓴 것만 적는다',()=>{
 const P=go(120000,{taste:C.taste([],[],['일식']),pts:{pork:80}}),w=id=>P.stops.find(s=>s.x.id===id)?.why||'';
 for(const s of P.stops){if(/좋아하는 일식/.test(s.why||''))A.match(s.x.cat,/일식/);if(/여행 코스/.test(s.why||''))A.ok(s.x.co>0);if(/점수/.test(s.why||''))A.equal(s.x.id,'pork')}
 A.match(w('h'),/여행 코스 3개/);A.ok(P.stops.some(s=>/좋아하는 일식/.test(s.why||'')));A.doesNotMatch(go(120000).stops.map(s=>s.why).join(),/좋아하는|점수/);
});
test('예산이 남으면 먼저 채우고, 12만 원이면 가장 많이 나올 때가 10만 8천 원은 된다',()=>{
 for(const T of [undefined,C.taste([],[],['일식'])])for(const start of ['12:00','15:00','18:00'])for(const day of [3,6]){const P=go(120000,{start,day,taste:T}),say=[start,day,!!T,P.sum.hi].join();A.ok(P.sum.hi>=120000*B.NEAR*.95&&P.sum.hi<=B.lim(120000),say)}
});
test('채울 가게가 없으면 비싼 척하지 않고 남는 돈을 적는다',()=>{
 const P=C.build({hub:date[0],spots:{food:[food[2],food[4],food[8]],cafe:[cafe[2]],date},budget:200000,fit:1,people:2,start:'12:00',day:3,month:5});
 A.ok(P.ok&&P.spare>0);A.equal(P.spare,200000-P.sum.hi);A.match(B.head(P),/예산에서 [\d,]+원쯤 남아요/);A.doesNotMatch(B.head(P),/더 들어요/);
 const t=B.tally({stops:B.fromPlan(P),day:3,month:5,budget:200000,people:2});A.match(B.lines(t).spare,/남아요/);A.equal(B.lines(t).over,'');
 A.doesNotMatch(B.head(go(120000)),/남아요/);A.equal(B.tally({stops:B.fromPlan(P),day:3,month:5,people:2}).spare,0);
});
test('예산을 채우느라 직접 고른 음식이 빠지지 않고, 값의 폭이 예산의 3할을 넘지 않는다',()=>{
 for(const b of [80000,120000,200000])for(const day of [3,6]){const P=go(b,{day,taste:C.taste([],[],['일식'])}),say=[b,day,P.sum.lo,P.sum.hi].join();A.ok(P.liked.includes('일식'),say);A.ok(P.sum.hi-P.sum.lo<=b*.3,say)}
});
