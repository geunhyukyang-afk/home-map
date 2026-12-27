// v105.696: 계산기에서 찜한 집을 고르는 곳은 한 곳뿐이다. 자격을 확인해야 하는 대출을 된다고 적지 않는다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('찜한 집 고르기는 한 줄로 모은다',()=>{A.ok(!S.includes('data-calcfav'));A.ok(!S.includes('고른 집으로 계산하기'));A.equal(S.split('<h3>찜한 집으로 계산</h3>').length,2);A.ok(S.includes("calcPaint(pick?.id||'')"))});
test('자격을 모르는 대출은 확인 필요이라고 적고 까닭을 붙인다',()=>{A.ok(S.includes("v.ok?v.check?'확인 필요':'예산 내'"));A.ok(S.includes("v.check?'<br>'+esc(v.check):''"))});
test('오늘 접수하는 청약은 날짜를 적는다',()=>{A.ok(S.includes("'시간은 공고 확인',step:current}"));A.ok(S.includes("nextStep(x,clock):phase.step||null"))});
test('저축해도 금액이 그대로인 까닭은 보금자리론일 때만 적는다',()=>A.match(S,/st\.every\(x=>x\[3\]===60000\)&&\/보금자리론\//));
