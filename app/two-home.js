// app/two-home.js — 두 사람에게 맞는 집을 갈래로 나눈다. 셈만 하고, 자료를 받거나 화면을 그리지 않는다.
// 갈래: 가운데(둘 다 비슷하게), 서로 타협(한쪽이 더 가는 대신 값이나 조건이 나은 곳), 내 쪽, 상대 쪽.
// 시간의 근거(2026-12-29 확인): 희망하는 가장 긴 출근은 약 40분(한국교통연구원, 2023-01-08 보도), 경기·인천에서 서울로 가는 사람의 63.8%는 편도 60분이 넘는다(2026-12-24 보도).
// 맞벌이 부부의 통근 차이는 평균 편도 약 15분(2014년 생활시간조사로 어림)이라 그 안을 "비슷하다"로 본다. 나머지 경계는 어림이라 한곳(LIM)에 모아 둔다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.TwoHome = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const LIM = { even: 15, wide: 70, far: 90, side: 30, gap: 40 };
  const KEYS = ['mid', 'deal', 'me', 'peer'], SHOW = { mid: 3, deal: 2, me: 2, peer: 2 };

  // 역(또는 정류장)에서 집으로 갈 때의 길. v = [높이 차, 오르막 합, 내리막 합, 가장 가파른 %, (정류장이면 걷는 분)]. 어림값이라 10m가 안 되는 오르내림은 평지로 본다.
  // 보행로 기울기 기준(18분의 1은 약 5.6%, 12분의 1은 약 8.3%)을 따라 8% 넘게 기운 데가 있으면 가파르다고 적는다.
  function slope(v) {
    if (!Array.isArray(v) || v.length < 4 || !v.every(Number.isFinite)) return null;
    const [net, up, down, pct, stop] = v, steep = pct > 8;
    const k = up < 10 && down < 10 ? 'flat' : up >= 10 && down >= 10 && Math.abs(net) < Math.min(up, down) ? 'hill' : net > 0 ? 'up' : 'down';
    const t = k === 'flat' ? '평지' : (steep ? '가파른 ' : '') + { hill: '언덕길', up: '오르막', down: '내리막' }[k];
    return { k, t, steep: k !== 'flat' && steep, net, up, down, pct, stop: stop || 0 };
  }
  // 고른 조건에 맞는지. 1 가파른 길 빼기, 2 평지만. 모르면 null.
  const slopeFit = (v, want) => { const s = slope(v); return !want ? true : !s ? null : want === 2 ? s.k === 'flat' : !s.steep; };

  // 실제 시간을 물어볼 동네를 직선거리로 먼저 추린다. 가운데만 고르면 갈래가 모두 같은 동네가 되므로 양쪽도 함께 담는다.
  function pool(towns, A, B, km, max = 18) {
    const T = towns.map(t => ({ ...t, a: km(t.ll, A), b: km(t.ll, B) })), out = new Map(), n = Math.max(2, Math.floor(max / 4));
    const add = (f, k) => { for (const t of T.slice().sort((x, y) => f(x) - f(y))) { if (k <= 0 || out.size >= max) break; if (!out.has(t.sg)) { out.set(t.sg, t); k--; } } };
    add(t => Math.max(t.a, t.b), n + 1); add(t => t.a + t.b * .3, n); add(t => t.b + t.a * .3, n);
    add(t => t.a + t.b, n); add(t => Math.max(t.a, t.b), max);
    return [...out.values()];
  }
  const far = x => Math.max(x.me, x.peer), gapOf = x => Math.abs(x.me - x.peer);
  const known = x => Number.isFinite(x.me) && Number.isFinite(x.peer);
  const top = (L, f, n) => L.slice().sort((x, y) => f(x) - f(y)).slice(0, n);

  // 모두 1시간 30분이 넘으면(한 사람이 지방에 있으면) 끝을 풀고 그 가운데 나은 곳을 고른다. 화면에는 멀다고 함께 적는다.
  const capOf = L => L.length && Math.min(...L.map(far)) > LIM.far ? Infinity : LIM.far;
  // 시간을 아는 동네를 갈래마다 셋까지. 한 동네가 여러 갈래에 들 수 있다(집마다 시간이 다르다).
  function pickTowns(T, n = 3) {
    const L = T.filter(known), cap = capOf(L), ok = L.filter(x => far(x) <= cap), near = w => Math.min(...L.map(x => x[w]));
    const side = (w, o) => top(ok.filter(x => x[w] <= Math.max(LIM.side, near(w) + 10) && x[o] > x[w]), x => x[w] + x[o] * .3, n);
    const mid = top(ok.filter(x => gapOf(x) <= LIM.even + 5), x => far(x) + gapOf(x) * .5, n), had = new Set(mid.map(x => x.sg));
    return { mid, deal: top(ok.filter(x => gapOf(x) > 5 && gapOf(x) <= LIM.gap + 5 && !had.has(x.sg)), far, n), me: side('me', 'peer'), peer: side('peer', 'me') };
  }

  // 집 하나의 아쉬운 점을 분으로 바꾼 값. 시간이 비슷할 때만 차례를 가른다.
  const worse = h => (h.stn == null ? 8 : Math.max(0, h.stn - 5) * .4) + (h.slope?.steep ? 5 : 0) + (h.low || 0) * 3 + (h.small || 0) + (h.loud ? 3 : 0) + (h.side ? 1 : 0);
  const won = v => { const n = Math.round(v / 100) * 100, e = Math.floor(n / 10000), m = n % 10000; return (e ? e + '억' : '') + (e && m ? ' ' : '') + (m || !e ? m.toLocaleString() + '만' : ''); };
  const py = m2 => Math.round(m2 / 3.3058);
  // 기준이 되는 집보다 확실히 나은 점. 여럿이면 무게는 더하고 말은 가장 큰 것 하나만 한다. 값은 신고된 실거래끼리 견준다.
  function gain(h, r) {
    if (!r || h.id === r.id || h.P > r.P * 1.03) return null;
    const d = r.P - h.P, m = (r.mon || 0) - (h.mon || 0), same = Math.abs(h.ar - r.ar) <= 8, G = [];
    // 월세는 보증금과 월세가 함께 움직인다. 둘 다 더 들지 않을 때만 싸다고 한다.
    if (r.mon || h.mon) { if (d < 0 || m < 0) return null; if ((same || h.ar > r.ar) && m >= 10) G.push([m / r.mon * 100, '월세가 ' + m + '만 싸요']); }
    else if ((same || h.ar > r.ar) && d >= Math.max(3000, r.P * .07)) G.push([d / r.P * 100, won(d) + ' 싸요']);
    if (h.ar - r.ar >= 12) G.push([h.ar - r.ar, '전용 ' + (py(h.ar) - py(r.ar)) + '평 넓어요']);
    if (h.ar >= r.ar - 8) {
      if (h.stn != null && r.stn != null && r.stn - h.stn >= 6) G.push([r.stn - h.stn, '역이 ' + (r.stn - h.stn) + '분 더 가까워요']);
      if (h.yr > 1900 && r.yr > 1900 && h.yr - r.yr >= 10) G.push([(h.yr - r.yr) / 2, (h.yr - r.yr) + '년 새 집이에요']);
    }
    G.sort((a, b) => b[0] - a[0]);
    return G.length ? { w: G.reduce((n, x) => n + x[0], 0), t: G[0][1] } : null;
  }

  // 집마다 두 사람의 시간(분)이 있어야 한다. 한 집은 한 갈래에만 넣고, 갈래 안에서는 다른 시군구, 그다음 다른 동부터 채운다.
  function place(homes, show = SHOW) {
    const L = homes.filter(known), end = capOf(L), used = new Set(), out = { mid: [], deal: [], me: [], peer: [] };
    const fill = (k, C) => {
      for (const same of [x => y => x.sg === y.sg, x => y => x.sg === y.sg && x.dong === y.dong])
        for (const h of C) { if (out[k].length >= show[k]) return; if (!used.has(h.id) && !out[k].some(same(h))) { out[k].push(h); used.add(h.id); } }
    };
    const even = L.filter(x => gapOf(x) <= LIM.even), cut = even.some(x => far(x) <= LIM.wide) ? LIM.wide : end;
    fill('mid', top(even.filter(x => far(x) <= cut), x => far(x) + gapOf(x) * .5 + worse(x), 99));
    const ref = out.mid[0] || null;
    // 더 가는 만큼 얻는 것이 있어야 타협이다. 1분 더 가는 값을 집값의 0.6%로 어림한다.
    const worth = x => x.gain.w - (far(x) - far(ref)) * .6;
    if (ref) fill('deal', L.map(x => ({ ...x, gain: gain(x, ref) })).filter(x => x.gain && !(x.small > 19) && gapOf(x) > 5 && gapOf(x) <= LIM.gap && far(x) > far(ref) && far(x) <= Math.min(end, Math.max(LIM.wide, far(ref) + 20)) && !used.has(x.id) && worth(x) > 0).sort((x, y) => worth(y) - worth(x)));
    const side = (w, o) => { const m = Math.min(...L.map(x => x[w])); fill(w, top(L.filter(x => x[w] <= Math.max(LIM.side, m + 10) && x[o] - x[w] >= 5 && x[o] <= end), x => x[w] + x[o] * .25 + worse(x), 99)); };
    side('me', 'peer'); side('peer', 'me');
    return { ...out, ref, n: used.size, long: end > LIM.far };
  }
  // 보여 주는 차례. 둘 다 매일 다니기에 멀면 한 사람 가까이에 있는 집이 먼저다.
  const order = res => res.long ? ['me', 'peer', 'mid', 'deal'] : KEYS;
  // 차와 대중교통. 어느 쪽을 탈지 미리 묻지 않고, 한 사람 한 집마다 둘을 재서 빠른 쪽을 쓴다.
  // 가장 잘 달릴 때의 대중교통(급행과 고속철 기준으로 넉넉히 잡은 어림). 차가 이보다도 빠르면 물어볼 것 없이 차가 낫다. 화면에 숫자로 적지 않는다.
  const least = km => 8 + Math.min(km, 40) * .8 + Math.max(0, km - 40) * .3;
  // 흔한 대중교통 시간의 어림. 물어볼 차례를 정할 때만 쓴다.
  const usual = km => 15 + Math.min(km, 40) * 1.9 + Math.max(0, km - 40) * .8;
  // x = {car, bus: 잰 분이나 null, asked: 대중교통을 물어봤는지, km}. 차 시간을 모르면 대중교통이라도 물어야 한다.
  const mayBus = x => !x.asked && (x.car == null || least(x.km) < x.car);
  const bestWay = x => x.bus != null && (x.car == null || x.bus < x.car) ? { way: 'bus', min: x.bus } : { way: 'car', min: x.car == null ? NaN : x.car };
  // 왜 그쪽인지 한마디. 재지 못한 것은 짐작이라고 읽히게 적는다.
  function waySay(x) {
    if (x.car != null && x.bus != null) {
      const d = Math.abs(x.car - x.bus), bus = x.bus < x.car;
      return d <= 3 ? (bus ? '차도' : '대중교통도') + ' 비슷해요' : (bus ? '차' : '대중교통') + '보다 ' + dur(d) + ' 빨라요';
    }
    return x.car == null ? '차 시간은 재지 못했어요' : x.asked || least(x.km) < x.car ? '대중교통은 재지 못했어요' : '대중교통은 더 걸릴 거예요';
  }
  const josa = (n, a, b) => { const c = n.charCodeAt(n.length - 1) - 0xAC00; return n + (c >= 0 && c < 11172 && c % 28 ? a : b); };
  const dur = m => m < 60 ? m + '분' : Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '');
  // 왜 골랐는지 한 줄. peer는 화면에 적는 상대 이름이다.
  function why(k, h, ref, peer = '상대') {
    const g = gapOf(h), mine = h.me > h.peer;
    if (k === 'mid') return g < 3 ? '둘이 거의 같아요' : '차이가 ' + dur(g) + '뿐이에요';
    if (k === 'deal') return (mine ? '나는 ' + dur(h.me - ref.me) : josa(peer, '은', '는') + ' ' + dur(h.peer - ref.peer)) + ' 더 가고 ' + h.gain.t;
    if (Math.max(h.me, h.peer) > LIM.far) return (k === 'me' ? '나는' : josa(peer, '은', '는')) + ' ' + dur(k === 'me' ? h.me : h.peer) + '이면 가요';
    return (k === 'me' ? '내' : peer) + ' 출퇴근이 ' + dur(g) + ' 짧아요';
  }
  return { LIM, KEYS, SHOW, slope, slopeFit, pool, pickTowns, place, gain, why, won, order, usual, mayBus, bestWay, waySay };
});
