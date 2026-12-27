// 집 앱이 아니라 둘이 두루 쓰는 앱으로 보이게: 마이의 바로 가기, 며칠째 줄, 로고 모양, 초대 글
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(require('node:path').join(__dirname,'../app/index.html'),'utf8');
test('마이 바로 가기는 데이트 세 곳이 먼저이고 집 세 곳이 뒤따른다',()=>{
 const L=new Function('return '+/const shortcuts=(\[.*?\]);/.exec(html)[1])();
 A.deepEqual(L.map(x=>x[2]),['day','mid','calendar','route','guide','ben']);
});
test('집을 보는 화면에서만 로고가 집 모양이다',()=>{
 const src=/function logoTurn\(\)\{.*\}/.exec(html)[0];
 const turn=(tab,AVW,MAPNEAR,date=false)=>{let on;new Function('$','brOf','tab','AVW','MAPNEAR','onDate',src+';logoTurn()')(()=>({classList:{toggle:(_,v)=>on=v}}),()=>({}),tab,AVW,MAPNEAR,()=>date);return on};
 A.equal(turn('us','list',0),true);A.equal(turn('feed','list',0),true);A.equal(turn('apt','map',1),true);A.equal(turn('apt','list',0,true),true);
 A.equal(turn('apt','map',0),false);A.equal(turn('week','list',0),false);A.equal(turn('apt','rank',1),false);
});
test('초대 글은 집만 말하지 않는다',()=>{
 A.ok(!html.includes('우리터에서 함께 집을 찾아요'));A.ok(html.includes('데이트 갈 곳, 우리 기록, 함께 살 집까지 둘이 같이 봐요'));
});
test('며칠째 줄은 다음 기념일까지 남은 날을 말로 적는다',()=>{
 const src=html.slice(html.indexOf(' function mine(){'),html.indexOf(' function row(){\n  const v=values(),k=v.wed'));
 const run=(v,pair=true)=>new Function('v','pair',`const DAY=864e5,num=s=>Date.parse(s+'T00:00:00Z')/DAY,values=()=>v,planToday=()=>'2026-12-28',pairOn=()=>pair,local=()=>true,ready=true,main=v=>v.show==='none'?null:v.love?'love':null,count=(k,s,t)=>'사귄 지 '+(num(t)-num(s)+1)+'일째',upcoming=()=>[{date:'2027-03-27',title:'사귄 지 900일'},{date:'2027-10-09',title:'사귄 지 3년'}];${src};return mine()`)(v,pair);
 A.match(run({love:'2024-10-09'}),/사귄 지 811일째<\/b><small>900일까지 89일 남았어요/);
 A.match(run({}),/오늘로 며칠째일까요/);A.equal(run({},false),'');A.equal(run({love:'2024-10-09',show:'none'}),'');
});
