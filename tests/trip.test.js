require('./_page');
const test=require('node:test'),assert=require('node:assert');
const T=require('../app/trip.js'),at=s=>Date.parse(s+':00+09:00');
test('다가오는 평일 아침 8시에 출발한다고 묻는다',()=>{
 assert.equal(T.depart('08:00',at('2026-12-24T06:00')),'202612240800');
 assert.equal(T.depart('08:00',at('2026-12-24T09:00')),'202612250800');
 assert.equal(T.depart('08:00',at('2026-12-25T09:00')),'202612280800');
 assert.equal(T.depart('13:30',at('2026-12-27T23:59')),'202612281330');
});
test('답에서 분, 거리, 길만 추린다',()=>{
 const r=T.read({routes:[{result_code:0,summary:{duration:1566,distance:10457,fare:{toll:2000}},sections:[{roads:[{vertexes:[127.1,37.1,127.2,37.2]},{vertexes:[127.2,37.2,127.3,37.3]}]}]}]});
 assert.deepEqual([r.min,r.m,r.toll,r.path.length,r.path[0]],[27,10457,2000,4,[37.1,127.1]]);
 assert.equal(T.read({routes:[{result_code:1}]}),null);assert.equal(T.read(null),null);
});
test('열쇠가 없거나 위치가 틀리면 묻지 않는다',async()=>{
 assert.equal(await T.car([37.5,127],[37.4,127.1]),null);globalThis.KAKAO_NAVI_KEY='x';
 let n=0,urls=[];globalThis.fetch=async u=>{n++;urls.push(String(u));const p=/priority=([A-Z_]+)/.exec(String(u))[1];
  return {ok:true,json:async()=>({routes:[{result_code:0,summary:{duration:60,distance:5,priority:p},sections:[]}]})}};
 assert.equal(await T.car([0,0],[37.4,127.1]),null);assert.equal(n,0);
 const [a,b]=await Promise.all([T.car([37.5,127],[37.4,127.1]),T.car([37.5,127],[37.4,127.1])]);
 assert.equal(a.min,1);assert.equal(a,b);assert.equal(n,1);assert.equal(T.peek([37.5,127],[37.4,127.1]),a);
 assert.deepEqual(urls.map(u=>/priority=([A-Z_]+)/.exec(u)[1]),['RECOMMEND']);
});
test('고른 집만 후보를 더 물어 세 개를 준다. 대표는 실시간 추천 그대로다',async()=>{
 globalThis.KAKAO_NAVI_KEY='x';
 const R=(min,d,toll,prio)=>({routes:[{result_code:0,summary:{duration:min*60,distance:d,fare:{toll},priority:prio},sections:[{roads:[{vertexes:[127,37,127.1,37.1]}]}]}]});
 globalThis.fetch=async u=>{const p=/priority=([A-Z_]+)/.exec(String(u))[1];
  n++;return {ok:true,json:async()=>p==='MAIN_ROAD'?R(102,39000,3500,'MAIN_ROAD'):p==='DISTANCE'?R(81,38000,0,'DISTANCE'):R(72,40000,640,'RECOMMEND')}};
 let n=0;const one=await T.car([37.36,127.1],[37.52,127.2]);assert.equal(n,1);assert.equal(one.routes.length,1);
 const v=await T.more([37.36,127.1],[37.52,127.2]);assert.equal(v,one);assert.equal(n,3);
 await T.more([37.36,127.1],[37.52,127.2]);assert.equal(n,3);
 assert.deepEqual(v.routes.map(x=>[x.name,x.min,x.m,x.toll]),[['실시간 추천',72,40000,640],['거리 우선',81,38000,0],['큰길 우선',102,39000,3500]]);
 assert.equal(v.min,72);assert.equal(v.toll,640);assert.deepEqual(v.path,[[37,127],[37.1,127.1]]);
});
test('큰길 우선이 이 열쇠로 오지 않으면 그 후보만 빼고 다시 묻지 않는다',async()=>{
 globalThis.KAKAO_NAVI_KEY='x';let urls=[];
 const R=(min,d,toll)=>({routes:[{result_code:0,summary:{duration:min*60,distance:d,fare:{toll}},sections:[]}]});
 globalThis.fetch=async u=>{urls.push(String(u));const p=/priority=([A-Z_]+)/.exec(String(u))[1];
  if(p==='MAIN_ROAD')return {ok:false,json:async()=>({})};
  return {ok:true,json:async()=>p==='DISTANCE'?R(81,38000,0):R(72,40000,640)}};
 const v=await T.more([37.30,127.02],[37.55,127.22]);
 assert.deepEqual(v.routes.map(x=>x.name),['실시간 추천','거리 우선']);
 assert.equal(urls.filter(u=>/MAIN_ROAD/.test(u)).length,1);
 await T.more([37.30,127.03],[37.55,127.22]);
 assert.equal(urls.filter(u=>/MAIN_ROAD/.test(u)).length,1);
});
test('대중교통 답은 빠른 순으로 읽고 걷는 시간과 요금을 따로 센다',()=>{
 const step=(type,time,more={})=>({properties:{type,time,distance:100,guidance:type,...more},path:{points:[[127.1,37.1],[127.2,37.2]]}});
 const slow={properties:{type:'BUS',totalDistance:9000,totalTime:3601,transfers:0,fare:{value:1500}},steps:[step('BUS',3601)]};
 const fast={properties:{type:'BUS_AND_SUBWAY',totalDistance:8000,totalTime:2400,transfers:1,fare:{min:1500,max:1900}},steps:[step('WALKING',301),step('BUS',900,{vehicles:[{name:'76',type:'마을'}],stops:[{name:'가'},{name:'나'}]}),step('SUBWAY',900),step('WALKING',60)]};
 const v=Trip.readTransit({status:'OK',routes:[slow,fast]});
 assert.equal(v.min,40);assert.equal(v.change,1);assert.equal(v.walk,7);assert.equal(v.rest,4);assert.equal(v.fare,1500);assert.equal(v.fareMax,1900);
 assert.deepEqual(v.steps[1].cars,[{n:'76',t:'마을'}]);assert.deepEqual(v.steps[1].stops,['가','나']);assert.deepEqual(v.path[0],[37.1,127.1]);
 assert.equal(v.routes[1].min,61);assert.equal(v.routes[1].fareMax,null);
 assert.equal(Trip.readTransit({status:'NO_RESULTS'}),null);assert.equal(Trip.readTransit({status:'OK',routes:[]}),null)
});
test('도보 답은 분과 길로 읽고, 너무 멀면 값을 만들지 않는다',()=>{
 const v=Trip.readWalk({status:'OK',route:{properties:{totalDistance:4025,totalTime:3914},legs:[{steps:[{path:{points:[[127.1,37.1]]}}]}]}});
 assert.deepEqual(v,{min:66,m:4025,path:[[37.1,127.1]]});assert.equal(Trip.readWalk({status:'TOO_FAR_AWAY'}),null);assert.equal(Trip.readWalk({status:'SAME_POINT'}).min,1)
});
test('중계 서버가 없으면 도보와 대중교통은 묻지 않는다',async()=>{
 assert.equal(Trip.wide,false);assert.equal(await Trip.get('transit',[37.5,127],[37.4,127.1]),null)
});
test('집과 집 사이는 지금 출발로 묻고, 같은 짝은 다시 묻지 않으며, 물은 횟수를 센다',async()=>{
 const url=[];globalThis.fetch=async u=>{url.push(u);return {ok:true,json:async()=>({routes:[{result_code:0,summary:{duration:600,distance:4200},sections:[]}]})}};
 const before=T.used.road||0,p=[37.51,127.01],q=[37.52,127.02];
 assert.equal((await T.get('road',p,q)).m,4200);await T.get('road',p,q);
 assert.equal(url.length,1);assert.match(url[0],/v1\/directions\?/);assert.equal(T.used.road,before+1);assert.equal(T.look('road',p,q).min,10);
});
test('직선거리는 실제 경로가 아니라고 밝히는 말과 함께만 적는다',()=>{
 const fs=require('node:fs'),dir=__dirname+'/../app/';
 for(const f of ['index.html','home-facts.js'])for(const [i,l] of fs.readFileSync(dir+f,'utf8').split('\n').entries()){
  const code=l.replace(/(^|[^:'"])\/\/.*$/,'$1');if(/직선/.test(code))assert.ok(/직선 약|직선거리/.test(code),f+':'+(i+1));
 }
});
test('무료 횟수를 다 썼는지 알 수 있다',()=>{assert.equal(T.full('walk'),false)});
