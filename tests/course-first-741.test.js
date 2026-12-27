// 하루 코스를 누르면 순위 화면이 다시 나오지 않고 코스가 먼저 보인다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),s=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
test('코스 단추로 오면 코스가 순위보다 앞이다',()=>{A.match(s,/<button type="button" data-dcf data-dtown=/);const i=s.indexOf('function uriteoHome(){'),f=s.slice(i,i+2600),a=f.indexOf("(DCF?'<div id=\"dToday\">'"),b=f.indexOf('id="dRank"'),c=f.indexOf("(DCF?'':'<div id=\"dToday\">'");A.ok(a>0&&a<b&&b<c)});
test('다른 동네 단추나 아래쪽 데이트 단추를 누르면 처음 순서로 돌아간다',()=>{A.match(s,/closest\?\.\('#tb-apt'\)\)DCF=false;else/);A.match(s,/DCF=b\.hasAttribute\('data-dcf'\)/)});
test('메뉴의 하루 코스도 코스를 먼저 보인다',()=>A.match(s,/if\(b\)b\.click\(\);else\{DCF=true;renderApt\(\)/));
test('순위에 넣는 가게는 스무 곳을 넘지 않는다',()=>A.match(s,/slice\(0,M\.length&&c!=='date'\?20-M\.length:12\)/));
