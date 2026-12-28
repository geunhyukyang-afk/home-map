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

  const YMD = /^\d{4}-\d{2}-\d{2}$/;
  // YYYY-MM-DD에 해를 더한다. 2월 29일처럼 그해에 없는 날은 그달 마지막 날로 본다.
  function addYears(s, n) {
    const [y, m, d] = String(s).split('-').map(Number);
    const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
    const p = v => String(v).padStart(2, '0');
    return `${y + n}-${p(m)}-${p(Math.min(d, last))}`;
  }
  // a부터 b까지 꽉 찬 달수(a ≤ b). 일이 모자라면 그 달은 빼고 센다.
  function fullMonths(a, b) {
    const [ay, am, ad] = a.split('-').map(Number), [by, bm, bd] = b.split('-').map(Number);
    let m = (by - ay) * 12 + (bm - am);
    if (bd < ad) m--;
    return Math.max(0, m);
  }

  // 무주택 기간(개월)과 기산일 — 주택공급에 관한 규칙 별표1 1호가목3), 청약홈 '무주택기간 등 계산하기'.
  // ① 만 30세가 되는 날부터. ② 30세가 되기 전에 혼인신고를 했으면 혼인신고일부터.
  // ③ 신청자·배우자가 주택(분양권 포함)을 가졌던 적이 있으면 처분해 무주택자가 된 날과 ①② 중 늦은 날부터.
  // o = {birth, reg(혼인신고일), dispose(최근 처분일), owned(지금 주택 있음), married(혼인 여부), asOf(입주자모집공고일)}
  // → {months, pts, start, by} · 날짜가 모자라면 null(짐작하지 않는다) · months<0은 0점(유주택·기산일 전)
  //   by: owned 유주택 / age30 만 30세 기산 / marriage 혼인신고일 기산 / dispose 처분일 기산 / before 기산일 전(만 30세 미만 미혼)
  function noHouseInfo(o) {
    o = o || {};
    if (o.owned) return { months: -1, pts: 0, start: '', by: 'owned' };
    const birth = String(o.birth || ''), reg = String(o.reg || ''), asOf = String(o.asOf || ''), dispose = String(o.dispose || '');
    if (!YMD.test(birth) || !YMD.test(asOf)) return null;
    // 혼인했는데 혼인신고일이 없으면 30세 전 결혼인지 알 수 없다.
    if (o.married && !YMD.test(reg)) return null;
    const age30 = addYears(birth, 30);
    let start = age30, by = 'age30';
    if (YMD.test(reg) && reg < age30) { start = reg; by = 'marriage'; }
    if (YMD.test(dispose) && dispose > start) { start = dispose; by = 'dispose'; }
    if (asOf < start) return { months: -1, pts: 0, start: start, by: by === 'age30' ? 'before' : by };
    const months = fullMonths(start, asOf);
    return { months: months, pts: noHousePts(months / 12), start: start, by: by };
  }

  // 부양가족 수에 이미 들어가는 몫: 배우자(같은 주민등록표에 없어도 포함) + 함께 사는 미혼 자녀.
  // 직계존속·30세 이상 직계비속은 세대주 여부·등본 기간·같이 거주·주택 소유를 따로 확인해야 하므로 여기서 더하지 않는다.
  function familyBase(o) {
    o = o || {};
    return (o.married ? 1 : 0) + Math.max(0, Math.floor(+o.minorKids || 0));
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
  // 주택공급에 관한 규칙 제10조 제6항(2023-12-20 개정, 2024-07-01 시행 — 국토교통부령 제1287호 부칙 제1조 단서). 달까지만 받으므로 달 단위로 센다. 생일을 모르면 줄이지 않는다.
  function acctMonths(join, birth, now) {
    const at = s => { const m = /^(\d{4})-(\d{1,2})/.exec(String(s || '')); return m && +m[2] >= 1 && +m[2] <= 12 ? +m[1] * 12 + +m[2] - 1 : null; };
    const j = at(join), n = at(now), b = at(birth);
    if (j == null || n == null || n < j) return null;
    if (b == null) return n - j;
    const minor = Math.max(0, Math.min(n, b + 19 * 12) - j), before = Math.max(0, Math.min(minor, 2024 * 12 - j));
    return n - j - minor + Math.min(60, Math.min(24, before) + minor - before);
  }

  // 국민주택(공공분양) 납입 인정 횟수의 상한 — 제10조 제4항(순차납입횟수, 미성년 60회 한도), 제5항 제2호.
  // 가입한 달부터 이번 달까지 매달 넣을 수 있던 횟수(elapsed)에서, 미성년 때 납입은 2023년까지 24회·합쳐 60회로 자른다.
  // 생일을 모르면 줄이지 않는다.
  function acctCountCap(join, birth, now) {
    const at = s => { const m = /^(\d{4})-(\d{1,2})/.exec(String(s || '')); return m && +m[2] >= 1 && +m[2] <= 12 ? +m[1] * 12 + +m[2] - 1 : null; };
    const j = at(join), n = at(now), b = at(birth);
    if (j == null || n == null || n < j) return null;
    const elapsed = n - j + 1;
    if (b == null) return elapsed;
    const minor = Math.max(0, Math.min(n + 1, b + 19 * 12) - j), before = Math.max(0, Math.min(minor, 2024 * 12 - j));
    return elapsed - minor + Math.min(60, Math.min(24, before) + minor - before);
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

  // 청약통장 납입 횟수·매달 넣는 돈(만원)으로 보는 단순 참고값 — 국민주택(공공분양) 저축총액·납입횟수.
  // 공공 인정액 = 회차당 min(매달 넣는 돈, 25만 원) × 인정 납입 횟수(만원). 실제 인정액은 청약홈 조회 기준.
  // 제10조 제4항·제5항: 납입 횟수는 순차납입횟수(가입한 달부터 지금까지)와 미성년 60회 한도를 넘을 수 없다.
  // maxCount: 인정되는 최대 납입 횟수(가입 개월 수·미성년 60회 한도로 자른 값). 없으면 입력값 그대로.
  // 둘 중 하나라도 없거나 0 미만이면 null — 짐작해서 채우지 않는다.
  // afterYear: 매달 넣는 돈이 0보다 클 때만 1년 뒤 횟수(인정 횟수 + 12), 아니면 null.
  function acctEstimate(cnt, mo, maxCount) {
    const n = cnt == null || cnt === '' || typeof cnt === 'boolean' || !isFinite(cnt) || cnt < 0 ? null : Math.floor(+cnt);
    const m = mo == null || mo === '' || typeof mo === 'boolean' || !isFinite(mo) || mo < 0 ? null : +mo;
    if (n == null || m == null) return null;
    const cap = maxCount != null && isFinite(maxCount) && maxCount >= 0 ? Math.floor(maxCount) : null;
    const used = cap == null ? n : Math.min(n, cap);
    const per = Math.min(m, 25);
    return { per: per, total: per * used, afterYear: m > 0 ? used + 12 : null };
  }

  return { noHousePts, noHouseInfo, familyPts, familyBase, acctPts, spousePts, acctMonths, acctCountCap, score, acctEstimate };
});
