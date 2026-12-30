require('./_page');
// 바탕에 까는 식당(행정안전부 인허가 자료): 보고 있는 둘레만 읽고, 이미 찾은 가게와 겹치지 않게, 다른 지점은 합치지 않는다.
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const load = () => { delete require.cache[require.resolve('../app/shop-base.js')]; return require('../app/shop-base.js'); };
const S = load(), at = (name, addr, lat = 37.44, lng = 127.13, more) => ({ name, addr, lat, lng, ...more }), R = '경기 성남시 중원구 산성대로 ';
test('같은 가게는 합치고, 다른 지점과 이름이 비슷한 다른 가게는 합치지 않는다', () => {
  const yes = [[at('모란갈비', R + 5), at('모란 갈비', R + 5, 37.4405)], [at('스타벅스 성남시청점', R + 5), at('스타벅스커피 성남시청점', R + 5)], [at('본죽', R + 5), at('본죽 모란역점', R + 5)], [at('할머니국수 본점', R + 5), at('할머니국수', R + 7, 37.4402)]];
  const no = [[at('스타벅스 모란역점', R + 5), at('스타벅스 성남시청점', R + 5)], [at('김밥천국', R + 5), at('김밥나라', R + 5)], [at('할머니국수', R + 5), at('할머니국밥', R + 5)], [at('모란갈비', R + 5), at('모란갈비', R + 90, 37.443)], [at('청계산장', R + 5), at('청계산장2', R + 5)], [at('모란갈비 2호점', R + 5), at('모란갈비', R + 5)], [at('가온', R + 5), at('가온누리 스시', R + 9, 37.4402)], [at('', R + 5), at('', R + 5)]];
  for (const [a, b] of yes) A.ok(S.same(a, b) && S.same(b, a), a.name + ' = ' + b.name);
  for (const [a, b] of no) A.ok(!S.same(a, b) && !S.same(b, a), a.name + ' ≠ ' + b.name);
});
test('이미 찾은 가게만 빠지고 나머지는 모두 남는다', () => {
  const L = [at('모란갈비', R + 5), at('새로운집', R + 6), at('모란갈비', R + 300, 37.45)];
  A.deepEqual(S.fresh(L, [at('모란갈비', R + 5, 37.4401)]).map(x => x.addr), [R + 6, R + 300]); A.equal(S.fresh(L, []).length, 3); A.equal(S.fresh(L, null).length, 3);
  A.deepEqual(S.fresh([at('청계산장', R + 5), at('청계산장식당', R + 7, 37.4402)], [at('청계산장', R + 5)]).map(x => x.name), ['청계산장식당']);
});
test('칸: 둘레에 걸치는 칸만 가까운 차례로', () => {
  const C = S.cells([37.4301, 127.1501], 500).map(c => c[0]); A.equal(C[0], '1871_6357'); A.ok(C.length <= 4);
  A.ok(S.cells([37.43, 127.15], 5000).length < 45);
});
test('읽기: 없는 값은 비워 두고, 번호는 같은 가게면 늘 같다', () => {
  const doc = { '경기 성남시 수정구': { 산성대로: [['모란갈비', 100, 200, 'h', '5'], ['봄', 1, 2, 'a', '7'], ['무엇', 3, 4, 'e', '9']] } }, L = S.read('1870_6355', doc), [g, c, e] = L;
  A.deepEqual([g.name, g.lat, g.lng, g.group, g.catShort, g.addr, g.jb, g.phone], ['모란갈비', 37.401, 127.102, 'food', '한식', '경기 성남시 수정구 산성대로 5', '경기 성남시 수정구', '']);
  A.equal(g.cat, '음식점 > 한식'); A.equal(c.group, 'cafe'); A.equal(e.cat, '음식점'); A.equal(e.catShort, ''); A.equal(new Set(L.map(x => x.id)).size, 3); A.equal(S.read('1870_6355', doc)[0].id, g.id); A.match(g.id, /^b/); A.deepEqual(S.read('1_1', null), []);
});
test('보고 있는 자리의 칸만 받고, 자료가 없어도 멈추지 않는다', async () => {
  const got = []; global.window = { fetch: async u => { got.push(u); if (u.endsWith('index.json')) return { ok: true, json: async () => ({ asOf: '2026-12-26', cells: { 1870: [6355], 1900: [6000] } }) }; return { ok: true, json: async () => ({ '경기 성남시 수정구': { 산성대로: Array.from({ length: 400 }, (_, i) => ['가게' + i, 1000, 1000 + i, i % 2 ? 'a' : 'h', '' + i]) } }) }; } };
  try {
    const T = load(), L = await T.near([37.41, 127.11], 1000, 'food'); A.equal(L.length, 200); A.ok(L.every((x, i) => x.group === 'food' && (!i || x.dist >= L[i - 1].dist)));
    A.deepEqual(got, ['facts/eat/index.json', 'facts/eat/1870_6355.json']); A.equal((await T.near([37.41, 127.11], 1000)).length, T.MAX); A.equal(got.length, 2); A.equal(T.from(), '행정안전부 인허가 자료(12월 26일)');
    global.window.fetch = async () => { throw Error('끊김'); }; const U = load(); A.deepEqual(await U.near([37.41, 127.11], 1000), []); A.deepEqual(await U.near(null, 1000), []);
  } finally { delete global.window; load(); }
});
test('실제 자료: 전화번호가 없고, 칸 이름과 목록이 맞는다', () => {
  const D = path.join(__dirname, '../app/facts/eat'), I = JSON.parse(fs.readFileSync(D + '/index.json', 'utf8')), F = fs.readdirSync(D).filter(f => f !== 'index.json'); let n = 0;
  A.equal(F.length, Object.values(I.cells).flat().length); A.match(I.asOf, /^20\d\d-\d\d-\d\d$/); A.match(I.source, /행정안전부/);
  for (const f of F.filter((_, i) => i % 97 === 0)) { const t = fs.readFileSync(D + '/' + f, 'utf8'); for (const x of S.read(f.replace('.json', ''), JSON.parse(t))) { n++; A.ok(x.name && x.lat > 33 && x.lat < 39 && x.lng > 124 && x.lng < 132, f); } A.doesNotMatch(t, /"0\d{1,2}-?\d{3,4}-?\d{4}"/); }
  A.ok(n > 0);
});
test('화면: 바탕 가게는 목록에서 점수를 묻지 않고, 지도에는 점으로만, 순위에서는 뒤에', () => {
  const c = fs.readFileSync(path.join(__dirname, '../app/priv/core.js'), 'utf8');
  A.match(c, /\(x\.no\|\|x\.base\)&&!big\)return ''/); A.match(c, /n\+\+<40/); A.match(c, /shop=x=>!x\.more&&!x\.base/); A.match(c, /baseIn\(\)/); A.match(c, /filter\(x=>!x\.base&&\(x\.group==='food'/); A.match(fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8'), /shop-base\.js/); A.match(fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8'), /'shop-base\.js'/);
});
