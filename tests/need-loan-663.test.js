// 단지 창: '대출 없이'는 정말 대출이 0일 때만 적는다. 상환액을 못 셈한 집도 대출을 넣은 값이면 그 대출을 밝힌다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('필요한 내 돈 옆의 대출 글이 셈과 같다',()=>{
  const two=new Function('myM','PM','payName','kr','won',cut('const moneyTwo=','\n')+';return moneyTwo')(()=>'내 돈',()=>'매달',()=>'',n=>n+'만',n=>n+'만');
  A.match(two(15849,0,'',0),/대출 없이/);A.doesNotMatch(two(5049,0,'',10800),/대출 없이/);A.match(two(5049,0,'',10800),/대출 10800만 받을 때/);A.doesNotMatch(two(5049,50,'x',10800),/받을 때/);
  A.equal((html.match(/moneyTwo\(o\.need,o\.pay,[^\n]*?,x\.loan\)/g)||[]).length,2);
});
test('하루 코스와 종류별 목록에도 같은 평점 자리를 쓴다',()=>{
  A.match(cut('function dLine(','\n}'),/srSlot\(\{\.\.\.x,group:c\}\)/);A.match(cut('function dTile(','\n}'),/'card'/);A.match(html,/srSlot\(\{\.\.\.x,group:c\},'mini'\)/);
});
