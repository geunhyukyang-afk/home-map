// app/sub-score.js — 공식 청약 가점 계산 (주택공급에 관한 규칙 별표1, 84점 만점)
// 무주택 기간(32점) + 부양가족 수(35점) + 청약통장 가입기간(17점).
// 배우자 통장: 배우자 가입기간의 50%에 해당하는 기간으로 점수표를 적용해 최대 3점까지 더한다(2024-03-25 시행, 별표1 비고 2).
//   배우자 1년 미만 → 6개월 미만 → 1점 / 1년 이상 2년 미만 → 6개월~1년 미만 → 2점 / 2년 이상 → 1년 이상 → 3점
//   (청약홈 '가입기간의 50% 적용 시 점수표'). 본인과 배우자의 통장 점수 합은 17점을 넘지 않는다.
// 브라우저에서는 window.HCSubScore, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HCSubScore = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  // 무주택 기간 (년). years<0 이면 0점(유주택이거나 만 30세 미만 미혼).
  // 1년 미만 2점, 1년 4점, 2년 6점 … 15년 이상 32점.
  function noHousePts(years) {
    if (years == null || !isFinite(years) || years < 0) return 0;
    if (years < 1) return 2;
    return Math.min(32, 2 + 2 * Math.floor(years));
  }

  // 부양가족 수 (본인 제외). 0명 5점, 1명 10점 … 6명 이상 35점.
  function familyPts(n) {
    if (n == null || !isFinite(n) || n < 0) return 0;
    return Math.min(35, 5 * (Math.floor(n) + 1));
  }

  // 청약통장 가입기간 (년). 6개월 미만 1점, 6개월~1년 2점, 1~2년 3점 … 15년 이상 17점.
  function acctPts(years) {
    if (years == null || !isFinite(years) || years < 0) return 0;
    if (years < 0.5) return 1;
    return Math.min(17, Math.floor(years) + 2);
  }

  // 가점에 인정되는 가입 달수. 미성년(만 19세 전) 기간은 2023-12-31까지 최대 24달, 2024-01-01부터의 기간과 합쳐 최대 60달만 센다.
  // 주택공급에 관한 규칙 제10조 제6항(2023-12-20 개정, 2026-11-24 시행본에서 확인). 달까지만 받으므로 달 단위로 센다. 생일을 모르면 줄이지 않는다.
  function acctMonths(join, birth, now) {
    const at = s => { const m = /^(\d{4})-(\d{1,2})/.exec(String(s || '')); return m && +m[2] >= 1 && +m[2] <= 12 ? +m[1] * 12 + +m[2] - 1 : null; };
    const j = at(join), n = at(now), b = at(birth);
    if (j == null || n == null || n < j) return null;
    if (b == null) return n - j;
    const minor = Math.max(0, Math.min(n, b + 19 * 12) - j), before = Math.max(0, Math.min(minor, 2024 * 12 - j));
    return n - j - minor + Math.min(60, Math.min(24, before) + minor - before);
  }

  // 배우자 통장: 배우자 가입기간의 50% 기간으로 점수표를 적용(최대 3점).
  // 1년 미만 → 6개월 미만 1점, 1년 이상~2년 미만 → 6개월~1년 미만 2점, 2년 이상 → 1년 이상 3점.
  function spousePts(years) {
    if (years == null || !isFinite(years) || years < 0) return 0;
    if (years < 1) return 1;
    if (years < 2) return 2;
    return 3;
  }

  // {noHouse: 무주택 기간(년, -1=0점), family: 부양가족 수, acct: 통장 가입기간(년), spouse: 배우자 통장 가입기간(년, null=없음)}
  function score(o) {
    o = o || {};
    const nh = noHousePts(o.noHouse), fa = familyPts(o.family);
    const ac = Math.min(17, acctPts(o.acct) + spousePts(o.spouse));
    return { nohouse: nh, family: fa, acct: ac, total: nh + fa + ac, max: 84 };
  }

  // 청약통장 납입 횟수·매달 넣는 돈(만원)으로 보는 단순 참고값.
  // 공공 인정액 = 회차당 min(매달 넣는 돈, 25만 원) × 납입 횟수(만원). 실제 인정액은 청약홈 조회 기준.
  // 둘 중 하나라도 없거나 0 미만이면 null — 짐작해서 채우지 않는다.
  // afterYear: 매달 넣는 돈이 0보다 클 때만 1년 뒤 횟수(납입 횟수 + 12), 아니면 null.
  function acctEstimate(cnt, mo) {
    const n = cnt == null || cnt === '' || typeof cnt === 'boolean' || !isFinite(cnt) || cnt < 0 ? null : Math.floor(+cnt);
    const m = mo == null || mo === '' || typeof mo === 'boolean' || !isFinite(mo) || mo < 0 ? null : +mo;
    if (n == null || m == null) return null;
    const per = Math.min(m, 25);
    return { per: per, total: per * n, afterYear: m > 0 ? n + 12 : null };
  }

  return { noHousePts, familyPts, acctPts, spousePts, acctMonths, score, acctEstimate };
});
