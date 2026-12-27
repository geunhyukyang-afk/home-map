// 706: 출근길 창은 두 칸만 먼저 보이고, 등급은 글자 대신 말로 적는다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('덜 쓰는 세 칸은 접혀 있고 그대로 남는다',()=>{const b=html.slice(html.indexOf('<details class="rideMore">'),html.indexOf('</details>',html.indexOf('<details class="rideMore">')));for(const n of ['day','lim','gap'])A.ok(b.includes('name="'+n+'"'),n);A.equal(html.split('name="gap"').length-1,1)});
test('등급은 말로',()=>{A.ok(html.includes('${t} <b>${GW[g]}</b></em>'));A.ok(!html.includes('종합 ${t} ·'))});
test('메모 갈래에 그림 글자가 없다',()=>A.ok(!/CTAGS=[^\n]*[\u{1F300}-\u{1FAFF}]/u.test(html)));
