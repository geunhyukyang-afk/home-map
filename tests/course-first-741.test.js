// 하루 코스를 누르면 순위 화면이 다시 나오지 않고 코스가 먼저 보인다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),s=require('./_full.js')();
test('v105.753: 오늘의 코스는 누르기 전에도 늘 순위보다 앞에 한 번만 있다',()=>{A.match(s,/<button type="button" data-dcf data-dtown=/);const i=s.indexOf('function uriteoHome(){'),f=s.slice(i,i+2600),a=f.indexOf('<div id="dToday">'),b=f.indexOf('id="dRank"');A.ok(a>0&&a<b,'오늘의 코스가 순위보다 먼저');A.equal(f.split('<div id="dToday">').length-1,1,'오늘의 코스 칸은 한 번만');A.ok(!f.includes("DCF?'<div id=\"dToday\">"),'누르기 전과 후의 자리가 다르지 않다')});
test('다른 동네 단추나 아래쪽 데이트 단추를 누르면 처음 순서로 돌아간다',()=>{A.match(s,/closest\?\.\('#tb-apt'\)\)DCF=false;else/);A.match(s,/DCF=b\.hasAttribute\('data-dcf'\)/)});
test('메뉴의 하루 코스도 코스를 먼저 보인다',()=>A.match(s,/if\(b\)b\.click\(\);else\{DCF=true;store\.set\('hc-dview','date'\);renderApt\(\)/));
test('순위에 넣는 가게는 스무 곳을 넘지 않는다',()=>A.match(s,/slice\(0,M\.length&&c!=='date'\?20-M\.length:12\)/));
