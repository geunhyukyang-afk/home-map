require('./_page');
// 뜨는 창의 움직임(sheet.js): 뒤로 가기는 창만 닫고, 아래로 밀면 닫히거나 접히고, 뒤 화면은 움직이지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('../app/sheet.js');
const R=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),core=R('priv/core.js'),html=R('index.html'),sheet=R('sheet.js');
test('조금 민 것은 닫지 않고, 넉넉히 또는 빠르게 밀면 닫는다',()=>{
  A.equal(S.gone(30,.1,400),false);A.equal(S.gone(130,0,400),true);A.equal(S.gone(40,.9,400),true);A.equal(S.gone(10,2,400),false);A.equal(S.gone(50,0,120),true)});
test('아래에 붙은 창만 밀어 닫고, 화면을 다 덮거나 가운데 뜨는 창은 그대로 둔다',()=>{
  A.ok(S.low({top:200,bottom:706},706));A.ok(!S.low({top:0,bottom:706},706));A.ok(!S.low({top:200,bottom:500},706))});
test('뜨는 카드마다 닫는 길이 실제로 있다',()=>{
  const all=['priv/core.js','map-more.js','arrive.js','sheet.js'].map(R).join('\n');
  for(const [sel,x,,fn] of S.FLOAT){if(x)A.ok(all.includes(x.replace(/[[\]]/g,'').split('=')[0]),sel);else A.ok(core.includes('window.'+fn+'='),sel)}
  A.ok(html.includes('src="sheet.js"')&&R('sw.js').includes("'sheet.js'"))});
test('뒤로 가기 한 칸을 만들고, 적던 것이 있는 창은 그 창이 먼저 묻는다',()=>{
  A.ok(core.includes('window.Sheets?.top()')&&core.includes('float:f.key'));A.ok(sheet.includes("new Event('cancel',{cancelable:true})"))});
test('거르기 창은 그림마다 이름이 있고, 모든 갈래를 담는다',()=>{
  const RH=require('../app/record-hub.js'),a=core.indexOf('const RHCATI='),pic=core.slice(a,core.indexOf('const rhCatMoreIn=',a));
  for(const c of [...RH.NEAR_CATS,...RH.NEAR_MORE])A.ok(new RegExp('\\b'+c.id+":'<").test(pic),c.id)});
