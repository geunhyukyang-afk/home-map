// v105.693: 코스 화면의 찜한 곳이 화면 밖으로 나가지 않는다. 내 별점은 언제나 '나'로 적는다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('첫 화면 묶음 밖의 찜한 곳은 양옆 여백을 스스로 둔다',()=>A.match(S,/:not\(\.dSt0\)>\.plV[^{]*\{margin:20px 20px 4px!important\}/));
test('내 별점은 이름 대신 나로 적는다',()=>{A.ok(S.includes("(u===me?pairOn()?'나':'내 점수':esc(nm(u)))"));A.ok(S.includes("(pairOn()?(p.u===me?'나':esc(nm(p.u)))+' ':'다녀온 곳 ')"))});
