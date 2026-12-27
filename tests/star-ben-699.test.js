// v105.699: 별점은 반 개까지 고르고 지우기는 작은 글씨다. 혜택은 이름 아래에 받는 것이 바로 나온다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('같은 별을 한 번 더 누르면 반 개가 된다',()=>{A.ok(S.includes("d.rt=v===0?0:d.rt===v?v-.5:v;"));A.ok(S.includes("d.rt===n-.5?' data-half':''"))});
test('별점 지우기는 별의 큰 글씨를 물려받지 않는다',()=>A.match(S,/#usf \.rhStars \.rhStarClr:not\(#_\):not\(#__\):not\(#___\):not\(#____\)\{width:auto!important;[^}]*font-size:14px!important/));
test('혜택 줄에는 금액이나 비율이 든 말을 먼저 보인다',()=>{
 const pick=w=>{const P=w.split(/ · (?![^(]*\))/),at=Math.max(0,P.findIndex(x=>/최대|최고|\d%|만 원|무료/.test(x)));return P.splice(at,1)[0]};
 A.equal(pick('부모님과 따로 사는 무주택 청년 · 월 최대 20만 원 × 24개월'),'월 최대 20만 원 × 24개월');A.equal(pick('부부 중 1명 만 55세 이상 · 평생 매달 연금 수령'),'부부 중 1명 만 55세 이상');
 A.ok(S.includes("/최대|최고|\\d%|만 원|무료/"));A.ok(S.includes('<h2 class="benTop">받을 수 있는 혜택</h2>'))});
