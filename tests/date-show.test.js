const test=require('node:test'),A=require('node:assert/strict'),C=require('../app/date-course.js'),B=require('../app/date-budget.js'),fs=require('node:fs');
const P=(id,name,m,more={})=>({id,name,lat:37.5+(m%7)*.0004,lng:127+m/88000,group:'date',...more});
const spots={food:Array.from({length:8},(_,i)=>P('f'+i,'밥집'+i,100+i*90,{group:'food',cat:'음식점 > '+(i%2?'양식':'한식 > 육류,고기')})),cafe:Array.from({length:4},(_,i)=>P('c'+i,'찻집'+i,200+i*120,{group:'cafe',cat:'카페'})),date:[P('s1','별빛미술관',300),P('s2','돌담길',650),P('s3','바람소품샵',800),P('s4','동네책방',420),P('s5','달빛호수',500)]};
// 공휴일 칸(7)은 비워 둔다. 토요일(6)은 두 번 한다.
const row=(id,t,more={})=>{const r=['PF'+id,'달빛 다리','연극','별빛극장','2027-01-01','2027-01-31',[[],[],[],[],[],[1200],t,[]],100,30000,40000,0,37.501,127.004];for(const k in more)r[k]=more[k];return {r,lat:r[11],lng:r[12],dist:400}};
const O={iso:'2027-01-09',day:6,start:'12:00',budget:200000,people:2,month:1};
test('그날 실제로 하고 예산에 맞는 공연만 고른다',()=>{
 A.deepEqual(C.stage([row(1,[840,1140])],O)[0].stage,{t:[840,1140],len:100,hall:'별빛극장'});
 A.equal(C.stage([row(1,[1140])],{...O,iso:'2027-02-01'}).length,0,'끝난 공연');A.equal(C.stage([row(1,[1140])],{...O,day:0}).length,0,'쉬는 요일');A.equal(C.stage([row(1,[1140])],{...O,holiday:true}).length,0,'공휴일 시각을 모름');
 A.equal(C.stage([row(1,[1140])],{...O,budget:90000}).length,0,'예산');A.equal(C.stage([row(1,[1140],{8:null,9:null})],O).length,0,'값을 모름');A.equal(C.stage([row(1,[720,1350])],O).length,0,'밥 먹을 틈이 없거나 너무 늦음');
 A.deepEqual(C.stage([row(1,[1140]),row(2,[1140],{10:3})],O).map(p=>p.id),['sPF2','sPF1']);
 const H=[1,2,3,4].map(i=>P('h'+i,'곳'+i,i)),S=C.stage([row(1,[1140]),row(2,[1140]),row(3,[1140],{2:'뮤지컬'})],O);A.deepEqual(C.mix(H,S).map(p=>p.id),['h1','sPF1','h2','h3','sPF3','h4']);A.deepEqual(C.mix(H,[]),H);
});
test('공연은 적힌 시각에 시작하고, 밥과 이동이 그 앞뒤로 이어진다',()=>{
 for(const [start,T] of [['12:00',840],['12:00',960],['12:00',1140],['12:00',1170],['12:00',1200],['14:30',1140],['17:00',1170],['18:00',1200]]){
  const hub=C.stage([row(1,[T])],{...O,start})[0];if(!hub)continue;const p=C.build({...O,start,hub,spots}),say=start+' '+B.clock(T)+' '+(p.ok?p.stops.map(s=>s.x.name+' '+B.clock(s.at)+'~'+B.clock(s.end)).join(', '):p.why);
  A.ok(p.ok,say);const i=p.stops.findIndex(s=>s.x.stage);A.ok(i>0,say);const q=p.stops[i],b=p.stops[i-1];A.equal(q.at,T,say);A.equal(q.end,T+100);A.ok(b.end+q.hop.min<=T-10,say);A.ok(p.stops.slice(0,i).some(s=>s.c==='food'),say);A.ok((q.gap||0)<=60,say);if(T>=1140)A.ok(b.c==='food'||p.stops[i-2]?.c==='food',say);
  for(let j=1;j<p.stops.length;j++)A.ok(p.stops[j].at>=p.stops[j-1].end,say);
  const t=B.tally({...O,start,homes:[],stops:B.fromPlan(p)}),z=t.stops[i];A.equal(z.at,T,say);A.ok(!(z.late>0),say);A.deepEqual([z.cost.lo,z.cost.hi,z.cost.by],[60000,80000,'fee']);
 }
 A.equal(C.why(C.build({...O,hub:C.stage([row(1,[1140])],O)[0],spots})),'공연 시작에 맞춘 코스 · 날마다 다를 수 있어 시작 시각과 남은 표는 예매처에서 확인');
});
test('화면: 공연 자료의 출처를 적고 포스터는 쓰지 않는다',()=>{
 const s=fs.readFileSync(__dirname+'/../app/priv/core.js','utf8'),i=JSON.parse(fs.readFileSync(__dirname+'/../app/facts/show/index.json','utf8'));A.ok(s.includes('(재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)'));A.match(i.source,/kopis/);A.ok(!/poster/.test(fs.readFileSync(__dirname+'/../auto/media/shows.py','utf8')));
});
test('공연 자료를 쓰는 조건대로 집계기간, 집계대상, 전체 관객 수와 다를 수 있다는 말을 적는다',()=>{
 const t=C.tally();for(const w of ['집계기간','집계대상 모든 공연 데이터 전송기관','발권된 분량','전체 관객 수와 차이가 있을 수 있음'])A.ok(t.includes(w),w);
 const h=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/priv/core.js'),'utf8');
 A.ok(h.includes("k.x.stage)?DateCourse.tally():''"));A.ok(h.includes('(재)예술경영지원센터 공연예술통합전산망(www.kopis.or.kr)'));
});
// 2026-12-30: 실제 길로 재니 공연 시작보다 14분 늦게 닿는 코스가 그대로 나오던 것.
require('node:test').test('실제 길이 더 걸려 공연에 늦으면 앞의 곳에서 일찍 나서 제시간에 닿는다',()=>{
 const A=require('node:assert/strict'),B=require('../app/date-budget.js'),C=require('../app/date-course.js'),at=(e,n)=>({lat:37.58+n/111195,lng:127+e/88000});
 const mk=cut=>B.tally({people:2,day:6,start:'14:00',leg:(a,b,w)=>({min:25,m:900}),stops:[{c:'cafe',x:{id:'c',name:'찻집',cat:'카페',...at(0,0)},stay:70},{c:'date',x:{id:'d',name:'은빛미술관',...at(300,0)},stay:75},{c:'date',x:{id:'s1',name:'달빛 다리',fee:50000,stage:{t:[1020],len:100,hall:'별빛극장'},...at(500,0)},stay:100,tm:'17:00'}].map((s,i)=>({...s,stay:cut&&cut[i]!=null?cut[i]:s.stay}))});
 const a=mk();A.ok(a.stops[2].late>0);const cut=B.trim(a.stops,C.low);A.ok(cut);const b=mk(cut);A.ok(!b.stops[2].late,'제시간');A.equal(b.stops[2].at,1020);A.ok(b.stops[1].stay>=50&&b.stops[0].stay>=40);A.equal(B.trim(b.stops,C.low),null);
});
require('node:test').test('도시공원 자료에 있는 공원은 입장료를 모르는 곳으로 세지 않는다',()=>{
 const A=require('node:assert/strict'),B=require('../app/date-budget.js'),C=require('../app/date-course.js'),p={id:'t1',name:'달빛공원',lat:37.58,lng:127},[a,b]=C.open1([p,{...p,id:'t2',name:'달빛박물관'}],[C.toPark(['달빛근린공원',37.5801,127.0001,'근린공원',50000]),C.toPark(['달빛공원',37.5801,127.0001,'근린공원',50000])]);
 A.equal(B.known(a,2,3).by,'free');A.equal(B.known(b,2,3),null);A.equal(B.known(p,2,3),null);A.equal(B.known({name:'북촌한옥마을'},2,3).by,'free');
});
