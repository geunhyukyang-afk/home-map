// 둘의 중간에서 집 찾기: 갈래 나누는 셈과, 상대 직장을 드러내지 않는 약속.
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const T = require('../app/two-home.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const core = read('app/priv/core.js'), block = core.slice(core.indexOf('// ── 둘의 중간에서 집 찾기 ──'), core.indexOf('function renderApt(){'));
const H = (id, me, peer, o = {}) => ({ id, sg: id, dong: id, me, peer, P: 50000, ar: 60, stn: 5, yr: 2000, ...o });

test('오르내림: 10m가 안 되면 평지, 8% 넘게 기울면 가파르다, 자료가 없으면 모른다', () => {
  A.equal(T.slope([3, 6, 3, 4]).t, '평지'); A.equal(T.slope([20, 22, 2, 6]).t, '오르막'); A.equal(T.slope([20, 22, 2, 12]).t, '가파른 오르막');
  A.equal(T.slope([-15, 1, 16, 5]).t, '내리막'); A.equal(T.slope([2, 20, 18, 5]).t, '언덕길'); A.equal(T.slope([5, 9, 2, 5, 7]).stop, 7);
  A.equal(T.slope(null), null); A.equal(T.slopeFit(undefined, 1), null); A.equal(T.slopeFit([20, 22, 2, 12], 1), false); A.equal(T.slopeFit([20, 22, 2, 6], 2), false); A.equal(T.slopeFit(undefined, 0), true);
});
test('네 갈래: 비슷한 곳, 더 가는 대신 얻는 곳, 내 쪽, 상대 쪽이 겹치지 않는다', () => {
  const R = T.place([H('a', 30, 32), H('b', 33, 40), H('c', 50, 32, { P: 38000 }), H('d', 10, 55), H('e', 56, 12), H('f', 70, 20)]);
  A.equal(R.mid[0].id, 'a'); A.equal(R.deal[0].id, 'c'); A.equal(R.me[0].id, 'd'); A.equal(R.peer[0].id, 'e');
  const all = T.KEYS.flatMap(k => R[k].map(h => h.id)); A.equal(new Set(all).size, all.length);
  A.equal(T.why('deal', R.deal[0], R.ref, '하늘'), '나는 20분 더 가고 1억 2,000만 싸요'); A.equal(T.why('peer', R.peer[0], R.ref, '하늘'), '하늘 출퇴근이 44분 짧아요');
});
test('타협은 더 가는 만큼 얻는 것이 있어야 한다', () => {
  A.equal(T.place([H('a', 30, 32), H('c', 55, 32, { P: 46000 })]).deal.length, 0, '23분 더 가고 8% 싼 곳은 타협이 아니다');
});
test('월세는 보증금과 월세가 모두 더 들지 않을 때만 싸다고 한다', () => {
  const r = H('r', 30, 30, { P: 20000, mon: 100 });
  A.equal(T.gain(H('x', 1, 1, { P: 10000, mon: 150 }), r), null); A.equal(T.gain(H('y', 1, 1, { P: 15000, mon: 70 }), r).t, '월세가 30만 싸요');
});
test('시간을 모르는 집은 넣지 않고, 모두 너무 멀면 멀다고 알린다', () => {
  A.equal(T.place([H('a', NaN, 20)]).n, 0);
  const R = T.place([H('a', 115, 112), H('b', 20, 200), H('c', 210, 15)]); A.equal(R.long, true); A.equal(R.mid[0].id, 'a'); A.equal(R.me[0].id, 'b'); A.equal(T.why('me', R.me[0], R.ref), '내 출퇴근이 3시간 짧아요');
  A.equal(T.place([H('a', 30, 30)]).long, false);
});
test('두 자리 가까이와 가운데 동네를 모두 담아 시간을 물어본다', () => {
  const km = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), towns = [...Array(60)].map((_, i) => ({ sg: 's' + i, ll: [0, i] })), P = T.pool(towns, [0, 10], [0, 40], km, 18).map(t => t.sg);
  A.ok(P.includes('s10') && P.includes('s40') && P.includes('s25')); A.ok(P.length <= 18);
});
test('상대 직장은 이름도 자리도 적지 않고, 받은 시간은 저장하지 않는다', () => {
  A.ok(block.includes("n:'직장',src:'job'") && block.includes('seenPoint(w)'), '보여도 되는 직장만 쓰고 이름은 직장이라고만 한다');
  A.ok(block.includes('상대 직장은 가려져 있어 쓰지 않아요'));
  A.equal(/store\.set\([^)]*TW\.res/.test(block), false); A.ok(block.includes('지금 나온 매물이 아니라 실거래 값이에요'));
});
test('고른 집 종류의 자료를 쓰고, 1층 값은 층을 함께 적으며, 연 집에도 두 사람의 시간이 이어진다', () => {
  A.ok(block.includes("side('v','빌라',def.vn)") && block.includes("side('o','오피스텔',def.on)") && block.includes("data-rank-of=\"'+kindOf(a)+'\""));
  A.ok(block.includes("twFloor(a)<=1?' · '+(twFloor(a)<0?'지하':'1층')")); A.ok(read('app/home-facts.js').includes("(window.X_twIn?.(a)||'')+"));
});
