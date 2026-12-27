// v105.700: 지도에서 지역을 고르면 지도에 남는다. 추천 카드의 넓이는 숫자로 셈한다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('지도의 지역 단추는 부동산 화면으로 튕기지 않는다',()=>{A.ok(S.includes('data-stay data-takesg='));A.ok(S.includes("const stay=b.dataset.stay!=null&&AVW==='map'"));A.ok(S.includes("AVW=stay?'map':'list'"))});
test('넓이 자리에 집을 통째로 넣지 않는다',()=>{A.ok(!/[^.\w]arT\(a\)/.test(S));A.ok(S.includes("' · 전용 '+arT(a.ar)+' · <span class=\"nb\">'+esc(soldSay(a))"))});
