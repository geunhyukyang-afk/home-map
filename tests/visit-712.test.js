const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/../app/index.html','utf8'),f=html.slice(html.indexOf('function visitNext(){'),html.indexOf('// 홈이 아닌 화면에서는 같은 자리에'));
const run=(days,can=true)=>new Function('RT','APT','visitDayHTML','visitOf','esc',f+'return visitNext()')(['a','b'],[{id:'a',n:'첫집'},{id:'b',n:'둘째집'}],()=>can?'data-visit-day':'',x=>days.includes(x.id),x=>x);
test('순서를 정한 뒤 다음 할 일로 이어진다',()=>{
 A.match(run([]).act,/visit-day="a"/);A.match(run(['a']).act,/visit-day="b"/);A.match(run(['a','b']).act,/check/);A.match(run([],false).act,/check/);
});
