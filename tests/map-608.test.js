// v105.608 지도: 고른 곳이 없어도 지도가 보이고, 종류 표시가 바뀌고, 장소와 동네를 바로 찾는다
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a); A.ok(i > 0, a); return html.slice(i, html.indexOf(b, i)); };
test('종류 단추가 지도 위에 있어도 고른 표시가 바뀐다', () => {
  A.ok(html.includes("document.querySelectorAll('.rhNearMap [data-rhncat]')"));
  A.ok(!html.includes("document.querySelectorAll('#rhSheetIn [data-rhncat]')"));
});
test('고른 곳이 없어도 지도부터 보이고, 처음 펴는 자리는 사람에게서 짐작하지 않는다', () => {
  A.ok(!/PRO\.|wll|comments|PLACES/.test(cut('let DTAB=', 'const dHere=')));
  A.ok(!cut('function rhCenterSync(){', 'function rhCenterLabel(){').includes('dStart'));
});
test('찾은 결과는 저장하지 않고, 화면에 넣을 때 글자를 걸러 넣는다', () => {
  const f = cut("let RHFQ=''", '// 화면을 열 때는 위치를 묻지') + cut('const plFind=', '// 고른 곳을 코스 한 칸으로');
  A.ok(f.includes('plFind(RHFQ,at||null,') && f.includes('plFind(RHFQ,near,3000,true)') && f.includes('keywordSearch(q') && f.includes('addressSearch(q'));
  A.ok(!/store\.set|localStorage|\.doc\(|geolocation/.test(f));
  A.ok(f.includes('esc(b)') && f.includes('esc(s)'));
});
test('지역은 작은 창에서 고르고, 이름난 곳을 눌러도 부동산 지도로 튀지 않는다', () => {
  const d = cut('function dAreaDialog(){', "let DAREA_SD='';");
  A.ok(d.includes('data-dtown="') && d.includes('tsHTML(sd,on)') && html.includes('dAreaDialog(b);return'));
  A.ok(!html.includes("closest?.('[data-dtown]')&&RHNEAR.ll"), '집 둘레로 가는 단추는 이름이 다르다');
});
