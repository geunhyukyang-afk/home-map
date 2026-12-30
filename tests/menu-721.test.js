const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=require('./_full.js')();
test('전체 기능에서 하루 코스, 중간 동네, 찜한 집 비교로 바로 간다',()=>{
 const at=html.indexOf('function showAll()'),m=html.slice(at,at+5000);
 for(const k of ["'하루 코스 보기','day'",":'중간 동네 찾기','mid'","'찜한 집 비교','vs'"])A.ok(m.includes(k),k);
 A.match(html,/k==='day'\|\|k==='mid'\)\{browseTrail\.hop\(\);\$\('tb-apt'\)/);
});
test('마이의 찜한 집 수는 부동산 찜 화면과 같은 표시로 세고, 집 자료를 기다리지 않는다(105.786)',()=>{A.match(html,/\['찜한 집',favCount\(\),/);const i=html.indexOf('const favCount='),f=new Function('window','pickedIds','hearts',html.slice(i,html.indexOf('\n',i))+';return favCount()');A.equal(f({hcHeartPeer:()=>'b'},(v,u)=>u==='b'?['2','3']:['1','2'],id=>id==='3'?[]:['a']),2)});
