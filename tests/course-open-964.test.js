// 하루 코스: 준비시간이 있거나 요일마다 다른 가게도 여는 때를 지키고, 모르는 가게는 모른다고 적는다.
const test=require('node:test'),A=require('node:assert'),fs=require('fs'),R=require('../app/shop-rate.js'),B=require('../app/date-budget.js');
test('준비시간과 쉬는 요일에는 넣지 않고, 읽을 수 없으면 모름이다',()=>{
 const f=R.openFor('11:00~21:00- 준비시간 15:00~17:00','매주 월요일');
 A.equal(f(720,60,3),true);A.equal(f(880,60,3),false);A.equal(f(930,60,3),false);A.equal(f(1230,60,3),false);A.equal(f(720,60,1),false);
 A.equal(R.openFor('계절마다 달라요',''),null);A.equal(R.openFor('',''),null);
 A.equal(B.openAt({open:{f}},720,60,3),true);A.equal(B.openAt({open:{f}},930,60,3),false);A.equal(B.openAt({open:{f}},720,60,3,true),null);
});
test('영업시간을 모르는 밥집과 카페만 이름을 적는다',()=>{
 const s=fs.readFileSync(__dirname+'/../app/priv/core.js','utf8'),i=s.indexOf('function dAskOpen(t){'),fn=new Function('esc',s.slice(i,s.indexOf('// 값의 출처와 기준. 코스 바로',i))+'return dAskOpen')(x=>x);
 A.equal(fn(null),'');A.equal(fn({stops:[{c:'date',open:null,x:{name:'공원'}},{c:'food',open:true,x:{name:'가'}}]}),'');
 const h=fn({stops:[{c:'food',open:null,x:{name:'가'}},{c:'cafe',x:{name:'나'}}]});A.ok(h.includes('가, 나')&&h.includes('확인'));A.ok(s.includes('+dAskOpen(TK)+'))
});
