// 집 두 곳 비교 링크
// 실행: node --test tests/compare.test.js
const NAME=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/manifest.json'),'utf8')).name;
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../app/compare.js'), dir = path.join(__dirname, '../app/nat'), js = fs.readFileSync(path.join(__dirname, '../app/compare.js'), 'utf8'), page = fs.readFileSync(path.join(__dirname, '../app/compare.html'), 'utf8');
const memo = new Map(), get = async p => { if (!memo.has(p)) { const f = path.join(dir, p + '.json'); memo.set(p, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : null); } return memo.get(p); };
const now = new Date(2026, 11, 26), base = 'https://example.com/home-map/app/?home=x&rent=y#z';
const one = { home: 'n0d20815', area: '41463', size: 59.958 }, two = { home: 'n0005dc607cb57c487f768d2575b9647a', area: '11410', size: 46.28 };

test('링크에는 공개 단지 번호, 시군구 번호, 면적만 담기고 그대로 되읽힌다', () => {
  const url = C.link(base, { ...one, budget: 9, memo: '메모' }, two), q = new URL(url);
  A.deepEqual([...q.searchParams.keys()], ['a', 'b']); A.equal(q.hash, ''); A.ok(!/9$|메모|rent|home=/.test(url));
  A.deepEqual(C.read(url), [one, two]);
});

test('한 집만 물을 수 있고, 두 번째 집이 깨진 링크는 한 집 링크로 읽지 않는다', () => {
  const url = C.link(base, one); A.deepEqual([...new URL(url).searchParams.keys()], ['a']); A.deepEqual(C.read(url), [one]);
  A.deepEqual(C.read(url + '&b=x'), [one, null]); A.equal(C.link(base, { ...one, size: 0 }), '');
  A.equal(C.answer([{ name: '가', size: 59 }], ['볼까'], 'u'), `[${NAME}] 내 답이에요\n볼까: 가 (전용 59㎡)\nu`);
});

test('보이는 면적은 한 자리로 자르고, 두 집이 같은 글이 되면 그대로 적는다', () => {
  A.match(C.answer([{ name: '가', size: 59.9917 }], ['볼까'], 'u'), /가 \(전용 59\.9㎡\)/);
  A.match(C.answer([{ name: '가', size: 59.91 }, { name: '가', size: 59.98 }], ['볼까', '뺄까'], 'u'), /59\.91㎡[\s\S]*59\.98㎡/);
});

test('가까운 역은 미리 계산한 걷는 시간에서만 적고, 없으면 비운다', () => {
  const W = { st: [['불암산', 0, 1, 2]], at: { '37.1,127.1': [0, 3] } };
  A.equal(C.stationOf({ ll: [37.1, 127.1], spot: 1 }, W), '불암산역 걸어서 3분'); A.equal(C.stationOf({ ll: [37.1, 127.1], spot: 2 }, W), '불암산역 걸어서 약 3분');
  A.equal(C.stationOf({ ll: [1, 2] }, W), ''); A.equal(C.stationOf({}, null), '');
});

test('규제지역 아파트에만 2년 실거주 의무를 적는다', () => {
  globalThis.HMLoan = require('../app/loan.js');
  try { A.deepEqual([['11350', '아파트'], ['11350', '빌라'], ['28110', '아파트']].map(([sg, ty]) => C.mustLive({ sg, ty })), [true, false, false]); } finally { delete globalThis.HMLoan; }
});

test('같은 집 두 번, 잘못된 번호, 없는 면적은 링크를 만들지 않고 읽지도 않는다', () => {
  A.equal(C.link(base, one, one), ''); A.equal(C.link(base, one, null), ''); A.equal(C.link(base, one, { ...two, size: undefined }), ''); A.equal(C.link(base, one, { ...two, home: 'legacy' }), '');
  A.ok(C.link(base, one, { ...one, size: 84.9 }));
  // 만드는 쪽과 읽는 쪽의 면적 상한이 같다
  A.equal(C.link(base, one, { ...two, size: 1501 }), ''); A.equal(C.read(C.link(base, one, { ...two, size: 1500 }))[1].size, 1500);
  for (const bad of ['', '?a=x&b=y', '?a=n0d20815-41463-0&b=n0d20815-41463-59', '?a=<img>&b=1']) A.ok(C.read('https://e.com/c' + bad).some(x => !x));
});

test('실제 자료에서 아파트, 빌라, 오피스텔을 찾아 앱과 같은 값과 계약일을 낸다', async () => {
  const index = await get('index');
  for (const [k, ty] of [['', '아파트'], ['u', '아파트'], ['v', '빌라'], ['o', '오피스텔']]) {
    const L = (await get(k + 0)) || []; for (const a of [L[0], L.at(-1)].filter(Boolean)) {
      const h = await C.find({ home: a.id, area: a.sg, size: a.ar }, get, now);
      A.equal(h.ty, ty); A.ok(h.name); A.ok(h.p.won > 0 && a.tr.some(t => t[0] === h.p.day && t[2] === h.p.won));
    }
  }
  A.ok(Object.keys(index.d).length);
  A.equal((await C.find({ ...one, size: 12.3 }, get, now)).bad, 'size'); A.equal((await C.find({ ...one, home: 'n0000000' }, get, now)).bad, 'home'); A.equal((await C.find({ ...one, area: '99999' }, get, now)).bad, 'home');
});

test('값: 중개 거래가 먼저, 여섯 달 안에 없으면 직거래를 밝히고 쓴다', () => {
  A.deepEqual(C.price([['26.12.01', 3, 9000, 1], ['26.11.01', 5, 20000], ['26.11.01', 7, 21000]], now), { won: 21000, day: '26.11.01', floor: 7, direct: false, many: true });
  A.equal(C.price([['26.12.01', 3, 9000, 1], ['25.11.01', 5, 20000]], now).direct, true); A.equal(C.price([], now), null);
});

test('답 글에는 두 집의 이름, 면적, 답만 담기고, 하나도 고르지 않으면 비어 있다', () => {
  const H = [{ name: '가', size: 59 }, { name: '나', size: 84 }];
  A.equal(C.answer(H, ['', ''], 'u'), ''); A.equal(C.answer(H, ['볼까', '뺄까'], 'u'), `[${NAME}] 내 답이에요\n볼까: 가 (전용 59㎡)\n뺄까: 나 (전용 84㎡)\nu`);
  // 고르지 않은 집과 볼 수 없는 집도 적는다. 볼 수 없는 집만 있으면 보낼 답이 없다
  A.equal(C.answer(H, ['볼까', ''], 'u'), `[${NAME}] 내 답이에요\n볼까: 가 (전용 59㎡)\n나 (전용 84㎡): 아직 안 골랐어요\nu`);
  A.match(C.answer([H[0], { ...H[1], bad: 'size' }], ['뺄까', ''], 'u'), /뺄까: 가 .*\n나 \(전용 84㎡\): 거래 자료가 없어요/);
  A.match(C.answer([{ bad: 'home' }, H[1]], ['', '볼까'], 'u'), /첫 번째 집: 찾지 못했어요\n볼까: 나/); A.match(C.answer([H[0], { bad: 'net' }], ['볼까', ''], 'u'), /두 번째 집: 불러오지 못했어요/);
  A.equal(C.answer([H[0], { bad: 'size', name: '나', size: 84 }], ['', '볼까'], 'u'), '');
});

test('비교 화면은 로그인, 저장, 바깥 주소를 쓰지 않는다', () => {
  A.ok(!/localStorage|sessionStorage|indexedDB|cookie|firebase|sendBeacon|https?:/i.test(js.replace(/\/\/.*$/gm, '')));
  A.deepEqual([...page.matchAll(/<script[^>]*>/g)].map(m => m[0]), ['<script src="rules.js">', '<script src="loan.js">', '<script src="compare.js">']); A.ok(page.includes("default-src 'self'"));
});
