require('./_page');
// 105.777 예산을 넣으려다 막히던 창, 목록 줄의 되풀이되는 글.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path'),S=require('./_full.js')(),R=f=>fs.readFileSync(path.join(__dirname,'../app/'+f),'utf8');
global.GaboniGrade=global.GaboniGrade||require('../app/grade.js');const SR=require('../app/shop-rate.js');
test('내 조건 입력하기는 계산에 쓰이는 입력 화면으로 바로 간다',()=>{A.ok(S.includes("if(PRO)b.dataset.myed='s0';else b.setAttribute('data-start-home','')"));A.ok(S.includes("if(!Object.values(record?.values||{}).some(number)){toCalc();return}"))});
test('조심할 점이 없으면 접힌 줄에서 빠지고, 있으면 남는다',()=>{const f={info:{t:'11:00~21:00',m:'메뉴',c:'02-000-0000',r:'연중무휴',p:'가능',o:[660,1260,[]]},infoAt:new Date().toISOString().slice(0,10)},x={id:'1',name:'가게',group:'food'};
 A.match(SR.line(null,{n:50,rate:4.8,good:35,bad:0,say:{sorry:0}},f,null,x),/class="gdOne fine"/);A.match(SR.line(null,{n:4,rate:null,good:1,bad:0},f,null,x),/class="gdOne">/);A.ok(R('index.html').includes('.srL .gdOne.gdOne.fine,.srL .gdOne.gdOne b{display:none}'))});
test('나만 보던 값의 도움말은 접혀 있고 지우지 않았다',()=>{A.ok(S.includes('<summary>입력 도움말</summary>')&&S.includes('통근하지 않으면 0분으로 적으세요'))});
