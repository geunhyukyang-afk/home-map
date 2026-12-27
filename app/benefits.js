// app/benefits.js — 「내 절세·혜택 자동 찾기」 순수 로직 (v105.582)
// 입력해 둔 프로필(나이·총급여·무주택·거주형태·중소기업·혼인신고)만 보고
// 2026년 기준 절세·혜택 9가지를 자동으로 맞춰 순위와 최대 예상 혜택 합계(추정)를 낸다.
// 화면(app/index.html)은 그리기만 한다. 브라우저에서는 window.Benefits, Node 시험에서는 require().
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Benefits = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  // ── 분류·상태 ──
  const CATS = ['전체', '세액공제', '자산·청약', '주거·혼인'];
  const STATUS = {
    ok:    { key: 'ok',    label: '해당 가능',     rank: 0 },
    check: { key: 'check', label: '조건 확인 필요', rank: 1 },
    need:  { key: 'need',  label: '정보 입력 필요', rank: 2 },
    no:    { key: 'no',    label: '해당 안 됨',     rank: 3 }
  };
  const DISCLAIMER = '공식 세법·정책 기준의 단순 추정이며, 개인별 최종 적용 여부와 환급액은 국세청·금융사·소속 회사에서 확정하세요.';
  const BASIS = '세액공제·감면·소득공제·기여금을 각 항목 최대치로 단순 합산했어요(연금저축·IRP 합산 한도 반영).';

  // ── 2026년 기준 수치 (만 원 단위) ──
  const R = {
    salaryCut: 5500, rateLow: 0.165, rateHigh: 0.132,          // 연금계좌 세액공제 16.5% / 13.2%
    pensionLimit: 600, irpLimit: 900, irpExtra: 300,           // 연금저축 600 · 합산 900
    isaAnnual: 2000, isaTotal: 10000, isaFreeGeneral: 200, isaFreeSeomin: 400, isaTax: 0.099, // 중개형 ISA
    isaTransferPct: 0.10, isaTransferMaxBase: 300,             // 만기 60일 내 연금 전환 → 전환액 10%(최대 300만 원)
    youthTaxMin: 15, youthTaxMax: 34, youthTaxRate: 0.9, youthTaxCap: 200, // 중소기업 청년 소득세 감면
    dreamMin: 19, dreamMax: 34, dreamIncome: 7000, dreamRate: 4.5, dreamDeductPct: 0.40, dreamDeductBase: 300, dreamDeductMax: 120, // 청년주택드림청약
    futureMin: 19, futureMax: 34, futureIncome: 7500, futureGeneralIncome: 6000, futurePreferIncome: 3600,
    futureMonthly: 50, futureMonths: 36, futureMatchGeneral: 0.06, futureMatchPrefer: 0.12, // 청년미래적금
    hometown: 10, hometownGift: 3,                             // 고향사랑기부제
    rentSalaryCut: 5500, rentSalaryMax: 8000, rentBase: 1000, rentPctLow: 0.17, rentPctHigh: 0.15, rentCreditMax: 170, // 월세 세액공제
    jeonsePct: 0.40, jeonseCap: 400, taxGuess: 0.15,           // 전세자금대출 원리금 소득공제
    marryFrom: '2024-01-01', marryTo: '2026-12-31', marryCredit: 50 // 혼인세액공제
  };

  // 연금저축·IRP·중개형 ISA 나란히 비교 지표
  const ACCOUNTS = [
    { id: 'pension', name: '연금저축', rows: [
      ['한도', '연 600만 원'], ['최대 환급', '99 / 79.2만 원'], ['의무·인출', '만 55세 · 자유'], ['투자', '위험자산 100%'], ['잘 맞는 돈', '장기 여윳돈']
    ] },
    { id: 'irp', name: 'IRP', rows: [
      ['한도', '합산 연 900만 원'], ['최대 환급', '148.5 / 118.8만 원'], ['의무·인출', '만 55세 · 엄격'], ['투자', '위험자산 70%'], ['잘 맞는 돈', '연금저축 다음']
    ] },
    { id: 'isa', name: '중개형 ISA', rows: [
      ['한도', '연 2,000만 · 총 1억 원'], ['비과세', '200 / 서민형 400만'], ['의무', '3년 · 원금 자유'], ['전환', '60일 내 10% 세액공제'], ['잘 맞는 돈', '3~5년 뒤 목돈']
    ] }
  ];

  // ── 작은 도우미 ──
  const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(+v)) ? null : +v;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const fmt = n => {
    if (n === null || n === undefined || !Number.isFinite(+n)) return '-';
    const r = Math.round(+n * 10) / 10;
    return String(r);
  };
  const pct = r => (Math.round(r * 1000) / 10) + '%';
  const dateNum = s => {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (!y || !m || !d) return null;
    return Date.UTC(y, m - 1, d) / 86400000;
  };
  // 오늘 날짜는 한국 시간(Asia/Seoul) 기준. 시험에서는 input.today로 고정한다.
  function todayOf(input) {
    if (input && typeof input.today === 'string' && dateNum(input.today) != null) return input.today;
    const k = new Date(Date.now() + 9 * 3600 * 1000);
    return k.getUTCFullYear() + '-' + String(k.getUTCMonth() + 1).padStart(2, '0') + '-' + String(k.getUTCDate()).padStart(2, '0');
  }

  function creditRate(income) {
    return income != null && income <= R.salaryCut ? R.rateLow : R.rateHigh;
  }
  function creditMax(limit, income) {
    return Math.round(limit * creditRate(income) * 10) / 10;
  }

  // ── 입력 정리: 빠른 토글(extra)이 있으면 프로필 값보다 우선한다 ──
  function normalize(input) {
    const o = input && typeof input === 'object' ? input : {};
    const x = o.extra && typeof o.extra === 'object' ? o.extra : {};
    const age = num(o.age);
    const startAge = num(o.startAge);
    const income = num(o.income);
    const live = typeof o.live === 'string' ? o.live.trim() : '';
    const liveRent = live === '월세' || live === '전세';
    const firstHome = ['y', 'n', 'x'].includes(o.firstHome) ? o.firstHome : '';
    const sme = has(x, 'sme') ? !!x.sme : !!o.sme;
    const rent = has(x, 'rent') ? !!x.rent : liveRent;
    const reg = (typeof o.marriageReg === 'string' && dateNum(o.marriageReg) != null) ? o.marriageReg : null;
    const regIn = !!reg && reg >= R.marryFrom && reg <= R.marryTo;
    const married = has(x, 'married') ? !!x.married : regIn;
    return {
      today: todayOf(o), age, startAge, income, live, firstHome, reg, regIn, sme, rent, married,
      couple: !!o.couple,
      marriagePlan: typeof o.marriagePlan === 'string' ? o.marriagePlan : '미정',
      toggles: { sme, rent, married }
    };
  }

  // ── 혜택 9가지 자동 매칭 ──
  function buildItems(p) {
    const inc = p.income;
    const rate = creditRate(inc);
    const rateRow = inc == null ? '16.5% (5,500만↓) · 13.2%' : pct(rate);
    const bandWhy = inc == null ? '' : (inc <= R.salaryCut ? `총급여 ${fmt(inc)}만 원 이하 구간 · ${pct(rate)}` : `총급여 ${fmt(inc)}만 원 · 5,500만 원 초과 구간 ${pct(rate)}`);
    const items = [];

    // 1) 연금저축
    {
      const mx = creditMax(R.pensionLimit, inc);
      items.push({
        id: 'pension', name: '연금저축', cat: '세액공제', group: 'pension', max: mx, value: mx,
        status: inc == null ? 'need' : inc === 0 ? 'check' : 'ok',
        why: inc == null ? '연봉(총급여)을 넣으면 16.5%·13.2% 중 내 구간과 환급액이 바로 나와요.'
          : inc === 0 ? '소득이 없으면 낼 세금이 없어 환급액이 0원일 수 있어요.'
          : `${bandWhy} · 연 600만 원 납입 시 최대 ${fmt(mx)}만 원 환급`,
        maxLabel: `연 최대 ${fmt(mx)}만 원 환급`,
        merit: '한도 연 600만 원 · IRP보다 중도 인출이 자유롭고 위험자산 100% 투자 가능',
        caution: '공제받은 원금·수익을 중도 해지하면 기타소득세 16.5% · 낼 세금(결정세액)보다 많이 돌려받지는 못해요',
        deadlineTag: '12/31 마감', deadline: '12/31까지 납입해야 올해 세액공제',
        rows: [['세액공제 한도', '연 600만 원'], ['환급률', rateRow], ['의무·인출', '만 55세 · 비교적 자유'], ['투자', '위험자산 100%']]
      });
    }

    // 2) IRP
    {
      const mx = creditMax(R.irpLimit, inc);
      items.push({
        id: 'irp', name: 'IRP (개인형 퇴직연금)', cat: '세액공제', group: 'pension', max: mx, value: mx,
        status: inc == null ? 'need' : inc === 0 ? 'check' : 'ok',
        why: inc == null ? '연봉(총급여)을 넣으면 16.5%·13.2% 중 내 구간과 환급액이 바로 나와요.'
          : inc === 0 ? '소득이 없으면 낼 세금이 없어 환급액이 0원일 수 있어요.'
          : `${bandWhy} · 연금저축 600만 원에 300만 원을 더해 900만 원까지 · 최대 ${fmt(mx)}만 원 환급`,
        maxLabel: `연 최대 ${fmt(mx)}만 원 환급`,
        merit: '연금저축과 합산 연 900만 원까지 세액공제(추가 300만 원) · 퇴직금을 연금으로 받으면 퇴직소득세 30~40% 감면',
        caution: '위험자산 70% 한도 · 법정 사유 말고는 중도 인출이 어려워요 · 금융사별로 12/31 조기 마감',
        deadlineTag: '12/31 마감', deadline: '금융사별로 12/31 조기 마감이 있어요',
        rows: [['세액공제 한도', '연금저축과 합산 연 900만 원'], ['환급률', rateRow], ['의무·인출', '만 55세 · 엄격'], ['투자', '위험자산 70% 한도']]
      });
    }

    // 3) 중개형 ISA
    {
      const add = creditMax(R.isaTransferMaxBase, inc); // 전환액 10%(최대 300만 원) × 내 세액공제율
      const seomin = inc != null && inc <= 5000;
      items.push({
        id: 'isa', name: '중개형 ISA', cat: '자산·청약',
        max: 49.5, value: add,
        status: p.age == null ? 'need' : p.age < 19 ? 'check' : 'ok',
        why: p.age == null ? '생년월일을 넣으면 가입 나이를 바로 확인해요.'
          : p.age < 19 ? `만 ${p.age}세 · 만 19세 미만은 근로소득이 있으면 가입할 수 있어요.`
          : `만 ${p.age}세 · 연 2,000만 원(총 1억 원)까지 납입 · 3년 의무`,
        maxLabel: (inc != null && !seomin ? '비과세 200만 원' : '비과세 200만 원(서민형 400만 원)') + ` + 만기 연금 전환 시 세액공제 최대 ${fmt(add)}만 원`,
        merit: '순이익 비과세 + 초과분 9.9% 분리과세 · 만기 60일 안에 연금계좌로 옮기면 전환액 10%(최대 300만 원) 추가 세액공제',
        caution: '3년을 채워야 비과세 · 중도 해지하면 혜택이 사라져요 · 만기 전환 추가 공제는 조건(만기 60일 내, 연금계좌)을 지켜야 해요',
        deadlineTag: '', deadline: '만기 후 60일 안에 연금계좌로 전환',
        rows: [['납입 한도', '연 2,000만 원 · 총 1억 원'], ['비과세', inc != null && !seomin ? '일반 200만 원' : '일반 200만 · 서민형 400만 원'], ['의무', '3년 (원금 인출 자유)'], ['전환', '만기 60일 내 10% 세액공제']]
      });
    }

    // 4) 중소기업 청년 소득세 감면
    {
      const hireAge = p.startAge != null ? p.startAge : p.age;
      let st, why;
      if (p.age == null) { st = 'need'; why = '생년월일을 넣으면 나이 요건(만 15~34세)을 확인해요.'; }
      else if (hireAge != null && hireAge < R.youthTaxMin) { st = 'no'; why = `만 ${hireAge}세 · 만 15~34세 대상이 아니에요.`; }
      else if (p.startAge == null && p.age > R.youthTaxMax) { st = 'check'; why = `지금 ${p.age}세 · 나이가 아니라 입사(근로계약) 당시 만 15~34세였으면 가능해요 — 입사일을 넣으면 확인해요.`; }
      else if (hireAge > R.youthTaxMax) { st = 'no'; why = `입사 당시 ${hireAge}세 · 만 15~34세 요건을 넘었어요.`; }
      else if (!p.sme) { st = 'need'; why = '중소기업에 다니면 위의 「중소기업 재직 여부」를 켜 보세요.'; }
      else { st = 'ok'; why = `중소기업 재직${p.startAge != null ? ` · 입사 당시 ${p.startAge}세` : ''} · 5년간 소득세 90% 감면(연 200만 원 한도)`; }
      items.push({
        id: 'youth_tax', name: '중소기업 청년 소득세 감면', cat: '세액공제', max: R.youthTaxCap, value: R.youthTaxCap, status: st, why,
        maxLabel: '5년간 연 최대 200만 원 감면(소득세 90%)',
        merit: '중소기업에 취업하면 5년간 소득세 90% 감면 · 과세기간별 연 200만 원 한도(제조업 등 감면 대상 업종)',
        caution: '이직하면 새 회사에 감면신청서를 다시 내야 해요 · 이전에 감면받았다면 최초 취업일부터 연속 5년, 못 받았다면 새 취업일부터 5년 · 감면 대상 업종인지 회사에 확인',
        deadlineTag: '', deadline: '재직 중 회사에 감면신청서 제출',
        rows: [['대상', '만 15~34세 · 중소기업'], ['감면', '소득세 90% · 5년'], ['한도', '과세기간별 200만 원'], ['신청', '회사에 감면신청서']]
      });
    }

    // 5) 청년주택드림 청약통장
    {
      let st, why;
      if (p.age == null) { st = 'need'; why = '생년월일을 넣으면 나이 요건(만 19~34세)을 확인해요.'; }
      else if (p.age < R.dreamMin || p.age > R.dreamMax) { st = 'no'; why = `만 ${p.age}세 · 만 19~34세 대상(병역 기간은 최대 6년 차감).`; }
      else if (inc == null) { st = 'need'; why = '연봉(총급여)을 넣으면 소득 요건(7,000만 원 이하)을 확인해요.'; }
      else if (inc > R.dreamIncome) { st = 'no'; why = `연소득 ${fmt(inc)}만 원 · 기준 7,000만 원 초과`; }
      else if (p.firstHome === 'n') { st = 'no'; why = '유주택은 가입할 수 없어요(무주택만).'; }
      else if (p.firstHome !== 'y') { st = 'need'; why = '「집을 가져본 적이 있나요」에 답을 넣으면 무주택 여부를 확인해요.'; }
      else { st = 'ok'; why = `만 ${p.age}세 무주택 · 연소득 ${fmt(inc)}만 원(기준 7,000만 원 이하)`; }
      items.push({
        id: 'housing_dream', name: '청년주택드림 청약통장', cat: '자산·청약', max: R.dreamDeductMax, value: R.dreamDeductMax, status: st, why,
        maxLabel: '금리 최고 연 4.5% · 연 소득공제 최대 120만 원',
        merit: '최고 연 4.5% 우대금리 · 연 납입 300만 원의 40% 소득공제(최대 120만 원) · 2년 이상·1,000만 원 이상 납입 후 당첨 시 연계 대출 검토',
        caution: '가입은 만 34세까지 · 5년 안에 해지하면 소득공제는 추징 · 당첨돼도 대출은 소득·집값 심사가 따로 있어요',
        deadlineTag: '상시', deadline: '',
        rows: [['나이', '만 19~34세 무주택'], ['소득', '연 7,000만 원 이하'], ['금리', '최고 연 4.5%'], ['소득공제', '연 최대 120만 원']]
      });
    }

    // 6) 청년미래적금
    {
      let st, why;
      const prefer = p.sme && inc != null && inc <= R.futurePreferIncome;
      if (p.age == null) { st = 'need'; why = '생년월일을 넣으면 나이 요건(만 19~34세)을 확인해요.'; }
      else if (p.age < R.futureMin || p.age > R.futureMax) { st = 'no'; why = `만 ${p.age}세 · 만 19~34세 대상(병역 기간은 최대 6년 차감).`; }
      else if (inc == null) { st = 'need'; why = '연봉(총급여)을 넣으면 소득 요건(7,500만 원 이하)을 확인해요.'; }
      else if (inc > R.futureIncome) { st = 'no'; why = `연소득 ${fmt(inc)}만 원 · 기준 7,500만 원 초과`; }
      else if (inc > R.futureGeneralIncome) { st = 'check'; why = `총급여 ${fmt(inc)}만 원 · 6,000만 원 초과~7,500만 원 이하는 정부 기여금 없이 이자소득 비과세만 받아요.`; }
      else {
        st = 'ok';
        why = prefer ? `중소기업 재직 · 총급여 ${fmt(inc)}만 원 → 우대형(기여금 12%) 가능성 · 가구 중위소득 150~200% 확인`
          : `총급여 ${fmt(inc)}만 원 → 일반형(기여금 6%) 가능성 · 가구 중위소득 200% 이하 확인`;
      }
      const grantRate = prefer ? R.futureMatchPrefer : R.futureMatchGeneral;
      const grant = Math.round(R.futureMonthly * 12 * grantRate * 10) / 10; // 연 기여금(만 원): 72 or 36
      const onlyTaxFree = inc != null && inc > R.futureGeneralIncome && inc <= R.futureIncome;
      items.push({
        id: 'youth_future', name: '청년미래적금', cat: '자산·청약', max: onlyTaxFree ? 0 : grant, value: onlyTaxFree ? 0 : grant, status: st, why,
        maxLabel: onlyTaxFree ? '이자소득 비과세만' : `정부 기여금 연 최대 ${fmt(grant)}만 원 + 이자 비과세`,
        merit: '월 최대 50만 원 · 3년 만기 · 정부 기여금 6~12% + 이자소득 비과세 · 만기금을 청년주택드림청약통장에 일시납 가능',
        caution: '가구 중위소득 요건 확인 · 3차 모집은 2027년 1분기 예정 · 개편안(소득 요건 완화·우대형 기여금 15%)은 국회 통과 후 적용 — 출시·상세 요건은 최신 공고 확인 필요',
        deadlineTag: '3차 모집 예정', deadline: '',
        rows: [['나이', '만 19~34세'], ['납입', '월 최대 50만 원 · 3년'], ['기여금', '일반 6% · 우대 12%'], ['소득', '총급여 7,500만 원 이하']]
      });
    }

    // 7) 고향사랑기부제
    {
      const y = p.today.slice(0, 4);
      items.push({
        id: 'hometown', name: '고향사랑기부제', cat: '세액공제', max: R.hometown + R.hometownGift, value: R.hometown, status: 'ok',
        why: `${y}년 12월 31일까지 10만 원 기부하면 세액공제 10만 원 + 답례품 3만 원`,
        maxLabel: '10만 원 기부 → 세액공제 10만 원 + 답례품 3만 원 = 13만 원 체감',
        merit: '10만 원까지 전액 세액공제 · 10만~20만 원은 40% 공제 · 답례품 3만 원(지자체별 상이)',
        caution: '본인 주소지가 아닌 다른 지자체에 기부 · 12/31까지 결제를 마쳐야 올해 공제 · 답례품은 지자체마다 달라요',
        deadlineTag: '12/31 마감', deadline: `${y}년 12월 31일까지 결제`,
        rows: [['기부', '10만 원'], ['세액공제', '10만 원(전액)'], ['답례품', '최대 3만 원'], ['기준', '본인 주소지 외 지자체']]
      });
    }

    // 8) 월세 세액공제 · 전세자금대출 소득공제
    {
      const kind = p.live === '월세' ? 'monthly' : p.live === '전세' ? 'jeonse' : '';
      const ownLive = ['자가', '부모님 댁', '기숙사·사택'].includes(p.live);
      const monthlyMax = (inc != null && inc > R.rentSalaryCut) ? 150 : 170;
      const baseMax = kind === 'jeonse' ? 60 : monthlyMax;
      let st, why, mx = baseMax, val = baseMax;
      if (!p.rent) {
        if (ownLive) { st = 'no'; why = `${p.live} 거주 · 월세 세액공제·전세대출 소득공제 대상이 아니에요.`; }
        else { st = 'need'; why = '「월세/전세 거주」를 켜거나 지금 사는 형태를 입력하면 바로 확인해요.'; }
      } else if (inc == null) { st = 'need'; why = '연봉(총급여)을 넣으면 8,000만 원 기준과 공제율(15~17%)을 바로 계산해요.'; }
      else if (inc > R.rentSalaryMax) { st = 'no'; why = `총급여 ${fmt(inc)}만 원 · 기준 8,000만 원 초과`; }
      else if (p.firstHome === 'n') { st = 'no'; why = '유주택은 월세 세액공제·전세대출 소득공제 대상이 아니에요(무주택 세대주 요건).'; }
      else if (ownLive) { st = 'check'; why = `지금 사는 형태가 '${p.live}'인데 「월세/전세 거주」가 켜져 있어요 — 월세·전세라면 지금 사는 형태를 바꿔 주세요.`; }
      else if (!kind) { st = 'check'; why = '월세면 월세 세액공제(최대 170만 원), 전세면 전세대출 소득공제(한도 400만 원) — 지금 사는 형태를 고르면 바로 맞춰요.'; }
      else if (p.firstHome !== 'y') { st = 'check'; why = `${kind === 'monthly' ? '월세' : '전세'} 거주 · 무주택 세대주 여부를 확인하면 바로 계산해요.`; }
      else if (kind === 'monthly') { st = 'ok'; mx = val = monthlyMax; why = `월세 거주 · 총급여 ${fmt(inc)}만 원(${inc <= R.rentSalaryCut ? '17%' : '15%'}) · 연 1,000만 원 한도 → 최대 ${fmt(monthlyMax)}만 원`; }
      else { st = 'ok'; mx = val = 60; why = '전세 거주 · 전세자금대출 원리금 상환액의 40%를 연 400만 원까지 소득공제(약 60만 원 절감 추정)'; }
      const maxLabel = kind === 'jeonse' ? '소득공제 한도 연 400만 원 · 약 60만 원 절감(15% 가정)'
        : kind === 'monthly' ? `연 최대 ${fmt(monthlyMax)}만 원 세액공제`
        : '월세 최대 170만 원 · 전세 소득공제 한도 400만 원';
      const merit = kind === 'jeonse' ? '전세자금대출 원리금 상환액의 40%를 소득공제(연 400만 원 한도, 청약저축 소득공제와 합산)'
        : kind === 'monthly' ? '월세 낸 돈의 17%(총급여 5,500만 원 이하) 또는 15%(8,000만 원 이하)를 세금에서 빼줘요 · 연 1,000만 원 한도'
        : '월세는 낸 돈의 15~17% 세액공제(최대 170만 원) · 전세자금대출은 원리금 상환액의 40% 소득공제(한도 400만 원)';
      const caution = kind === 'jeonse' ? '소득공제는 과세표준을 줄이는 것이라 실제 절감액은 소득·세율에 따라 달라요 · 전세자금대출이 있어야 해요'
        : '무주택 세대주 · 계약서·이체 내역·전입신고 확인 · 낼 세금(결정세액) 한도 내';
      const rows = kind === 'jeonse'
        ? [['소득공제', '원리금 상환액의 40%'], ['한도', '연 400만 원(청약저축 공제와 합산)'], ['절감 추정', '약 60만 원(15% 가정)'], ['요건', '전세자금대출 · 무주택']]
        : [['공제율', '17% (5,500만↓) · 15% (8,000만↓)'], ['한도', '연 1,000만 원'], ['최대 환급', `연 최대 ${fmt(monthlyMax)}만 원`], ['요건', '무주택 세대주 · 계약서']];
      items.push({
        id: 'housing', name: '월세 세액공제 · 전세대출 소득공제', cat: '주거·혼인', max: mx, value: val, status: st, why, maxLabel, merit, caution,
        deadlineTag: '', deadline: '연말정산 때 제출',
        rows
      });
    }

    // 9) 혼인세액공제
    {
      const amt = p.couple ? 100 : R.marryCredit;
      const beforeDeadline = dateNum(p.today) <= dateNum(R.marryTo);
      let st, why;
      if (p.reg && !p.regIn) {
        st = 'no';
        why = p.reg < R.marryFrom ? `${p.reg.slice(0, 4)}년 혼인신고 · 2024년 이전은 대상이 아니에요.`
          : `${p.reg} 이후 혼인신고 · 2024~2026년 혼인신고분 세액공제는 끝났어요 · 2027년부터는 혼인지원금(1인 50만 원 현금) 대상이에요.`;
      } else if (p.married) {
        st = 'ok';
        why = (p.reg ? `${p.reg.slice(0, 4)}년 혼인신고 · ` : '2024~2026년 혼인신고 · ') + (p.couple ? '부부 각 50만 원(최대 100만 원)' : '1인 50만 원');
      } else if (p.reg) {
        st = 'check';
        why = `혼인신고일 ${p.reg} · 「혼인신고(2024~2026)」가 꺼져 있어요. 다시 켜면 바로 반영돼요.`;
      } else if (beforeDeadline) {
        st = 'check';
        why = `「혼인신고(2024~2026)」를 켜거나 혼인신고일을 넣으면 바로 확인돼요 · 2026년 12월 31일까지 혼인신고하면 1인 50만 원`;
      } else {
        st = 'check';
        why = '2024~2026년 세액공제는 끝났어요 · 2027년부터 혼인신고하면 혼인지원금 1인 50만 원(현금) 대상이에요.';
      }
      items.push({
        id: 'marriage', name: '혼인세액공제', cat: '주거·혼인', max: amt, value: amt, status: st, why,
        maxLabel: p.couple ? '부부 최대 100만 원(1인 50만 원)' : '1인 50만 원(부부면 최대 100만 원)',
        merit: '2024~2026년 혼인신고한 부부 1인 50만 원(맞벌이 부부 최대 100만 원) · 생애 한 번 · 소득 요건 없음',
        caution: '낸 세금에서 빼 주는 것이라 낼 세금이 없으면 받지 못해요 · 연말정산 간소화에 안 뜨므로 혼인관계증명서를 직접 제출 · 빠뜨렸으면 5년 안에 경정청구',
        deadlineTag: (st !== 'ok' && beforeDeadline) ? '12/31 마감' : '', deadline: '혼인신고한 해의 연말정산 때 신청',
        rows: [['금액', '1인 50만 원 · 부부 100만 원'], ['대상', '2024~2026년 혼인신고'], ['횟수', '생애 1회'], ['준비', '혼인관계증명서']]
      });
    }
    return items;
  }

  function summarize(items) {
    const c = { ok: 0, check: 0, need: 0, no: 0 };
    let sum = 0, pension = 0;
    for (const it of items) {
      if (c[it.status] != null) c[it.status]++;
      if (it.status !== 'ok') continue;
      if (it.group === 'pension') pension = Math.max(pension, +it.value || 0);
      else sum += +it.value || 0;
    }
    return { ok: c.ok, check: c.check, need: c.need, no: c.no, total: Math.round((sum + pension) * 10) / 10 };
  }

  function match(input) {
    const profile = normalize(input);
    const raw = buildItems(profile);
    const items = raw.map((it, i) => ({ it, i }))
      .sort((a, b) => (STATUS[a.it.status].rank - STATUS[b.it.status].rank) || (b.it.max - a.it.max) || (a.i - b.i))
      .map(x => x.it);
    const summary = summarize(items);
    return { profile, items, summary, total: summary.total };
  }

  function filterItems(items, cat) {
    const L = Array.isArray(items) ? items : [];
    return !cat || cat === '전체' ? L.slice() : L.filter(it => it.cat === cat);
  }

  return {
    CATS, STATUS, DISCLAIMER, BASIS, R, ACCOUNTS,
    fmt, pct, creditRate, creditMax, normalize, match, summarize, filterItems, todayOf
  };
});
