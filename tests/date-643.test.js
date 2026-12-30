const test=require('node:test'),A=require('node:assert'),fs=require('node:fs'),B=require('../app/date-budget.js');
const html=require('./_full.js')();
test('밤늦은 약속은 여는지 모르면 확인하라고 하고, 자정 가까이면 막차를 확인하라고 한다',()=>{
 A.ok(B.unsure({end:1410,open:null,x:{name:'골목 국숫집'}}));A.ok(!B.unsure({end:1200,open:null,x:{name:'골목 국숫집'}}));A.ok(!B.unsure({end:1410,open:true,x:{name:'골목 국숫집'}}));
 A.ok(B.lastRide({home:1600,back:{way:'transit'}}));A.ok(!B.lastRide({home:1600,back:{way:'car'}}));A.ok(!B.lastRide({home:1320,back:{way:'transit'}}));
});
test('주차비 폭은 합계에 섞지 않고 바로 옆에 따로 적는다',()=>{
 const L=[['가',37.56,126.97,60,1000,10,100,0,'2026-07-29'],['나',37.5605,126.97,60,30000,10,5000,0,'2026-07-29']],o={stops:[{c:'food',x:{id:'1',name:'밥',lat:37.56,lng:126.97},tm:'12:00',stay:60,cost:{lo:20000,hi:20000,by:'guess'},costFor:2}],way:'car',day:6,budget:30000},a=B.tally({...o,lots:L}),l=B.lines(a);
 A.equal(a.sum.hi,B.tally({...o,lots:null}).sum.hi);A.match(l.apart,/^주차비 .*별도$/);A.ok(a.over,'넘을 수 있으면 넘을 수 있다고 한다');
});
test('이름만 관광지인 곳은 사진 줄에서도 권하지 않는다',()=>{A.ok(!B.fun({name:'마음상담센터'}));A.ok(B.fun({name:'북촌전망대'}));A.equal(html.split('window.DateBudget?.fun||Boolean').length,4)});
test('메인에는 조건을 한 줄로 두고 네 가지는 한 창에 모은다',()=>{
 A.ok(html.includes("dbHTML(TK)+(dcMine()?'':dWetHTML())+dAskOpen(TK)+'<ol"));A.ok(html.includes('<div id="dPm">')&&html.indexOf('<div id="dPm">')<html.indexOf('<section class="dMapCard"'),'약속은 지도 위 맨 앞에 한 줄로 둔다');A.ok(html.includes('data-pmwon')&&html.includes('dWayHTML(C)+dFoodHTML()+dhHome(dHomes(),pairOn())'));
 A.ok(html.includes("x.querySelector('b u').textContent=i+1")&&html.includes("<b><u>'+(i+1)"),'끌어 옮기면 번호가 따라간다');
});
