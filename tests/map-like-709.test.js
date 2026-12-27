// 709: 집 지도 목록에서 바로 찜한다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('줄마다 하트가 있고, 줄을 누르는 단추 안에 들어 있지 않다',()=>A.ok(html.includes("(me?heartBtn(a.id):'')+'</div>').join('')+")));
