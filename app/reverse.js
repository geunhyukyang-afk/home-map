/* 역산 안전표: KB시세·호가를 모를 때 거꾸로 계산한다. 돈은 만원.
   - 고정 LTV(70% 같은 값)를 쓰지 않는다. 사용자의 실제 조건(연봉·혼인·생애최초·지역·기존 부채·방공제·스트레스 DSR·만기·면적)으로
     loan.js의 offers()가 돌려준 상품별 ltv·amt(한도)·cut(방공제)·r(금리)을 그대로 쓴다.
   - ① KB시세 K별 살 수 있는 최대 호가 = (집값에 쓸 진짜 내 돈 C) + (K를 담보로 실제로 빌릴 수 있는 최대 대출)
   - ② 호가 P별 최소 필요한 KB시세 = 필요 대출(P − C)을 실제 상품 조건 안에서 만족하는 가장 낮은 K
   대출 공식은 loan.js에 있고, 이 파일은 역산과 표시용 계산만 한다.
   기준: 2026-12-26, loan.js offers()/rules.js 그대로. */
(function (root) {
  'use strict';
  const LOAN = root.HMLoan || (typeof require === 'function' ? require('./loan.js') : null);
  const n0 = v => (Number.isFinite(+v) && +v > 0 ? Math.round(+v) : 0);

  // 예비비: 집값에 쓰기 전에 먼저 빼 둘 돈. 세금·복비(taxFee)는 화면이 buy-fee.js로 추정해 넣는다.
  const RESERVE_KEYS = ['life', 'wedding', 'furniture', 'move', 'firstInterest', 'taxFee'];
  const RESERVE_NAMES = { life: '생활비 비상금', wedding: '결혼·가전비', furniture: '혼수·가구', move: '이사·인테리어비', firstInterest: '초도 이자', taxFee: '세금·복비 추정' };

  // 총 보유 현금에서 예비비를 먼저 빼고 집값에 쓸 진짜 내 돈(C)
  function cashForHome(input) {
    const x = input || {};
    const items = RESERVE_KEYS.map(k => ({ k, v: n0(x[k]) }));
    const cut = items.reduce((t, i) => t + i.v, 0);
    const cash = n0(x.cash);
    return { cash, cut, usable: Math.max(0, cash - cut), items };
  }

  // offers() 결과에서: 자격이 있고(why 없음) 한도가 있는 상품 가운데 가장 많이 빌려주는 것(확인이 필요한 check 상품은 뒤로)
  function bestLoan(offers) {
    if (!Array.isArray(offers)) return null;
    const ok = offers.filter(o => o && !o.why && o.amt > 0);
    if (!ok.length) return null;
    const sure = ok.filter(o => !o.check), pool = sure.length ? sure : ok;
    return pool.slice().sort((a, b) => (b.amt - a.amt) || ((a.r || 99) - (b.r || 99)))[0] || null;
  }

  function offersAt(ctx, price, kb) {
    if (!LOAN || !ctx) return [];
    return LOAN.offers(Object.assign({}, ctx, { price, value: kb }));
  }

  // 대출 한 건의 이유(안 되는 까닭)만 모아 돌려준다 — 조건이 모자랄 때 정직하게 보여 주려고
  function whyList(ctx, price, kb) {
    const seen = [];
    for (const o of offersAt(ctx, price || kb || 50000, kb || price || 50000)) {
      if (o && o.why && !seen.includes(o.why)) seen.push(o.why);
    }
    return seen;
  }

  const CfnOf = C => (typeof C === 'function' ? C : () => n0(C));

  // ① KB시세 K에서 살 수 있는 가장 비싼 호가
  //    최대 호가 = C + 대출. 대출은 loan.js offers() 그대로: 담보는 살 값 P와 KB시세 K 가운데 낮은 쪽이고(보금자리론 업무처리기준 제7장),
  //    상품 한도(lim)·소득 한도(most)·LTV 중 가장 적은 값이다. 그래서 P = C(P) + 대출(K, P) 를 반복해 푼다.
  //    호가가 KB시세보다 높은 보통 구간(P ≥ K)에서는 한 번에 C + min(K×LTV − 방공제, 한도) 로 끝난다.
  function maxAskForK(ctx, K, C) {
    if (!(K > 0)) return null;
    const Cof = CfnOf(C);
    const top = bestLoan(offersAt(ctx, K, K));
    if (!top) return { P: Math.max(0, Math.round(Cof(K))), loan: 0, o: null, noLoan: true, capK: 0, simple: Math.max(0, Math.round(Cof(K))) };
    const capK = top.amt;                                  // KB시세 K를 담보로 인정받을 때의 대출 한도 = min(K×LTV − 방공제, cap)
    const simple = Math.max(0, Math.round(Cof(K) + capK)); // 호가 ≥ KB시세 구간의 최대 호가
    let P = simple;
    for (let i = 0; i < 20; i++) {
      const b = bestLoan(offersAt(ctx, P, K));
      const a = b ? b.amt : 0;
      const P2 = Math.max(0, Math.round(Cof(P) + a));
      if (Math.abs(P2 - P) <= 1) { P = P2; break; }
      P = P2;
    }
    const o = bestLoan(offersAt(ctx, P, K));
    return { P, loan: o ? o.amt : 0, o, capK, simple, pricedDown: P < K };
  }

  // ② 호가 P에서 필요한 최소 KB시세
  //    필요 대출 = max(0, P − C). 호가 P를 담보로 인정받는다고 볼 때(가장 좋은 경우)의 최대 대출로도 모자라면
  //    "대출 한도 부족(현금 +OO 더 필요)". 아니면 대출이 필요 대출 이상이 되는 가장 낮은 K를 이분 탐색으로 찾는다.
  function minKbForP(ctx, P, C) {
    const Cof = CfnOf(C);
    const c = n0(Cof(P));
    const need = Math.max(0, Math.round(P - c));
    if (need <= 0) return { need: 0, cashEnough: true, ok: true, K: 0, loan: 0, o: null, cap: 0 };
    const top = bestLoan(offersAt(ctx, P, P));
    const cap = top ? top.amt : 0;
    if (cap < need) return { need, cashEnough: false, ok: false, shortage: need - cap, cap, o: top, K: null, loan: 0 };
    let lo = 0, hi = P;
    for (let i = 0; i < 40 && hi - lo > 100; i++) {
      const mid = Math.floor((lo + hi) / 2);
      const b = bestLoan(offersAt(ctx, P, mid));
      if (b && b.amt >= need) hi = mid; else lo = mid;
    }
    const K = Math.min(P, Math.ceil(hi / 100) * 100);
    const b = bestLoan(offersAt(ctx, P, K));
    return { need, cashEnough: false, ok: true, K, loan: b ? b.amt : 0, o: b, cap };
  }

  // 직접 넣어 보는 호가·KB시세 한 쌍: 이 집을 살 수 있나
  function houseAt(ctx, P, K, C) {
    const Cof = CfnOf(C);
    const c = n0(Cof(P));
    const b = bestLoan(offersAt(ctx, P, K));
    const loan = b ? b.amt : 0;
    const need = Math.max(0, Math.round(P - c));      // 호가 − 집에 쓸 내 돈
    const short = Math.max(0, need - loan);            // 모자란 돈
    const gap = c + loan - P;                           // 남는 돈(+)/부족(−)
    return { loan, o: b, need, gap, short, ok: short <= 0 };
  }

  // KB시세 표의 구간: 기준(가진 KB시세나 호가)이 있으면 그 ±1억 안쪽을 5,000만 간격으로 8줄, 없으면 3.5억~7억
  function kbRows(base) {
    const B = n0(base);
    const start = B > 0 ? Math.max(10000, Math.round((B - 10000) / 5000) * 5000) : 35000;
    const L = [];
    for (let i = 0; i < 8; i++) L.push(start + i * 5000);
    return L;
  }

  // KB시세가 아직 없을 때 원리를 1초에 알려 주는 예시 한 줄 (내 조건이 아닌 예시라고 화면에 따로 밝힌다)
  const EXAMPLE = '호가 6억 / KB 5억 / LTV 70% → 대출 3.5억 → 집값 현금 2.5억 (+ 예비비)';

  const api = { RESERVE_KEYS, RESERVE_NAMES, cashForHome, bestLoan, offersAt, whyList, maxAskForK, minKbForP, houseAt, kbRows, EXAMPLE };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.HCReverse = api;
})(typeof window === 'object' ? window : globalThis);
