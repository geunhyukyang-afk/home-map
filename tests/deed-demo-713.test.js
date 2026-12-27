const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),T=require('../app/deed.js');
const s=fs.readFileSync(__dirname+'/../app/deed-ui.js','utf8'),src=s.slice(s.indexOf('const DEMO='),s.indexOf('/* 화면 */'));
const D=new Function('kstDay',src+'return DEMO()')(()=>'2026-12-28');
test('예시도 실제 서류와 같은 판단을 거친다',()=>{
 const j=T.judge(D,'rent','2026-12-28');A.deepEqual(j.items.map(i=>i.kind),['seize','mortgage']);A.equal(j.debt.sum,2.4e8);A.deepEqual(j.gaps,[]);
});
test('예시라고 적고 할 일에는 옮기지 않는다',()=>{
 A.match(s,/지어낸 예시예요/);A.match(s,/const go=!demo&&/);A.ok(!/\d{6}-/.test(src));
});
