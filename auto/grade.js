#!/usr/bin/env node
// auto/grade.js — 가보니 S~E 엄격 등급·한줄 평 요약을 매일 새로 만든다 (GitHub Actions: .github/workflows/grade-refresh.yml)
// 저장소에 실제로 모인 자료만 읽는다 — 지어낸 값·추측 0건.
//   데이트: app/facts/tour(관광공사 장소) + app/facts/shop(영업·메뉴 소개정보) + app/facts/cost/play.json(나들이 운영 정보)
//           + app/hist/grade-reactions.json(중계 서버가 센 블로그 반응 스냅샷 — 하루 FETCH_MAX곳씩 새로 센다)
//   부동산: app/nat/sg(전국 실거래 단지) + app/facts/walk.json(역 도보 분) + app/facts/school(초등학교 도보 분)
// 결과: app/hist/grade-summary.json (분포·표본·상위 목록) · app/hist/grade-reactions.json (블로그 반응 스냅샷).
// 채점 규칙은 app/grade.js 한 벌을 그대로 쓴다. GRADE_OUT_DIR 로 저장 폴더를 바꿀 수 있다.
// 환경변수: GRADE_NO_FETCH=1 이면 중계 서버에 묻지 않고 저장된 반응만 쓴다. GRADE_FETCH_MAX=N 이면 하루에 묻는 수.
'use strict';
const fs = require('fs'), path = require('path'), https = require('https');
const ROOT = path.join(__dirname, '..');
const G = require(path.join(ROOT, 'app/grade.js'));
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const cfg = G.read(null);
const STEP = 20; // 관리자 미리보기 표본: 전수 분포에서 일정 간격으로 뽑는다(결정적).
const RELAY = 'https://uriteo-photos.geunhyukyang.workers.dev';
const ORIGIN = 'https://geunhyukyang-afk.github.io';
const FETCH_MAX = +(process.env.GRADE_FETCH_MAX || 260);   // 하루에 새로 묻는 가게 수 (1분 60번 한도 안: 1.2초에 하나)
const CACHE_AGE = 7;                                        // 이보다 오래된 반응은 다시 센다 (일)
const NO_FETCH = !!process.env.GRADE_NO_FETCH;              // 시험·오프라인일 때
// 결과 자리(저장 폴더): 기본 app/hist — 매일 새벽 hist.yml 이 app/hist 폴더를 그대로 커밋한다(워크플로우 권한 없이도 자동 갱신).
const OUT_DIR = process.env.GRADE_OUT_DIR || 'app/hist';
const REACT_PATH = OUT_DIR + '/grade-reactions.json';
const SUMMARY_PATH = OUT_DIR + '/grade-summary.json';

const now = new Date();
const kst = new Date(now.getTime() + 9 * 36e5);
const DAY = kst.toISOString().slice(0, 10);
const pad = n => String(n).padStart(2, '0');
const AT = kst.getUTCFullYear() + '-' + pad(kst.getUTCMonth() + 1) + '-' + pad(kst.getUTCDate()) + 'T' + pad(kst.getUTCHours()) + ':' + pad(kst.getUTCMinutes()) + ':' + pad(kst.getUTCSeconds()) + '+09:00';
const dayNum = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; };
const TODAY_N = dayNum(DAY);
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── 데이트 장소 자료 ──
const tour = new Map(); // id -> [id, name, lat, lng, kind, whole, pic]
{
  const dir = path.join(ROOT, 'app/facts/tour');
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+_\d+\.json$/.test(f)) continue;
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    if (!Array.isArray(a)) continue;
    for (const r of a) {
      if (!Array.isArray(r) || !r[1] || (r[5] !== 1 && r[5] !== 3)) continue;
      if (!/^https:\/\/[a-z0-9.-]+\.visitkorea\.or\.kr\/[^\s"'<>]+$/i.test(r[6] || '')) continue;
      tour.set(String(r[0]), r);
    }
  }
}
const shops = new Map();
{
  const idx = J('app/facts/shop/index.json');
  for (const c of idx.cells || []) {
    const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/facts/shop', c + '.json'), 'utf8'));
    for (const id in a) shops.set(id, a[id]);
  }
}
const play = (J('app/facts/cost/play.json').at) || {};
const DATE_MASK = {
  food: [['hours', 1], ['menu', 2], ['phone', 4], ['rest', 8], ['parking', 16]],
  date: [['open', 1], ['fee', 2], ['show', 4], ['spend', 8]]
};
function dateFacts(kind, id) {
  const F = {}; let infoDate = null;
  if (kind === 'date') {
    const p = play[id];
    if (p && p[1]) { const i = p[1]; F.open = !!i.open; F.fee = i.fee != null; F.show = i.show != null; F.spend = !!i.spend; infoDate = p[0] || null; }
    return { F, infoDate };
  }
  const sh = shops.get(id);
  if (sh && sh[1]) { const i = sh[1]; F.hours = !!i.t; F.menu = !!(i.m || i.f); F.phone = !!i.c; F.rest = !!i.r; F.parking = !!i.p; infoDate = sh[0] || null; }
  return { F, infoDate };
}
function maskOf(kind, F) { let m = 0; for (const [k, bit] of DATE_MASK[kind === 'date' ? 'date' : 'food']) if (F[k]) m |= bit; return m; }

// ── 전국 단지(부동산) + 가게 동네 이름 찾기용 좌표 ──
const homes = [];
{
  const dir = path.join(ROOT, 'app/nat/sg');
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+\.json$/.test(f)) continue;
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const k in a) { const x = a[k]; if (x && Array.isArray(x.ll) && x.ll.length >= 2) homes.push(x); }
  }
}
// 0.1° 칸으로 나눠 가장 가까운 단지의 동네 이름(예: '서울 성동구 성수동2가')을 찾는다.
const GRID = new Map();
for (const x of homes) {
  const key = Math.floor(x.ll[0] * 10) + '_' + Math.floor(x.ll[1] * 10);
  if (!GRID.has(key)) GRID.set(key, []);
  GRID.get(key).push(x);
}
function areaWords(rg) {
  const w = String(rg || '').split(/\s+/).filter(Boolean); if (w.length < 2) return [];
  let d = w[w.length - 1].replace(/\d+가$/, '').replace(/\d+$/, '');
  if (!/(동|리|가|읍|면)$/.test(d)) d += '동';
  const gu = w.find(x => /구$/.test(x)) || '';
  return [...new Set([d, gu].filter(x => x.length > 1))];
}
function nearestArea(lat, lng) {
  const gi = Math.floor(lat * 10), gj = Math.floor(lng * 10);
  let best = null, bd = Infinity;
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) {
    const L = GRID.get((gi + di) + '_' + (gj + dj)); if (!L) continue;
    for (const x of L) { const d = Math.hypot(x.ll[0] - lat, x.ll[1] - lng); if (d < bd) { bd = d; best = x; } }
  }
  return best ? areaWords(best.rg) : [];
}

// ── 블로그 반응 스냅샷: 오래된 것부터 하루 FETCH_MAX곳씩 중계 서버에 묻는다 ──
let cache = { v: 1, updated: '', items: {} };
try { const c = J(REACT_PATH); if (c && c.items) cache = { v: 1, updated: c.updated || '', items: c.items }; } catch {}
function httpsJson(url) {
  return new Promise((ok, no) => {
    const req = https.get(url, { headers: { Origin: ORIGIN, Accept: 'application/json' }, timeout: 9000 }, r => {
      let b = ''; r.on('data', c => b += c); r.on('end', () => { if (r.statusCode !== 200) return no(Object.assign(Error('HTTP ' + r.statusCode), { status: r.statusCode })); try { ok(JSON.parse(b)); } catch (e) { no(e); } });
    });
    req.on('timeout', () => req.destroy(Error('timeout'))); req.on('error', no);
  });
}
async function refreshReactions() {
  if (NO_FETCH) return { fetched: 0, tried: 0, stopped: '' };
  const queue = [];
  for (const [id, r] of tour) {
    // 영업·메뉴 소개정보가 있는 가게(맛집·카페)만 묻는다 — 자료가 없으면 반응을 받아도 정보 누락 감점으로 등급이 낮아 의미가 없다.
    if (r[4] === 'date' || !shops.has(id)) continue;
    const it = cache.items[id]; const at = it && it.at ? dayNum(it.at) : null;
    const stale = at == null || TODAY_N - at >= CACHE_AGE;
    if (stale) queue.push([id, r]);
  }
  // 오래된 것·아직 없는 것부터. 같은 날 같은 자리 순서로.
  queue.sort((a, b) => { const xa = cache.items[a[0]]?.at || '', xb = cache.items[b[0]]?.at || ''; return xa < xb ? -1 : xa > xb ? 1 : a[0].localeCompare(b[0]); });
  let fetched = 0, tried = 0, stopped = '', streak = 0;
  for (const [id, r] of queue.slice(0, FETCH_MAX)) {
    const name = String(r[1]).trim(); const areas = nearestArea(r[2], r[3]);
    if (name.length < 2 || !areas.length) continue;
    // 찾기 말은 넓은 구 이름으로(동 이름을 넣으면 검색 결과가 거의 없다 — 2026-12-29 확인). 맞춤(a)은 동·구 둘 다 넣어 넓게 받는다.
    const q = ((areas[1] || areas[0]) + ' ' + name).slice(0, 80);
    const url = RELAY + '/rate?q=' + encodeURIComponent(q) + '&n=' + encodeURIComponent(name.slice(0, 40)) + '&a=' + encodeURIComponent(areas.join(',').slice(0, 60));
    tried++;
    try {
      const v = await httpsJson(url);
      if (!v || typeof v.n !== 'number') throw Error('bad');
      cache.items[id] = { n: v.n || 0, ad: v.ad || 0, good: v.good || 0, bad: v.bad || 0, rate: v.rate == null ? null : v.rate, sorry: (v.say && v.say.sorry) || 0, area: areas.join(','), at: DAY };
      fetched++; streak = 0;
    } catch (e) {
      stopped = String(e.status || e.message || 'error');
      if (e.status === 429 || e.status === 503 || ++streak >= 5) break;
    }
    await sleep(1200);
  }
  cache.updated = AT;
  return { fetched, tried, stopped };
}

async function main() {
  const fetchInfo = await refreshReactions();
  try { fs.writeFileSync(path.join(ROOT, REACT_PATH), JSON.stringify(cache)); } catch {}

  // ── 데이트 채점 ──
  const dateRes = [], dateSample = [];
  let dateWithFacts = 0, dateWithReaction = 0;
  for (const [id, r] of tour) {
    const kind = r[4] === 'date' ? 'date' : 'food';
    const { F, infoDate } = dateFacts(kind, id);
    const has = Object.values(F).some(Boolean); if (has) dateWithFacts++;
    const c = kind !== 'date' ? cache.items[id] : null;
    let sample = null, posts = 0, rate10 = -1, good10 = 0, bad10 = 0, sorry = 0;
    if (c) {
      posts = Math.max(0, (c.n || 0) - (c.ad || 0));
      sample = { posts, rate: c.rate == null ? null : c.rate, good: c.good || 0, bad: c.bad || 0, sorry: c.sorry || 0, userN: 0, userAvg: null };
      rate10 = c.rate == null ? -1 : Math.round(c.rate * 10); good10 = Math.round((c.good || 0) * 10); bad10 = Math.round((c.bad || 0) * 10);
      dateWithReaction++;
    }
    const res = G.dateScore({ kind, facts: F, infoDate, today: DAY, sample, photo: true }, cfg);
    res.name = String(r[1]).slice(0, 60); res.id = id;
    dateRes.push(res);
    if (has || c || dateRes.length % STEP === 0) dateSample.push([kind === 'date' ? 1 : 0, maskOf(kind, F), infoDate ? (G.ageDays(infoDate, DAY) ?? -1) : -1, posts, rate10, good10, bad10, sorry, c ? 1 : 0]);
  }
  const dateCounts = G.distribution(dateRes);
  const dateTop = dateRes.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 15)
    .map(x => ({ id: x.id, name: x.name, kind: x.kind, score: x.score, grade: x.grade, good: x.good, warn: x.warn }));

  // ── 부동산 채점 ──
  const walkAt = (J('app/facts/walk.json').at) || {};
  const schoolAt = new Map();
  {
    const dir = path.join(ROOT, 'app/facts/school');
    for (const f of fs.readdirSync(dir)) {
      if (!/^\d+\.json$/.test(f)) continue;
      const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (!d || !d.s || !d.at) continue;
      for (const k in d.at) schoolAt.set(k, { s: d.s, w: d.at[k] });
    }
  }
  function dayOf(s) { const m = /^(\d\d)\.(\d\d)(?:\.(\d+))?/.exec(String(s || '')); return m ? Date.UTC(2000 + +m[1], +m[2] - 1, +m[3] || 15) / 864e5 : null; }
  function estateInput(x) {
    const key = x.ll.join();
    const wt = walkAt[key];
    const stationMin = wt && wt.length > 1 ? +wt[1] : null;
    let schoolMin = null;
    const sc = schoolAt.get(key);
    if (sc) for (let i = 0; i + 1 < sc.w.length; i += 2) { const s = sc.s[sc.w[i]]; if (s && s[1] === '초') { schoolMin = +sc.w[i + 1]; break; } }
    const TR = (x.tr || []).map(t => ({ d: dayOf(t[0]), v: +t[2], direct: !!t[3] })).filter(t => t.d != null && t.v > 0 && !t.direct);
    let c12 = 0, last = null; const V = [];
    for (const t of TR) { const days = TODAY_N - t.d; if (days >= 0 && days <= 365) { c12++; V.push(t.v); } if (days >= 0 && (last == null || days < last)) last = days; }
    let vol = 0;
    if (V.length >= 2) { const mean = V.reduce((a, b) => a + b, 0) / V.length; vol = (Math.max(...V) - Math.min(...V)) / mean; }
    return { yr: x.yr || null, hh: x.hh || null, stationMin, schoolMin, deals12: c12, lastDealDays: last, vol, today: DAY };
  }
  const estateRes = [], estateSample = [];
  let n = 0;
  for (const x of homes) {
    const inp = estateInput(x);
    const res = G.estateScore(inp, cfg);
    res.name = String(x.n || '').slice(0, 50); res.rg = String(x.rg || ''); res.id = x.id;
    estateRes.push(res);
    if (++n % STEP === 0) estateSample.push([inp.yr || -1, inp.hh || -1, inp.stationMin == null ? -1 : inp.stationMin, inp.schoolMin == null ? -1 : inp.schoolMin, inp.deals12, inp.lastDealDays == null ? -1 : inp.lastDealDays, Math.round(inp.vol * 1000) / 10]);
  }
  const estateCounts = G.distribution(estateRes);
  const estateTop = estateRes.slice().sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 15)
    .map(x => ({ id: x.id, name: x.name, rg: x.rg, score: x.score, grade: x.grade, good: x.good, warn: x.warn }));

  // 실시간 블로그 반응 실측 표본(성수 일대 30곳, app/data/grade-live-sample.json) — 관리자 미리보기용
  let dateLive = null;
  try {
    const L = J('app/data/grade-live-sample.json');
    if (L && Array.isArray(L.rows)) {
      const R = L.rows.map(x => G.dateScore({ kind: x.kind, facts: x.facts, infoDate: x.infoDate, today: DAY, sample: x.sample, photo: true }, cfg));
      const d = G.distribution(R);
      dateLive = { where: L.where, fetchedAt: L.fetchedAt, total: R.length, counts: { S: d.S, A: d.A, B: d.B, C: d.C, D: d.D, E: d.E }, pct: d.pct };
    }
  } catch {}

  const out = {
    v: 1, day: DAY, at: AT,
    rule: '가보니 엄격 채점 v1 · 기본 60점대 출발 + 실데이터 감점 중심',
    cuts: cfg.cuts,
    fetch: { fetched: fetchInfo.fetched, tried: fetchInfo.tried, stopped: fetchInfo.stopped, max: FETCH_MAX },
    date: {
      total: dateRes.length, withFacts: dateWithFacts, withReaction: dateWithReaction,
      counts: { S: dateCounts.S, A: dateCounts.A, B: dateCounts.B, C: dateCounts.C, D: dateCounts.D, E: dateCounts.E },
      pct: dateCounts.pct,
      note: '블로그 반응은 중계 서버가 센 스냅샷(7일 안)으로 반영하고, 하루 ' + FETCH_MAX + '곳씩 새로 센다. 반응이 없는 곳은 표본 없음으로 정보·최근성만으로 채점한다.',
      live: dateLive,
      top: dateTop,
      sample: dateSample
    },
    estate: {
      total: estateRes.length,
      counts: { S: estateCounts.S, A: estateCounts.A, B: estateCounts.B, C: estateCounts.C, D: estateCounts.D, E: estateCounts.E },
      pct: estateCounts.pct,
      top: estateTop,
      sample: estateSample
    }
  };
  const dest = path.join(ROOT, SUMMARY_PATH);
  const json = JSON.stringify(out);
  fs.writeFileSync(dest, json);
  const line = (t, c) => t + ' ' + ['S', 'A', 'B', 'C', 'D', 'E'].map(g => g + ':' + c[g]).join(' ') + ' (전체 ' + c.total + ')';
  console.log('반응 조회: 새로 ' + fetchInfo.fetched + '곳 / 시도 ' + fetchInfo.tried + (fetchInfo.stopped ? ' · 멈춤: ' + fetchInfo.stopped : ''));
  console.log(line('데이트', dateCounts) + ' · 반응 있는 곳 ' + dateWithReaction);
  if (dateLive) console.log('  성수 실측 표본 ' + dateLive.total + '곳: ' + ['S', 'A', 'B', 'C', 'D', 'E'].map(g => g + ':' + dateLive.counts[g]).join(' '));
  console.log(line('부동산', estateCounts));
  console.log('저장: ' + SUMMARY_PATH + ' (' + (json.length / 1024).toFixed(0) + 'KB)');
}
main().catch(e => { console.error(e); process.exit(1); });
