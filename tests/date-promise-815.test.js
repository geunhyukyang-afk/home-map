// 약속: 어떤 날과 시각이든 고르고, 만날 곳에서 시작하고, 가는 방법을 섞어 고른다. 달력에 적은 약속을 이어 쓴다.
const {test}=require('node:test'),A=require('node:assert/strict');
const P=require('../app/date-promise.js'),B=require('../app/date-budget.js'),C=require('../app/date-course.js'),html=require('./_full.js')();
test('날짜는 한 달 달력에서 고르고 지난날은 고를 수 없다',()=>{
 const M=P.month('2027-01','2026-12-29');A.deepEqual([M.title,M.off,M.days.length,M.back],['2027년 1월',5,31,true]);A.equal(P.month('2028-02','2026-12-29').days.length,29);
 const D=P.month('2026-12','2026-12-29');A.equal(D.back,false);A.deepEqual(D.days.filter(x=>!x.past).map(x=>x.n),[29,30,31]);A.equal(D.days[28].today,true);A.equal(P.step('2026-12',1),'2027-01');A.equal(P.step('2027-01',-1),'2026-12');
 A.equal(P.word('2026-12-29','2026-12-29'),'오늘');A.equal(P.word('2026-12-30','2026-12-29'),'내일');A.equal(P.word('2027-01-03','2026-12-29'),'1월 3일 (일)');A.equal(P.word('2027-05-05','2026-12-29'),'2027년 5월 5일 (수)');A.ok(!P.isDay('2027-02-30'));
});
test('가는 방법은 섞어 고르고 하나는 늘 남는다',()=>{
 A.deepEqual(P.ways(null),['walk','sub','bus']);A.deepEqual(P.ways('car'),['walk','car'],'예전에 고른 차를 이어 쓴다');A.deepEqual(P.toggle(['walk'],'walk'),['walk']);A.deepEqual(P.toggle(['walk','bus'],'taxi'),['walk','bus','taxi']);
 A.equal(P.pick(['walk','sub','bus'],1400),'walk');A.equal(P.pick(['walk','sub','bus'],1600),'transit');A.equal(P.pick(['walk'],5000),'walk');A.equal(P.pick(['sub'],900),'transit','걷기를 빼면 조금만 걷는다');
 A.equal(P.pick(['walk','taxi'],3000),'taxi');A.equal(P.pick(['walk','sub','taxi'],3000),'transit');A.equal(P.pick(['walk','sub','taxi'],3000,true),'taxi','막차가 끊길 때만 택시');A.equal(P.pick(['walk','sub','car'],3000),'car');A.ok(P.late(1420)&&P.late(1500)&&!P.late(1300));
});
test('지하철만 고르면 버스를 타지 않는 길을 쓰고, 없으면 섞였다고 알린다',()=>{
 const b={min:20,steps:[{type:'BUS'}]},s={min:26,steps:[{type:'WALKING'},{type:'SUBWAY'}]},r={...b,routes:[b,s]};
 A.equal(P.route(r,['walk','sub']).min,26);A.equal(P.route(r,['walk','bus']).min,20);A.equal(P.route(r,['walk','sub','bus']),r);A.equal(P.route({...b,routes:[b]},['sub']).mix,true);A.equal(P.route(null,['sub']),null);
});
test('달력에서는 데이트라고 적은 약속만, 가장 가까운 것부터 고른다',()=>{
 const R=(title,day,time,type='기타')=>({item:{title,day,time,type,place:''}}),L=[R('치과','2026-12-29','09:00'),R('석촌호수 데이트','2027-01-02','14:00'),R('북촌 데이트','2026-12-29','19:00'),R('집 보러 데이트','2026-12-29','10:00','임장')];
 A.equal(P.next(L,'2026-12-29',600).item.title,'북촌 데이트');A.equal(P.next(L,'2026-12-29',1400).item.title,'석촌호수 데이트','끝난 약속은 넘긴다');A.equal(P.next(L.slice(0,1),'2026-12-29',0),null);
});
test('만날 곳은 이름과 주소로 적고, 다시 찾을 때 주소가 같은 곳을 고른다',()=>{
 const t=P.place({n:'스타벅스 잠실점',addr:'서울 송파구 올림픽로 269'});A.equal(t,'스타벅스 잠실점 · 서울 송파구 올림픽로 269');const p=P.parse(t);A.equal(P.match([{name:'스타벅스 잠실점',addr:'다른 곳'},{name:'x',addr:p.addr}],p).name,'x');A.ok(P.place({n:'가'.repeat(40),addr:'나'.repeat(80)}).length<=90);
 A.equal(P.won('7.5'),75000);A.equal(P.won('123'),1230000);A.equal(P.won(''),0);A.equal(P.won('0'),0);
});
const at=(e,n)=>({lat:37.5+n/111195,lng:127+e/88000});
test('만날 곳을 정하면 그 자리에서 첫 장소까지 가는 시간부터 센다',()=>{
 const S=(id,name,cat,e,n)=>({id,name,cat,...at(e,n)}),hub=S('t1','은빛호수','',0,0),sp={food:[S('1','국수집','한식 > 국수',80,-100),S('2','고깃집','한식 > 육류,고기',150,100)],cafe:[S('3','찻집','카페 > 전통찻집',-90,-90)],date:[hub]},o={budget:1e5,people:2,start:'14:20',day:3,month:5,hub,spots:sp};
 const a=C.build(o),b=C.build({...o,meet:at(-700,0)});A.equal(a.stops[0].at,860);A.ok(b.stops[0].at>860&&b.stops[0].hop.m>700,'만날 곳에서 걷는 시간');
});
test('사람들이 추천한 집이라고 표시하면 먼저 고른다',()=>{
 const S=(id,name,cat,e,n,x)=>({id,name,cat,...at(e,n),...x}),hub=S('t1','은빛호수','',0,0),f=p=>C.build({budget:2e5,people:2,start:'12:00',day:3,month:5,hub,spots:{food:[S('1','가집','양식',80,-100),S('2','나집','양식',85,-100,p)],cafe:[],date:[hub]}}).stops[0].x.id;A.equal(f({pick:1}),'2');A.equal(f({}),'1');
});
test('택시는 받은 길의 예상 요금만 쓰고, 없으면 빠졌다고 적는다',()=>{
 const o={people:2,start:'12:00',stops:[{c:'date',x:{id:'a',name:'가',...at(0,0)},stay:60,tm:'12:00'},{c:'date',x:{id:'b',name:'나',...at(4000,0)},stay:60}],pick:(m,t)=>P.pick(['walk','taxi'],m,P.late(t))};
 const t=B.tally({...o,leg:(a,b,w)=>w==='taxi'?{min:11,m:4300,taxi:7400}:null}),x=t.move.items.find(v=>v.k==='taxi');A.equal(t.stops[1].hop.way,'taxi');A.equal(x.cost.hi,7400);A.equal(x.cost.by,'guess');
 const u=B.tally(o);A.ok(!u.move.items.some(v=>v.k==='taxi')&&u.miss.some(v=>v.say==='택시비'));A.equal(u.asks[0].way,'car');
 A.equal(B.tally({...o,people:6,leg:(a,b,w)=>w==='taxi'?{min:11,m:4300,taxi:7000}:null}).move.items.find(v=>v.k==='taxi').cost.hi,14000,'다섯 명부터는 두 대');
});
test('날짜와 시각은 아무 때나 고르고, 상대에게 보이는 저장은 눌렀을 때만 한다',()=>{
 A.ok(html.includes('data-pmcal aria-expanded=')&&!html.includes('data-pmdate')&&html.includes('<input type="time" data-dmeet value='));A.equal(html.split('pmSave(').length,3,'저장은 단추 하나에서만');A.ok(/data-dview="near"[\s\S]{0,200}data-dview="date"/.test(html));A.match(html.slice(html.indexOf('function rhNearSheet(){'),html.indexOf('function rhNearPaintList(')),/dVwHTML\('near'\)/,'큰 지도에서도 오늘 데이트로 건너간다');
 const f=html.slice(html.indexOf('async function pmSave('),html.indexOf('const pmWays='));A.ok(!/dHomes|hc-dfrom|dbWon/.test(f),'출발 동네와 쓸 돈은 달력에 적지 않는다');A.match(f,/hcCalendarMatches/);
});
test('이름에 숲이 든 만화카페는 산책이 아니라 노는 곳이다',()=>{const K=require('../app/date-course.js').kindOf;A.equal(K({name:'놀숲 프리미엄홍대점',cat:'문화,예술 > 놀숲'}).tag,'함께 놀기');A.equal(K({name:'초록숲',cat:'여가시설 > 만화방 > 만화카페'}).tag,'함께 놀기');A.equal(K({name:'서울숲',cat:'여행 > 공원'}).tag,'초록 산책');A.equal(K({name:'서울식물원',cat:'여행 > 식물원'}).k,'green')});
test('배달이나 포장만 하는 집은 코스에 넣지 않고, 모르는 집은 뒤로 미룬다',()=>{
 for(const [name,cat] of [['한솥도시락 다산점','음식점 > 도시락 > 한솥도시락'],['국물떡볶이 배달전문점','음식점 > 분식'],['맛있는피자 포장전문','음식점 > 양식 > 피자'],['반찬가게','음식점 > 한식 > 반찬']])A.ok(C.away({name,cat}),name);
 for(const [name,cat] of [['화로정육식당','음식점 > 한식 > 육류,고기'],['포장마차거리','음식점 > 술집 > 실내포장마차'],['교촌치킨 다산점','음식점 > 치킨 > 교촌치킨'],['굿피자','음식점 > 양식 > 피자']])A.ok(!C.away({name,cat}),name);
 A.equal(C.seat({n:12,sit:0,go:4,only:0}),-1);A.equal(C.seat({n:5,sit:0,go:1,only:1}),-1);A.equal(C.seat({n:45,sit:20,go:6,only:1}),1);A.equal(C.seat({n:2,sit:1,go:0,only:0}),0);A.equal(C.seat(null),undefined);A.equal(C.seat({n:20}),1);A.equal(C.seat({n:20,sit:5,last:'2024-11'},'2026-12-29'),0);
 A.equal(C.seat({n:12,sit:0,go:2,only:0},'','미유케이크'),0,'케이크 가게는 앉은 글이 있어야 한다');A.equal(C.seat({n:12,sit:4,go:1,only:0},'','달빛케이크'),1);A.equal(C.seat({n:41,sit:2,go:3,only:0},'','요거트가게'),0);A.equal(C.seat({n:41,sit:0,go:0,only:0}),0,'글이 많아도 앉은 이야기가 없으면 모르는 집');
 const at={lat:37.6,lng:127.1};A.deepEqual([...C.twins([{id:'a',name:'한끼찜닭',phone:'031-111-2222',...at},{id:'b',name:'오늘족발',phone:'031-111-2222',...at},{id:'c',name:'동네국수',phone:'031-333-4444',...at}])].sort(),['a','b']);
});
