// app/date-budget.js — 예산만 고르면 하루 코스와 예상 비용을 짠다. 화면과 떨어져 있어 tests/date-budget.test.js에서 그대로 시험한다.
// 값은 두 사람 기준. 확인한 값(shop, fee, free, fare)과 짐작한 값(avg, guess)을 섞지 않고 갈래(by)를 붙인다.
// 근거가 없는 값은 만들지 않는다. 저녁처럼 고르기 나름인 것은 "얼마까지 쓸 수 있는지"를 남은 예산에서 거꾸로 셈한다.
// 브라우저에서는 window.DateBudget, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DateBudget = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  // 서울 음식점 평균(한 사람). 행정안전부 지방물가정보 2026년 11월. 원문은 못 열어 두 보도의 같은 숫자를 옮겼다.
  // https://www.fnnews.com/news/202612211330403942 , http://www.mediadale.com/news/articleView.html?idxno=300518
  const AVG = { asOf: '2026-11', where: '서울', source: '행정안전부 지방물가정보',
    menu: { 김밥: 3923, 자장면: 7808, 김치찌개: 8923, 칼국수: 10115, 비빔밥: 12077, 냉면: 12692, 삼계탕: 18192, '삼겹살 200g': 21509 } };
  // 한 끼 값의 폭(한 사람). 위 평균 가운데 두 차림을 골라 천 원 단위로 벌린 것이다.
  // of는 근거로 삼은 차림, cat은 그 차림을 파는 집의 갈래다. 갈래가 맞지 않는 집에는 이 값을 붙이지 않는다.
  const NOODLE = /중식|중국|칼국수|국수|분식|김밥|찌개|백반|기사식당|한식뷔페|우동|돈까스|덮밥/;
  const MEAL = {
    snack: { lo: 3000, hi: 8000, say: '김밥~자장면', of: ['김밥', '자장면'], cat: /분식|김밥|떡볶이|국수|중식|중국|우동/ },
    easy: { lo: 7000, hi: 9000, say: '자장면~김치찌개', of: ['자장면', '김치찌개'], cat: NOODLE },
    meal: { lo: 10000, hi: 13000, say: '칼국수~냉면', of: ['칼국수', '냉면'], cat: /칼국수|국수|냉면|비빔밥|한식|찌개|백반|국밥|탕/ },
    good: { lo: 18000, hi: 25000, say: '삼계탕~삼겹살', of: ['삼계탕', '삼겹살 200g'], cat: /육류|고기|삼겹|갈비|삼계탕|닭|곱창|족발|보쌈/ }
  };
  // 카페 한 잔은 공식 평균을 찾지 못했다. 우리가 정한 어림값이다. 싸게 파는 가맹점은 2026년 1월 포장 2,000원 보도(https://www.sedaily.com/article/14166963)를 바탕으로 했다.
  const CUP = { lo: 3000, hi: 6000 }, TOGO = { lo: 2000, hi: 3500 };
  const CHEAP = /메가MGC|메가커피|컴포즈|빽다방|더벤티|바나프레소|매머드|테이크아웃/i;
  // 교통카드 어른 한 사람. 버스 https://news.seoul.go.kr/traffic/archives/1706 , 지하철 http://www.sillimlrt.com/kr/html/sub01/010201.html (2026-12-27 확인)
  const FARE = { asOf: '2026-12', where: '수도권', bus: 1500, rail: 1550, teenBus: 900, teenRail: 900, step: 100, far: 30000 };
  // 머무는 시간은 우리가 정한 어림값이다. 장소 자료에 관람 시간이 있으면 그것을 쓴다.
  const STAY = { food: 60, dinner: 80, cafe: 70, walk: 60, show: 90, night: 40 };
  const TIERS = [50000, 100000, 200000];
  const PUB = /술집|호프|요리주점|포장마차|와인바|칵테일|이자카야|맥주|단란|유흥/;
  // 이름만 남은 자리나 볼일이 있어야 가는 곳은 놀 곳으로 넣지 않는다.
  const NOTGO = /도서관|문화원|어학|학원|문화회관|문화센터|공연장|극장|아트홀|콘서트홀|교육|사택|전투지|의거지|자결|집결지|관광특구| 터$|센터$/;
  const LEG = 1500, GAP = 270, DINNER = 17 * 60 + 30;

  const deg = Math.PI / 180;
  const metres = (a, b) => Math.hypot((a.lat - b.lat) * 111195, (a.lng - b.lng) * 111195 * Math.cos((a.lat + b.lat) / 2 * deg));
  const hm = t => { const [h, m] = String(t || '').split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) && h >= 0 && h < 30 && m >= 0 && m < 60 ? h * 60 + m : NaN; };
  const clock = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const five = m => Math.ceil(m / 5) * 5;
  const won = (lo, hi, by, more) => ({ lo, hi, by, ...more });

  // 두 곳 사이. 실제 길을 받았으면(leg) 그것을 쓰고, 없으면 직선거리에 3할을 더해 걷는 시간으로 어림한다.
  function hop(a, b, leg) {
    const v = leg && leg(a, b);
    if (v && v.min > 0) return { min: v.min, m: v.m || 0, way: v.way || 'walk', real: true, fare: v.fare == null ? null : v.fare };
    const m = metres(a, b) * 1.3;
    return m <= LEG ? { min: Math.max(1, Math.ceil(m / 67)), m: Math.round(m), way: 'walk', real: false, fare: 0 }
      : { min: Math.ceil(12 + m / 300), m: Math.round(m), way: 'ride', real: false, fare: null };
  }

  // 그 시각에 들어가 머물 수 있는지: true, false, null(모름). open: {off:[쉬는 요일 0~6], h:[[여는 분, 닫는 분]], last: 마지막 입장 분, always: 늘 엶, hol: 명절이나 공휴일에 쉼, m: 열두 달마다 [여는 분, 닫는 분, 마지막 입장]}
  function openAt(p, at, stay, day, holiday, month) {
    const o = p.open;
    if (!o) return null;
    if (o.always) return true;
    if (holiday && o.hol) return null;
    if (Array.isArray(o.off) && o.off.includes(day)) return holiday ? null : false;
    const M = o.m && o.m[(month || 0) - 1], H = o.m ? M && [[M[0], M[1]]] : o.h, last = o.m ? M && M[2] : o.last;
    if (!Array.isArray(H) || !H.length) return null;
    const ok = H.some(([a, b]) => at >= a && at + stay <= b) && !(last != null && at > last);
    return ok ? (Array.isArray(o.off) ? true : null) : false;
  }

  // 닫는 시각. 일찍 닫는 곳은 낮에 먼저 간다.
  const endOf = (o, month) => o.always ? 1440 : o.m ? (o.m[(month || 0) - 1] || [0, 1440])[1] : o.h ? Math.max(...o.h.map(h => h[1])) : 1440;

  // 장소 하나의 값(사람 수만큼). 확인한 값이 없으면 null.
  function known(p, n, day) {
    if (Array.isArray(p.free) && p.free.includes(day)) return won(0, 0, 'free', { asOf: p.asOf });
    if (p.fee === 0) return won(0, 0, 'free', { asOf: p.asOf });
    if (p.fee > 0) return won(p.fee * n, (p.feeMax || p.fee) * n, 'fee', { asOf: p.asOf });
    const M = (p.menu || []).filter(m => m && m[1] > 0);
    if (M.length) { const v = M.map(m => m[1]); return won(Math.min(...v) * n, Math.max(...v) * n, 'shop', { asOf: p.asOf, menu: M }); }
    return null;
  }

  // 예산에 맞춘 차림. 작은 예산은 무료로 놀 곳을 두 곳 넣어 하루를 채운다. 가운데 예산보다 크면 저녁 값은 정하지 않고 남은 돈을 알려 준다.
  function shape(budget, people) {
    const each = budget / people;
    return each < 40000 ? { lunch: 'easy', dinner: 'snack', cup: TOGO } : each < 80000 ? { lunch: 'meal', dinner: 'good', cup: CUP } : { lunch: 'meal', dinner: 'left', cup: CUP };
  }
  // 놀 곳 한 곳에 한 사람이 쓸 수 있는 돈. 밥, 카페, 교통비의 높은 값을 먼저 빼고, 저녁을 비워 둔 예산은 저녁 몫으로 한 사람 4만 원을 남긴다.
  function feeCap(S, want, budget, n, move) {
    const eat = want.reduce((a, k) => a + (k === 'cafe' ? S.cup.hi : k === 'lunch' || k === 'dinner' ? S[k] === 'left' ? 40000 : MEAL[S[k]].hi : 0), 0);
    return Math.max(0, (budget - move.hi) / n - eat);
  }
  // 갈래가 맞는 집에만 평균값을 붙인다. 맞지 않으면 값을 지어내지 않고 null.
  function rough(p, k, c, S, n) {
    if (c === 'cafe') { const b = CHEAP.test(p.name + ' ' + (p.cat || '')) ? TOGO : CUP; return won(b.lo * n, b.hi * n, 'guess'); }
    const b = c === 'food' && MEAL[S[k]];
    return b && b.cat.test(p.cat || '') ? won(b.lo * n, b.hi * n, 'avg', { say: b.say, asOf: AVG.asOf, where: AVG.where }) : null;
  }
  // 시작 시각에 맞춘 차례. 밥과 밥 사이는 네 시간 반을 비우고, 밥 바로 뒤에 카페를 두지 않는다.
  function slots(start) {
    if (start < 14 * 60) return ['lunch', 'play', 'cafe', 'play', 'dinner'];
    if (start < 16 * 60) return ['play', 'cafe', 'play', 'dinner'];
    if (start < DINNER - 60) return ['play', 'dinner', 'night'];
    return ['dinner', 'night'];
  }

  // spots: {food:[], cafe:[], date:[]}. 장소마다 {id,name,lat,lng} 와 있으면 cat, fee, free(무료인 요일), menu, open, spend(분), asOf.
  // 돌려주는 값: {ok, stops:[{c,x,at,end,stay,hop,cost,open}], move, sum:{lo,hi}, over, left, miss:[…]}
  function plan(o) {
    const budget = +o.budget, n = o.people || 2, day = o.day, start = Number.isFinite(hm(o.start)) ? hm(o.start) : 12 * 60;
    if (!(budget > 0) || !(n > 0)) return { ok: false, why: 'budget' };
    const S = shape(budget, n), used = new Set(o.skip || []), move = ways(o, n), adult = o.adult === true, turn = o.turn || 0;
    const okPlace = (p, k) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !used.has(p.id) && p.group !== 'stay' && !((k === 'play' || k === 'night') && NOTGO.test(p.name || '')) && (adult || !PUB.test((p.cat || '') + ' ' + (p.name || '')));
    const sure0 = p => Array.isArray(p.free) && p.free.includes(day) ? 0 : p.fee || 0;
    const stops = []; let now = start, at = o.from || null, fed = -1e9;
    const want = slots(start); let purse = feeCap(S, want, budget, n, move);
    for (let i = 0; i < want.length; i++) {
      const k = want[i], c = k === 'lunch' || k === 'dinner' ? 'food' : k === 'cafe' ? 'cafe' : 'date';
      if (k === 'cafe' && stops.length && stops[stops.length - 1].c === 'food') continue;
      const list = [];
      for (const p of (o.spots && o.spots[c]) || []) {
        if (!okPlace(p, k)) continue;
        const h = at ? hop(at, p, o.leg) : { min: 0, m: 0, way: 'walk', real: true, fare: 0 };
        if (stops.length && h.way !== 'walk') continue;
        const show = p.show === true;
        const stay = (o.stay && o.stay[stops.length]) || p.spend || (k === 'dinner' ? STAY.dinner : c === 'food' ? STAY.food : c === 'cafe' ? STAY.cafe : k === 'night' ? STAY.night : show ? STAY.show : STAY.walk);
        let t = five(now + h.min);
        if (k === 'dinner') t = Math.max(t, Math.min(DINNER, start >= 14 * 60 ? DINNER : 24 * 60), five(fed + GAP));
        const open = openAt(p, t, stay, day, o.holiday, o.month);
        if (open === false) continue;
        // 경복궁과 경복궁 건청궁처럼 한 곳의 안팎은 두 곳으로 치지 않는다.
        if (c === 'date' && (sure0(p) > purse || stops.some(s => s.c === 'date' && (metres(s.x, p) <= 60 || p.name.startsWith(s.x.name) || s.x.name.startsWith(p.name))))) continue;
        const sure = known(p, n, day), cost = sure || rough(p, k, c, S, n), cap = c === 'cafe' ? S.cup.hi : c === 'food' && S[k] !== 'left' ? MEAL[S[k]].hi : Infinity;
        if (sure && sure.by === 'shop' && sure.lo > cap * n) continue;
        // 값과 여는 시간을 아는 곳, 가까운 곳, 앞에서 고른 놀 곳과 갈래가 다른 곳부터.
        const same = stops.some(s => s.c === c && (c === 'date' ? !!s.x.show === show : (s.x.cat || '') === (p.cat || '')));
        const fit = cost ? cost.hi > cap * n ? 200 : 0 : c === 'food' && S[k] === 'left' ? 0 : 900;
        list.push({ p, h, t, stay, open, cost, cap, rank: fit - (k === 'play' && open && !stops.some(s => s.c === 'date') && endOf(p.open, o.month) <= 19 * 60 ? 350 : 0) - (sure ? 200 : 0) + (open ? 0 : 300) + (same ? 400 : 0) + (stops.length ? h.m + (h.m < 120 ? 300 : 0) : 0) });
      }
      if (!list.length) continue;
      list.sort((a, b) => a.rank - b.rank || String(a.p.id).localeCompare(String(b.p.id)));
      const g = list[stops.length ? 0 : turn % list.length];
      used.add(g.p.id);
      stops.push({ k, c, x: g.p, at: g.t, end: g.t + g.stay, stay: g.stay, hop: g.h, cost: g.cost, open: g.open });
      now = g.t + g.stay; at = g.p; if (c === 'food') fed = g.t; // 밥과 카페에서 아낀 만큼 놀 곳에 쓸 수 있다.
      if (c === 'date') purse -= sure0(g.p); else if (g.cost && Number.isFinite(g.cap)) purse += g.cap - g.cost.hi / n;
    }
    const miss = ['food', 'cafe', 'date'].filter(c => want.some(k => (k === 'lunch' || k === 'dinner' ? 'food' : k === 'cafe' ? 'cafe' : 'date') === c) && !stops.some(s => s.c === c));
    if (stops.length < 2 || !stops.some(s => s.c === 'food')) return { ok: false, why: 'few', miss };
    rest(stops, o.month);
    // 놀 곳이 모자라 저녁까지 한 시간 반 넘게 비면 저녁을 빼고 반나절 코스로 둔다.
    if (stops[stops.length - 1].gap > 90) stops.pop();
    for (const s of stops) if (!s.cost) s.cost = won(0, 0, S[s.k] === 'left' ? 'left' : 'ask');
    return total({ ok: true, budget, people: n, start, stops, move, miss });
  }

  // 저녁까지 시간이 남으면 바로 앞의 놀 곳과 카페에 나누어 더 머문다. 한 곳에 40분 넘게 더하지 않고, 닫는 시각은 넘기지 않는다.
  function rest(stops, month) {
    const time = o => !o || o.always ? null : o.m ? o.m[(month || 0) - 1] && [o.m[month - 1].slice(0, 2)] : o.h;
    const i = stops.findIndex(s => s.k === 'dinner'); if (i < 1) return;
    let gap = stops[i].at - five(stops[i - 1].end + stops[i].hop.min);
    for (let j = i - 1; j >= 0 && gap >= 10; j--) {
      const s = stops[j]; if (s.c === 'food' || s.x.spend) continue;
      const H = time(s.x.open), room = H ? Math.max(0, ...H.filter(([a, b]) => s.at >= a && s.end <= b).map(h => h[1] - s.end)) : 40;
      const add = Math.floor(Math.min(gap, 40, room) / 5) * 5; if (add < 5) continue;
      s.stay += add; s.end += add; gap -= add;
      for (let q = j + 1; q < i; q++) {
        const L = time(stops[q].x.open);
        if (L && !L.some(([a, b]) => stops[q].at + add >= a && stops[q].end + add <= b)) { s.stay -= add; s.end -= add; gap += add; for (let r = j + 1; r < q; r++) { stops[r].at -= add; stops[r].end -= add; } break; }
        stops[q].at += add; stops[q].end += add;
      }
    }
    if (gap > 0) stops[i].gap = gap;
  }

  // 오가는 교통비. 집에서 오가는 길을 모르면 대중교통 기본요금 왕복부터 30km 거리까지의 폭으로 적는다.
  function ways(o, n) {
    const teen = o.teen === true, base = teen ? FARE.teenBus : FARE.bus, rail = teen ? FARE.teenRail : FARE.rail;
    if (o.car) {
      const c = o.car; // {km, perL, won, toll, park} 를 모두 알 때만 셈한다
      if (!(c.km >= 0) || !(c.perL > 0) || !(c.won > 0)) return won(0, 0, 'ask', { way: 'car' });
      const g = Math.round(c.km / c.perL * c.won / 100) * 100 + (c.toll || 0);
      return won(g + (c.park || 0), g + (c.park || 0), 'guess', { way: 'car', noPark: c.park == null });
    }
    if (o.fare > 0) return won(o.fare * 2 * n, o.fare * 2 * n, 'fare', { way: 'ride' });
    return won(base * 2 * n, (rail + 4 * FARE.step) * 2 * n, 'fare', { way: 'ride', asOf: FARE.asOf });
  }

  // 합계. 값을 모르는 저녁(left)은 남은 예산을 그대로 적어 준다. 넘을 수 있으면 over로 알린다.
  function total(p) {
    const L = [...p.stops.map(s => s.cost), p.move];
    const lo = L.reduce((a, c) => a + c.lo, 0), hi = L.reduce((a, c) => a + c.hi, 0), left = p.stops.find(s => s.cost.by === 'left');
    const free = Math.floor((p.budget - hi) / 1000) * 1000;
    if (left) left.cost.upTo = Math.max(0, free);
    return { ...p, sum: { lo, hi }, over: hi > p.budget, sure: lo > p.budget, left: Math.max(0, free),
      ask: L.filter(c => c.by === 'ask' && c.way !== 'car').length, guess: L.some(c => c.by === 'avg' || c.by === 'guess') };
  }

  // 5만 원보다 적으면 12,000원처럼, 많으면 7만 8천 원처럼 적는다. 낮은 값은 내리고 높은 값은 올려 천 원까지만 적는다.
  const comma = w => String(w).replace(/\B(?=(\d{3})+$)/g, ',');
  const man = w => { const t = Math.round(w / 1000), m = Math.floor(t / 10); return (m ? m + '만' : '') + (t % 10 ? (m ? ' ' : '') + t % 10 + '천' : '') || '0'; };
  function span(lo, hi) {
    if (!hi) return '0원';
    if (lo === hi) return comma(hi) + '원';
    const a = Math.floor(lo / 1000) * 1000, b = Math.ceil(hi / 1000) * 1000;
    return b <= 50000 ? comma(a) + '~' + comma(b) + '원' : man(a) + '~' + man(b) + ' 원';
  }
  // 한 줄 말. 화면은 이 말만 쓴다.
  function say(c) {
    return c.by === 'free' ? '무료' : c.by === 'left' ? '둘이 ' + man(c.upTo) + ' 원까지' : c.by === 'ask' ? '값은 확인 필요' : (c.by === 'avg' || c.by === 'guess' ? '예상 ' : '') + span(c.lo, c.hi);
  }
  const head = p => '예상 ' + (p.stops.some(s => s.cost.by === 'left') ? man(p.budget) + ' 원 안' : span(p.sum.lo, p.sum.hi)) + (p.ask ? ' · 값 모르는 곳 ' + p.ask + '곳 빼고' : '') + (p.over ? ' · 예산을 넘을 수 있어요' : '');

  // 착한가격업소와 카카오에서 찾은 가게 잇기. 이름이 같고 길 이름과 번호까지 같을 때만 그 가게 값으로 본다.
  const plain = s => String(s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^0-9a-z가-힣]/g, '');
  const road = s => { const m = String(s || '').replace(/\([^)]*\)/g, ' ').match(/([가-힣0-9.·]+(?:로|길))\s*(\d+(?:-\d+)?)(?!\s*(?:길|로))/); return m ? m[1] + ' ' + m[2] : ''; };
  function good(x, list) {
    const a = road(x && (x.road || x.addr)), nm = plain(x && x.name); if (!a || !nm) return null;
    const hit = (list || []).filter(g => plain(g[0]) === nm && road(g[1]) === a);
    return hit.length === 1 ? hit[0] : null;
  }

  // 받아 둔 값과 시간을 장소에 붙인다. play: facts/cost/play.json의 at, shops: 그 시군구의 착한가격업소 줄.
  // 관광공사 장소는 번호로, 카카오에서 찾은 나들이 곳은 이름이 같고 150m 안일 때만 잇는다. tours는 DateMedia.places가 준 줄이다.
  function dress(spots, data) {
    const D = data || {}, at = D.play || {}, out = {};
    const tours = D.tours || [];
    for (const c of ['food', 'cafe', 'date']) out[c] = ((spots && spots[c]) || []).map(p => {
      if (c !== 'date') { const g = good(p, D.shops); return g ? { ...p, menu: g[3], asOf: D.shopsAsOf } : p; }
      let id = /^t\d+$/.test(p.id || '') ? p.id.slice(1) : '';
      if (!id) { const n = plain(p.name), H = n ? tours.filter(t => plain(t.name) === n && metres(t, p) <= 150) : []; if (H.length === 1) id = String(H[0].id).slice(1); }
      const r = id && Object.prototype.hasOwnProperty.call(at, id) ? at[id] : null;
      return r && r[1] ? { ...p, ...r[1], show: !!r[1].show, asOf: r[0] } : p;
    });
    return out;
  }

  // 시군구 하나의 값 자료를 받는다. area는 '서울특별시 중구' 같은 이름. 못 받으면 비워 두고 값은 확인 필요로 남는다.
  const kept = new Map();
  function json(url) {
    if (!kept.has(url)) kept.set(url, root.fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { kept.delete(url); return null; }));
    return kept.get(url);
  }
  async function load(area) {
    const [P, G] = await Promise.all([json('facts/cost/play.json'), json('facts/cost/good/index.json')]);
    const i = G && G.areas && G.areas[area], L = Number.isInteger(i) ? await json('facts/cost/good/' + i + '.json') : null;
    return { play: (P && P.at) || {}, playAsOf: P && P.asOf, shops: L || [], shopsAsOf: G && G.asOf };
  }

  return { plan, dress, load, total, shape, slots, hop, openAt, known, good, road, say, head, span, man, clock, hm, AVG, MEAL, CUP, TOGO, FARE, STAY, TIERS };
});
