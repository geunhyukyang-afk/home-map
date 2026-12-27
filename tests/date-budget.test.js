const test=require('node:test'),assert=require('node:assert/strict'),B=require('../app/date-budget.js');
// 지어낸 동네. 서로 200m쯤 떨어져 있다.
const at=i=>({lat:37.56+i*.0018,lng:126.97});
const P=(id,i,more={})=>({id,name:'곳'+id,...at(i),...more});
const town=()=>({food:[P('f1',0,{cat:'중식'}),P('f2',4,{cat:'분식'}),P('f3',5,{cat:'육류,고기'}),P('f4',1,{cat:'칼국수'}),P('f5',4.5,{cat:'프랑스음식'})],
 cafe:[P('c1',2,{cat:'커피전문점'}),P('c2',2.2,{cat:'커피전문점',name:'컴포즈커피 시험점'})],
 date:[P('d1',1,{fee:0,open:{always:true}}),P('d2',3,{fee:0,show:true,open:{off:[1],h:[[600,1200]],last:1140}}),P('d3',3.4,{fee:3000,show:true,open:{off:[2],h:[[540,1020]],last:960}})]});
const go=(budget,more={})=>B.plan({budget,day:6,spots:town(),...more});
test('예산마다 점심, 놀 곳, 카페, 놀 곳, 저녁이 나오고 높은 값도 예산을 넘지 않는다',()=>{
 for(const b of B.TIERS){const p=go(b);assert.equal(p.ok,true);assert.deepEqual(p.stops.map(s=>s.k),['lunch','play','cafe','play','dinner'],String(b));assert.ok(p.sum.hi<=b,b+' '+p.sum.hi);assert.equal(p.over,false)}
});
test('합계는 칸마다의 값과 교통비를 더한 것과 똑같다',()=>{
 for(const b of [30000,50000,70000,100000,150000,200000,500000]){const p=go(b),L=[...p.stops.map(s=>s.cost),p.move];
  assert.equal(p.sum.lo,L.reduce((a,c)=>a+c.lo,0));assert.equal(p.sum.hi,L.reduce((a,c)=>a+c.hi,0));assert.ok(L.every(c=>c.lo<=c.hi&&c.lo>=0));
  assert.equal(p.over,p.sum.hi>b)}
});
test('예산이 모자라면 숨기지 않는다',()=>{const p=go(30000);assert.equal(p.over,true);assert.match(B.head(p),/넘을 수 있어요/)});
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
 const t=town();t.food=[P('x',0,{cat:'프랑스음식'})];const p=go(50000,{spots:t});assert.equal(p.stops[0].cost.by,'ask');assert.equal(B.say(p.stops[0].cost),'값은 확인 필요');assert.match(B.head(p),/값 모르는 곳 1곳 빼고/)
});
test('확인한 값과 짐작한 값을 가른다',()=>{
 const t=town();t.food[0].menu=[['자장면',5000],['짬뽕',7000]];t.food[0].asOf='2026-10-20';const p=go(50000,{spots:t}),f=p.stops.find(s=>s.x.id==='f1');
 assert.deepEqual([f.cost.by,f.cost.lo,f.cost.hi],['shop',10000,14000]);assert.equal(B.say(f.cost),'10,000~14,000원');
 assert.match(B.say(p.stops.find(s=>s.c==='cafe').cost),/^예상 /);assert.equal(B.say(p.stops.find(s=>s.x.id==='d1').cost),'무료');
});
test('20만 원은 저녁 값을 지어내지 않고 남은 돈을 알려 준다',()=>{
 const p=go(200000),d=p.stops.at(-1);assert.equal(d.cost.by,'left');assert.ok(p.sum.hi+d.cost.upTo<=200000);assert.ok(d.cost.upTo>=80000);assert.match(B.say(d.cost),/까지$/)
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
test('돈은 읽기 쉽게 적는다',()=>{assert.equal(B.span(78000,99800),'7만 8천~10만 원');assert.equal(B.span(6000,7800),'6,000~8,000원');assert.equal(B.span(0,0),'0원');assert.equal(B.span(3000,3000),'3,000원')});
test('값의 폭은 근거로 삼은 평균을 감싼다',()=>{for(const m of Object.values(B.MEAL)){const v=m.of.map(k=>B.AVG.menu[k]);assert.ok(m.lo<=Math.min(...v)&&m.hi>=Math.max(...v),m.say)}});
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
