// app/date-promise.js — 약속(언제, 어디서, 무엇을 타고)의 셈. 화면과 떨어져 있어 tests/date-promise-815.test.js에서 그대로 시험한다.
// 날짜는 어떤 날이든 고를 수 있고, 가는 방법은 여러 가지를 섞어 고른다. 달력에 적은 약속이 있으면 그것을 이어 쓴다.
// 브라우저에서는 window.DatePromise, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DatePromise = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const WD = '일월화수목금토', isDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
  const dow = d => new Date(d + 'T00:00:00Z').getUTCDay(), add = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  // 1월 3일 (일). 해가 다르면 해도 적는다.
  const date = (d, today) => (today && d.slice(0, 4) !== today.slice(0, 4) && gap(today, d) > 60 ? d.slice(0, 4) + '년 ' : '') + +d.slice(5, 7) + '월 ' + +d.slice(8) + '일 (' + WD[dow(d)] + ')';
  const word = (d, today) => ({ 0: '오늘', 1: '내일' })[gap(today, d)] || date(d, today);
  // 한 달 달력. ym은 '2027-01'. 첫 날이 놓일 요일 칸(0이 일요일)과 날들, 지난 달로 갈 수 있는지를 준다.
  const step = (ym, n) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  function month(ym, today) {
    const first = ym + '-01', n = gap(first, step(ym, 1) + '-01');
    return { title: +ym.slice(0, 4) + '년 ' + +ym.slice(5, 7) + '월', off: dow(first), back: ym > today.slice(0, 7), days: Array.from({ length: n }, (_, i) => add(first, i)).map(d => ({ d, n: +d.slice(8), past: d < today, today: d === today })) };
  }

  // ── 가는 방법 ── 여러 개를 섞어 고른다. 걷기를 빼면 7백 미터까지만 걷고, 걷기만 고르면 탈것을 쓰지 않는다.
  const WAYS = [['walk', '걷기'], ['sub', '지하철'], ['bus', '버스'], ['taxi', '택시'], ['car', '차']];
  const ways = v => { const L = Array.isArray(v) ? WAYS.map(w => w[0]).filter(k => v.includes(k)) : v === 'car' ? ['walk', 'car'] : []; return L.length ? L : ['walk', 'sub', 'bus']; };
  const waySay = v => { const L = ways(v), s = L.map(k => WAYS.find(w => w[0] === k)[1]); return L.join() === 'walk,sub,bus' ? '걷기·대중교통' : L.length === 5 ? '모두' : s.join('·'); };
  const toggle = (v, k) => { const L = ways(v), n = L.includes(k) ? L.filter(x => x !== k) : [...L, k]; return n.length ? ways(n) : L; };
  // 걸어갈 수 있는 거리(길 따라 미터). 차는 천 미터가 넘으면 탄다.
  const walkMax = v => { const L = ways(v); return L.length === 1 && L[0] === 'walk' ? Infinity : L.includes('walk') ? (L.includes('car') ? 1000 : 1500) : 700; };
  // 한 구간을 무엇으로 가는지. m: 길 따라 미터, late: 막차가 끊길 만한 때(밤 11시 30분~새벽 5시). 차를 가져가면 차, 아니면 버스와 지하철, 늦은 밤이나 다른 것이 없으면 택시.
  function pick(v, m, late) {
    const L = ways(v), rail = L.includes('sub') || L.includes('bus');
    if (m <= walkMax(L)) return 'walk';
    return L.includes('car') ? 'car' : L.includes('taxi') && (late || !rail) ? 'taxi' : 'transit';
  }
  // 받은 대중교통 길 가운데 고른 수단만 타는 가장 빠른 길. 그런 길이 없으면 처음 것을 그대로 주고 mix로 알린다.
  function route(r, v) {
    const L = ways(v), sub = L.includes('sub'), bus = L.includes('bus'); if (!r || sub === bus || !Array.isArray(r.routes)) return r;
    const no = sub ? 'BUS' : 'SUBWAY', hit = r.routes.find(x => !(x.steps || []).some(s => s.type === no)); return hit ? { ...r, ...hit } : { ...r, mix: true };
  }
  const late = min => { const m = ((min % 1440) + 1440) % 1440; return m >= 1410 || m < 300; };

  // ── 달력의 약속 ── 갈래가 약속이고 이름에 데이트가 든 것만 데이트로 본다. 병원이나 모임 약속으로 코스를 짜지 않는다.
  const isDate = v => !!v && v.type === '기타' && /데이트/.test(v.title || '') && isDay(v.day);
  function next(rows, today, now) {
    const L = (rows || []).filter(r => r && isDate(r.item) && r.item.day >= today).sort((a, b) => a.item.day.localeCompare(b.item.day) || (a.item.time || '99').localeCompare(b.item.time || '99'));
    // 오늘 약속이 둘이면 아직 세 시간이 지나지 않은 것부터.
    const on = L.filter(r => r.item.day > today || !r.item.time || +r.item.time.slice(0, 2) * 60 + +r.item.time.slice(3) + 180 > (now || 0)); return on[0] || null;
  }
  // 만날 곳은 "이름 · 주소"로 적는다. 다시 찾을 때는 이름으로 찾고 주소가 같은 것을 고른다.
  const place = x => { const n = String(x.n || '').trim(), a = String(x.addr || '').trim(), t = a && (n + ' · ' + a).length <= 90 ? n + ' · ' + a : n; return t.slice(0, 90); };
  const parse = s => { const [n, ...a] = String(s || '').split(' · '); return { n: n.trim(), addr: a.join(' · ').trim() }; };
  const match = (L, p) => (L || []).find(x => p.addr && x.addr === p.addr) || (L || []).find(x => x.name === p.n) || (L || [])[0] || null;
  // 화면에 적은 돈: 1만원 단위 숫자만. 빈칸은 정하지 않은 것이다.
  const won = s => { const n = Math.round(parseFloat(String(s).replace(/[^\d.]/g, '')) * 1e4); return n >= 1e4 && n <= 1e7 ? n : 0; };
  return { isDay, dow, add, gap, date, word, step, month, WAYS, ways, waySay, toggle, walkMax, pick, route, late, isDate, next, place, parse, match, won };
});
