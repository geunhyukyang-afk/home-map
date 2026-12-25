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

test('배우자 통장 50% 최대 3점, 통장 점수 합은 17점 한도', () => {
  A.equal(S.spousePts(null), 0);
  A.equal(S.spousePts(1), 1);     // 3점의 50% → 1
  A.equal(S.spousePts(5), 3);     // 7점의 50% → 3
  A.equal(S.spousePts(15), 3);    // 17점의 50% → 8 → 최대 3
  const r = S.score({ noHouse: 2, family: 1, acct: 3, spouse: 15 });
  A.equal(r.acct, 8);             // 5 + 3
  const r2 = S.score({ noHouse: 15, family: 6, acct: 14, spouse: 5 });
  A.deepEqual([r2.nohouse, r2.family, r2.acct, r2.total, r2.max], [32, 35, 17, 84, 84]); // 통장 합 16+3 → 17
});

test('합계: 84점 만점', () => {
  const r = S.score({ noHouse: 5, family: 2, acct: 6 });
  A.deepEqual(r, { nohouse: 12, family: 15, acct: 8, total: 35, max: 84 });
});
