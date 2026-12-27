// 내 주변 맛집 순위: 목록 번호와 지도 점은 같은 묶음에서 나온다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),S=require('../app/shop-rate.js'),html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('핀을 만들 때와 자리를 잡을 때 같은 묶음을 쓴다',()=>{
 A.equal((html.match(/rhNearPinsHTML\(nearPins\(\)\)/g)||[]).length,2);A.ok(html.includes('near=nearMode?nearPins():[],list=nearMode?near.map(x=>[x.lat,x.lng])'));A.ok(!html.includes('rhNearPinsHTML(RHNEAR.items)'));
});
test('순위는 점수를 아는 곳에만 붙고, 가까운 순을 고르면 저절로 바꾸지 않는다',()=>{
 A.ok(html.includes("if((at.get(x.id)??99)<by.ids.known)nearNo.set"));A.ok(html.includes("N.cat!=='all'&&N.status==='ok'&&!N.byNear&&N.rankNo!==N.key"));A.ok(html.includes("N.byRate=null;N.byNear=true"));
});
test('가까운 스물만 묻는다',()=>{A.ok(html.includes("sort((a,b)=>a.dist-b.dist).slice(0,20)"))});
test('점수 셈법을 가게 창에 적는다',()=>{A.match(S.box(null,{n:31,rate:4.5,good:20,bad:2},null,{}),/100점 만점이에요/);A.match(S.box({n:3,avg:4.5},null,null,{}),/점<\/b><span>이용자 별점 4\.5 \(3명\)/)});
