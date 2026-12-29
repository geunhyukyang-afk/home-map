const test=require('node:test'),A=require('node:assert/strict'),C=require('../app/date-course.js'),B=require('../app/date-budget.js'),fs=require('node:fs');
const hm=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
test('해 지는 시각은 한국천문연구원이 낸 2026년 12월 31일 값과 분까지 같다',()=>{
 // 한국천문연구원 2026-12-28 발표(경향신문 https://www.khan.co.kr/article/202612280945001, https://www.kasi.re.kr/publication/post/newsMaterial/32527)
 for(const [n,la,ln,v] of [['서울',37.5665,126.978,'17:23'],['부산',35.1796,129.0756,'17:21'],['대구',35.8714,128.6014,'17:21'],['대전',36.3504,127.3845,'17:25'],['광주',35.1595,126.8526,'17:30'],['가거도',34.075,125.11,'17:40'],['세방낙조',34.49,126.09,'17:35']])A.equal(hm(C.sunset(la,ln,'2026-12-31')),v,n);
 A.equal(C.sunset(37,127,'x'),null);const j=C.sunset(37.5665,126.978,'2027-06-21');A.ok(j>19*60+50&&j<20*60+2);
});
const O=[37.5,127.0],P=(id,n,m,more={})=>({id,name:n,lat:O[0]+n0(id)*.0006,lng:O[1]+m/88000,group:'date',...more}),n0=s=>[...s].reduce((a,c)=>a+c.charCodeAt(0),0)%5;
const water=P('w1','달빛 수변공원',500,{cat:'공원 > 수변공원',park:1,area:200000}),spots={food:Array.from({length:8},(_,i)=>P('f'+i,'밥집'+i,100+i*90,{group:'food',cat:'음식점 > '+(i%2?'양식':'한식 > 육류,고기')})),cafe:Array.from({length:4},(_,i)=>P('c'+i,'찻집'+i,200+i*120,{group:'cafe',cat:'카페'})),date:[P('s1','별빛미술관',300),P('s2','돌담길',650),P('s3','바람소품샵',800),P('s4','동네책방',420)]};
const go=(sun,start='12:00')=>C.build({hub:water,budget:100000,people:2,start,day:6,month:1,spots,sun});
test('맑은 날에는 물가 산책이 해 질 무렵에 오고, 흐린 날에는 원래 차례대로 짠다',()=>{
 for(const [sun,start] of [[17*60+30,'12:00'],[17*60+30,'16:40'],[19*60+50,'12:00'],[19*60+50,'17:30']]){const p=go(sun,start);A.ok(p.ok,start);const d=C.dusk(p.stops,sun);A.equal(d?.x.id,'w1',hm(sun)+' '+start+' '+p.stops.map(s=>s.x.name+hm(s.at)).join());A.ok(p.stops.filter(s=>s.c==='food').length>0)}
 const p=go(0);A.ok(p.ok);A.equal(C.dusk(p.stops,0),null);A.ok(p.stops.find(s=>s.x.id==='w1').at<15*60);
 for(const q of [go(17*60+30),go(19*60+50)])for(let i=1;i<q.stops.length;i++)A.ok(q.stops[i].at>=q.stops[i-1].end,'시각이 겹치지 않는다');
});
test('도시공원은 이름난 곳 뒤에 두고, 이미 있는 공원은 한 번만 넣는다',()=>{
 const g=C.toPark(['중앙공원',37.5,127,'근린공원',400000]);A.equal(g.cat,'공원 > 근린공원');A.equal(C.kindOf(g).k,'green');A.equal(C.kindOf(water).k,'water');A.equal(C.toPark([]),null);
 A.ok(C.worth(g,{})<C.worth({name:'중앙공원',tour:1},{}));A.ok(C.worth(C.toPark(['은행 근린공원',37.5,127,'근린공원',40000]),{})<C.worth({name:'별빛미술관'},{}));
 A.deepEqual(C.fresh([g],[{name:'분당 중앙공원',lat:37.505,lng:127}]),[]);A.equal(C.fresh([g],[{name:'돌담길',lat:37.51,lng:127}]).length,1);A.equal(C.fresh([g],[{name:'중앙공원',lat:37.55,lng:127}]).length,1);
});
test('화면: 흐리거나 비 오는 날에는 해 지는 시각을 적지 않고, 노을을 약속하는 말을 쓰지 않는다',()=>{
 const s=fs.readFileSync(__dirname+'/../app/priv/core.js','utf8'),i=s.indexOf('const dSun=()'),t=s.slice(i,s.indexOf('const dRain=()',i));A.ok(t.includes("v.wet||v.sky==='흐림'"));A.ok(!t.includes('노을'));
});
