// 데이트 첫 화면의 예산: 고른 예산만 이 기기에 두고, 값의 출처와 기준을 접지 않고 보인다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=require('./_full.js')(),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const B=require('../app/date-budget.js'),src=cut('const DBU=',"document.addEventListener('click',e=>{const b=e.target.closest?.('[data-dbud]')");
const world=o=>new Function("B","o","RH","const pairOn=()=>!o.solo,plNope=()=>false,me='',plLoves=()=>[],plLoveReady=()=>true,PLSEEN=new Map(),plLoved=()=>false,peerOf=()=>null,plLovedAt=()=>false,planToday=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10),window={DateBudget:B},DateBudget=B,store={get:(k,d)=>k==='hc-dbud'?o.won:k==='hc-dppl'?o.n||0:k==='hc-dhome'?(o.homes?.length?1:0):k==='hc-dmeet'?o.meet||null:k==='hc-dcar'?o.car||'me':d},esc=x=>String(x),DKID=/어린이/,plOfTour=p=>({id:p.id,name:p.name,tour:p,lat:p.lat,lng:p.lng}),dcMine=()=>o.mine||null,dHere=()=>({src:'area',ll:[37.5,127]}),dSpot=()=>({sd:o.sd||'서울',sg:'1'}),dClipKey=()=>'1',NAT={d:{[o.sd||'서울']:{sg:{1:[o.sg||'중구']}}}},dPaint=()=>{},dWay=()=>o.way||'ride',dWays=()=>o.way==='car'?['walk','car']:['walk','sub','bus'],dCabOnly=()=>false,dSpotAt=()=>o.at||null,dLegOf=()=>o.walk?{v:{min:o.walk}}:null,dcLink=L=>L.map(s=>({s,x:{}})),DPK={key:'k',status:'ok',at:0,pics:{date:[]},all:o.all||{}};"+src.replace('function dHomes()','let dHomes;function dHomes0()')+"dHomes=()=>o.homes||[];DBU.key='k';DBU.data={};window.Trip=o.leg&&{look:o.leg};return {tally:()=>dTally(dbCourse()),dbArea,dbPlan,dbHTML,dbFrom,dbCourse,dbWhen,HOL:DBHOL}")(B,o,require("../app/record-hub.js"));
const at=i=>({lat:37.5+i*.0018,lng:127}),all={food:[{id:'101',name:'국숫집',cat:'국수',...at(0)},{id:'102',name:'고깃집',cat:'육류,고기',...at(4)}],cafe:[{id:'103',name:'찻집',cat:'카페',...at(2)}],date:[{id:'104',name:'큰 숲',...at(1)},{id:'105',name:'작은 거리',...at(3)}]};
test('시군구 이름을 값 자료의 이름으로 바꾼다',()=>{
  const I=JSON.parse(fs.readFileSync(path.join(__dirname,'../app/facts/cost/good/index.json'),'utf8')).areas;
  for(const [sd,sg] of [['서울','중구'],['경기','수원시 팔달구'],['전북','전주시 완산구'],['세종','세종시'],['부산','수영구'],['제주','제주시']])A.ok(Number.isInteger(I[world({sd,sg}).dbArea()]),sd+' '+sg);
});
test('예산을 고르면 금액, 두 사람 기준, 출처가 함께 나온다. 안 고르면 금액이 없다',()=>{
  const w=world({won:100000,all}),h=w.dbHTML();A.match(h,/예상 |아는 값만 /);A.match(h,/두 사람 기준/);A.match(w.dbFrom(),/2026년 11월/);A.equal(w.dbCourse().length,w.dbPlan().stops.length);
  const n=world({won:0,all});A.ok(!/예상/.test(n.dbHTML()));A.equal(n.dbFrom(),'');A.equal(n.dbCourse(),null);A.equal(world({won:100000,all,mine:[1]}).dbHTML(),'');
  const x=world({won:50000,all:{}});A.match(x.dbHTML(),/못 찾았어요/);
});
test('공휴일에는 쉬는 요일만으로 문을 연다고 하지 않는다',()=>{const H=world({}).HOL;for(const d of ['2027-01-01','2027-02-07','2027-12-25'])A.ok(H.test(d));A.ok(!H.test('2027-01-02'))});
test('차로 가면 기름값과 주차비가 빠졌다고 적고 교통비를 더하지 않는다',()=>{
  const h=world({won:100000,all,way:'car'}).dbHTML();A.match(h,/기름값과 주차비 빼고/);A.ok(!/지하철비/.test(h));const n=s=>(s.match(/값 모르는 곳 \d+/)||[''])[0];A.equal(n(h),n(world({won:100000,all}).dbHTML()));
});
const tally=(o,H,leg)=>world({all,...o,homes:H,leg}).tally();
test('실제 걷는 시간이 길면 도착 시각이 그만큼 늦어진다',()=>{
  const a=tally({won:100000},[]).stops,b=tally({won:100000},[],w=>w==='walk'?{min:25,m:1500}:null).stops;
  for(let i=1;i<b.length;i++){A.ok(b[i].at>=a[i].at);A.ok(b[i].at-b[i-1].at>=b[i-1].stay+25,'머무는 시간은 줄지 않는다')}
});
const HOME=[{who:'나',n:'가구',ll:[37.55,127.05]},{who:'상대',n:'나구',ll:[37.45,126.95]}];
test('각자 동네에서 나서는 시각은 첫 장소에 닿는 시각에서 가는 시간을 뺀 것이다',()=>{
  const t=tally({won:100000},HOME);A.equal(t.homes.length,2);
  t.homes.forEach(h=>{A.ok(h.leave+h.go.min<=t.stops[0].at&&h.leave+h.go.min>t.stops[0].at-5);A.ok(h.home>=t.stops.at(-1).end+h.back.min);A.ok(h.cost.hi>0)});
  A.ok(!t.miss.some(v=>v.what==='home'));A.ok(tally({won:100000},HOME.slice(0,1)).miss.some(v=>v.what==='home'),'한 사람 동네를 모르면 빠졌다고 적는다');
});
test('차로 데리러 가면 태우는 사람이 먼저 나서고 기름값이 들어간다',()=>{
  const t=tally({won:100000,way:'car'},HOME);A.ok(t.homes[0].leave<t.homes[1].leave&&t.homes[1].go.picked);A.ok(t.move.items.some(v=>v.k==='gas'));
  const u=tally({won:100000,way:'car',car:'apart'},HOME);A.ok(!u.homes[1].go.picked&&u.homes[1].cost.hi>0);
});
test('약속 시각을 정하면 그 시각에 닿도록 거꾸로 세고, 아침이면 카페부터 시작한다',()=>{
  const iso=new Date(Date.now()+9*36e5+864e5).toISOString().slice(0,10),o={won:100000,meet:{t:'15:00',iso}},w=world({all,...o,homes:HOME}),t=w.tally();
  A.equal(w.dbWhen().start,'15:00');A.equal(w.dbWhen().next,true);A.equal(t.stops[0].at,900);t.homes.forEach(h=>A.ok(h.leave+h.go.min<=900));
  A.notEqual(world({all,won:100000,meet:{t:'15:00',iso:'2020-01-01'}}).dbWhen().meet,true,'지난 약속은 저절로 풀린다');A.equal(B.slots(540)[0],'cafe');
});
test('공유하는 코스 글에는 출발 동네가 없다',()=>{for(const f of ['function dSendCourse(){','function dcSave('])if(html.includes(f)){const g=html.slice(html.indexOf(f),html.indexOf('\n}',html.indexOf(f)));A.ok(!/dHomes|DFROM|hc-dfrom|dhMine/.test(g),f)}});
