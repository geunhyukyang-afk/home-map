// 피드에 남긴 글이 지도와 데이트의 그 가게에 호감, 점수, 글로 붙는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),RH=require('../app/record-hub.js'),S=require('../app/shop-rate.js');
const at=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const mine=(V,pair)=>new Function('plSeen','RH','pairOn','esc','nm','me',at('const visWho=','const visTag=')+at('const nearMine=','\n')+';return nearMine')(()=>V,RH,()=>pair,String,()=>'하늘','a');
test('80점부터 호감, 그 아래는 비호감',()=>{for(const [v,w] of [[5,'호감'],[4,'호감'],[3.5,'비호감'],[.5,'비호감'],[0,'']])A.equal(RH.feelOf(v),w)});
test('혼자면 다녀온 곳, 둘이면 누가 다녀왔는지 적는다',()=>{
 const V=[{uid:'a',rt:3,at:1,text:'짜다\n둘째 줄'},{uid:'b',rt:4.5,at:2,text:'좋다'}];
 A.match(mine(V.slice(0,1),false)({}),/다녀온 곳 · <b class="vF no">비호감 60점<\/b> “짜다”/);
 const h=mine(V,true)({});A.ok(h.indexOf('내가 다녀옴')<h.indexOf('하늘 님이 다녀옴'));A.match(h,/호감 90점<\/b> “좋다”/);
 A.equal((mine(V,true)({},1).match(/srMy/g)||[]).length,1);A.ok(!mine(V,true)({},1).includes('“'));A.equal(mine(V,true)({no:1}),'')});
test('화면에 별 5점 표시를 남기지 않는다',()=>{A.ok(!/★<\/i>'\+RH\.ratingLabel/.test(html));A.ok(!S.line({n:3,avg:4.5,good:2},null,null).includes('★'));A.match(S.line({n:3,avg:4.5,good:2},null,null),/이용자 3명 가운데 호감 2명/)});
test('저장하는 값은 그대로다',()=>{A.equal(RH.normRating(4.5),4.5);A.equal(RH.ratingLabel(4.5),'90점')});
