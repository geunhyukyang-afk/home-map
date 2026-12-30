require('./_page');
// 집의 향: 동 모양으로 한 어림을 어떻게 말하고 거르는지
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../app/live.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('향은 추정이라고 적고 모르는 동은 모른다고 한다', () => {
  A.equal(L.face([4, '101 102', '', '', '']).say, '남향 추정 · 4개 동 중 2개');
  A.equal(L.face([2, '101 102', '', '', '']).say, '남향 추정 · 2개 동 모두');
  A.equal(L.face([3, '101', '102', '', '103']).say, '남향 쪽 2개 동, 동향이나 서향 1개 동 추정');
  A.equal(L.face([9, '', '101 ?', '', '']).say, '남동향 2개 동 추정, 나머지 모름');
  A.equal(L.face([1, '', '', '', '?']).say, '동향이나 서향 추정');
  for (const v of [null, [], [5, '', '', '', ''], [0]]) A.equal(L.face(v), null);
});
test('남향 추정만: 대부분이 남향 쪽이면 맞고, 반도 모르면 정하지 않는다', () => {
  A.equal(L.southFit([5, '1 2 3', '4', '', '5']), true); A.equal(L.southFit([4, '1 2', '', '', '3 4']), false);
  A.equal(L.southFit([5, '1 2', '', '', '']), null); A.equal(L.southFit(null), null);
});
test('추천에서는 작게만, 화면에서는 직접 본 향이 먼저다', () => {
  const T = read('app/two-home.js'), C = read('app/priv/core.js'), H = read('app/home-facts.js');
  A.ok(T.includes('(h.side ? 1 : 0)')); A.ok(C.includes("CKL.push('남향','남동향','남서향','동향','서향','북향')"));
  A.ok(C.indexOf('const CKBASE=CKL.length') < C.indexOf('const CKFACE=CKL.length'), '새 항목은 목록 맨 뒤에만 붙인다');
  A.ok(H.includes('seen.length?esc(seen.join')); A.ok(H.includes('동의 모양 © OpenStreetMap'));
  A.ok(read('.github/workflows/walk.yml').includes('git add app/facts/face'));
});
test('자료: 시도마다 있고, 동 번호는 숫자뿐이다', () => {
  const D = path.join(__dirname, '..', 'app/facts/face'), F = fs.readdirSync(D); let n = 0;
  A.ok(F.length >= 16);
  for (const f of F) for (const v of Object.values(JSON.parse(read('app/facts/face/' + f)))) { n++; A.equal(v.length, 5); A.ok(v.slice(1).every(t => /^[\d? ]*$/.test(t))); }
  A.ok(n > 9000);
});
test('판 번호 줄은 하나이고, 합치다 남은 표시가 없다', () => {
  A.equal(read('app/index.html').match(/name="hc-release"/g).length, 1);
  for (const f of ['app/index.html', 'app/core.js', 'app/priv/core.js', 'app/sw.js']) A.ok(!/^(<{7}|>{7}) /m.test(read(f)), f);
});
