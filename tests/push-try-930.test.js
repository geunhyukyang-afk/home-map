// 휴대전화 알림 시험은 대표 관리자에게만 보이고, 받을 주소를 어디에도 남기지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),R=f=>fs.readFileSync(__dirname+'/../'+f,'utf8'),core=R('app/priv/core.js'),push=R('app/push.js'),sw=R('app/sw.js');
test('시험 단추는 대표 관리자의 메뉴에만 있다',()=>{
 A.ok(core.includes("(PSTOP&&db&&me?'<button type=\"button\" class=\"mineRow\" data-pushtry>"));A.ok(core.includes("PSTOP=!window.hcGuest?.()&&await user.can('top')===true"));A.equal(core.split('data-pushtry>').length,2);
});
test('받을 주소는 기기 저장이나 우리 저장소에 넣지 않는다',()=>{A.ok(!/localStorage|sessionStorage|indexedDB|\.doc\(|\.collection\(|store\.set/.test(push));A.ok(/userVisibleOnly:true/.test(push))});
test('알림을 누르면 앱으로 간다',()=>{A.ok(sw.includes("addEventListener('push'")&&sw.includes("addEventListener('notificationclick'"))});
