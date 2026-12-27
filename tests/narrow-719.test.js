const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('좁은 휴대전화에서 해마다 보기 표는 밀어서 보고, 부동산 메뉴는 검색과 겹치지 않는다',()=>{
 const m=html.slice(html.indexOf('/* 좁은 휴대전화(폭 360 아래)'));const css=m.slice(0,m.indexOf('/* 비교표: 값은 한 줄에 */'));
 A.match(css,/\.overTable table\.vst[^}]*min-width:400px/);A.match(css,/\.estSeg[^}]*gap:14px/);A.match(css,/@media\(max-width:359px\)/);
});
