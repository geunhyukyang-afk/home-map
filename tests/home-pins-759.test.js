const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),rate=R('shop-rate.js');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
test('추천 집이 없으면 목록의 실거래를 시군구 자리에 찍고, 자리가 시군구라고 밝힌다',()=>{
  A.match(cut('function hMiniSales(){','const hMiniPins='),/HSALE/);A.ok(s.includes('핀은 시군구 자리예요.'));
  A.match(cut('const hMiniPins=','function hMiniTap('),/if\(!H\.length\)return hMiniSales\(\)/);
});
test('부동산 작은 지도도 하나만 만들어 옮겨 쓴다',()=>{const m=cut('function hMiniMount(){','function hMiniOut(){');A.equal(m.split('new kk.Map(').length,2);A.match(m,/slot\.append\(HMINI\.el\)/)});
test('큰 지도는 켜질 때 한 번만 만든다',()=>A.match(cut('function rhMiniMount(){','const items=rhPinnable()'),/area\.hcTurn!==turn/));
test('사진 카드에는 점수, 등급, 글 수만 둔다. 점수는 가게 정보까지 넣어 목록과 같게 셈한다',()=>{
  const b=rate.slice(rate.indexOf('const brief ='),rate.indexOf('const card ='));A.ok(!/srY|gdOne/.test(b));A.match(b,/strictGrade\(x, us, v, f\)/);A.match(rate,/brief\(R\.us, R\.v, R\.f, x\)/);
});
