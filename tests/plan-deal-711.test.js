const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('은행 상담은 지금 할 일에 있으면 한 번만 나온다',()=>{
 A.match(html,/&&!T\.some\(r=>r\.x\.k==='bank'\)\?`<button type="button" class="gdBankRow"/);
 A.match(html,/r\.x\.k==='bank'\?'data-gdbank'/);
});
test('줄 끝의 화살표는 글자가 아니라 같은 그림이다',()=>{
 A.ok(!/<(i|b|span)( aria-hidden="true")?>›<\/\1>/.test(html));A.match(html,/body \.mGo\.mGo:not/);
});
