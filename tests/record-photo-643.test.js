const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const html=require('./_full.js')();
test('기록하기를 눌러도 사진 창이 저절로 열리지 않는다',()=>{
 A.ok(!html.includes('usPickNow'));A.ok(!/\$\('usFile'\)\??\.click\(\)/.test(html));
 A.ok(html.includes('class="usPhotoBig"')&&html.includes('id="usFile" type="file" accept="image/*" multiple'),'사진 칸은 쓰는 화면 안에 있다');
});
test('데이트 첫 화면에서 채운 단추는 하나다',()=>{
 A.ok(html.includes('.dSt0B button+button:not(#_):not(#__):not(#___){background:#F7F4F2!important;color:#1D1B1A!important}'));
});
