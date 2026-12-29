// 105.778 매매, 전세, 월세의 첫 목록은 모두 보던 동네의 시도부터. 없는 결점은 적지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')();
global.GaboniGrade=global.GaboniGrade||require('../app/grade.js');const SR=require('../app/shop-rate.js');
test('매매와 전월세가 같은 지역에서 시작한다',()=>{A.equal(S.split('const home=rentSd();if(home!==rankFor)').length,3);A.ok(S.includes('window.X_rentHot?.(kind,rentSd())'))});
test('조심할 점이 없으면 주의 줄을 만들지 않는다',()=>{const f={info:{t:'11:00~21:00',m:'메뉴',c:'02-000-0000',r:'연중무휴',p:'가능',o:[660,1260,[]]},infoAt:new Date().toISOString().slice(0,10)},x={id:'1',name:'가게',group:'food'};
 const a=SR.box(null,{n:50,rate:4.8,good:35,bad:0,say:{sorry:0}},f,x),b=SR.box(null,{n:4,rate:null,good:1,bad:0},f,x);A.match(a,/<b>강점<\/b>/);A.ok(!a.includes('<b>주의</b>'));A.match(b,/<b>주의<\/b>/);A.match(a,/100점 만점/)});
