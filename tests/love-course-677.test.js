// 찜해 둔 곳이 걸어갈 만한 데 있으면 오늘 코스에 먼저 들어간다. 예산을 넘는 곳까지 억지로 넣지는 않는다.
const test=require('node:test'),A=require('node:assert/strict'),B=require('../app/date-budget.js');
const P=(id,cat,d,x={})=>({id,name:id,cat,lat:37.5+d*.0005,lng:127,...x}),o=love=>({budget:100000,day:6,month:5,start:'12:00',spots:{
  food:[P('밥1','음식점 > 한식',0),P('밥2','음식점 > 한식',1),P('밥3','음식점 > 한식',6,love)],cafe:[P('차1','음식점 > 카페',2),P('차2','음식점 > 카페',7,love)],date:[P('공원','여행 > 공원',2),P('궁','여행 > 고궁',3)]}});
test('찜한 밥집과 카페가 들어간다',()=>{const L=B.plan(o({love:1})).stops.map(s=>s.x.id);A.equal(L[0],'밥3');A.ok(L.includes('차2'))});
test('찜하지 않으면 예전처럼 고른다',()=>{const L=B.plan(o({})).stops.map(s=>s.x.id);A.equal(L[0]==='밥3',false)});
test('값이 예산을 크게 넘는 집은 찜했어도 넣지 않는다',()=>{const L=B.plan(o({love:1,menu:[['코스',200000]]})).stops.map(s=>s.x.id);A.equal(L.includes('밥3'),false)});
