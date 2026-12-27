// 화면 위쪽 상자에 :has()가 붙으면 줄 하나가 바뀔 때마다 화면 전체의 모양을 다시 셈한다. 그 자리는 이름표(hcMark)를 쓴다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const app=path.join(__dirname,'../app'),html=fs.readFileSync(path.join(app,'index.html'),'utf8');
test('문서, 본문, 지도 상자의 모양은 :has()로 고르지 않는다',()=>{
 for(const f of ['index.html','deed-ui.js','rent-guide.js','tax-ui.js','shop-rate.js']){
  const css=fs.readFileSync(path.join(app,f),'utf8').replace(/(querySelector|matches|closest)(All)?\??\.?\('[^']*'/g,'');
  for(const r of [/(^|[}\s,>])(html|body|main)([.#[][^\s{},>]*)?:has\(/m,/\.mapResults:has\(/,/\.rhNearMap[^\s{},]*:has\(/,/#rhSheetIn:has\(/,/#p-(apt|week)(:not\(\[hidden\]\))?:has\(/])A.ok(!r.test(css),f+' '+r);
 }
});
test('이름표는 그린 바로 뒤와 바뀔 때마다 맞춘다',()=>{A.ok(html.includes('window.hcMark=()=>'));A.ok((html.match(/window\.hcMark\?\.\(\)/g)||[]).length>=3);A.ok(html.includes("attributeFilter:['hidden','open','class','id']"))});
test('목록 줄의 가게 정보는 모아서 한 번에 쓴다',()=>{const s=fs.readFileSync(path.join(app,'shop-rate.js'),'utf8');A.ok(s.includes('put = () => later(el, draw)'))});
