// 지도 보기 창: 다른 화면이 항목을 더할 수 있고, 두 지도는 켠 것을 따로 기억한다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'../app/map-more.js'),'utf8');
test('항목을 더하고 묶는 자리가 있고 켜진 개수와 모두 끄기에 함께 들어간다',()=>{
  A.match(s,/root\.MapMore=\{on,add,redraw,/);A.match(s,/count=home=>.*extra\(home\)\.filter\(moved\)\.length/);A.match(s,/moved=x=>!!x\.on\(\)!==!!x\.std/);
  A.match(s,/k==='off'\)\{Object\.assign\(S,START\);extra\(/);A.match(s,/class="mmMore mmChips"/);
});
test('데이트 지도에서 켠 것은 부동산 지도에 따라오지 않는다',()=>{
  const src=s.slice(s.indexOf(' const KEEP={}'),s.indexOf(' function on(map,el,home)'));
  const r=new Function('START','S','D',src+';return {turn,S}')({base:'road',traf:false,dist:false},{base:'road',traf:false,dist:false},{body:{classList:{remove(){}}}});
  r.turn(false);r.S.traf=true;r.S.dist=true;r.turn(true);A.equal(r.S.traf,false);r.S.base='sky';r.turn(false);A.deepEqual(r.S,{base:'road',traf:true,dist:false});r.turn(true);A.equal(r.S.base,'sky');
});
test('주변 시설 안내 글은 아래 목록 판에 가리지 않는다',()=>{
  const c=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');A.match(c,/el\.hidden=!t;el\.style\.bottom=\(window\.X_mapLow/);
});
