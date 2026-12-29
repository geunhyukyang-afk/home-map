#!/usr/bin/env node
// auto/grade.js — 가보니 S~E 엄격 등급·한줄 평 요약을 매일 새로 만든다 (GitHub Actions: .github/workflows/grade-refresh.yml)
// 저장소에 실제로 모인 자료만 읽는다 — 지어낸 값·추측 0건.
//   데이트: app/facts/tour(관광공사 장소) + app/facts/shop(영업·메뉴 소개정보) + app/facts/cost/play.json(나들이 운영 정보)
//   부동산: app/nat/sg(전국 실거래 단지) + app/facts/walk.json(역 도보 분) + app/facts/school(초등학교 도보 분)
// 결과: app/hist/grade-summary.json (분포·표본·상위 목록).
// 블로그 반응은 묻지도 남기지도 않는다. 카카오는 다음 검색 결과를 저장하는 것도, 그 값으로 만든 점수나 등급을 저장하는 것도 허락하지 않는다
// (데브톡 답변 2026-10-21 /t/152286, 2026-09-21 /t/151745, 확인 2026-12-29). 반응은 화면에서 볼 때만 새로 센다(app/shop-rate.js, 관리자 미리보기).
// 채점 규칙은 app/grade.js 한 벌을 그대로 쓴다. GRADE_OUT_DIR 로 저장 폴더를 바꿀 수 있다.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const G = require(path.join(ROOT, 'app/grade.js'));
const J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const cfg = G.read(null);
const STEP = 20; // 관리자 미리보기 표본: 전수 분포에서 일정 간격으로 뽑는다(결정적).
// 결과 자리(저장 폴더): 기본 app/hist — 매일 새벽 hist.yml 이 app/hist 폴더를 그대로 커밋한다(워크플로우 권한 없이도 자동 갱신).
const OUT_DIR = process.env.GRADE_OUT_DIR || 'app/hist';
const SUMMARY_PATH = OUT_DIR + '/grade-summary.json';

const now = new Date();
const kst = new Date(now.getTime() + 9 * 36e5);
const DAY = kst.toISOString().slice(0, 10);
const pad = n => String(n).padStart(2, '0');
const AT = kst.getUTCFullYear() + '-' + pad(kst.getUTCMonth() + 1) + '-' + pad(kst.getUTCDate()) + 'T' + pad(kst.getUTCHours()) + ':' + pad(kst.getUTCMinutes()) + ':' + pad(kst.getUTCSeconds()) + '+09:00';
const dayNum = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; };
const TODAY_N = dayNum(DAY);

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

// ── 전국 단지(부동산) ──
const homes = [];
{
  const dir = path.join(ROOT, 'app/nat/sg');
  for (const f of fs.readdirSync(dir)) {
    if (!/^\d+\.json$/.test(f)) continue;
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const k in a) { const x = a[k]; if (x && Array.isArray(x.ll) && x.ll.length >= 2) homes.push(x); }
  }
}
async function main() {
  // ── 데이트 채점 ──
  const dateRes = [], dateSample = [];
  let dateWithFacts = 0;
  for (const [id, r] of tour) {
    const kind = r[4] === 'date' ? 'date' : 'food';
    const { F, infoDate } = dateFacts(kind, id);
    const has = Object.values(F).some(Boolean); if (has) dateWithFacts++;
    const res = G.dateScore({ kind, facts: F, infoDate, today: DAY, sample: null, photo: true }, cfg);
    res.name = String(r[1]).slice(0, 60); res.id = id;
    dateRes.push(res);
    // 미리보기 한 줄: [가 볼 곳인지, 정보 있음 비트, 정보가 며칠 된 것인지]
    if (has || dateRes.length % STEP === 0) dateSample.push([kind === 'date' ? 1 : 0, maskOf(kind, F), infoDate ? (G.ageDays(infoDate, DAY) ?? -1) : -1]);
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

  const out = {
    v: 1, day: DAY, at: AT,
    rule: '가보니 엄격 채점 v1 · 기본 60점대 출발 + 실데이터 감점 중심',
    cuts: cfg.cuts,
    date: {
      total: dateRes.length, withFacts: dateWithFacts,
      counts: { S: dateCounts.S, A: dateCounts.A, B: dateCounts.B, C: dateCounts.C, D: dateCounts.D, E: dateCounts.E },
      pct: dateCounts.pct,
      note: '공공 자료(영업·메뉴·운영 정보와 최근성)만으로 채점한 분포다. 블로그 반응은 저장하지 않아 여기에 들어가지 않는다.',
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
  console.log(line('데이트', dateCounts));
  console.log(line('부동산', estateCounts));
  console.log('저장: ' + SUMMARY_PATH + ' (' + (json.length / 1024).toFixed(0) + 'KB)');
}
main().catch(e => { console.error(e); process.exit(1); });
