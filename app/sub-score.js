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

  // ── 인정 가입기간 (주택공급에 관한 규칙 제10조 제6항) ──
  // 미성년(만 19세 미만) 기간은 2023-12-31 이전까지 최대 2년(24개월)만 인정하고,
  // 2024-01-01 이후 미성년 기간까지 합산해 최대 5년(60개월)만 인정한다. 성인 기간은 그대로 모두 인정한다.
  // 점수표(acctPts)는 바꾸지 않고, 이 함수가 돌려준 인정 기간(개월)을 acctPtsMonths로 점수로 바꾼다.
  const MINOR = { pre2024: 24, total: 60, cut: { y: 2024, m: 1, d: 1 }, adultAge: 19 };
  function parseDay(v) {
    const m = /^(\d{4})[- .]?(\d{2})[- .]?(\d{2})?$/.exec(String(v || '').trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = m[3] ? +m[3] : 1;
    if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
    return { y, m: mo, d };
  }
  const dayNum = p => Date.UTC(p.y, p.m - 1, p.d) / 86400000;
  function addYears(p, n) {
    const y = p.y + n, last = new Date(Date.UTC(y, p.m, 0)).getUTCDate();
    return { y, m: p.m, d: Math.min(p.d, last) };
  }
  function fullMonths(from, to) {
    if (!from || !to) return 0;
    let n = (to.y - from.y) * 12 + (to.m - from.m);
    if (to.d < from.d) n--;
    return Math.max(0, n);
  }
  // join 가입일(YYYY-MM 또는 YYYY-MM-DD), birth 생년월일, asOf 기준일. 생년월일이 없으면 null(점수를 확정하지 않는다).
  function acctMonths(o) {
    o = o || {};
    const join = parseDay(o.join), birth = parseDay(o.birth), asOf = parseDay(o.asOf);
    if (!join || !birth || !asOf) return null;
    const adult = addYears(birth, MINOR.adultAge);
    const minorEnd = dayNum(asOf) < dayNum(adult) ? asOf : adult;   // 미성년 기간 끝 = 성인이 되는 날과 기준일 중 이른 날
    let before = 0, after = 0;
    if (dayNum(minorEnd) > dayNum(join)) {
      const cut = MINOR.cut;
      const beforeEnd = dayNum(minorEnd) < dayNum(cut) ? minorEnd : cut;
      if (dayNum(beforeEnd) > dayNum(join)) before = fullMonths(join, beforeEnd);
      const afterStart = dayNum(join) > dayNum(cut) ? join : cut;
      if (dayNum(minorEnd) > dayNum(afterStart)) after = fullMonths(afterStart, minorEnd);
    }
    const minorBefore = Math.min(before, MINOR.pre2024);
    const minor = Math.min(MINOR.total, minorBefore + after);
    const adultStart = dayNum(join) > dayNum(adult) ? join : adult;
    const adultMonths = dayNum(asOf) > dayNum(adultStart) ? fullMonths(adultStart, asOf) : 0;
    return { months: minor + adultMonths, minor, minorBefore, minorAfter2024: after, adult: adultMonths, raw: fullMonths(join, asOf), capped: minorBefore + after > minor };
  }
  // 인정 가입기간(개월)으로 보는 청약통장 점수: 6개월 미만 1점, 6개월~1년 2점, 1년 이상은 해마다 1점(15년 이상 17점) — acctPts와 같은 점수표
  function acctPtsMonths(months) {
    if (months == null || !isFinite(months) || months < 0) return 0;
    if (months < 6) return 1;
    return Math.min(17, Math.floor(months / 12) + 2);
  }
  // 가입일·생년월일·기준일로 인정 가입기간과 점수를 바로 센다. 하나라도 없으면 null.
  function acctFor(o) {
    const r = acctMonths(o);
    if (!r) return null;
    return Object.assign({}, r, { pts: acctPtsMonths(r.months), years: r.months / 12 });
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

  return { noHousePts, familyPts, acctPts, spousePts, score, acctEstimate, acctMonths, acctPtsMonths, acctFor, MINOR }; 
});
