// 전세와 월세 구하기의 대출 칸: 큰 값 하나와 세 가지 값을 먼저, 조건과 기준은 접어 둔다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../app/rent-guide.js'),'utf8');
test('보증금, 내 돈, 대출, 매달 이자를 나눠 보인다',()=>{
  const f=s.slice(s.indexOf('function loanTop(b){'),s.indexOf('function loanPick(b){'));
  for(const t of ['alBig','<dt>내 돈</dt>','<dt>대출</dt>','<dt>매달 이자</dt>','mi(b.interest)'])A.ok(f.includes(t),t);
});
test('기준과 가정은 지우지 않고 접는다',()=>{
  const m=/<details class="alMore"[\s\S]*?<\/details>/.exec(s)[0];
  for(const t of ['data-aowe','data-akid','data-anote'])A.ok(m.includes(t),t);
});
