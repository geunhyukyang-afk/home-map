const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('전체 기능에서 하루 코스, 중간 동네, 찜한 집 비교로 바로 간다',()=>{
 const at=html.indexOf('function showAll()'),m=html.slice(at,at+5000);
 for(const k of ["'하루 코스 보기','day'",":'중간 동네 찾기','mid'","'찜한 집 비교','vs'"])A.ok(m.includes(k),k);
 A.match(html,/k==='day'\|\|k==='mid'\)\{\$\('tb-apt'\)/);
});
test('마이의 찜한 집 수는 부동산 찜 화면과 같게 센다',()=>A.match(html,/fav=APT\.filter\(a=>hearts\(a\.id\)\.length\)\.length,love=/));
