// 705: 모은 돈과 사는 곳을 적은 사람에게는 전세 첫 화면에 맞는 곳이 바로 나온다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const js=fs.readFileSync(__dirname+'/../app/rent-guide.js','utf8'),html=fs.readFileSync(__dirname+'/../app/index.html','utf8');
test('같은 시도의 이름은 한 번만',()=>{const src=/const sgNames=([^\n]+);\n/.exec(js)[1],f=new Function('sgName','return '+src)(c=>({a:'서울 도봉구',b:'서울 강북구',c:'경기 하남시',d:'세종'}[c]));A.equal(f(['a','b','c','d']),'서울 도봉구, 강북구, 경기 하남시, 세종')});
test('저절로 셈한 결과는 고른 지역으로 저장하지 않는다',()=>{const b=js.slice(js.indexOf('async function autoTop()'),js.indexOf('window.X_rentHome=k=>'));A.ok(b.includes('{...v,top:{...v.top,jeon:top}}'));A.ok(!/save\(\)/.test(b));A.ok(b.includes('if(dlg||S!==mine)return'))});
test('맞는 곳이 나오면 찾아볼까요를 되풀이하지 않는다',()=>A.ok(html.includes("way=top&&first?'':rentGuideHTML(kind)")));
