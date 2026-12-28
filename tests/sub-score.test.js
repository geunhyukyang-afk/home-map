// 청약 가점 계산 시험 (주택공급에 관한 규칙 별표1, 84점 만점)
// 실행: node --test tests/sub-score.test.js
const test = require('node:test'), A = require('node:assert/strict'), S = require('../app/sub-score.js');

test('무주택 기간: 0점·1년 미만·매년 +2·15년 이상 32점', () => {
  A.equal(S.noHousePts(-1), 0);          // 유주택 · 만 30세 미만 미혼
  A.equal(S.noHousePts(null), 0);
  A.equal(S.noHousePts(0), 2);           // 1년 미만
  A.equal(S.noHousePts(0.9), 2);
  A.equal(S.noHousePts(1), 4);
  A.equal(S.noHousePts(2), 6);
  A.equal(S.noHousePts(3), 8);
  A.equal(S.noHousePts(14), 30);
  A.equal(S.noHousePts(15), 32);
  A.equal(S.noHousePts(30), 32);
});

test('부양가족 수: 0명 5점부터 6명 이상 35점', () => {
  A.deepEqual([0, 1, 2, 3, 4, 5, 6, 9].map(S.familyPts), [5, 10, 15, 20, 25, 30, 35, 35]);
});

test('청약통장 가입기간: 6개월 미만 1점부터 15년 이상 17점', () => {
  A.equal(S.acctPts(0.2), 1);
  A.equal(S.acctPts(0.5), 2);
  A.equal(S.acctPts(0.9), 2);
  A.equal(S.acctPts(1), 3);
  A.equal(S.acctPts(2), 4);
  A.equal(S.acctPts(14), 16);
  A.equal(S.acctPts(15), 17);
  A.equal(S.acctPts(20), 17);
});

test('배우자 통장: 가입기간의 50% 기준 점수표(1년 미만 1점·1~2년 2점·2년 이상 3점), 합은 17점 한도', () => {
  A.equal(S.spousePts(null), 0);
  A.equal(S.spousePts(0.25), 1);    // 배우자 1년 미만 → 6개월 미만 → 1점
  A.equal(S.spousePts(0.9), 1);
  A.equal(S.spousePts(1), 2);      // 배우자 1년 이상 2년 미만 → 6개월~1년 미만 → 2점
  A.equal(S.spousePts(1.9), 2);
  A.equal(S.spousePts(2), 3);      // 배우자 2년 이상 → 1년 이상 → 3점(최대)
  A.equal(S.spousePts(15), 3);
  const r = S.score({ noHouse: 2, family: 1, acct: 3, spouse: 15 });
  A.equal(r.acct, 8);              // 3년 5점 + 배우자 15년 3점
  const r2 = S.score({ noHouse: 15, family: 6, acct: 14, spouse: 5 });
  A.deepEqual([r2.nohouse, r2.family, r2.acct, r2.total, r2.max], [32, 35, 17, 84, 84]); // 통장 합 16+3 → 17
});

test('합계: 84점 만점', () => {
  const r = S.score({ noHouse: 5, family: 2, acct: 6 });
  A.deepEqual(r, { nohouse: 12, family: 15, acct: 8, total: 35, max: 84 });
});

test('납입 횟수·매달 넣는 돈: 예상 공공 인정액 = min(월 납입액, 25) × 횟수, 1년 뒤는 +12회', () => {
  A.equal(typeof S.acctEstimate, 'function');
  A.deepEqual(S.acctEstimate(120, 25), { per: 25, total: 3000, afterYear: 132 });
  A.deepEqual(S.acctEstimate(120, 10), { per: 10, total: 1200, afterYear: 132 });
  A.deepEqual(S.acctEstimate(100, 30), { per: 25, total: 2500, afterYear: 112 }); // 25만 원 넘는 몫은 인정 안 함
  A.deepEqual(S.acctEstimate(60, 0), { per: 0, total: 0, afterYear: null });     // 월 납입액 0이면 1년 뒤 횟수 없음
});

test('납입 횟수·매달 넣는 돈: 하나라도 없으면 짐작하지 않고 null', () => {
  A.equal(S.acctEstimate(120, null), null);
  A.equal(S.acctEstimate(null, 25), null);
  A.equal(S.acctEstimate(null, null), null);
  A.equal(S.acctEstimate('', 25), null);
  A.equal(S.acctEstimate(undefined, undefined), null);
  A.equal(S.acctEstimate(-1, 25), null);
  A.equal(S.acctEstimate(120, -5), null);
  A.equal(S.acctEstimate(NaN, 25), null);
  A.deepEqual(S.acctEstimate('120', '25'), { per: 25, total: 3000, afterYear: 132 }); // 입력칸 문자열도 받음
});

test('미성년 때 가입한 기간: 2023년까지 최대 2년, 2024년부터와 합쳐 최대 5년만 인정한다(규칙 제10조 제6항)', () => {
  const m = (j, b, n) => S.acctMonths(j, b, n);
  A.equal(m('2015-01', '1990-05-01', '2026-12'), 143);              // 성인이 된 뒤 가입: 그대로
  A.equal(m('2010-01', '2000-01-10', '2026-12'), 24 + (2026 - 2019) * 12 + 11); // 2023년까지 미성년 9년 → 2년
  A.equal(m('2018-01', '2010-01-10', '2026-12'), 24 + 35);           // 2년 + 2024년부터 2년 11개월
  A.equal(m('2018-01', '2010-01-10', '2028-12'), 60);                // 합쳐 5년에서 멈춘다
  A.equal(m('2025-01', '2015-01-10', '2026-12'), 23);
  A.equal(m('2015-01', '', '2026-12'), 143);                         // 생일을 모르면 줄이지 않는다
  A.equal(m('2027-01', '2000-01-01', '2026-12'), null);
});

test('청약통장: 생년월일을 모르면 가입 기간만 보이고 점수는 내지 않는다', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../app/index.html'), 'utf8');
  const a = html.indexOf('function acctJoinMonths(ym){'), src = html.slice(a, html.indexOf("document.addEventListener('input'", a));
  const show = birth => new Function('window', 'PRO', 'iAm', 'esc', src + ";return acctJoinHTML('2015-03')")({ HCSubScore: require('../app/sub-score.js') }, { birth }, () => '가', x => x);
  A.match(show({}), /가입 기간 \d+년/); A.doesNotMatch(show({}), /\/17점/); A.match(show({}), /data-myed="s0"/);
  A.match(show({ 가: '1990-01-01' }), /가점 \d+\/17점/);
});

test('무주택 기간 기산: 만 30세·30세 전 혼인신고일·처분일·유주택(별표1 1호가목3)', () => {
  const I = S.noHouseInfo;
  // 1994-11-04생 미혼 → 만 30세가 되는 날 2024-11-04부터 2026-12-28까지 25개월 → 2년 이상~3년 미만 → 6점
  A.deepEqual(I({ birth: '1994-11-04', asOf: '2026-12-28' }), { months: 25, pts: 6, start: '2024-11-04', by: 'age30' });
  // 1996-05-10생, 30세 전 혼인신고 2025-02-14 → 22개월 → 1년 이상~2년 미만 → 4점
  A.deepEqual(I({ birth: '1996-05-10', reg: '2025-02-14', married: true, asOf: '2026-12-28' }), { months: 22, pts: 4, start: '2025-02-14', by: 'marriage' });
  // 1994-05-10생: 만 30세가 되는 날(2024-05-10)이 지난 뒤 2025-10-01에 혼인신고 → 그래도 만 30세가 되는 날부터 → 31개월 → 6점
  A.deepEqual(I({ birth: '1994-05-10', reg: '2025-10-01', married: true, asOf: '2026-12-28' }), { months: 31, pts: 6, start: '2024-05-10', by: 'age30' });
  // 집을 2025-06-01에 처분 → 처분일부터 18개월 → 4점
  A.deepEqual(I({ birth: '1994-11-04', dispose: '2025-06-01', asOf: '2026-12-28' }), { months: 18, pts: 4, start: '2025-06-01', by: 'dispose' });
  // 지금 주택(분양권 포함) 소유 → 0점
  A.deepEqual(I({ birth: '1994-11-04', owned: true, asOf: '2026-12-28' }), { months: -1, pts: 0, start: '', by: 'owned' });
  // 2000-01-01생 미혼(30세 전) → 0점
  A.equal(I({ birth: '2000-01-01', asOf: '2026-12-28' }).pts, 0);
  A.equal(I({ birth: '2000-01-01', asOf: '2026-12-28' }).by, 'before');
  // 혼인했는데 혼인신고일을 모르면 30세 전 결혼인지 알 수 없어 null
  A.equal(I({ birth: '1996-05-10', married: true, asOf: '2026-12-28' }), null);
  A.equal(I({ asOf: '2026-12-28' }), null);
  // 2월 29일생: 30세가 되는 해에 2월 29일이 없으면 2월 28일로 본다.
  A.equal(I({ birth: '2004-02-29', asOf: '2034-03-01' }).start, '2034-02-28');
});

test('부양가족 자동 몫: 배우자 1명(분리 세대 포함) + 함께 사는 미혼 자녀', () => {
  A.equal(S.familyBase({ married: true, minorKids: 0 }), 1);
  A.equal(S.familyBase({ married: false, minorKids: 2 }), 2);
  A.equal(S.familyBase({ married: true, minorKids: 2 }), 3);
  A.equal(S.familyBase({}), 0);
});

test('인정 납입 횟수 상한: 순차납입횟수·미성년 60회 한도로 자른다(제10조 제4항)', () => {
  A.deepEqual(S.acctEstimate(120, 25, 35), { per: 25, total: 875, afterYear: 47 });  // 2024-01 가입(35개월)에 120회 → 35회만
  A.deepEqual(S.acctEstimate(20, 25, 35), { per: 25, total: 500, afterYear: 32 });    // 상한보다 적으면 그대로
  A.deepEqual(S.acctEstimate(120, 25), { per: 25, total: 3000, afterYear: 132 });     // 상한을 안 주면 전과 같다
});

test('인정 납입 횟수 상한(acctCountCap, 제10조 제4항): 성인은 가입월부터 이번 달까지, 미성년은 2023년까지 24회·합계 60회', () => {
  A.equal(S.acctCountCap('2015-03', '1994-11-04', '2026-12'), 142); // 2015-03~2026-12 = 142개월
  A.equal(S.acctCountCap('2024-01', '1990-01-01', '2026-12'), 36);
  A.equal(S.acctCountCap('2016-01', '2005-01-10', '2026-12'), 60);  // 미성년 96개월→24회 + 2024년 이후 36개월
  A.equal(S.acctCountCap('2018-01', '2010-01-10', '2026-12'), 60);  // 합계 60회에서 멈춤
  A.equal(S.acctCountCap('2015-03', '', '2026-12'), 142);           // 생일을 모르면 줄이지 않는다
  A.equal(S.acctCountCap('2027-01', '2000-01-01', '2026-12'), null);
});
