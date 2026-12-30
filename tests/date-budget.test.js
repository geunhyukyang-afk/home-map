const test=require('node:test'),assert=require('node:assert/strict'),B=require('../app/date-budget.js');
// 지어낸 동네. 서로 200m쯤 떨어져 있다.
const at=i=>({lat:37.56+i*.0018,lng:126.97});
const P=(id,i,more={})=>({id,name:'곳'+id,...at(i),...more});
const town=()=>({food:[P('f1',0,{cat:'중식'}),P('f2',4,{cat:'분식'}),P('f3',5,{cat:'육류,고기'}),P('f4',1,{cat:'칼국수'}),P('f5',4.5,{cat:'한식 > 한정식'})],
 cafe:[P('c1',2,{cat:'커피전문점'}),P('c2',2.2,{cat:'커피전문점',name:'컴포즈커피 시험점'})],
 date:[P('d1',1,{fee:0,open:{always:true}}),P('d2',3,{fee:0,show:true,open:{off:[1],h:[[600,1200]],last:1140}}),P('d3',3.4,{fee:3000,show:true,open:{off:[2],h:[[540,1020]],last:960}})]});
const go=(budget,more={})=>B.plan({budget,day:6,spots:town(),...more});
// 2026-12-30: 한 사람에 메뉴 하나씩만 세던 것을 둘이 흔히 시키는 대로(고기 2~3인분에 식사, 음료 둘에 디저트) 바꿨다. 그래서 5만 원과 10만 원은 높은 값이 예산을 넘을 수 있고, 그때는 넘을 수 있다고 적는다.
test('예산마다 점심, 놀 곳, 카페, 놀 곳, 저녁이 나오고 낮은 값은 예산 안이다',()=>{
 for(const b of B.TIERS){const p=go(b);assert.equal(p.ok,true);assert.deepEqual(p.stops.map(s=>s.k),['lunch','play','cafe','play','dinner'],String(b));assert.ok(p.sum.lo<=b,b+' '+p.sum.lo);assert.equal(p.over,p.sum.hi>b)}
});
test('합계는 칸마다의 값과 교통비를 더한 것과 똑같다',()=>{
 for(const b of [30000,50000,70000,100000,150000,200000,500000]){const p=go(b),L=[...p.stops.map(s=>s.cost),p.move];
  assert.equal(p.sum.lo,L.reduce((a,c)=>a+c.lo,0));assert.equal(p.sum.hi,L.reduce((a,c)=>a+c.hi,0));assert.ok(L.every(c=>c.lo<=c.hi&&c.lo>=0));
  assert.equal(p.over,p.sum.hi>b)}
});
test('예산이 모자라면 숨기지 않는다',()=>{const p=go(30000);assert.equal(p.over,true);assert.match(B.head(p),/예산보다 [\d,]+원쯤 더 들어요/);assert.equal(p.short,p.sum.hi-30000)});
test('시간은 이어지고, 끼니 사이는 네 시간 반을 비우고, 밥 바로 뒤에 카페로 가지 않는다',()=>{
 for(const start of ['11:00','11:30','12:00','13:00','13:55','14:00','15:30','17:00','18:30'])for(const b of B.TIERS){const p=go(b,{start});if(!p.ok)continue;
  p.stops.forEach((s,i)=>{assert.equal(s.end,s.at+s.stay);if(i)assert.ok(s.at>=p.stops[i-1].end+s.hop.min,start+' '+i);if(s.c==='cafe'&&i)assert.notEqual(p.stops[i-1].c,'food')});
  const F=p.stops.filter(s=>s.c==='food');if(F.length>1)assert.ok(F[1].at-F[0].at>=270);
  assert.ok(p.stops.every(s=>s.stay>=30));if(start==='12:00')assert.ok(p.stops.at(-1).at<=18*60+10,B.clock(p.stops.at(-1).at))}
});
test('쉬는 날인 곳과 닫는 시각을 넘기는 곳은 넣지 않는다',()=>{
 assert.ok(!go(100000,{day:1}).stops.some(s=>s.x.id==='d2'));
 assert.ok(!go(200000,{day:2}).stops.some(s=>s.x.id==='d3'));
 for(const b of B.TIERS)for(let day=0;day<7;day++)for(const s of go(b,{day}).stops){const o=s.x.open;if(o?.h)assert.ok(o.h.some(([x,y])=>s.at>=x&&s.end<=y))}
 assert.equal(B.openAt({open:{off:[1],h:[[600,1200]]}},700,60,1,true),null);assert.equal(B.openAt({},700,60,1),null);
 assert.equal(B.openAt({open:{off:[],h:[[600,1200]],last:1100}},1110,60,3),false);
});
test('본인이 머무는 시간을 늘리고 줄이면 뒤가 따라 밀린다',()=>{
 const a=go(100000),b=go(100000,{stay:{0:90}});assert.equal(b.stops[0].stay,90);assert.ok(b.stops[1].at>a.stops[1].at);assert.ok(b.stops.at(-1).at>=b.stops[0].at+270)
});
test('장소 자료에 관람 시간이 있으면 어림값 대신 쓴다',()=>{const t=town();t.date[1].spend=45;t.date=[t.date[1]];const p=go(100000,{spots:t});assert.equal(p.stops.find(s=>s.x.id==='d2').stay,45)});
test('갈래가 맞지 않는 집에는 평균값을 붙이지 않고 확인이 필요하다고 적는다',()=>{
 const t=town();t.food=[P('x',0,{cat:'한식 > 한정식'})];const p=go(50000,{spots:t});assert.equal(p.stops[0].cost.by,'ask');assert.equal(B.say(p.stops[0].cost),'값은 확인 필요');assert.match(B.head(p),/값 모르는 곳 1곳 빼고/)
});
test('확인한 값과 짐작한 값을 가른다',()=>{
 const t=town();t.food[0].menu=[['자장면',5000],['짬뽕',7000]];t.food[0].asOf='2026-10-20';t.food=t.food.slice(0,3);t.food[2].cat='육류,고기 > 한우';const p=go(50000,{spots:t}),f=p.stops.find(s=>s.x.id==='f1');
 assert.deepEqual([f.cost.by,f.cost.lo,f.cost.hi],['shop',10000,21000]);assert.equal(B.say(f.cost),'10,000~21,000원');
 assert.match(B.say(p.stops.find(s=>s.c==='cafe').cost),/^예상 /);assert.equal(B.say(p.stops.find(s=>s.x.id==='d1').cost),'무료');
});
test('20만 원에서 값을 어림할 수 없는 저녁은 값을 지어내지 않고 남은 돈을 알려 준다',()=>{
 const t=town();t.food=[t.food[0],P('h',5,{cat:'한식 > 육류,고기 > 한우'})];const p=go(200000,{spots:t,turn:0}),d=p.stops.at(-1);assert.equal(d.cost.by,'left');assert.ok(p.sum.hi+d.cost.upTo<=200000);assert.ok(d.cost.upTo>=60000);assert.match(B.say(d.cost),/까지$/)
});
test('나이를 모르거나 어리면 술집과 숙소가 나오지 않는다',()=>{
 const t=town();t.food=[P('p1',0,{cat:'술집 > 호프'}),P('p2',4,{cat:'육류,고기'}),P('s',1,{group:'stay'})];
 for(const adult of [undefined,false])assert.ok(!go(100000,{spots:t,adult}).stops.some(s=>['p1','s'].includes(s.x.id)));
 assert.ok(!go(100000,{spots:t,adult:true}).stops.some(s=>s.x.id==='s'));
});
test('같은 곳을 두 번 넣지 않고, 다른 코스를 부르면 처음이 바뀐다',()=>{
 const p=go(100000);assert.equal(new Set(p.stops.map(s=>s.x.id)).size,p.stops.length);assert.notEqual(go(100000,{turn:1}).stops[0].x.id,p.stops[0].x.id)
});
test('걸어갈 수 없는 곳은 잇지 않는다',()=>{const t=town();t.date.push(P('far',40,{fee:0}));for(const b of B.TIERS)assert.ok(!go(b,{spots:t}).stops.some(s=>s.x.id==='far'))});
test('실제로 받은 길과 요금이 있으면 그것을 쓴다',()=>{
 const p=go(100000,{fare:1650,leg:()=>({min:7,m:400})});assert.equal(p.move.lo,6600);assert.equal(p.move.hi,6600);assert.ok(p.stops.slice(1).every(s=>s.hop.real&&s.hop.min===7));
 assert.equal(go(100000,{car:{km:10}}).move.by,'ask')
});
test('밥집이 없으면 코스를 만들지 않는다',()=>{assert.equal(B.plan({budget:50000,spots:{date:town().date,cafe:town().cafe},day:6}).ok,false);assert.equal(B.plan({budget:0}).ok,false)});
test('착한가격업소는 이름과 길 이름, 번호가 모두 같을 때만 잇는다',()=>{
 const L=[['바다 식당','서울특별시 중구 세종대로 11 (태평로) 1층','한식',[['백반',8000]]],['바다식당','서울특별시 중구 세종대로 21','한식',[]]];
 assert.equal(B.good({name:'바다식당',road:'서울 중구 세종대로 11'},L),L[0]);assert.equal(B.good({name:'바다식당',road:'서울 중구 세종대로 12'},L),null);assert.equal(B.good({name:'바다',road:'서울 중구 세종대로 11'},L),null);
 assert.equal(B.road('서울 강북구 도봉로65길 29 (미아동) 1층'),'도봉로65길 29');assert.equal(B.road('서울 중구 세종대로 11-2'),'세종대로 11-2');assert.equal(B.road(''),'');
});
test('돈은 읽기 쉽게 적는다',()=>{assert.equal(B.span(78000,99800),'78,000~100,000원');assert.equal(B.span(6000,7800),'6,000~8,000원');assert.equal(B.span(0,0),'0원');assert.equal(B.span(3000,3000),'3,000원')});
test('밥값은 가장 싼 메뉴 하나씩이 아니라 둘이 흔히 시키는 대로 더한다',()=>{
 const M=B.AVG.menu,c=(cat,n=2,c1='food')=>B.rough({name:'시험',cat},c1,n);
 for(const v of [...B.SETS,B.ETC,B.CUP,B.TOGO,...B.PLAY]){assert.ok(v.lo>0&&v.lo<=v.hi&&v.hi<=v.lo*2.1,v.k);assert.ok(v.say)}
 for(const [cat,k] of [['음식점 > 한식 > 육류,고기','grill'],['음식점 > 한식 > 곱창,막창','grill'],['음식점 > 한식 > 국밥','bowl'],['음식점 > 한식 > 갈비탕','bowl'],['음식점 > 한식 > 닭갈비','hen'],['음식점 > 양식 > 이탈리안','west'],['음식점 > 일식 > 초밥,롤','sushi'],['음식점 > 일식 > 돈까스,우동','japan'],['음식점 > 중식 > 중국요리','china'],['음식점 > 샤브샤브','shabu'],['음식점 > 아시아음식 > 베트남음식','asia'],['음식점 > 퓨전요리','etc'],['음식점 > 분식 > 떡볶이','snack'],['음식점 > 한식 > 해물,생선 > 회','raw']])assert.equal(c(cat).set,k,cat);
 const g=c('음식점 > 한식 > 육류,고기');assert.ok(g.lo>=M['삼겹살 200g']*2+8000,'고기 2인분에 식사');assert.equal(B.say(g,'둘이 '),'예상 51,000~90,000원');assert.equal(g.say,'고기 2~3인분+식사');
 assert.ok(c('카페',2,'cafe').lo>=4700*2+5900,'음료 둘에 디저트 하나');assert.equal(c('카페',4,'cafe').lo,c('카페',2,'cafe').lo*2);assert.equal(c('음식점 > 한식 > 육류,고기 > 한우'),null);assert.equal(c('음식점 > 간식 > 제과,베이커리'),null);
 assert.equal(c('문화,예술 > 영화,영상 > 영화관',2,'date').lo,30000);assert.equal(c('여행 > 공원',2,'date'),null);
 for(const [n,free] of [['석촌호수',1],['송리단길',1],['양재천',1],['망원시장',1],['여의도한강공원',1],['메타세쿼이아 가로수길',0],['한국민속촌 거리',0],['시립미술관',0]])assert.equal(B.known({name:n},2,3)?.by==='free',!!free,n);
 assert.equal(B.known({name:'가로수길',cat:'음식점 > 카페'},2,3),null);assert.equal(B.rough({name:'롯데월드타워 서울스카이'},'date',2).lo,58000);
});
test('받아 둔 입장료, 여는 시간, 차림 값을 맞는 장소에만 붙인다',()=>{
 const spots={food:[{id:'1',name:'바다식당',road:'서울 중구 세종대로 11',...at(0)},{id:'2',name:'산식당',road:'서울 중구 세종대로 11',...at(0)}],cafe:[],date:[{id:'t7',name:'미술관',...at(1)},{id:'99',name:'박물관',...at(2)},{id:'98',name:'박물관',...at(9)}]};
 const d=B.dress(spots,{play:{7:['2026-12-27',{fee:0,show:1,spend:60,open:{off:[1],h:[[600,1080]]}}],8:['2026-12-27',{fee:3000}]},tours:[{id:'t8',name:'박물관',...at(2)}],shops:[['바다식당','서울특별시 중구 세종대로 11 1층','food',[['백반',8000]]]],shopsAsOf:'2026-10-16'});
 assert.deepEqual(d.food[0].menu,[['백반',8000]]);assert.equal(d.food[1].menu,undefined);assert.equal(d.date[0].fee,0);assert.equal(d.date[0].show,true);assert.equal(d.date[1].fee,3000);assert.equal(d.date[2].fee,undefined);
 assert.equal(B.openAt({open:{off:[1],hol:1,h:[[600,1080]]}},700,60,3,true),null);
});
test('철마다 다른 시간은 그 달 것으로 보고, 달을 모르면 모른다고 한다',()=>{
 const m=Array.from({length:12},(_,i)=>i>1&&i<10?[600,1080,1020]:[600,1020,960]),p={open:{off:[1],m}};
 assert.equal(B.openAt(p,960,80,3,false,7),true);assert.equal(B.openAt(p,960,80,3,false,1),false);assert.equal(B.openAt(p,960,80,3),null);assert.equal(B.openAt(p,1025,30,3,false,7),false);
});
test('볼일이 있어야 가는 곳은 놀 곳으로 넣지 않는다',()=>{const t=town();t.date=[P('l',1,{name:'시험 도서관',fee:0}),t.date[0]];assert.ok(!go(100000,{spots:t}).stops.some(s=>s.x.id==='l'))});
test('한 곳의 안팎을 두 곳으로 치지 않고, 일찍 닫는 곳에 먼저 간다',()=>{
 const t=town(),h={off:[],h:[[540,1020]],last:960};t.date=[P('g',1,{name:'시험궁',fee:0,open:h}),P('g2',1.5,{name:'시험궁 대문',fee:0,open:{always:true}}),P('w',3,{name:'산책길',fee:0,open:{always:true}})];
 const D=go(100000,{spots:t}).stops.filter(s=>s.c==='date').map(s=>s.x.id);assert.deepEqual(D,['g','w']);
});
test('무료인 요일에는 입장료를 받지 않는다',()=>{
 const t=town();t.date=[P('q',1,{name:'시험궁',fee:3000,free:[3]})];const c=d=>go(200000,{spots:t,day:d}).stops.find(s=>s.x.id==='q').cost;
 assert.equal(c(3).by,'free');assert.equal(c(3).hi,0);assert.equal(c(4).hi,6000);
});
// ── 어떤 코스든 다시 셈하기 ──
const S=(c,id,i,more={},x={})=>({c,x:P(id,i,x),...more}),H=[{who:'나',ll:[37.5,126.9]},{who:'너',ll:[37.65,127.05]}];
const own=()=>[S('food','a',0,{},{cat:'칼국수'}),S('cafe','b',2,{},{cat:'커피전문점'}),S('date','c',4,{},{fee:3000}),S('food','d',30,{},{cat:'한식 > 한정식'})];
const sums=t=>{const L=[...t.stops.map(s=>s.cost),...t.move.items.map(v=>v.cost)];assert.equal(t.sum.lo,L.reduce((a,c)=>a+c.lo,0));assert.equal(t.sum.hi,L.reduce((a,c)=>a+c.hi,0));assert.equal(t.sum.hi,t.known.hi+t.guess.hi);assert.equal(t.sum.hi,t.eat.hi+t.play.hi+t.move.hi)};
test('직접 짠 코스: 총액은 칸마다의 합이고 모르는 값은 0원이 아니라 빠졌다고 적는다',()=>{
 for(const way of ['auto','transit','car','walk']){const t=B.tally({stops:own(),homes:H,way,day:6});sums(t);assert.ok(t.miss.some(m=>m.key==='d'&&/밥값/.test(m.say)),way);assert.match(B.lines(t).miss,/(빼고|뺐어요)$/)}
});
test('본인이 고친 값은 확인한 값이 되고 빠진 목록에서 사라진다',()=>{
 const t=B.tally({stops:own(),homes:H,day:6,edits:{d:64000}});sums(t);assert.equal(t.stops[3].cost.by,'mine');assert.ok(!t.miss.length);assert.equal(B.say(t.stops[3].cost),'64,000원');
 assert.equal(B.tally({stops:own(),day:6,edits:{d:0}}).stops[3].cost.by,'mine');assert.equal(B.tally({stops:own(),day:6,edits:{d:''}}).stops[3].cost.by,'ask');
});
test('빼고 넣고 차례를 바꾸면 값과 시간이 따라 바뀐다',()=>{
 const a=B.tally({stops:own(),homes:H,day:6}),L=own();L.splice(2,1);const b=B.tally({stops:L,homes:H,day:6});assert.equal(a.play.hi,6000);assert.equal(b.play.hi,0);assert.ok(b.time.end<a.time.end);
 const c=B.tally({stops:[own()[3],...own().slice(0,3)],homes:H,day:6});assert.notEqual(c.homes[0].go.m,a.homes[0].go.m);assert.equal(c.eat.hi,a.eat.hi);
});
test('수단: 가까우면 걷고, 멀면 고른 수단으로 간다. 걷기만 고르면 교통비가 없다',()=>{
 const way=w=>B.tally({stops:own(),homes:H,way:w,day:6});assert.deepEqual(way('auto').stops.slice(1).map(s=>s.hop.way),['walk','walk','transit']);assert.equal(way('car').stops[3].hop.way,'car');
 const w=way('walk');assert.equal(w.move.items.length,0);assert.ok(w.homes.every(h=>h.go.way==='walk'));assert.equal(B.compare({stops:own(),homes:H,day:6}).length,3);
});
test('각자 출발: 나서는 시각과 집에 닿는 시각이 저마다 나온다',()=>{
 const t=B.tally({stops:own(),homes:H,day:6,start:'12:00'});for(const h of t.homes){assert.ok(h.leave<=720-h.go.min&&h.leave>720-h.go.min-5);assert.ok(h.home>=t.time.end+h.back.min);assert.ok(h.cost.hi>=h.cost.lo&&h.cost.lo>=3000)}
 assert.equal(t.time.leave,Math.min(...t.homes.map(h=>h.leave)));assert.equal(t.time.total,t.time.home-t.time.leave);
 const one=B.tally({stops:own(),homes:H.slice(0,1),people:1,day:6});assert.equal(one.homes.length,1);assert.equal(one.play.hi,3000);assert.ok(!one.miss.some(m=>m.what==='home'));
 assert.ok(B.tally({stops:own(),homes:H.slice(0,1),people:2,day:6}).miss.some(m=>m.what==='home'));assert.ok(B.tally({stops:own(),day:6}).miss.some(m=>m.say==='집에서 오가는 값'));
});
test('차: 한 사람만 차로 오면 다른 사람은 대중교통이고, 데리러 가면 한 차의 값만 든다',()=>{
 const a=B.tally({stops:own(),homes:H,way:'car',car:{driver:1},day:6});assert.equal(a.homes[1].go.way,'car');assert.equal(a.homes[0].go.way,'transit');assert.ok(a.move.items.some(v=>v.k==='ride'));assert.equal(a.homes[1].cost,null);
 const b=B.tally({stops:own(),homes:H,way:'car',car:{driver:1,pickup:true},day:6});assert.ok(!b.move.items.some(v=>v.k==='ride'));assert.ok(b.homes[1].go.min>b.homes[0].go.min);assert.ok(b.homes[1].leave<b.homes[0].leave);
 assert.ok(b.miss.some(m=>m.say==='통행료')&&b.miss.some(m=>m.say==='주차비'));sums(a);sums(b);
});
test('실제 길을 받으면 그 시간, 요금, 통행료를 쓰고 물을 길이 남지 않는다',()=>{
 const leg=(a,b,w)=>({min:20,m:10000,fare:w==='transit'?1650:null,toll:w==='car'?1000:0});
 const t=B.tally({stops:own(),homes:H,leg,day:6});assert.equal(t.asks.length,0);assert.equal(t.move.hi,1650*6);assert.equal(t.move.items[0].cost.by,'fare');
 const c=B.tally({stops:own(),homes:H,way:'car',car:{pickup:true},leg,day:6,perL:10});const g=k=>c.move.items.find(v=>v.k===k).cost;assert.equal(g('toll').hi,5000);assert.equal(c.move.items[0].km,50);assert.equal(g('gas').hi,9200);assert.ok(!c.miss.some(m=>m.what==='toll'));
 assert.ok(B.tally({stops:own(),homes:H,day:6}).asks.every(q=>['walk','transit'].includes(q.way)));
});
test('세워 둔 차로 돌아가는 길까지 셈한다',()=>{
 const t=B.tally({stops:own(),way:'car',day:6});assert.ok(t.stops[3].hop.back>0);
});
test('주차비: 가까운 주차장의 요금표로 머문 만큼 셈하고, 없으면 빠졌다고 적는다',()=>{
 const lot=(i,...v)=>['주차장'+i,37.56+i*.0018,126.97,...v,'2026-07-29'],L=[lot(0,30,1000,10,500,0),lot(1,60,2000,10,1000,10000),lot(30,0,0,0,0,0)],t=B.tally({stops:own(),way:'car',day:6,lots:L}),p=t.move.items.find(v=>v.k==='park');
 assert.ok(p&&p.cost.by==='guess');assert.ok(p.cost.lo>=1000&&p.cost.hi>=p.cost.lo);assert.ok(!t.miss.some(m=>m.what==='park'));assert.ok(B.tally({stops:own(),way:'car',day:6,lots:L.slice(0,2)}).miss.some(m=>m.say==='주차비 1곳'));
});
test('대중교통 값은 거리만큼 오르고, 아주 멀면 어림하지 않는다',()=>{
 assert.deepEqual(B.rideFare(5000),{lo:1500,hi:1550});assert.deepEqual(B.rideFare(26000),{lo:1700,hi:1950});assert.equal(B.rideFare(300000),null);
 const t=B.tally({stops:own(),homes:[{who:'나',ll:[35.1,129]}],people:1,day:6});assert.ok(t.miss.some(m=>m.say==='먼 길 교통비'));
});
test('본인이 정한 시각을 지키고, 못 맞추면 몇 분 늦는지 알려 준다',()=>{
 const L=own();L[1].tm='15:00';L[2].tm='15:10';const t=B.tally({stops:L,day:6});assert.equal(t.stops[1].at,900);assert.ok(t.stops[1].wait>0);assert.ok(t.stops[2].late>0);assert.ok(t.stops[2].at>=t.stops[1].end);
});
test('자리 없는 곳, 숙소, 두 번 가는 곳도 멈추지 않는다',()=>{
 const L=[S('food','a',0,{},{cat:'중식'}),{c:'own',x:{id:'',name:'우리 집'}},S('food','a',0,{},{cat:'중식'}),S('stay','h',3)],t=B.tally({stops:L,homes:H,way:'car',day:6});sums(t);
 assert.equal(new Set(t.stops.map(s=>s.key)).size,4);assert.ok(t.miss.some(m=>/숙소값/.test(m.say))&&t.miss.some(m=>m.what==='time'));assert.equal(B.tally({stops:[]}).ok,false);
});
test('추천 코스를 그대로 넘기면 장소 값과 시각이 같다',()=>{
 for(const b of B.TIERS){const p=go(b),t=B.tally({stops:B.fromPlan(p),day:6,budget:b});assert.deepEqual(t.stops.map(s=>s.at),p.stops.map(s=>s.at));p.stops.forEach((s,i)=>s.cost.by==='left'||s.cost.by==='ask'?assert.ok(['ask','avg'].includes(t.stops[i].cost.by)):assert.equal(t.stops[i].cost.hi,s.cost.hi))}
});
test('비싼 갈래에는 평균 밥값을 붙이지 않는다',()=>{
 for(const [cat,by] of [['음식점 > 한식 > 한정식','ask'],['음식점 > 한식 > 육류,고기 > 한우','ask'],['음식점 > 일식 > 오마카세','ask'],['음식점 > 한식 > 해물,생선 > 회','avg'],['음식점 > 한식 > 육류,고기','avg'],['음식점 > 한식 > 국수 > 칼국수','avg']])assert.equal(B.tally({stops:[S('food','a',0,{},{cat})],day:6}).stops[0].cost.by,by,cat);
});
test('추천 코스에 각자 집에서 오가는 값까지 넣어 짠다. 멀어진 곳은 타고 갈 때만 넣는다',()=>{
 for(const way of ['auto','car','walk','transit']){const c=B.course({budget:100000,day:6,spots:town(),homes:H,way});assert.ok(c.plan.ok&&c.t.ok);sums(c.t);assert.equal(c.t.homes.length,2);assert.equal(c.t.over,c.t.sum.hi>100000)}
 const t=town();t.date=[P('z',18,{fee:0})];assert.ok(!go(100000,{spots:t}).stops.some(s=>s.x.id==='z'));assert.ok(go(100000,{spots:t,way:'car'}).stops.some(s=>s.x.id==='z'));
});
test('값을 모르는 곳이 있으면 합계를 코스 전체 값처럼 적지 않는다',()=>{
 const F=[P('x',0,{cat:'한식 > 한정식'}),P('y',2,{cat:'일식 > 오마카세'})];
 const a=go(100000,{start:'18:30',spots:{food:F,cafe:[],date:[P('w',1,{name:'시험공원'})]}});assert.equal(a.ok,true);assert.equal(a.ask,2);assert.match(B.head(a),/^교통비만 .* · 값 모르는 곳 2곳 빼고/);
 const b=go(200000,{start:'18:30',spots:{food:F,cafe:[],date:[P('w',1,{name:'시험공원'})]}});assert.doesNotMatch(B.head(b),/원 안/);assert.ok(b.stops.every(s=>s.cost.by!=='left'));
 assert.match(B.lines(B.tally({stops:[S('food','a',0,{},{cat:'한식 > 한정식'})],homes:H,day:6})).big,/^교통비만/);assert.match(B.head(go(200000)),/20만 원 안/);
});
test('여는 시간을 모르는 곳은 저녁에 넣지 않는다. 공원 같은 바깥은 밤 10시까지만',()=>{
 const at=(name,start,more={})=>go(100000,{start,spots:{food:[P('x',0,{cat:'육류,고기'})],cafe:[],date:[P('w',1,{name,...more})]}});
 assert.ok(!at('시험박물관','18:30').ok);assert.ok(at('시험공원','18:30').ok);assert.ok(!at('시험공원','20:30').ok);assert.ok(at('시험박물관','18:30',{open:{h:[[600,1320]]}}).ok);
});
test('볼일이 있어야 가는 곳은 놀 곳이 아니다',()=>{
 for(const x of [{name:'4233마음센터 연남점'},{name:'샤롯데씨어터'},{name:'시험홀',cat:'문화,예술 > 문화시설 > 공연장,연극극장'}]){const t=town();t.date=[P('z',1,{...x,fee:0,open:{always:true}})];assert.ok(!go(100000,{spots:t}).stops?.some(s=>s.x.id==='z'),x.name)}
});
test('저녁에 갈 바깥이 없으면 늦게까지 여는 카페로 잇고, 앞에서 돈을 더 썼어도 무료인 곳은 갈 수 있다',()=>{
 const p=go(100000,{start:'18:30',spots:{...town(),date:[]}});assert.deepEqual(p.stops.map(s=>s.k),['dinner','late']);assert.ok(p.stops[1].end<=22*60);
 const t=town();t.food=[P('p2',0,{cat:'육류,고기'})];assert.ok(go(100000,{spots:t}).stops.some(s=>s.c==='date'&&s.cost.by==='free'));
});

test('낙산공원은 무료, 남산케이블카는 둘이 왕복 30,000원으로 센다',()=>{
 const B=require('../app/date-budget.js'),A=require('node:assert/strict');A.equal(B.known({name:'낙산공원'},2,3).by,'free');const r=B.rough({name:'남산케이블카',cat:''},'date',2);A.equal(r.lo,30000);A.equal(r.hi,30000);A.equal(B.known({name:'낙산공원 카페',cat:'음식점 > 카페'},2,3),null);
});
