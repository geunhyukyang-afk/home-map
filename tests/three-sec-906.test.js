require('./_page');
// 처음 온 사람의 부동산 첫 목록은 가운데 값에 가까운 집부터, 안쪽 화면은 이름부터 보인다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs');
const S=fs.readFileSync(__dirname+'/../app/priv/core.js','utf8');
const line=k=>S.split('\n').find(l=>l.startsWith(k));
const row=(id,p,d)=>[id,id,'서울','11',59,p,'2026.12.29',3,d];
test('아주 비싼 집은 첫 네 건에 오지 않고, 신고된 차례는 지킨다',()=>{
 const f=new Function(line('const midFirst=')+'return midFirst')();
 A.deepEqual(f([row('a',307000),row('b',95000),row('c',1950000),row('d',88000),row('e',101000),row('f',30000),row('g',90000)]).map(r=>r[0]),['b','d','e','g']);
 A.deepEqual(f([row('a',1),row('b',2)]).map(r=>r[0]),['a','b']);A.deepEqual(f([]),[]);
});
test('직거래는 다른 거래가 넉넉하면 뺀다',()=>{
 const f=new Function(line('const midFirst=')+'return midFirst')();
 A.ok(!f([row('a',10,1),row('b',10),row('c',11),row('d',12),row('e',13)]).some(r=>r[8]));
});
test('안쪽 화면의 뒤로 줄에는 그 화면의 이름이 있다',()=>{
 const f=(v,rk)=>new Function('RK',line('const backName=')+'return backName')(rk)(v);
 A.equal(f('route'),'찜한 집 방문 순서');A.equal(f('guide'),'계약 체크리스트');A.equal(f('rank','vs'),'찜한 집 비교');A.equal(f('rank','deal'),'실거래 보기');A.equal(f('rank','report'),'실거래 보기');A.equal(f('rank','mood'),'');
});
test('메뉴의 지도와 캘린더는 있는 단추로 이어진다',()=>{
 const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
 A.ok(!S.includes("$('tb-map')?.click()"));A.ok(html.includes('id="tb-cal"')&&html.includes('id="tb-apt"'));
});
