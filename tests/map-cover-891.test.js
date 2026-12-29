// 지도를 보다가 마이로 옮긴 뒤 앱을 새로 열면, 뒤에서 그려진 지도가 마이 화면을 덮지 않아야 한다.
const {test}=require('node:test'),A=require('node:assert/strict'),html=require('./_full.js')();
test('지도 화면은 데이트나 부동산을 볼 때만 펼친다',()=>{
  const i=html.indexOf('{const mv=tab')+1;A.ok(i>0);
  const src=html.slice(i+'const mv='.length,html.indexOf(';',i)),f=new Function('tab','vw','s','return '+src),s={querySelector:()=>({})};
  A.equal(f('apt','map',s),true);A.equal(f('us','map',s),false);A.equal(f('cal','map',s),false);A.equal(f('apt','list',s),false);
});
