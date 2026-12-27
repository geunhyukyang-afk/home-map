// 683: 집에서 주변 맛집으로 갔다가 그 집으로 돌아온다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),rent=fs.readFileSync(__dirname+'/../app/rent-guide.js','utf8');
const f=new Function('RHNEAR','esc',html.match(/const eatBack=[^\n]+/)[0]+';return eatBack()');
const esc=x=>String(x);
test('가운데가 그 집일 때만 돌아가는 줄이 보인다',()=>{
  const N={src:'pick',name:'성원',only:false,home:{n:'성원',id:'a'}};A.ok(f(N,esc).includes('성원 실거래로'));
  A.equal(f({...N,name:'석촌호수'},esc),'');A.equal(f({...N,only:true},esc),'');A.equal(f({...N,home:null},esc),'');
  A.ok(f({...N,home:{n:'성원',t:'전세'}},esc).includes('성원 전세로'));
});
test('매매 창과 전월세 창에서 모두 이어진다',()=>{A.ok(html.includes('window.X_eatNear({...a,ar:u.ar})'));A.ok(rent.includes('g.eatBack={'))});
