const test = require('node:test'), A = require('node:assert/strict'), W = require('../app/weather-food.js');
const ms = s => Date.parse(s + ':00+09:00'), now = ms('2026-12-27T20:30'), LL = [37.5444, 127.0374];
const doc = v => ({ at: '2026-12-27T20:00:00+09:00', hours: ['2026122721', '2026122800', '2026122812'], cells: { '150_508': v } });
test('가까운 때와 칸의 예보를 고르고, 없으면 비운다', () => {
  const D = doc([[-2, 4, 3, 70], null, [9, 1, 0, 0]]), w = W.at(D, LL, 0, now);
  A.equal(w.line, '눈 오고 -2도'); A.equal(w.day, '눈 오는 날'); A.equal(w.hour, 21);
  A.equal(W.at(D, LL, ms('2026-12-28T13:00'), now).line, '맑고 9도'); A.equal(W.at(D, LL, ms('2026-12-28T00:00'), now), null); A.equal(W.at(D, LL, ms('2026-12-28T18:00'), now), null);
  A.equal(W.at(D, [37.76, 127.0374], 0, now).t, -2); A.equal(W.at(D, [35.1, 129], 0, now), null);
  A.equal(W.at(D, LL, 0, now + 30 * 3600000), null); for (const x of [null, {}, { hours: [] }]) A.equal(W.at(x, LL, 0, now), null); A.equal(W.at(D, null, 0, now), null);
});
test('날씨 갈래', () => {
  for (const [v, k] of [[[0, 1, 0, 0], 'cold'], [[12, 1, 0, 0], 'cool'], [[20, 1, 0, 0], 'mild'], [[30, 1, 0, 0], 'hot'], [[5, 4, 1, 90], 'coldrain'], [[20, 4, 1, 90], 'rain'], [[28, 4, 4, 90], 'hotrain'], [[1, 4, 2, 90], 'snow']]) A.equal(W.kindOf(v), k);
  for (const k in W.FIT) { A.ok(W.DAY[k]); W.FIT[k].forEach(f => A.ok(W.FOOD[f], f)); }
});
test('음식은 날마다 차례가 바뀌고, 맛집은 받은 차례대로 고른다', () => {
  const w = { kind: 'cold' }, a = W.foods(w, 3, now), b = W.foods(w, 3, now + 86400000); A.equal(a.length, 3); A.notDeepEqual(a, b); A.deepEqual(W.foods(w, 3, now + 60000), a); A.deepEqual(W.foods(null), []);
  const L = [{ name: '가', cat: '음식점 > 한식 > 국밥' }, { name: '나', cat: '음식점 > 카페' }, { name: '다 순대국밥', cat: '음식점 > 한식' }], P = W.pick(L, w, 3, now);
  A.deepEqual(P.map(f => f.name), ['국밥']); A.deepEqual(P[0].places.map(x => x.name), ['가', '다 순대국밥']); A.deepEqual(W.pick([], w), []);
  const kal = { id: 'kal' }; A.ok(W.sells({ cat: '음식점 > 한식 > 국수' }, kal)); A.ok(!W.sells({ name: '하노이 쌀국수', cat: '음식점 > 베트남음식' }, kal)); A.ok(!W.sells({ cat: '음식점 > 한식 > 갈비탕' }, { id: 'gogi' }));
});
