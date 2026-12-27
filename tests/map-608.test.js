// v105.608 지도: 고른 곳이 없어도 지도가 보이고, 종류 표시가 바뀌고, 장소와 동네를 바로 찾는다
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); A.ok(i > 0, a); return html.slice(i, html.indexOf(b, i)); };
test('종류 단추가 지도 위에 있어도 고른 표시가 바뀐다', () => {
  A.ok(html.includes("document.querySelectorAll('.rhNearMap [data-rhncat]')"));
  A.ok(!html.includes("document.querySelectorAll('#rhSheetIn [data-rhncat]')"));
});
test('고른 곳이 없어도 지도는 보이지만 저절로 찾지는 않는다', () => {
  const m = cut('function rhMiniMount(){', 'function rhMiniKakao(');
  A.ok(m.includes("if(RHNEAR.ll&&RHNEAR.status==='idle')rhNearSearchNow(false)"));
  A.ok(cut('function rhMiniKakao(', 'function rhCenterSync(').includes('wide?RHWIDE:'));
  A.ok(!cut('<style id="map-608">', '</style>').includes('.rhMapArea{display:none}'));
});
test('찾은 결과는 저장하지 않고, 화면에 넣을 때 글자를 걸러 넣는다', () => {
  const f = cut("let RHFQ=''", '// 화면을 열 때는 위치를 묻지');
  A.ok(f.includes('keywordSearch(RHFQ') && f.includes('addressSearch(RHFQ'));
  A.ok(!/store\.set|localStorage|\.doc\(|geolocation/.test(f));
  A.ok(f.includes('esc(b)') && f.includes('esc(s)'));
});
