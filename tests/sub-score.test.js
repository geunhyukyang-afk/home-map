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
