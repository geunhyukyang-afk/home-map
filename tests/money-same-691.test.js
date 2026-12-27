// v105.691: 한 창에서 '필요한 우리 돈'이 두 값으로 나오지 않는다.
const test=require('node:test'),A=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
test('가진 돈을 모두 쓸 때는 쓰는 돈이라고 적는다',()=>A.match(S,/Math\.abs\(gap\)<1\?row\('쓰는 '\+myM\(\)/));
test('예산을 넣은 찜 목록은 이름과 값을 한 줄에 둔다',()=>A.match(S,/\.heartHome \.ansPrice[^{]*\{grid-column:2!important;grid-row:1!important/));
