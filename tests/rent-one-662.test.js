// 전세와 월세 단지 창: 매매 단지 창과 같은 차례로, 최근 값을 가장 크게, 자료 설명은 접어서.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8'),i=src.indexOf('function openOne(h){'),one=src.slice(i,src.indexOf('// 보내는 글과 주소.',i));
test('어디인지, 넓이, 값, 계약, 확인 차례로 나온다',()=>{
  const at=['oneMeta','oneTabs','oneTop',"+' 실거래</h3>'",'houseAll','data-deedgo','oneSrc'].map(t=>one.indexOf(t));A.ok(at.every(x=>x>0),at.join());A.deepEqual(at,at.slice().sort((a,b)=>a-b));
});
test('찜과 방문 체크는 늘 아래에 있고, 값이 끝난 계약이라는 말은 남긴다',()=>{
  A.match(one,/<footer><\/footer>/);A.match(one,/:scope>footer/);A.match(one,/이미 끝난 계약이에요/);A.match(one,/<details class="g oneSrc"/);
});
