// v105.686: 상대 이름, 둘의 별점, 기록에서 가게로 갔다가 돌아오기.
const test=require('node:test'),assert=require('node:assert');
const S=require('fs').readFileSync(require('path').join(__dirname,'../app/index.html'),'utf8');
const nm=new Function('whoMap','names','me',S.match(/const guessWho=.*\n/)[0]+S.match(/const nm=u=>[^;]*;/)[0]+'return nm');
test('따로 고른 이름이 없으면 상대의 계정 이름을 쓴다',()=>{
 assert.equal(nm({},{b:'하늘'},'a')('b'),'하늘');assert.equal(nm({},{b:'하늘'},'a')('a'),'나');
 assert.equal(nm({b:'별이'},{b:'하늘'},'a')('b'),'별이');assert.equal(nm({},{},'a')('b'),'상대')});
test('빈 찜 목록의 갈 곳 찾기는 데이트 화면으로 간다',()=>assert.match(S,/'plvfind' in D\)\{b\.closest\('dialog'\)\.close\(\);\$\('tb-apt'\)/));
test('기록에서 연 가게 창은 보던 기록으로 돌아온다',()=>{
 assert.match(S,/data-recshop="/);assert.match(S,/recBack\(\)\?'data-eatback aria-label="보던 기록으로"'/);assert.match(S,/!N\.only\|\|h\.rec/)});
test('또 가고 싶은 곳에는 두 사람의 별점이 들어간다',()=>{
 assert.match(S,/rtLine\(c\)/);assert.ok(!/again=rhOf\(\)\.filter\(c=>c\.uid===me/.test(S))});
