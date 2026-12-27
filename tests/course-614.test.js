// 코스 짜기: 순서와 가게를 바꾸고, 자주 가는 순서를 남긴다. 카카오 장소의 이름과 자리는 저장하지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),RH=require('../app/record-hub.js');
const cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const by={food:[{id:'101',lat:37.5,lng:127},{id:'102',lat:37.51,lng:127}],cafe:[{id:'103',lat:37.502,lng:127}],date:[{id:'104',lat:37.505,lng:127}]};
const run=(saved,src,out)=>new Function('RH','store','dHere','dSpot','dClipKey','DPK','DCATS','dPaint',cut('const DCK=','function dRoutinePut')+cut('const dOrder=','// 짜 둔 코스가')+cut('function dcLoad(){','const dcSearch=')+out)(RH,{get:(k,d)=>saved[k]??d},()=>({src,ll:[37.123,127.456],name:'북촌'}),()=>({sd:'서울',sg:'11110',n:'북촌'}),()=>'11110',{by,all:by,at:0},[['food'],['cafe'],['date']],()=>{});
test('저장하는 것은 번호와 직접 쓴 말뿐이다',()=>{
  const c=run({},'area',"return dcClean([{c:'food',id:'101',name:'가게',lat:1,lng:2,addr:'주소',tm:'18:30'},{c:'own',w:'강변 산책'},{c:'food',id:'x'}])");
  A.deepEqual(c,[{c:'food',id:'101',tm:'18:30'},{c:'own',w:'강변 산책'}]);
});
test('내 위치로 볼 때 좌표를 열쇠로 남기지 않는다',()=>{A.equal(run({},'geo','return dcAreaKey()'),'geo 11110');A.equal(run({},'area','return dcAreaKey()'),'북촌')});
test('자주 가는 순서대로 가게를 고르고, 이미 고른 곳은 그대로 둔다',()=>{
  const saved={'hc-droutine':{list:[[{c:'cafe'},{c:'food',tm:'18:30'},{c:'food'}]],on:0}};
  A.deepEqual(run(saved,'area','return dcPick(dOrder()).map(s=>s.c+s.id)'),['cafe103','food101','food102']);
  A.deepEqual(run(saved,'area',"return dcPick(dOrder(),[{c:'food',id:'102'}])"),[{c:'cafe',id:'103'},{c:'food',id:'102',tm:'18:30'},{c:'food',id:'101'}]);
});
test('짜 둔 코스가 먼저 나오고 직접 쓴 곳도 순서에 남는다',()=>{
  const saved={'hc-dcourse':{'북촌':[{c:'own',w:'강변 산책'},{c:'cafe',id:'103'},{c:'date',id:'104'}]}};
  const L=run(saved,'area','dcLoad();return dcMine()');A.deepEqual(L.map(k=>k.x.name||k.x.id),['강변 산책','103','104']);A.equal(L[2].f,2);A.equal(L[1].m,0);A.ok(L[2].m>300);
});
test('시간은 고른 사람에게만 보인다',()=>{A.equal(run({},'area',"return [dTm(''),dTm('12:30'),dTm('00:00'),dTm('18:00')].join()"),',오후 12시 30분,오전 12시,오후 6시')});
