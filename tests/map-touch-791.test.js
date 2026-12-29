// v105.791 지도 위 핀은 손길을 지도에 넘기고, 핀 묶음은 카카오 지도 안에서 함께 움직인다
const test=require('node:test'),A=require('node:assert/strict'),html=require('./_full.js')();
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
test('핀은 끌기와 벌리기를 가로막지 않는다',()=>{
 A.ok(html.includes('[data-dbl]:not(.pinHit) :is(.rcP,.rhNPin,.rhPin,.housePin,.goPin,.poiPin)'));
 A.ok(!html.includes('clickable:true'),'카카오 표시도 손길을 막지 않는다');
 A.ok(html.includes('#rhMiniCanvas,#houseCanvas{touch-action:none}'));
});
test('가만히 누른 때만 그 자리의 핀을 누른다',()=>{
 const hit=cut('const pinAt=','const pinPress=');A.ok(hit.includes("classList.add('pinHit')")&&hit.includes("classList.remove('pinHit')")&&hit.includes('elementFromPoint'));
 const end=cut("document.addEventListener('touchend',e=>{\n DBL.touch","},{capture:true,passive:false})");A.ok(end.includes('still&&now-s.t<600&&pinPress(')&&end.includes('DBL.many'));
});
test('핀 묶음은 지도의 표시 칸에 들어가 지도와 한 몸으로 움직이고, 지도를 새로 만들 때는 먼저 꺼낸다',()=>{
 A.ok(cut('function pinHost(','const dblHit=').includes('getPanels().overlayLayer'));
 const m=cut('function rhMiniKakao(area,cv){','// ── v105.580');A.ok(m.indexOf("classList.remove('inMap')")>0&&m.indexOf("classList.remove('inMap')")<m.indexOf("cv.innerHTML=''"));
 A.ok(m.includes('if(inMap())return;')&&m.includes('map.getLevel()!==spot.lv'));
});
test('두 번 누른 뒤 바로 벌리면 그 손길을 되돌리지 않는다',()=>{A.ok(html.includes("const t=e.touches;clearTimeout(DBL.fix);"))});
