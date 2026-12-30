require('./_page');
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
  const R = T.place([H('a', 115, 112), H('b', 20, 200), H('c', 210, 15)]); A.equal(R.long, true); A.equal(R.mid[0].id, 'a'); A.equal(R.me[0].id, 'b'); A.equal(T.why('me', R.me[0], R.ref), '나는 20분이면 가요');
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

test('매일 다니기에 먼 두 자리는 한 사람 가까이에 있는 집부터 보이고, 짧아졌다는 큰 수 대신 걸리는 시간을 적는다', () => {
  A.deepEqual(T.order({ long: true }), ['me', 'peer', 'mid', 'deal']); A.deepEqual(T.order({ long: false }), T.KEYS);
  A.equal(T.why('me', { me: 10, peer: 545 }, null, '하늘'), '나는 10분이면 가요'); A.equal(T.why('peer', { me: 546, peer: 10 }, null, '하늘'), '하늘은 10분이면 가요');
  A.equal(T.why('me', { me: 13, peer: 52 }, null, '하늘'), '내 출퇴근이 39분 짧아요');
});
test('전세와 월세는 감당할 값 안에서, 갱신과 임대와 유난히 싼 계약을 빼고 고른다', async () => {
  const g = read('app/rent-guide.js'), cutG = (a, b) => { const i = g.indexOf(a); return g.slice(i, g.indexOf(b, i) + b.length); };
  const db = { m11: { d: { r1: [[59.9, [['26.10.01', 3, 30000, 50, 0, 1]]]] }, n: { r1: ['가동', '나'] } }, a11: { d: { r1: [[59.9, [['26.09.01', 3, 50000, 0], ['26.10.01', 4, 45000, 1], ['26.11.01', 5, 20000, 0]]]], r2: [[59.9, [['26.11.01', 5, 30000, 0]]]] } } };
  const w = {}; new Function('window', 'KIND', 'TYPE', 'rentTy', 'file', 'leaseOf', 'oddRent', 'odd', cutG('window.X_rentFair=', '\n};'))(w, { jeon: 1, wol: 1 }, { apt: ['', 'a'] }, () => 'apt', async n => ({ m: null, ...({ 'ma11': db.m11, a11: db.a11 })[n] }), (m, r) => r === 'r2' ? 'g' : '', () => 0, (s, ar, d) => d < 25000 ? 1 : 0);
  const a = { sg: '11', identity: 'r1' }; A.deepEqual(await w.X_rentFair(a, 59.9, 'jeon'), { P: 50000, m: 0, at: '26.09.01' }); A.deepEqual(await w.X_rentFair(a, 59.9, 'wol'), { P: 30000, m: 50, at: '26.10.01' });
  A.equal(await w.X_rentFair({ sg: '11', identity: 'r2' }, 59.9, 'jeon'), null); A.equal(await w.X_rentFair(a, 84, 'jeon'), null);
  A.ok(g.includes('finally{S=was;autoVal=null}'), '예산 셈이 고른 조건을 바꿔 두지 않는다'); A.ok(block.includes('c.dep&&q.P>c.dep') && block.includes('q.m>c.net/2'));
});
test('둘의 중간에서 크게 보면 추천받은 집들이 그대로 이어진다', () => {
  A.ok(core.includes("if(twLive()){followPick();myPlace=null;mapKeep=null;houseMode='two';return}")); A.ok(core.includes("if(houseMode==='two')return twMap();"));
  A.ok(core.includes("...(twLive()?[['two','둘의 중간']]:[])"), '추천이 있을 때만 고를 수 있다');
});

test('차와 대중교통은 미리 고르지 않고, 집마다 잰 것 가운데 빠른 쪽과 그 까닭을 적는다', () => {
  A.deepEqual(T.bestWay({ car: 45, bus: 33 }), { way: 'bus', min: 33 }); A.deepEqual(T.bestWay({ car: 20, bus: 33 }), { way: 'car', min: 20 });
  A.deepEqual(T.bestWay({ car: null, bus: 33 }), { way: 'bus', min: 33 }); A.ok(Number.isNaN(T.bestWay({ car: null, bus: null }).min));
  A.equal(T.waySay({ car: 45, bus: 33, asked: 1, km: 14 }), '차보다 12분 빨라요'); A.equal(T.waySay({ car: 20, bus: 90, asked: 1, km: 9 }), '대중교통보다 1시간 10분 빨라요');
  A.equal(T.waySay({ car: 30, bus: 32, asked: 1, km: 9 }), '대중교통도 비슷해요'); A.equal(T.waySay({ car: 32, bus: 30, asked: 1, km: 9 }), '차도 비슷해요');
  A.equal(T.waySay({ car: 40, bus: null, asked: 1, km: 14 }), '대중교통은 재지 못했어요'); A.equal(T.waySay({ car: 40, bus: null, asked: 0, km: 14 }), '대중교통은 재지 못했어요');
  A.equal(T.waySay({ car: 9, bus: null, asked: 0, km: 3 }), '대중교통은 더 걸릴 거예요'); A.equal(T.waySay({ car: null, bus: 30, asked: 1, km: 9 }), '차 시간은 재지 못했어요');
});
test('대중교통은 차를 이길 수 있는 것만 묻고, 한 번에 중계 서버가 받는 횟수를 넘지 않는다', () => {
  A.equal(T.mayBus({ car: 9, km: 3 }), false); A.equal(T.mayBus({ car: 35, km: 10 }), true); A.equal(T.mayBus({ car: 35, km: 10, asked: 1 }), false); A.equal(T.mayBus({ car: null, km: 3 }), true);
  A.equal(T.mayBus({ car: 40, km: 28 }), true, '급행으로 이길 수 있는 먼 길은 버리지 않는다');
  const n = +/const TWBUS=(\d+)/.exec(block)[1], max = +/const MAX=(\d+)/.exec(read('worker/route/index.js'))[1]; A.ok(n <= max - 4);
  A.ok(!core.includes('data-twway') && !read('app/index.html').includes('twWay'), '이동 방법을 미리 고르는 단추가 없다');
});
