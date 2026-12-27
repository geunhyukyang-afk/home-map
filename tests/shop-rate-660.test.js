// 가게 정보와 평점: 우리터 평점이 앞에 오고, 글이 적으면 점수를 내지 않고, 없는 값은 비운다.
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const S = require('../app/shop-rate.js'), html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
test('목록 줄: 점수는 하나, 별은 이용자가 준 것만', () => {
  const v = { n: 32, rate: 4.1, good: 10, bad: 2, ad: 1 };
  assert.match(S.line({ n: 12, avg: 4.83 }, v), /<b class="srS b">\d\d점<\/b>.*★<\/i>4\.8.*이용자 12명.*블로그 글 32개/);
  assert.match(S.line(null, v), /<b class="srS b">80점<\/b><span>블로그 글 32개/); assert.ok(!S.line(null, v).includes('★'));
  assert.equal(S.line(null, null, null), '');
});
test('글이 적으면 점수 대신 자료 부족이라고 한다', () => {
  const v = { n: 3, rate: null, good: 1, bad: 0, ad: 0 };
  assert.doesNotMatch(S.line(null, v), /<b/);
  assert.match(S.box(null, v, null, {}), /블로그 글 3개 · 점수를 내기엔 자료 부족/);
});
test('값과 시간: 가장 싼 값, 때가 분명한 가게만 영업 중', () => {
  assert.equal(S.priceSay([['ㄱ', 8000], ['ㄴ', 7000]]), '7,000원부터');
  assert.equal(S.priceSay([['ㄱ', 13000]]), '1.3만원'); assert.equal(S.priceSay([]), '');
  const at = h => Date.UTC(2026, 11, 28, h - 9); // 월요일
  assert.equal(S.openNow([690, 1290, []], at(12)), '영업 중');
  assert.equal(S.openNow([690, 1290, []], at(10)), '11:30 영업 시작');
  assert.equal(S.openNow([690, 1290, [1]], at(12)), '오늘 휴무');
  assert.equal(S.openNow(null, at(12)), '');
});
test('가게 창: 주소, 전화, 영업, 메뉴와 값이 나오고 출처와 날짜는 접힌다', () => {
  const h = S.box(null, null, { menu: [['칼국수', 8000]], menuAt: '2026-09-30', info: { t: '11:00~21:00', o: [660, 1260, []] }, infoAt: '2026-12-28' }, { addr: '서울 송파구 백제고분로 42', phone: '02-420-1111', url: 'https://place.map.kakao.com/1' });
  for (const t of ['주소', 'tel:024201111', '11:00~21:00', '칼국수', '8,000원', '<details', '2026.09.30', '2026.12.28']) assert.ok(h.includes(t), t);
  assert.doesNotMatch(h, /<details[^>]*open/);
  assert.doesNotMatch(S.box(null, null, null, { addr: 'x' }, 'info'), /영업|메뉴<\/dt>/);
  assert.ok(!S.box(null, null, null, { addr: '<img onerror=1>' }).includes('<img'));
});
test('착한가격업소 자료의 지역 이름으로 바꾼다', () => {
  const have = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '../app/facts/cost/good/index.json'), 'utf8')).areas);
  for (const a of ['서울 송파구 석촌동 1', '경기 수원시 팔달구 1', '부산 수영구 1', '제주특별자치도 제주시 1', '전북특별자치도 전주시 완산구 1']) assert.ok(have.includes(S.area(a)), a + ' ' + S.area(a));
  assert.equal(S.spot('서울 송파구 석촌호수로 100 1층'), '석촌호수로 100');
});
test('화면에 붙어 있고 저장하지 않는다', () => {
  const src = fs.readFileSync(path.join(__dirname, '../app/shop-rate.js'), 'utf8');
  assert.match(html, /shop-photos\.js"><\/script><script src="shop-rate\.js"/);
  assert.match(fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8'), /'shop-rate\.js'/);
  assert.doesNotMatch(src, /localStorage|sessionStorage|indexedDB/); assert.match(src, /no-store/);
});
test('사진 카드: 평점 줄과 영업·거리 줄을 나누고, 자료 글은 읽기 좋게 띄운다', () => {
  assert.match(S.card(null, { n: 31, rate: 4.5 }, null, '216m'), /srL1.*86점.*블로그 글 31개.*srL2">216m/);
  assert.equal(S.neat('11:30~21:30- 준비시간(평일) 15:30~17:00- 마지막 주문 21:00'), '11:30~21:30 · 준비시간(평일) 15:30~17:00 · 마지막 주문 21:00');
  assert.equal(S.neat('가능요금 (무료)'), '가능 · 요금 (무료)'); assert.equal(S.neat(null), '');
});
test('점수순: 많은 사람이 좋다고 한 곳이 앞, 한 명이 준 5점은 앞지르지 못한다', () => {
  const L = [['a', null, { n: 40, rate: 4.2 }], ['b', { n: 1, avg: 5 }, null], ['c', null, { n: 4, rate: null }], ['d', null, { n: 20, rate: 4.6 }]].map(([id, u, v]) => ({ id, s: S.score(u, v) }));
  assert.deepEqual(L.sort((a, b) => b.s[0] - a.s[0] || b.s[1] - a.s[1] || b.s[2] - a.s[2]).map(x => x.id), ['d', 'a', 'b', 'c']);
  assert.equal(S.points(null, { n: 4, rate: null }), null); assert.equal(S.points(null, null), null); assert.ok(S.points({ n: 9, avg: 5 }, null) <= 100);
});

test('참고 점수에는 셈한 날과 방법이 붙는다', () => assert.match(S.box(null, { n: 31, rate: 4.5, good: 20, bad: 2 }, null, {}), /앱이 셈한 값이에요.*20\d\d년 \d+월 \d+일에 셌고/));
