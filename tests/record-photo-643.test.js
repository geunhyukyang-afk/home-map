const test=require('node:test'),A=require('node:assert'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('기록하기를 눌러도 사진 창이 저절로 열리지 않는다',()=>{
 A.ok(!html.includes('usPickNow'));A.ok(!/\$\('usFile'\)\??\.click\(\)/.test(html));
 A.ok(html.includes('class="usPhotoBig"')&&html.includes('id="usFile" type="file" accept="image/*" multiple'),'사진 칸은 쓰는 화면 안에 있다');
});
test('데이트 첫 화면에서 채운 단추는 하나다',()=>{
 A.ok(html.includes('.dSt0B button+button:not(#_):not(#__):not(#___){background:#F5F4F2!important;color:#243048!important}'));
});
