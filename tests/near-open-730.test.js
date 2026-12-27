const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),R=require('../app/shop-rate.js');
test('영업 중만 보기와 순서 고르기가 목록 맨 위에 있다',()=>{
 const f=html.slice(html.indexOf('function rhNearListHTML(){'),html.indexOf('function rhNearSheet(){'));
 A.ok(f.includes('data-sropen')&&f.includes("/^(all|food|cafe)$/"));
 A.ok(f.indexOf('class="srSort"')<f.indexOf("plRail('사진 있는 곳'"));
});
test('영업시간을 모르는 가게를 닫았다고 하지 않는다',()=>{
 A.equal(R.openNow(undefined),'');
 A.ok(html.includes('이 근처는 영업시간을 아는 곳이 아직 없어요')&&html.includes("const K=O.filter(o=>o[1])"));
});
test('혼자 쓰면 만난다는 말이 없다',()=>A.ok(html.includes("pairOn()?'어느 동네에서 만날까요?':'어느 동네로 갈까요?'")));
test('음식 종류는 둘레에 있는 것만, 많은 차례로',()=>{
 const a=html.indexOf('const nearKind='),b=html.indexOf('function rhNearListHTML(){',a);
 const f=new Function('RHNEAR','plCourseOn',html.slice(a,b)+';return{k:nearKinds(),f:nearKf()}');
 const I=['치킨','한식','한식'].map(k=>({cat:'음식점 > '+k})).concat({cat:''});
 A.deepEqual(f({items:I,cat:'food',key:'a',kf:{key:'a',k:'한식'}},()=>false),{k:[['한식',2],['치킨',1]],f:'한식'});
 A.equal(f({items:I,cat:'food',key:'b',kf:{key:'a',k:'한식'}},()=>false).f,'');
});
