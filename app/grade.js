// app/grade.js — 가보니 엄격 채점 엔진 (데이트 장소 · 부동산 단지 공용, S~E 6등급)
// 기본은 60점대에서 출발하고, 실제로 모은 자료(표본·반응·영업/운영 정보·연식·세대수·도보 거리·거래)에서
// 확인된 결점만 감점한다. 자료가 없는 값은 지어내지 않는다 — 없는 자료는 그 자체로 감점·상한 사유다.
// 브라우저에서는 window.GaboniGrade, Node(시험·자동갱신)에서는 require()로 쓴다. DOM·네트워크를 쓰지 않는다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.GaboniGrade = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  const KEY = 'hc-grade-cfg';
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const num = (v, d) => Number.isFinite(+v) ? +v : d;

  // ── 기본값 (관리자 메뉴에서 모두 조정 가능) ──
  const DEFAULT = {
    v: 1,
    cuts: { S: 90, A: 80, B: 70, C: 60, D: 45 }, // 아래 경계: S 90+ · A 80~89 · B 70~79 · C 60~69 · D 45~59 · E 44 이하
    // 데이트 장소(맛집·카페·가볼 곳) — 기본 62점 출발, 실데이터 가중치·감점 중심
    date: {
      base: 62,
      wSample: 10,      // 표본(블로그 글·이용자 별점) 가중치
      wRate: 20,        // 반응(좋다/아쉽다·별점) 가중치
      wInfo: 8,         // 확인된 영업·운영 정보 가중치
      minSample: 10,    // 표본 최소 기준 (이보다 적으면 상한)
      fullSample: 50,   // 표본 만점 기준 (글 50개 수준)
      sampleCap: 58,    // 표본 부족 상한 (D)
      dNeg: 15,         // 부정·불만·낮은 별점 감점
      dRecency: 8,      // 오래된 자료(최근성) 감점
      dInfoMissing: 14, // 영업·정보 누락 감점
      freshDays: 45,    // 이 안이면 최근성 감점 0
      staleDays: 180    // 이보다 오래되면 최근성 감점 만점
    },
    // 부동산 단지 — 기본 62점 출발, 실데이터 감점 중심
    estate: {
      base: 62,
      wAge: 12,      // 연식(새 단지일수록) 가중치
      wWalk: 14,     // 역·초등학교 도보 접근 가중치
      wScale: 6,     // 세대수 규모 가중치
      wDeal: 12,     // 최근 거래 활동(근거) 가중치
      dAge: 16,      // 연식 감점
      dSmall: 8,     // 소규모 세대수 감점
      dWalk: 10,     // 역·학교 도보 거리 감점
      dCliff: 12,    // 거래절벽·변동성 감점
      evidenceMin: 2,   // 최근 1년 거래 이보다 적으면
      evidenceCap: 58   // 시세 대비 근거 부족 상한
    }
  };

  const PARTS = {
    date: { base: [40, 80], wSample: [0, 30], wRate: [0, 40], wInfo: [0, 30], minSample: [1, 100], fullSample: [5, 200], sampleCap: [0, 89], dNeg: [0, 40], dRecency: [0, 30], dInfoMissing: [0, 40], freshDays: [0, 365], staleDays: [7, 730] },
    estate: { base: [40, 80], wAge: [0, 30], wWalk: [0, 30], wScale: [0, 30], wDeal: [0, 30], dAge: [0, 40], dSmall: [0, 30], dWalk: [0, 30], dCliff: [0, 40], evidenceMin: [0, 20], evidenceCap: [0, 89] }
  };

  // 받은 설정을 기본값에 합치고 범위 안으로 자른다. 자르는 컷라인은 순서를 지킨다.
  function read(cfg) {
    const src = cfg && typeof cfg === 'object' ? cfg : {};
    const out = { v: DEFAULT.v, cuts: { ...DEFAULT.cuts }, date: { ...DEFAULT.date }, estate: { ...DEFAULT.estate } };
    for (const part of ['date', 'estate']) {
      for (const k of Object.keys(DEFAULT[part])) {
        if (src[part] && src[part][k] != null && Number.isFinite(+src[part][k])) out[part][k] = clamp(+src[part][k], PARTS[part][k][0], PARTS[part][k][1]);
      }
    }
    const cuts = ['S', 'A', 'B', 'C', 'D'];
    for (const k of cuts) if (src.cuts && src.cuts[k] != null && Number.isFinite(+src.cuts[k])) out.cuts[k] = clamp(Math.round(+src.cuts[k]), 0, 100);
    // 컷라인은 내림차순: S > A > B > C > D
    for (let i = 1; i < cuts.length; i++) {
      const hi = out.cuts[cuts[i - 1]], lo = out.cuts[cuts[i]];
      if (lo >= hi) out.cuts[cuts[i]] = Math.max(0, hi - 1);
    }
    if (out.date.staleDays <= out.date.freshDays) out.date.staleDays = out.date.freshDays + 7;
    if (out.date.fullSample < out.date.minSample) out.date.fullSample = out.date.minSample;
    return out;
  }

  function loadConfig() {
    try {
      if (typeof localStorage !== 'undefined') { const raw = localStorage.getItem(KEY); if (raw) return read(JSON.parse(raw)); }
    } catch {}
    return read(null);
  }
  function storeConfig(cfg) {
    const c = read(cfg);
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(c)); } catch {}
    return c;
  }
  function resetConfig() {
    try { if (typeof localStorage !== 'undefined') localStorage.removeItem(KEY); } catch {}
    return read(null);
  }

  function cut(score, cfg) {
    const c = (cfg && cfg.cuts) || DEFAULT.cuts;
    const s = Math.round(+score || 0);
    if (s >= c.S) return 'S';
    if (s >= c.A) return 'A';
    if (s >= c.B) return 'B';
    if (s >= c.C) return 'C';
    if (s >= c.D) return 'D';
    return 'E';
  }

  // 날짜 차이(일). today는 'YYYY-MM-DD' 또는 Date/ms.
  function dayNumber(t) {
    if (t == null) return null;
    if (typeof t === 'number') return Math.floor(t / 864e5);
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(t));
    if (m) return Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5);
    const d = new Date(t);
    return Number.isFinite(d.getTime()) ? Math.floor(d.getTime() / 864e5) : null;
  }
  function ageDays(dateStr, today) {
    const a = dayNumber(dateStr), b = dayNumber(today);
    if (a == null || b == null) return null;
    return Math.max(0, b - a);
  }

  // ── 데이트 장소 채점 ──
  // inp: { kind:'food'|'cafe'|'date', facts:{hours,menu,phone,rest,parking,open,fee,show,spend}, infoDate, infoAgeDays,
  //        sample:{posts,userN,userAvg,rate,good,bad,sorry,ad}|null, photo, today }
  const DATE_FIELDS = {
    food: [['hours', .25, '영업시간'], ['menu', .25, '메뉴·가격'], ['phone', .20, '전화번호'], ['rest', .15, '쉬는 날'], ['parking', .15, '주차']],
    date: [['open', .35, '여는 시간'], ['fee', .25, '입장료'], ['show', .25, '공연·전시'], ['spend', .15, '이용 금액']]
  };
  function dateInput(inp) {
    const kind = inp && inp.kind === 'date' ? 'date' : 'food';
    const F = (inp && inp.facts) || {};
    const fields = DATE_FIELDS[kind];
    const have = fields.filter(([k]) => !!F[k]);
    const infoScore = clamp(have.reduce((a, [, w]) => a + w, 0), 0, 1);
    const missing = fields.filter(([k]) => !F[k]).map(([, , label]) => label);
    const s = inp && inp.sample && typeof inp.sample === 'object' ? inp.sample : null;
    return { kind, fields, infoScore, missing, sample: s, inp };
  }
  function dateScore(inp, cfg) {
    const c = read(cfg).date, x = dateInput(inp), sample = x.sample;
    let score = c.base + c.wInfo * x.infoScore;
    const parts = { base: c.base, info: c.wInfo * x.infoScore };
    // 최근성: 자료 날짜를 모르면 절반만 감점한다(오래됐다고 단정하지 않는다).
    const days = x.inp && x.inp.infoAgeDays != null ? +x.inp.infoAgeDays : ageDays(x.inp && x.inp.infoDate, x.inp && x.inp.today);
    const rec = days == null ? .25 : days <= c.freshDays ? 0 : days >= c.staleDays ? 1 : (days - c.freshDays) / (c.staleDays - c.freshDays);
    score -= c.dRecency * rec; parts.recency = -c.dRecency * rec;
    score -= c.dInfoMissing * (1 - x.infoScore); parts.missing = -c.dInfoMissing * (1 - x.infoScore);

    let N = 0, q = 0, neg = 0, measured = false, capped = false;
    if (sample) {
      measured = true;
      const posts = Math.max(0, num(sample.posts, 0)), userN = Math.max(0, num(sample.userN, 0));
      N = posts + userN * 5;
      const qBlog = posts > 0 && sample.rate != null ? clamp((+sample.rate - 1) / 4, 0, 1) : null;
      const qUser = userN > 0 && sample.userAvg != null ? clamp((+sample.userAvg - 1) / 4, 0, 1) : null;
      if (qBlog != null && qUser != null) q = (posts * qBlog + userN * 5 * qUser) / Math.max(1, posts + userN * 5);
      else q = qBlog != null ? qBlog : qUser != null ? qUser : 0;
      const good = Math.max(0, num(sample.good, 0)), bad = Math.max(0, num(sample.bad, 0)), sorry = Math.max(0, num(sample.sorry, 0));
      const ratio = good + bad > 0 ? (bad + .5 * sorry) / Math.max(1, good + bad) : 0;
      const low = userN >= 2 && sample.userAvg != null ? clamp((3.5 - (+sample.userAvg)) / 2.5, 0, 1) : 0;
      neg = clamp(.8 * ratio + .5 * low, 0, 1);
      const scene = Math.min(1, Math.sqrt(N / c.fullSample));
      score += c.wSample * scene; parts.sample = c.wSample * scene;
      if (N >= c.minSample) { const rc = Math.pow(clamp((q - .82) / .18, 0, 1), 1.5); score += c.wRate * rc; parts.rate = c.wRate * rc; }
      score -= c.dNeg * neg; parts.neg = -c.dNeg * neg;
      if (N < c.minSample) { capped = true; parts.cap = c.sampleCap; score = Math.min(score, c.sampleCap); }
    } else {
      parts.sample = 0; parts.rate = 0; parts.neg = 0;
    }
    score = Math.max(0, Math.min(100, Math.round(score)));
    const grade = cut(score, read(cfg));
    const good = dateGood(x, sample, N, q, parts), warn = dateWarn(x, sample, N, neg, days, capped, score, c);
    return { kind: x.kind, score, grade, good, warn, sampleN: N, measured, capped, infoScore: x.infoScore, parts };
  }
  function dateGood(x, sample, N, q, parts) {
    const L = [];
    if (x.infoScore >= .999) L.push(x.kind === 'date' ? '여는 시간·입장료·볼거리까지 확인' : '영업시간·메뉴·전화까지 확인');
    else if (x.infoScore >= .6) L.push(x.kind === 'date' ? '운영 정보 대부분 확인' : '가게 정보 대부분 확인');
    if (sample && N >= 10) {
      const rg = parts.rate > 0;
      if (q >= .8) L.push('블로그 반응 좋아요 · 글 ' + Math.round(N) + '개');
      else if (rg) L.push('블로그 반응 괜찮아요 · 글 ' + Math.round(N) + '개');
    } else if (sample && num(sample.userN, 0) > 0 && sample.userAvg != null) L.push('이용자 ' + sample.userN + '명 평균 ' + (+sample.userAvg).toFixed(1) + '점');
    if (!L.length && x.inp && x.inp.photo) L.push('관광공사 사진 있음');
    if (!L.length) L.push('확인된 자료 있음');
    return L[0];
  }
  function dateWarn(x, sample, N, neg, days, capped, score, c) {
    if (sample && capped) return '평가가 적어 ' + c.sampleCap + '점까지만 줘요';
    if (!sample) {
      if (x.missing.length) return x.missing.slice(0, 2).join('·') + ' 확인 안 됨';
      if (days != null && days > c.freshDays) return '자료가 ' + days + '일 지남';
      return x.kind === 'date' ? '뚜렷한 결점 없음' : '아직 평가 없음';
    }
    if (neg >= .2) return '아쉬운 반응 있어 감점';
    if (x.missing.length) return x.missing.slice(0, 2).join('·') + ' 확인 안 됨';
    if (days != null && days > c.freshDays) return '자료가 ' + days + '일 지남';
    if (num(sample.sorry, 0) > 0) return '아쉽다는 글도 있어요';
    return '뚜렷한 결점 없음';
  }

  // ── 부동산 단지 채점 ──
  // inp: { yr, hh, stationMin, schoolMin, deals12, lastDealDays, vol(0..1), today }
  function estateScore(inp, cfg) {
    const C = read(cfg), c = C.estate, x = inp || {};
    const nowY = (() => { const d = x.today ? new Date(x.today) : new Date(); const y = d.getFullYear(); return Number.isFinite(y) ? y : 2026; })();
    const yr = x.yr != null && +x.yr > 1900 ? +x.yr : null;
    const age = yr == null ? null : Math.max(0, nowY - yr);
    const hh = x.hh != null && +x.hh > 0 ? +x.hh : null;
    const st = x.stationMin != null && Number.isFinite(+x.stationMin) ? +x.stationMin : null;
    const sc = x.schoolMin != null && Number.isFinite(+x.schoolMin) ? +x.schoolMin : null;
    const deals12 = Math.max(0, num(x.deals12, 0));
    const last = x.lastDealDays != null && Number.isFinite(+x.lastDealDays) ? +x.lastDealDays : null;
    const vol = clamp(num(x.vol, 0), 0, 2);

    const ageC = age == null ? 0 : age <= 5 ? 1 : age <= 10 ? .8 : age <= 15 ? .55 : age <= 20 ? .3 : age <= 25 ? .1 : 0;
    const ageP = age == null ? .5 : age <= 5 ? 0 : age <= 10 ? .15 : age <= 15 ? .35 : age <= 20 ? .6 : age <= 25 ? .8 : 1;
    const hhC = hh == null ? 0 : hh >= 1500 ? 1 : hh >= 1000 ? .85 : hh >= 500 ? .65 : hh >= 300 ? .4 : hh >= 150 ? .2 : 0;
    const hhP = hh == null ? .2 : hh < 100 ? 1 : hh < 200 ? .7 : hh < 300 ? .45 : hh < 500 ? .2 : 0;
    const stC = st == null ? 0 : st <= 5 ? 1 : st <= 10 ? .8 : st <= 15 ? .55 : st <= 20 ? .3 : st <= 30 ? .1 : 0;
    const stP = st == null ? .5 : st <= 5 ? 0 : st <= 10 ? .1 : st <= 15 ? .3 : st <= 20 ? .5 : st <= 30 ? .8 : 1;
    const scC = sc == null ? 0 : sc <= 5 ? 1 : sc <= 10 ? .8 : sc <= 15 ? .55 : sc <= 20 ? .3 : .1;
    const scP = sc == null ? .3 : sc <= 5 ? 0 : sc <= 10 ? .2 : sc <= 15 ? .5 : sc <= 20 ? .8 : 1;
    const accessC = .65 * stC + .35 * scC, accessP = .65 * stP + .35 * scP;
    const recC = last == null ? 0 : last <= 60 ? 1 : last <= 120 ? .75 : last <= 180 ? .5 : last <= 270 ? .25 : 0;
    const cntC = deals12 >= 6 ? 1 : deals12 >= 4 ? .8 : deals12 >= 3 ? .65 : deals12 >= 2 ? .45 : deals12 === 1 ? .2 : 0;
    const dealC = .6 * recC + .4 * cntC;
    const cliffP = deals12 === 0 ? 1 : deals12 === 1 ? .75 : deals12 === 2 ? .45 : deals12 === 3 ? .25 : 0;
    const volP = vol >= .2 ? .6 : vol >= .12 ? .35 : vol >= .06 ? .15 : 0;
    const cliffDed = Math.min(1, .75 * cliffP + .35 * volP);

    const credits = c.wAge * ageC + c.wWalk * accessC + c.wScale * hhC + c.wDeal * dealC;
    const deductions = c.dAge * ageP + c.dSmall * hhP + c.dWalk * accessP + c.dCliff * cliffDed;
    let score = c.base + credits - deductions, capped = false;
    if (deals12 < c.evidenceMin) { capped = true; score = Math.min(score, c.evidenceCap); }
    score = Math.max(0, Math.min(100, Math.round(score)));
    const grade = cut(score, C);
    const info = { yr, age, hh, st, sc, deals12, last, vol, capped };
    return { kind: 'estate', score, grade, good: estateGood(info), warn: estateWarn(info, C, score), capped, parts: { base: c.base, credits: Math.round(credits), deductions: Math.round(deductions), cap: capped ? c.evidenceCap : 100 } };
  }
  function estateGood(x) {
    const L = [];
    if (x.st != null && x.st <= 10) L.push('역 도보 ' + x.st + '분');
    if (x.sc != null && x.sc <= 10) L.push('초등학교 도보 ' + x.sc + '분');
    if (x.age != null && x.age <= 10) L.push(x.yr + '년 준공 · ' + x.age + '년차');
    if (x.hh != null && x.hh >= 1000) L.push(x.hh.toLocaleString('ko-KR') + '세대 큰 단지');
    if (x.deals12 >= 4) L.push('최근 1년 거래 ' + x.deals12 + '건');
    if (!L.length) L.push('확인된 단지 자료 있음');
    return L.slice(0, 2).join(' · ');
  }
  function estateWarn(x, C, score) {
    const L = [];
    if (x.capped && x.deals12 < C.estate.evidenceMin) L.push('최근 1년 거래 ' + x.deals12 + '건뿐 · 상한 ' + C.estate.evidenceCap);
    else if (x.deals12 === 0) L.push('최근 1년 거래 기록 없음');
    else if (x.deals12 === 1) L.push('최근 1년 거래 1건뿐');
    if (x.age != null && x.age >= 20) L.push(x.yr + '년 준공 · ' + x.age + '년차');
    if (x.hh != null && x.hh < 300) L.push(x.hh + '세대 소규모');
    if (x.st == null) L.push('역 도보 시간 확인 안 됨');
    else if (x.st > 15) L.push('역 도보 ' + x.st + '분');
    if (x.sc == null) L.push('초등학교 도보 시간 확인 안 됨');
    else if (x.sc > 15) L.push('초등학교 도보 ' + x.sc + '분');
    if (x.vol >= .12) L.push('거래가 ' + Math.round(x.vol * 100) + '% 출렁');
    if (!L.length) return '뚜렷한 결점 없음';
    return L.slice(0, 2).join(' · ');
  }

  function distribution(results) {
    const D = { S: 0, A: 0, B: 0, C: 0, D: 0, E: 0 };
    for (const r of results || []) { const g = r && r.grade ? r.grade : (typeof r === 'string' ? r : null); if (g && D[g] != null) D[g]++; }
    const total = Object.values(D).reduce((a, b) => a + b, 0);
    return { ...D, total, pct: Object.fromEntries(Object.entries(D).map(([k, v]) => [k, total ? Math.round(v / total * 1000) / 10 : 0])) };
  }

  // 고정 class: 등급 배지 색(어두운 네이비·테라코타 중심, 앱 색과 맞춘다)
  const CSS = '.gdB{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:6px;font:800 12.5px/1 system-ui,"Pretendard",sans-serif;letter-spacing:0;color:#fff;vertical-align:middle;margin-left:4px}.gdB.gS{background:#243048}.gdB.gA{background:#E8552F}.gdB.gB{background:#1A6249}.gdB.gC{background:#667085}.gdB.gD{background:#8A6A5C}.gdB.gE{background:#B62638}.gdOne{flex:1 0 100%;display:block;margin:3px 0 0!important;font-size:12.5px;line-height:17px;color:#5C6577;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.srL .gdOne::before{content:none!important}.gdOne b{font-weight:700;color:#243048}.gdOne i{font-style:normal;color:#98A2B3}.gdBox{margin:8px 0;padding:10px 12px;border-radius:12px;background:#F8F6F4}.gdBox .gdH{display:flex;align-items:baseline;gap:6px;margin:0 0 4px}.gdBox .gdH b{font-size:24px;font-weight:800;color:#243048}.gdBox p{margin:2px 0;font-size:13.5px;line-height:1.5;color:#475467}.gdBox p.g{color:#1A6249}.gdBox p.w{color:#8A4B36}.gdBox small{display:block;margin-top:4px;font-size:12px;color:#8A94A6}.gdAdm{display:grid;gap:10px}.gdAdm fieldset{border:1px solid var(--line,#E6E7EA);border-radius:12px;padding:10px 12px;margin:0}.gdAdm legend{font-weight:700;font-size:13.5px;padding:0 4px;color:#243048}.gdAdm label{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:4px 0;font-size:13.5px;color:#344054}.gdAdm label input[type=range]{grid-column:1/-1;width:100%;accent-color:#E8552F}.gdAdm label b{font-variant-numeric:tabular-nums;color:#243048;min-width:34px;text-align:right}.gdAdm .gdPrev{padding:10px 12px;border-radius:12px;background:#F8F6F4;font-size:13.5px;line-height:1.6}.gdAdm .gdPrev b{font-weight:800;color:#243048}.gdAdm .gdPrev b.gdB{color:#fff}.gdAdm .gdCuts{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.gdAdm .gdCuts label{display:flex;flex-direction:column;align-items:stretch;gap:2px;font-size:12px;color:#667085}.gdAdm .gdCuts input{width:100%;min-height:36px;text-align:center;font-weight:700}.gdAdm .gdBtn{display:flex;gap:8px;flex-wrap:wrap}.gdAdm .gdBtn button{flex:1;min-height:44px;border-radius:11px;border:1px solid var(--line,#D1D6DB);background:#fff;font-weight:700;color:#243048}.gdAdm .gdBtn button.save{background:#243048;color:#fff;border-color:#243048}';

  return {
    KEY, DEFAULT, CSS,
    read, loadConfig, storeConfig, resetConfig, cut, ageDays,
    dateScore, estateScore, distribution,
    GRADE_WORD: { S: '압도적 근거', A: '근거 충분', B: '무난', C: '보통', D: '감점 요인', E: '근거 매우 취약' }
  };
});
