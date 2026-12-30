require('./_page');
// 살기 어때요: 가까운 것과 아쉬운 점을 자료로만 말하고, 소리는 짐작이라고 적는다.
const test = require('node:test'), A = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const L = require('../app/live.js'), read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const calm = [0, 0, 0, 0, 0], life = [60, 20, 0, 3, 4, 2, 2, 3, 0];

test('소리: 도로변지역(차로 수 × 10m, 고속도로 150m)과 철길, 술집으로 어림한다', () => {
  A.equal(L.sound([0, 70, 8, 0, 0], life).lv, 2); A.equal(L.sound([0, 70, 6, 0, 0], life).lv, 1); A.equal(L.sound([0, 130, 6, 0, 0], life).lv, 0);
  A.equal(L.sound([150, 0, 0, 0, 0], life).lv, 2); A.equal(L.sound([0, 0, 0, 60, 0], life).lv, 2); A.equal(L.sound([0, 0, 0, 0, 3], life).lv, 1);
  A.equal(L.sound(calm, [60, 20, 6, 3, 4, 2, 2, 3, 0]).why[0].k, '술집과 노래방');
  A.equal(L.soundSay(L.sound([0, 40, 8, 0, 0], life)), '왕복 8차로 큰길이 가까워 시끄러울 수 있어요'); A.equal(L.soundSay(L.sound([0, 0, 0, 120, 0], life)), '철길 소리가 조금 들릴 수 있어요');
});
test('자료가 없으면 조용하다고도 상권이 멀다고도 하지 않는다', () => {
  A.equal(L.sound(null, life), null); A.equal(L.quietFit(null, life), null); A.equal(L.shopFit(null), null); A.equal(L.sum({}).known, false);
  A.equal(L.sum({ life }).good.some(x => x.k === '소리'), false);
});
test('편한 점은 세 줄까지, 소리는 좋든 나쁘든 늘 보인다', () => {
  const s = L.sum({ life, noise: calm, fac: ['헬스장', '보육시설', '노인정'], stn: 5 });
  A.deepEqual(s.good.map(x => x.k), ['역', '소리', '단지'], '흔한 마트보다 이 단지만의 점이 먼저다'); A.equal(L.sum({ life: [20, 5, 0, 0, 4, 2, 2, 9, 0], noise: calm }).good[1].t, '마트, 병원, 약국이 모두 가까워요'); A.equal(s.bad.length, 0); A.match(s.good[1].t, /편일 거예요$/);
  const n = L.sum({ life, noise: [0, 30, 8, 0, 0], slope: { steep: true }, stn: 5 }); A.deepEqual(n.bad.map(x => x.k), ['소리']);
  const m = L.sum({ life, noise: [0, 0, 0, 120, 0], slope: { steep: true }, stn: 5 }); A.deepEqual(m.bad.map(x => x.k), ['오르막', '소리']);
  A.deepEqual(L.nice(['관리사무소', '골프장', '헬스장', '보육시설']), ['헬스장', '골프 연습장', '어린이집']);
});
test('상권 가까운 곳은 장보기, 병원, 약국이 모두 가까울 때만', () => {
  A.equal(L.shopFit(life), true); A.equal(L.shopFit([60, 20, 0, 3, 4, 2, 20, 3, 0]), false); A.equal(L.shopFit([60, 20, 0, 3, 0, 2, 2, 3, 0]), false); A.equal(L.shopFit([60, 20, 0, 3, 0, 2, 2, 3, 10]), true); A.equal(L.shopFit([20, 5, 0, 0, 4, 2, 2, 3, 0]), false, '밥집과 카페가 적으면 상권이라 하지 않는다');
});
test('목록의 짧은 말은 둘까지이고 모르면 적지 않는다', () => {
  A.deepEqual(L.tags(life, calm), ['조용한 편', '상권 가까움']); A.deepEqual(L.tags(life, [0, 30, 8, 0, 0]), ['소리 날 수 있음', '상권 가까움']); A.deepEqual(L.tags(null, null), []);
});
test('화면: 짐작이라고 밝히고, 모르는 것은 확인 안 됨이라고 적고, 집 창 세 곳에 모두 있다', () => {
  const h = read('app/home-facts.js'), c = read('app/priv/core.js');
  A.ok(h.includes('소리를 잰 값이 아니라 거리로 한 짐작이에요') && h.includes("row('층간소음','<em>확인 안 됨</em>'") && h.includes('공공 자료에 없어요. 집을 볼 때 물어보세요.'));
  for (const f of ['app/priv/core.js', 'app/priv/finder.js', 'app/rent-guide.js']) A.ok(read(f).includes('X_live?.('), f);
  A.ok(c.includes("LIVEW=[[0,'상관없음'],[1,'조용한 곳'],[2,'상권 가까운 곳'],[3,'둘 다']]")); A.ok(read('app/index.html').includes('src="live.js"') && read('app/sw.js').includes("'live.js'"));
});
test('마트는 누구나 아는 이름만 부른다', () => {
  const t = m => L.sum({ life, mart: m }).good.find(x => x.k === '장보기')?.t || L.sum({ life, mart: m }).good[0].t; A.equal(t('롯데쇼핑롯데슈퍼쌍문점주'), '롯데슈퍼가 가까워 장보기 편해요'); A.equal(t('농협하나로마트 방학점'), '하나로마트가 가까워 장보기 편해요'); A.equal(t('경동종합상사').includes('경동'), false);
});
test('동이 많은 단지는 큰길 쪽 동을 따로 말한다', () => {
  const s = L.sum({ life, noise: [0, 170, 6, 0, 0], dong: 28 }); A.match(s.good.find(x => x.k === '소리').t, /^큰길 쪽 동만 아니면/);
});
