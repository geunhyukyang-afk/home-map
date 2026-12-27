const test=require('node:test'),A=require('node:assert/strict'),S=require('../app/shop-rate.js');
test('이용자 한 줄 평은 목록에 따옴표로 나오고, 글은 그대로 글자로만 나온다',()=>{
 const h=S.line({n:2,avg:4.5,say:'면이 <b>좋아요'},null,null);A.ok(h.includes('<q class="srQ">')&&!h.includes('<b>좋아요'));
});
test('한 줄 평이 없으면 자리를 만들지 않는다',()=>{A.ok(!S.line({n:2,avg:4.5},null,null).includes('srQ'));A.ok(!S.line(null,{n:31,rate:4.5},null).includes('srQ'))});
