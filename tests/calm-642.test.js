require('./_page');
// 살구색 상자와 주황 테두리가 다시 들어오지 않는지, 주 단추의 글자가 보이는지 보는 시험
// 실행: node --test tests/calm-642.test.js
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')();
test('걷어 낸 살구색 바탕과 테두리 색은 다시 쓰지 않는다',()=>{
 for(const f of ['index.html','rent-guide.js','tax-ui.js','deed-ui.js','terms.js','card-fit.js'])A.doesNotMatch(read(f),/#(FFF1EC|FFF4EE|FFFCFA|FFF8F0|F1E4DB|EADBD1|FFD9CA)\b/i,f);
});
test('고른 단추는 남색으로 보인다',()=>{
 A.match(html,/\.gdPick input:checked\+span\{background:#1D1B1A;color:#fff/);
 A.match(read('rent-guide.js'),/\.rentPage \.chips button\[aria-pressed=true\]\{[^}]*background:#1D1B1A;color:#fff/);
 A.match(read('tax-ui.js'),/\.taxPage \.pick button\[aria-pressed=true\]\{[^}]*background:#1D1B1A;color:#fff/);
});
test('계약 할 일의 저장하기는 주황 바탕에 흰 글자다',()=>A.ok(html.includes('.gdPage .routeGo:not(#_):not(#__):not(#___){background:#CF3419!important;color:#fff!important}')));
test('글쇠판으로 옮길 때는 지금 자리를 보여 준다',()=>{A.ok(html.includes('html[data-design][data-kb] body'));A.ok(html.includes("document.documentElement.dataset.kb=''"))});
