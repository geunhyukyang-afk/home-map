const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('구역을 펴도 몇 곳 더 보기와 중개사에게 보낼 글은 접힌 채 있고 눌러서 편다',()=>{
 A.match(html,/const foldFlat=d=>d\.querySelectorAll\('details:not\(\.flr,\.shut\):not\(\[open\]\)'\)/);
 A.match(html,/<details class="shut"><summary>\$\{Math\.min\(L\.length,10\)-top\}곳 더 보기/);A.match(html,/<details class="askBroker shut"/);
 A.match(html,/\.shFold details:not\(\.flr,\.shut\)>summary\{pointer-events:none/);
});
