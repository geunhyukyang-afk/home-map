require('./_page');
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const h=fs.readFileSync(path.join(__dirname,'..','app','index.html'),'utf8'),SR=require('../app/shop-rate.js');global.GaboniGrade=global.GaboniGrade||require('../app/grade.js');
test('순위 한 곳은 접혀 있을 때 두 줄이고, 나머지 반응은 펼치면 보인다',()=>{
  A.match(h,/\.rkI \[aria-expanded="false"\] \.rkT \.srL :is\(\.srY i:not\(:first-child\),\.srQ\)[^{]*\{display:none!important\}/);
  A.match(h,/\.rkI \[aria-expanded="true"\] \.rkT \.srL :is\(\.srY,\.srQ\)[^{]*\{display:flex!important/);
});
test('확인하지 못한 점은 지우지 않고 펼친 창의 주의에 남는다',()=>{
  const x={id:'1',name:'가게',group:'food'},v={n:50,rate:4.2,good:20,bad:3,say:{sorry:3}};
  A.match(SR.box(null,v,{info:{},menu:[]},x),/<b>주의<\/b>[^<]*확인 안 됨/);
});
test('점수 셈하는 법은 접힌 점수 계산과 출처에 있다',()=>{
  const x={id:'1',name:'가게',group:'food'},v={n:50,rate:4.2,good:20,bad:3,say:{sorry:3}},b=SR.box(null,v,{info:{},menu:[]},x);
  A.ok(b.indexOf('기본 60점대에서')>b.indexOf('<details class="srW">'));A.equal(b.split('기본 60점대에서').length,2);
});
test('점수를 위에 보인 자리에서는 가게 정보 안에 점수를 되풀이하지 않는다',()=>{
  const x={id:'1',name:'가게',group:'food'},v={n:50,rate:4.2,good:20,bad:3,say:{sorry:3}},f={info:{},menu:[]};
  A.ok(!SR.box(null,v,f,x,'info').includes('class="srH"'));A.ok(SR.box(null,v,f,x).includes('class="srH"'));A.ok(SR.box(null,v,f,x,'head').includes('class="srH"'));
});
