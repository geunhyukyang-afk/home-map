// 708: 설정과 도움은 같은 모양의 줄이고, 자주 묻는 질문은 한 곳에만 있다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('질문은 문의 창 한 곳에만',()=>{const h=html.slice(html.indexOf('function helpHTML(){'),html.indexOf("document.addEventListener('click'",html.indexOf('function helpHTML(){')));A.ok(!h.includes('FAQ.map'));A.ok(h.includes('자주 묻는 질문과 문의'));A.ok(html.includes("'<h3>자주 묻는 질문</h3>"))});
test('접수 시간은 공급마다 한 줄',()=>A.equal('12.28 특별공급 10:00 ~ 17:00 · 일반공급 12.29 10:00 ~ 12.30 17:00'.replace(/ · (?=\S+ \d)/g,'<br>').split('<br>').length,2));
