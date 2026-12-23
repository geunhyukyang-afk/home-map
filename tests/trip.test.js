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
 let n=0;globalThis.fetch=async()=>{n++;return {ok:true,json:async()=>({routes:[{result_code:0,summary:{duration:60,distance:5},sections:[]}]})}};
 assert.equal(await T.car([0,0],[37.4,127.1]),null);assert.equal(n,0);
 const [a,b]=await Promise.all([T.car([37.5,127],[37.4,127.1]),T.car([37.5,127],[37.4,127.1])]);
 assert.equal(a.min,1);assert.equal(a,b);assert.equal(n,1);assert.equal(T.peek([37.5,127],[37.4,127.1]),a);
});
