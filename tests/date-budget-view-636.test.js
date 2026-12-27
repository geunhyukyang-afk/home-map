// 데이트 첫 화면의 예산: 고른 예산만 이 기기에 두고, 값의 출처와 기준을 접지 않고 보인다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>0&&j>i,a);return html.slice(i,j)};
const B=require('../app/date-budget.js'),src=cut('const DBU=',"document.addEventListener('click',e=>{const b=e.target.closest?.('[data-dbud]')");
const world=o=>new Function('B','o',"const window={DateBudget:B},DateBudget=B,store={get:()=>o.won},esc=x=>String(x),DKID=/어린이/,plOfTour=p=>({id:p.id,name:p.name,tour:p,lat:p.lat,lng:p.lng}),dcMine=()=>o.mine||null,dHere=()=>({src:'area',ll:[37.5,127]}),dSpot=()=>({sd:o.sd||'서울',sg:'1'}),dClipKey=()=>'1',NAT={d:{[o.sd||'서울']:{sg:{1:[o.sg||'중구']}}}},dPaint=()=>{},dWay=()=>o.way||'ride',dLegOf=()=>o.walk?{v:{min:o.walk}}:null,dcLink=L=>L.map(s=>({s,x:{}})),DPK={key:'k',status:'ok',at:0,pics:{date:[]},all:o.all||{}};"+src+"DBU.key='k';DBU.data={};return {dbArea,dbPlan,dbHTML,dbFrom,dbCourse,dbWhen,HOL:DBHOL}")(B,o);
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
  const h=world({won:100000,all,way:'car'}).dbHTML();A.match(h,/기름값과 주차비는 빠져 있어요/);A.ok(!/지하철비/.test(h));const n=s=>(s.match(/값 모르는 곳 \d+/)||[''])[0];A.equal(n(h),n(world({won:100000,all}).dbHTML()));
});
test('실제 걷는 시간이 길면 도착 시각이 그만큼 늦어진다',()=>{
  const m=L=>L.map(k=>B.hm(k.tm)),a=m(world({won:100000,all}).dbCourse()),w=world({won:100000,all,walk:25}),b=m(w.dbCourse()),S=w.dbPlan().stops;
  for(let i=1;i<b.length;i++){A.ok(b[i]>=a[i]);A.ok(b[i]-b[i-1]>=S[i-1].stay+25,'머무는 시간은 줄지 않는다')}
});
