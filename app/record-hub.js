// app/record-hub.js — 「기록」 탭 순수 로직 (v105.580: 주변 탐색 반경·거리·카카오 결과 정리 추가)
// 폴더 · 장소 링크 파서 · 기념일 D-day · 타임라인 묶음 · 사진 콜라주 · 4항목 평가 · 취향 TOP3 · 기록 배지 Lv.1~7
// 화면(app/index.html)이 그리기만 하면 되도록 여기서는 계산만 한다. 브라우저에서는 window.RecordHub, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.RecordHub = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  // ── 기본 폴더 4개 (네이버지도 저장 리스트처럼 색깔 별표 핀) ──
  const FOLDERS = [
    { id: 'apt', name: '임장 아파트', color: '#CF3419', kind: 'home' },
    { id: 'estate', name: '부동산', color: '#1D1B1A', kind: 'home' },
    { id: 'food', name: '맛집·데이트', color: '#E11D48', kind: 'food' },
    { id: 'must', name: '가고 싶은 곳', color: '#D97706', kind: 'food' },
    // v105.599: 맛집·집이 아닌 일상의 순간도 남기는 기본 폴더. 별점·키워드 없이 사진과 한 줄이면 된다.
    { id: 'mem', name: '우리 추억', color: '#7C3AED', kind: 'food' }
  ];
  const LEGACY = { id: 'etc', name: '기타', color: '#716B67', kind: 'food' };
  const PALETTE = ['#CF3419', '#1D1B1A', '#E11D48', '#D97706', '#059669', '#2563EB', '#7C3AED', '#716B67'];
  const DEFAULT_IDS = new Set(FOLDERS.map(f => f.id));
  const FOLDER_ID = /^[a-z0-9_-]{2,16}$/;
  const HEX = /^#[0-9A-Fa-f]{6}$/;

  // ── 폴더별 4항목 평가 ──
  const HOME_CRIT = ['채광', '주차', '소음', '관리비'];
  const FOOD_CRIT = ['맛', '가격', '친절', '위생'];
  const RV_LABEL = { 2: '좋음', 1: '보통', 0: '아쉬움' };
  const RV_CYCLE = [undefined, 2, 1, 0]; // 없음 → 좋음 → 보통 → 아쉬움 → 없음

  // ── 기록 배지 Lv.1~7 (기록 수 + 사진 있는 기록 수만. 돈·포인트·조회수 없음) ──
  const BADGES = [
    { lv: 0, name: '아직 배지가 없어요', color: '#94A3B8', rec: 0, pic: 0 },
    { lv: 1, name: '첫 기록', color: '#716B67', rec: 1, pic: 0 },
    { lv: 2, name: '동네 산책자', color: '#D97706', rec: 5, pic: 2 },
    { lv: 3, name: '임장 기록가', color: '#059669', rec: 15, pic: 6 },
    { lv: 4, name: '취향 확실한 사람', color: '#E11D48', rec: 30, pic: 12 },
    { lv: 5, name: '믿고 묻는 사람', color: '#2563EB', rec: 60, pic: 25 },
    { lv: 6, name: '동네 단골', color: '#7C3AED', rec: 120, pic: 50 },
    { lv: 7, name: '안목 있는 사람', color: '#CF3419', rec: 250, pic: 100 }
  ];

  const str = v => typeof v === 'string' ? v.trim() : '';
  const num = v => { const n = +v; return Number.isFinite(n) ? n : null; };

  // ── 폴더 ──
  function sanitizeFolder(name) {
    return String(name == null ? '' : name).replace(/\s+/g, ' ').replace(/[<>"'`]/g, '').trim().slice(0, 20);
  }
  function cleanFolders(list) {
    const out = [], seen = new Set();
    for (const f of Array.isArray(list) ? list : []) {
      if (!f || typeof f !== 'object') continue;
      const id = str(f.id), name = sanitizeFolder(f.name);
      if (!FOLDER_ID.test(id) || DEFAULT_IDS.has(id) || id === LEGACY.id || seen.has(id) || !name) continue;
      const color = HEX.test(f.color || '') ? f.color : PALETTE[4];
      const kind = f.kind === 'home' ? 'home' : 'food';
      seen.add(id); out.push({ id, name, color, kind });
      if (out.length >= 20) break;
    }
    return out;
  }
  function allFolders(custom) { return FOLDERS.concat(cleanFolders(custom)); }
  function folderOf(id, custom) { return allFolders(custom).find(f => f.id === id) || null; }
  function folderInfo(id, custom) { return folderOf(id, custom) || LEGACY; }
  function bucketOf(rec, custom) {
    const id = rec && typeof rec.fd === 'string' ? rec.fd : '';
    return folderOf(id, custom) ? id : LEGACY.id;
  }
  function kindOfFolder(id, custom) { return folderInfo(id, custom).kind === 'home' ? 'home' : 'food'; }
  function criteriaFor(folderId, custom) { return kindOfFolder(folderId, custom) === 'home' ? HOME_CRIT.slice() : FOOD_CRIT.slice(); }
  function newFolder(name, color, kind, custom) {
    const n = sanitizeFolder(name);
    if (!n) return null;
    const taken = new Set(allFolders(custom).map(f => f.name));
    if (taken.has(n)) return null;
    const ids = new Set(allFolders(custom).map(f => f.id));
    let id = 'c' + Date.now().toString(36).slice(-6);
    let i = 0; while (ids.has(id)) id = 'c' + Date.now().toString(36).slice(-6) + (++i);
    return { id, name: n, color: HEX.test(color || '') ? color : PALETTE[4], kind: kind === 'home' ? 'home' : 'food' };
  }
  function countByFolder(records, custom) {
    const out = {};
    for (const r of records || []) { const k = bucketOf(r, custom); out[k] = (out[k] || 0) + 1; }
    return out;
  }
  function filterFolder(records, folderId, custom) {
    if (!folderId || folderId === 'all') return (records || []).slice();
    return (records || []).filter(r => bucketOf(r, custom) === folderId);
  }
  function summarizeFolders(records, custom) {
    const cnt = countByFolder(records, custom);
    const out = allFolders(custom).map(f => ({ ...f, count: cnt[f.id] || 0 }));
    if (cnt[LEGACY.id]) out.push({ ...LEGACY, count: cnt[LEGACY.id] });
    return out;
  }

  // ── 장소 링크 파서 (카카오맵 · 네이버지도) ──
  const inKorea = (la, ln) => Number.isFinite(la) && Number.isFinite(ln) && la >= 33 && la <= 39.6 && ln >= 124 && ln <= 132;
  // 고른 시군구(t) 안에서 더 가깝게 고른 자리(v: 역)가 있으면 그 이름과 자리를 쓴다. 다른 시군구의 것이면 쓰지 않는다.
  const finer = (t, v) => v && v.n && Array.isArray(v.ll) && v.sd === t.sd && v.sg === t.sg && inKorea(+v.ll[0], +v.ll[1]) ? { ...t, n: String(v.n), ll: [+v.ll[0], +v.ll[1]] } : t;
  function safeUrl(u) {
    const s = String(u || '').trim();
    if (!s || s.length > 500 || !/^https?:\/\//i.test(s)) return '';
    try { const x = new URL(s); return (x.protocol === 'https:' || x.protocol === 'http:') ? x.href : ''; } catch { return ''; }
  }
  const BAD_NAME = new Set(['', 'map', 'maps', 'search', 'place', 'entry', 'p', 'v5', 'm', 'link', 'to', 'from', 'by', 'roadview', 'home', 'restaurant', 'cafe', 'local', 'directory']);
  function cleanName(s) {
    let t = String(s || '');
    try { t = decodeURIComponent(t); } catch { /* keep */ }
    t = t.replace(/\+/g, ' ').replace(/\s+/g, ' ').trim();
    if (BAD_NAME.has(t.toLowerCase())) return '';
    return t.slice(0, 60);
  }
  function coordsFrom(text) {
    // 링크 안의 @위도,경도 또는 lat/lng · y/x 파라미터
    let m = String(text || '').match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
    if (m) { const la = +m[1], ln = +m[2]; if (inKorea(la, ln)) return [la, ln]; }
    m = String(text || '').match(/[?&](?:lat|y)=(-?\d{1,2}\.\d+)&(?:lng|x)=(-?\d{1,3}\.\d+)/i) || String(text || '').match(/[?&](?:lng|x)=(-?\d{1,3}\.\d+)&(?:lat|y)=(-?\d{1,2}\.\d+)/i);
    if (m) {
      const a = +m[1], b = +m[2];
      const la = Math.abs(a) <= 40 ? a : b, ln = Math.abs(a) <= 40 ? b : a;
      if (inKorea(la, ln)) return [la, ln];
    }
    return null;
  }
  // 카카오맵·네이버지도 공유 링크에서 장소 번호·이름·좌표를 읽는다. 못 읽으면 ok:false (지어내지 않는다).
  function parseLink(input) {
    const text = String(input || '').trim();
    if (!text || text.length > 600) return { ok: false };
    const m = text.match(/https?:\/\/[^\s<>"']+/i) || text.match(/(?:www\.)?(?:place\.map\.kakao\.com|map\.kakao\.com|map\.naver\.com|m\.place\.naver\.com)\/[^\s<>"']*/i);
    if (!m) return { ok: false };
    let raw = m[0].replace(/[)\],.;]+$/, '');
    if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
    let u; try { u = new URL(raw); } catch { return { ok: false }; }
    const host = u.hostname.toLowerCase();
    const out = { ok: false, source: '', placeId: '', name: '', lat: null, lng: null, url: u.href };

    if (host === 'place.map.kakao.com' || host.endsWith('.place.map.kakao.com')) {
      const id = (u.pathname.match(/\/(?:m\/)?(\d{3,15})(?:\/|$)/) || [])[1] || '';
      if (id) { out.ok = true; out.source = 'kakao'; out.placeId = id; }
    } else if (host === 'map.kakao.com' || host.endsWith('.map.kakao.com')) {
      // /link/map/<이름>,<위도>,<경도> · /link/to/... · /link/from/... · /link/by/<방법>/<이름>,<위도>,<경도>[/<이름>,<위도>,<경도>]
      const link = u.pathname.match(/\/link\/(?:map|to|from|by)\/(?:[^/]+\/)?([^/]+)(?:\/([^/]+))?/);
      let gotName = '';
      if (link) {
        const seg = cleanName(link[1]);
        const parts = seg.split(',');
        if (parts.length >= 3) {
          const la = +parts[parts.length - 2], ln = +parts[parts.length - 1];
          if (inKorea(la, ln)) { out.lat = la; out.lng = ln; gotName = cleanName(parts.slice(0, -2).join(',')); out.ok = true; out.source = 'kakao'; }
        }
        if (!out.ok && link[2]) {
          const seg2 = cleanName(link[2]); const p2 = seg2.split(',');
          if (p2.length >= 3) {
            const la = +p2[p2.length - 2], ln = +p2[p2.length - 1];
            if (inKorea(la, ln)) { out.lat = la; out.lng = ln; gotName = cleanName(p2.slice(0, -2).join(',')); out.ok = true; out.source = 'kakao'; }
          }
        }
      }
      if (!out.ok) {
        const c = coordsFrom(u.href);
        const q = u.searchParams.get('q') || '';
        if (c || q) {
          out.ok = true; out.source = 'kakao';
          if (c) { out.lat = c[0]; out.lng = c[1]; }
          if (q) gotName = cleanName(q);
        }
      }
      if (out.ok) out.name = gotName;
    } else if (host === 'map.naver.com' || host.endsWith('.map.naver.com')) {
      const pm = u.pathname.match(/\/(?:p|v5)\/(?:entry\/)?place\/(\d{5,20})/) || u.pathname.match(/\/place\/(\d{5,20})(?:\/|$)/);
      if (pm) { out.ok = true; out.source = 'naver'; out.placeId = pm[1]; }
      if (!out.ok) {
        const sm = u.pathname.match(/\/(?:p|v5)\/(?:search\/)?([^/@]+?)(?:\/@|\/|$)/);
        const c = coordsFrom(u.href);
        let gotName = sm ? cleanName(sm[1]) : '';
        if (gotName && /^(p|v5|entry|search|place)$/i.test(gotName)) gotName = '';
        if (c || gotName) {
          out.ok = true; out.source = 'naver';
          if (c) { out.lat = c[0]; out.lng = c[1]; }
          out.name = gotName;
        }
      }
    } else if (host === 'm.place.naver.com' || host.endsWith('.m.place.naver.com')) {
      const pm = u.pathname.match(/\/(?:place|restaurant|cafe|hairshop|hospital|etc)\/(\d{5,20})(?:\/|$)/) || u.pathname.match(/\/(\d{5,20})(?:\/|$)/);
      if (pm) { out.ok = true; out.source = 'naver'; out.placeId = pm[1]; }
    }
    if (!out.ok) return { ok: false };
    return out;
  }
  function kakaoMapUrl(rec) {
    const r = rec || {};
    const la = num(r.lat), ln = num(r.lng);
    if (inKorea(la, ln)) {
      const name = String(placeTitle(r) || '장소').replace(/[,/]/g, ' ').slice(0, 60);
      return 'https://map.kakao.com/link/map/' + encodeURIComponent(name) + ',' + la + ',' + ln;
    }
    if (/^\d{3,15}$/.test(String(r.place || ''))) return 'https://place.map.kakao.com/' + r.place;
    if (r.ps === 'kakao' && safeUrl(r.pu)) return safeUrl(r.pu);
    return '';
  }
  function naverMapUrl(rec) {
    const r = rec || {};
    if (/^\d{5,20}$/.test(String(r.np || ''))) return 'https://map.naver.com/p/entry/place/' + r.np;
    const la = num(r.lat), ln = num(r.lng);
    if (inKorea(la, ln)) return 'https://map.naver.com/p/?c=' + ln + ',' + la + ',16';
    if (r.ps === 'naver' && safeUrl(r.pu)) return safeUrl(r.pu);
    return '';
  }
  function recordCoords(rec, homeLL) {
    const la = num(rec && rec.lat), ln = num(rec && rec.lng);
    if (inKorea(la, ln)) return [la, ln];
    const st = rec && rec.priv ? stopsOf(rec).find(s => s.ll) : null; if (st) return st.ll.slice();
    if (Array.isArray(homeLL) && homeLL.length === 2) {
      const a = num(homeLL[0]), b = num(homeLL[1]);
      if (inKorea(a, b)) return [a, b];
    }
    return null;
  }

  // ── 기록 필드 정리 ──
  function picsOf(rec) {
    return (Array.isArray(rec && rec.pics) ? rec.pics : []).filter(x => typeof x === 'string' && /^[a-z0-9]{6,40}$/.test(x));
  }
  function normRating(v) {
    const n = num(v); if (n == null || n < 0.5 || n > 5) return 0;
    return Math.round(n * 2) / 2;
  }
  // 별점으로 정하는 한마디. 80점(별 네 개)부터 호감, 그 아래는 비호감.
  function feelOf(v) { const n = normRating(v); return !n ? '' : n >= 4 ? '호감' : '비호감'; }
  // 별 반 개가 10점이다. 저장된 값(0.5~5)은 그대로 두고, 보일 때만 100점 만점으로 바꾼다.
  function ratingLabel(v) { const n = normRating(v); return n ? Math.round(n * 20) + '점' : ''; }
  function rvOf(rec) {
    const rv = rec && rec.rv && typeof rec.rv === 'object' ? rec.rv : {};
    const out = {};
    for (const k of Object.keys(rv)) { const v = rv[k]; if (v === 0 || v === 1 || v === 2) out[k] = v; }
    return out;
  }
  function rvLabel(v) { return RV_LABEL[v] || ''; }
  function cycleRv(cur) { const i = RV_CYCLE.indexOf(cur === null ? undefined : cur); return RV_CYCLE[(i + 1) % RV_CYCLE.length]; }
  function criteriaList(rec, custom) {
    const rv = rvOf(rec);
    return criteriaFor(rec && rec.fd, custom).filter(k => rv[k] !== undefined).map(k => ({ key: k, v: rv[k], label: RV_LABEL[rv[k]] }));
  }
  function criteriaLine(rec, custom) { return criteriaList(rec, custom).map(x => x.key + ': ' + x.label).join(' | '); }
  function criteriaShort(rec, custom) { return criteriaList(rec, custom).map(x => x.key + ' ' + x.label).join(' · '); }
  function keywordCounts(records) {
    const m = new Map();
    const add = k => { const t = String(k || '').trim().slice(0, 12); if (t) m.set(t, (m.get(t) || 0) + 1); };
    for (const r of records || []) {
      if (Array.isArray(r.kw)) r.kw.forEach(add);
      const rv = rvOf(r); for (const k of Object.keys(rv)) if (rv[k] === 2) add(k);
    }
    return [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }
  function hasKeyword(rec, key) {
    if (Array.isArray(rec.kw) && rec.kw.includes(key)) return true;
    return rvOf(rec)[key] === 2;
  }

  // ── 타임라인 ──
  const KST = 9 * 3600000, DAY = 86400000;
  function kstDate(ts) { return new Date((+ts || 0) + KST).toISOString().slice(0, 10); }
  function parseDate(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
    return s;
  }
  function dateNum(s) { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; }
  // 다녀온 날을 모르는 기록: 날짜 칸이 비었거나 0이다. 1970년으로 적지 않는다.
  function undated(r) { return !(+(r && r.at) >= 946684800000); }
  function dayLabel(key, today) {
    if (!(String(key || '') >= '2000')) return '날짜 모름';
    if (key === today) return '오늘';
    if (parseDate(key) && parseDate(today) && dateNum(today) - dateNum(key) === 1) return '어제';
    const [y, m, d] = String(key).split('-').map(Number);
    return y + '년 ' + m + '월 ' + d + '일';
  }
  function timeLabel(ts) {
    if (!(+ts >= 946684800000)) return '';
    const d = new Date((+ts || 0) + KST); let h = d.getUTCHours(), mi = d.getUTCMinutes();
    const ap = h < 12 ? '오전' : '오후'; h = h % 12 || 12;
    return ap + ' ' + h + ':' + String(mi).padStart(2, '0');
  }
  function groupByDay(records, today) {
    const map = new Map();
    for (const r of records || []) { const k = kstDate(r.at); if (!map.has(k)) map.set(k, []); map.get(k).push(r); }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([key, list]) => {
      const items = list.slice().sort((a, b) => (+a.at || 0) - (+b.at || 0));
      return { key, label: dayLabel(key, today), items: items.map((r, i) => ({ rec: r, no: i + 1 })) };
    });
  }
  // ── v105.588 방문 순번: 같은 장소를 가리키는 키 ──
  // 카카오 장소 번호(place) → 네이버 장소 번호(np) → 좌표+이름 정규화 → 이름 정규화(공백제거·소문자) → 좌표 → 집(item) → 기록 id
  function visitKey(rec) {
    const r = rec || {};
    if (r.place && /^\d{3,15}$/.test(String(r.place))) return 'p:' + r.place;
    if (r.np && /^\d{5,20}$/.test(String(r.np))) return 'n:' + r.np;
    const name = normPlaceName(str(r.pn) || str(r.alias) || str(r.hn));
    const la = num(r.lat), ln = num(r.lng), co = inKorea(la, ln);
    if (name && co) return 'c:' + la.toFixed(3) + ',' + ln.toFixed(3) + ':' + name;
    if (name) return 't:' + name;
    if (co) return 'l:' + la.toFixed(3) + ',' + ln.toFixed(3);
    if (r.item && r.item !== 'us') return 'i:' + r.item;
    return 'u:' + (r.id == null ? '' : String(r.id));
  }
  function placeKey(rec) { return visitKey(rec); }
  // 같은 시각이면 기록 id로 안정 정렬해, 목록 순서가 달라져도 순번이 흔들리지 않는다.
  function timeOrder(a, b) {
    return (+a.at || 0) - (+b.at || 0) || String(a.id == null ? '' : a.id).localeCompare(String(b.id == null ? '' : b.id));
  }
  // 직전 방문일과의 날짜 차이(한국 날짜 기준). 같은 날 재방문이면 0.
  function revisitGap(prevAt, at) {
    if (prevAt == null || at == null) return 0;
    const d = dateNum(kstDate(at)) - dateNum(kstDate(prevAt));
    return Number.isFinite(d) && d > 0 ? d : 0;
  }
  // 기록 id → { no: 이 장소 몇 번째 방문, total: 이 장소 총 방문 수, gap: 직전 방문과 날짜 차이, firstAt: 첫 방문 시각, prevAt: 직전 방문 시각 }
  // 기록을 지우거나 더하거나 날짜를 고치면 부를 때마다 새로 계산된다(따로 저장하지 않는다).
  // 링크만 담고 사진도 별점도 없으면 아직 가 보지 않은 곳이다. 방문 횟수, 배지, 추억에 넣지 않는다.
  function savedOnly(r) { return !!(r && r.lk && !picsOf(r).length && !normRating(r.rt)); }
  // 같은 기록 묶음은 한 번만 센다. 기록이 몇백 개일 때 글마다 처음부터 세면 화면이 멈춘다.
  const onceFor = f => { const W = new WeakMap(); return (L, ...a) => { if (!Array.isArray(L) || a.length) return f(L, ...a); const h = W.get(L); if (h && h.n === L.length && h.z === L[L.length - 1]) return h.v; const v = f(L); W.set(L, { n: L.length, z: L[L.length - 1], v }); return v; }; };
  const visitOrdMap = onceFor(records => {
    const list = (Array.isArray(records) ? records : []).filter(r => r && typeof r === 'object' && !savedOnly(r));
    const sorted = list.slice().sort(timeOrder);
    // 같은 날 같은 곳에 남긴 기록은 몇 개든 한 번 다녀온 것이다. 날짜 모르는 기록은 횟수를 늘리지 않는다.
    const byKey = new Map(), out = new Map();
    for (const r of sorted) {
      const k = visitKey(r); let v = byKey.get(k);
      if (!v) byKey.set(k, v = { days: [], at: [] });
      if (undated(r)) continue;
      const d = kstDate(r.at);
      if (v.days[v.days.length - 1] !== d) { v.days.push(d); v.at.push(+r.at); }
    }
    for (const r of sorted) {
      if (r.id == null) continue;
      const v = byKey.get(visitKey(r)), i = undated(r) ? 0 : v.days.indexOf(kstDate(r.at)), prev = i > 0 ? v.at[i - 1] : null;
      out.set(r.id, { no: i + 1, total: v.days.length || 1, gap: prev == null ? 0 : revisitGap(prev, +r.at || 0), firstAt: v.at[0] || 0, prevAt: prev });
    }
    return out;
  });
  // 한 곳의 기록 묶음에서 다녀온 날이 며칠인지. 날짜 모르는 기록뿐이면 한 번으로 본다.
  function visitDays(list) {
    const L = (list || []).filter(r => r && !savedOnly(r));
    return L.length ? new Set(L.filter(r => !undated(r)).map(r => kstDate(r.at))).size || 1 : 0;
  }
  function visitNumbers(records) {
    const out = new Map();
    for (const [id, v] of visitOrdMap(records)) out.set(id, v.no);
    return out;
  }
  // 서버에 남겨도 되는 장소 값만 고른다. 카카오 검색 결과의 이름, 주소, 좌표, 분류는 저장할 수 없다
  // (devtalk.kakao.com 153448, 153568). 장소 번호와 사람이 직접 적은 이름, 직접 정한 자리만 남긴다.
  function placeToStore(p, alias) {
    const o = p || {}, out = {};
    if (!p) return out;
    if (/^\d{3,15}$/.test(String(o.id || ''))) out.place = String(o.id);
    if ((o.ps === 'll' || o.ps === 'tour') && Array.isArray(o.ll) && o.ll.length === 2) {
      const la = num(o.ll[0]), ln = num(o.ll[1]);
      if (inKorea(la, ln)) { out.lat = la; out.lng = ln; }
    }
    if (o.ps === 'naver' && safeUrl(o.url)) out.pu = safeUrl(o.url).slice(0, 400);
    if (o.ps) out.ps = String(o.ps).slice(0, 10);
    const a = str(alias).slice(0, 30);
    if (a) out.alias = a;
    if (o.hid) out.hid = true;
    return out;
  }
  function placeTitle(rec, homeName) {
    const r = rec || {};
    return str(r.alias) || str(r.pn) || str(r.hn) || str(homeName) || (r.place ? '지도에서 고른 곳' : '장소');
  }
  function categoryOf(rec, custom) {
    const c = str(rec && rec.cat); if (c) return c.split(/[>,]/)[0].trim().slice(0, 16);
    const f = bucketOf(rec, custom);
    return f === 'apt' ? '아파트 임장' : f === 'estate' ? '부동산' : '';
  }
  function deriveArea(addr) {
    const tokens = String(addr || '').split(/\s+/).filter(Boolean);
    if (!tokens.length) return '';
    const gu = tokens.filter(t => /(?:시|군|구)$/.test(t) && t.length <= 8);
    const dong = tokens.filter(t => /(?:동|읍|면|가)$/.test(t) && t.length <= 8 && !/(?:도|로|길)$/.test(t));
    if (gu.length && dong.length) return (gu[gu.length - 1] + ' ' + dong[dong.length - 1]).slice(0, 20);
    if (dong.length) return dong[dong.length - 1].slice(0, 16);
    if (gu.length) return gu[gu.length - 1].slice(0, 16);
    return '';
  }
  function areaOf(rec) { return str(rec && rec.area).slice(0, 20) || deriveArea(rec && rec.pa) || ''; }
  function topOf(list, n) {
    const m = new Map();
    for (const v of list) { if (!v) continue; m.set(v, (m.get(v) || 0) + 1); }
    const arr = [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, n || 3);
    const max = arr.length ? arr[0].count : 0;
    return arr.map(x => ({ ...x, pct: max ? Math.round(x.count / max * 100) : 0 }));
  }
  function topTaste(records, custom, n) { return topOf((records || []).map(r => categoryOf(r, custom)), n || 3); }
  function topAreas(records, n) { return topOf((records || []).map(areaOf), n || 3); }

  // ── 사진 콜라주 ──
  // 1장: 전체 · 2장: 좌우 2등분 · 3장: 좌 크게 + 우 상하 2장 · 4장: 상단 2장 + 하단 2장 · 5장 이상: 상단 2장 + 하단 3장(+N)
  function collageLayout(n) {
    n = Math.max(0, Math.min(99, n | 0));
    if (n === 0) return { cls: 'n0', cells: [], more: 0 };
    if (n === 1) return { cls: 'n1', cells: [{ area: 'a', i: 0 }], more: 0 };
    if (n === 2) return { cls: 'n2', cells: [{ area: 'a', i: 0 }, { area: 'b', i: 1 }], more: 0 };
    if (n === 3) return { cls: 'n3', cells: [{ area: 'a', i: 0 }, { area: 'b', i: 1 }, { area: 'c', i: 2 }], more: 0 };
    if (n === 4) return { cls: 'n4', cells: [{ area: 'a', i: 0 }, { area: 'b', i: 1 }, { area: 'c', i: 2 }, { area: 'd', i: 3 }], more: 0 };
    return { cls: 'n5', cells: [{ area: 'a', i: 0 }, { area: 'b', i: 1 }, { area: 'c', i: 2 }, { area: 'd', i: 3 }, { area: 'e', i: 4 }], more: Math.max(0, n - 5) };
  }

  // ── 기념일 ──
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function dateStr(y, m, d) {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(d, last)).padStart(2, '0');
  }
  function addYears(s, years) { const [y, m, d] = s.split('-').map(Number); return dateStr(y + years, m, d); }
  function daysSince(start, today) {
    if (!parseDate(start) || !parseDate(today)) return null;
    const n = dateNum(today) - dateNum(start);
    return n < 0 ? null : n + 1;
  }
  function ddayOf(date, today) {
    if (!parseDate(date) || !parseDate(today)) return null;
    const n = dateNum(date) - dateNum(today);
    return { n, label: n === 0 ? 'D-day' : n > 0 ? 'D-' + n : 'D+' + (-n) };
  }
  function nextMilestones(start, kind, today, limit) {
    // 사귄 날·결혼한 날: 100일마다(1,000일까지) → 그 뒤 1,000일마다, 그리고 해마다
    const out = [];
    if (!parseDate(start) || !parseDate(today)) return out;
    const pass = dateNum(today) - dateNum(start) + 1;
    const prefix = kind === 'wed' ? '결혼 ' : '사귄 지 ';
    if (start > today) { out.push({ title: kind === 'wed' ? '결혼하는 날' : '사귄 날', date: start }); return out; }
    const step = pass <= 1000 ? 100 : 1000;
    let n = Math.ceil(pass / step) * step;
    let day = dateNum(start) + n - 1;
    for (let i = 0; i < (limit || 4); i++) {
      out.push({ title: prefix + fmtNum(n) + '일', date: new Date(day * DAY).toISOString().slice(0, 10) });
      n += step; day = dateNum(start) + n - 1;
    }
    let y = Math.max(1, Math.floor((dateNum(today) - dateNum(start)) / 365));
    while (dateNum(addYears(start, y)) < dateNum(today)) y++;
    for (let i = 0; i < 3; i++) { out.push({ title: prefix + (y + i) + '년', date: addYears(start, y + i) }); }
    return out;
  }
  function nextBirthday(birth, today) {
    if (!parseDate(birth) || !parseDate(today)) return null;
    const [by, bm, bd] = birth.split('-').map(Number);
    const [ty] = today.split('-').map(Number);
    let d = dateStr(ty, bm, bd);
    if (dateNum(d) < dateNum(today)) d = dateStr(ty + 1, bm, bd);
    return d;
  }
  function anniversarySummary(dates, today) {
    const D = dates || {};
    const out = { started: null, cards: [] };
    const love = parseDate(D.love), wed = parseDate(D.wed);
    if (love && love <= today) {
      const days = daysSince(love, today);
      out.started = { key: 'love', title: '처음 만난 날', date: love, days, headline: fmtNum(days) + '일째' };
    }
    const push = (key, title, date, kind) => {
      const dd = ddayOf(date, today); if (!dd) return;
      out.cards.push({ key, title, date, kind: kind || 'etc', n: dd.n, dday: dd.label });
    };
    if (love) nextMilestones(love, 'love', today, 3).forEach((x, i) => push('love-' + i + '-' + x.date, x.title, x.date, 'love'));
    if (wed) nextMilestones(wed, 'wed', today, 2).forEach((x, i) => push('wed-' + i + '-' + x.date, x.title, x.date, 'wed'));
    for (const b of (Array.isArray(D.births) ? D.births : [])) {
      const d = nextBirthday(b && b.date, today);
      if (d) push('birth-' + (b.who || ''), (b.who ? b.who + ' ' : '') + '생일', d, 'birth');
    }
    for (const x of (Array.isArray(D.deals) ? D.deals : [])) {
      if (!parseDate(x && x.date)) continue;
      const n = dateNum(x.date) - dateNum(today);
      if (n < 0 && n < -7) continue; // 지난 계약 날짜는 오래되면 접는다
      push('deal-' + (x.name || '') + '-' + x.date, x.name || '약속한 날', x.date, 'deal');
    }
    // 다가오는 순(오늘·앞날 먼저, 지난 날은 가까운 순)
    out.cards.sort((a, b) => {
      const an = a.n >= 0 ? a.n : 10000 - a.n, bn = b.n >= 0 ? b.n : 10000 - b.n;
      return an - bn || String(a.key).localeCompare(String(b.key));
    });
    return out;
  }

  // ── 기록 배지 Lv.1~7 ──
  function badgeStats(records) {
    const L = (records || []).filter(r => !savedOnly(r));
    return { rec: L.length, pic: L.filter(r => picsOf(r).length > 0).length };
  }
  function badgeAt(recCount, picCount) {
    let best = BADGES[0];
    for (const b of BADGES) if (recCount >= b.rec && picCount >= b.pic) best = b;
    return best;
  }
  function badgeFor(records) {
    const s = badgeStats(records);
    const cur = badgeAt(s.rec, s.pic);
    const next = cur.lv < 7 ? BADGES[cur.lv + 1] : null;
    return {
      ...cur, rec: s.rec, pic: s.pic,
      next: next ? { lv: next.lv, name: next.name, rec: next.rec, pic: next.pic } : null,
      toNext: next ? { rec: Math.max(0, next.rec - s.rec), pic: Math.max(0, next.pic - s.pic) } : null,
      progress: next ? {
        rec: Math.min(s.rec, next.rec), recNeed: next.rec,
        pic: Math.min(s.pic, next.pic), picNeed: next.pic,
        pct: Math.round(Math.min(
          next.rec ? Math.min(1, s.rec / next.rec) : 1,
          next.pic ? Math.min(1, s.pic / next.pic) : 1
        ) * 100)
      } : { rec: s.rec, recNeed: s.rec, pic: s.pic, picNeed: s.pic, pct: 100 }
    };
  }
  function badgeLevel(lv) { return BADGES.find(b => b.lv === lv) || BADGES[0]; }


  // ── v105.580 주변 탐색: 카카오 로컬 카테고리 검색(FD6 맛집 · CE7 카페 · AG2 부동산) ──
  const NEAR_RADII = [200, 500, 1000, 2000, 5000];
  const NEAR_CATS = [
    { id: 'all', name: '전체', code: '' },
    { id: 'food', name: '맛집', code: 'FD6' },
    { id: 'cafe', name: '카페', code: 'CE7' },
    { id: 'date', name: '가볼 곳', code: 'CT1' },
    { id: 'stay', name: '숙소', code: 'AD5' }
  ];
  // '더 보기'에 접어 두는 갈래. 집과 중개사는 부동산 지도에만 둔다(데이트 지도에는 '전체'에도 넣지 않는다).
  // code는 카카오가 나눠 둔 분류, q는 분류가 없어 이름으로 찾는 갈래다. 이름으로 찾으면 다른 가게가 섞이므로 is로 분류를 한 번 더 본다.
  const NEAR_MORE = [
    { id: 'park', name: '테마파크', g: '놀 곳', q: '테마파크', is: /테마파크|놀이공원|동물원|식물원|아쿠아리움|워터파크|눈썰매|관광농원|민속촌/ },
    { id: 'klass', name: '원데이 클래스', g: '놀 곳', q: '원데이클래스', is: /공방|공예|클래스|체험|도예|요리|미술|화실|꽃|향수|캔들|베이킹|취미/ },
    { id: 'photo', name: '사진 스튜디오', g: '놀 곳', q: '사진스튜디오', is: /사진|스튜디오/ },
    { id: 'hair', name: '헤어샵', g: '놀 곳', q: '미용실', is: /미용실|헤어|미용/ },
    { id: 'pension', name: '펜션', g: '묵을 곳', q: '펜션', is: /펜션/ },
    { id: 'pool', name: '풀빌라', g: '묵을 곳', q: '풀빌라', is: /숙박|펜션|리조트|호텔/ },
    { id: 'lot', name: '주차장', g: '생활', code: 'PK6' },
    { id: 'oil', name: '주유소', g: '생활', code: 'OL7' },
    { id: 'mart', name: '마트', g: '생활', code: 'MT1' },
    { id: 'cvs', name: '편의점', g: '생활', code: 'CS2' },
    { id: 'bank', name: '은행', g: '생활', code: 'BK9' },
    { id: 'hos', name: '병원', g: '생활', code: 'HP8' },
    { id: 'phar', name: '약국', g: '생활', code: 'PM9' }
  ];
  const moreOf = id => NEAR_MORE.find(x => x.id === id);
  // 고른 갈래는 'food+hair'처럼 이어 적는다. 하나만 고르면 예전처럼 그 이름 하나다.
  function catList(cat) { const L = [...new Set(String(cat || 'all').split('+'))].filter(id => id !== 'all' && (NEAR_CATS.some(c => c.id === id) || moreOf(id))); return L.length ? L : ['all']; }
  function catToggle(cat, id) {
    if (id === 'all') return 'all';
    const L = catList(cat).filter(x => x !== 'all'), at = L.indexOf(id);
    if (at < 0) L.push(id); else L.splice(at, 1);
    return L.length ? L.slice(-6).join('+') : 'all';
  }
  const NEAR_CODE = { food: 'FD6', cafe: 'CE7', date: 'CT1', stay: 'AD5', estate: 'AG2' };
  const DATE_CODES = ['CT1', 'AT4']; // 문화시설, 관광명소
  const NEAR_COLOR = { park: '#2F7D6B', klass: '#2F7D6B', photo: '#8A4F7D', hair: '#8A4F7D', pension: '#5B5F97', pool: '#5B5F97', lot: '#3D6B8E', oil: '#3D6B8E', mart: '#716B67', cvs: '#716B67', bank: '#716B67', hos: '#1F7A5C', phar: '#1F7A5C', food: '#CF3419', cafe: '#B45309', date: '#2F7D6B', stay: '#5B5F97', estate: '#1D1B1A', pin: '#1D1B1A', etc: '#716B67' };
  const NEAR_GROUP_NAME = { food: '맛집', cafe: '카페', date: '데이트', stay: '숙소', estate: '중개사', pin: '찍은 자리', etc: '장소' };
  function fmtDist(m) {
    const n = +m;
    if (!Number.isFinite(n) || n < 0) return '';
    if (n < 1000) return Math.max(1, Math.round(n)) + 'm';
    const km = n / 1000;
    return (km >= 10 ? Math.round(km) : Math.round(km * 10) / 10) + 'km';
  }
  function radiusIndex(r) {
    const n = +r; let best = 0, d = Infinity;
    NEAR_RADII.forEach((x, i) => { const dd = Math.abs(x - n); if (dd < d) { d = dd; best = i; } });
    return best;
  }
  function radiusLabel(r) { return fmtDist(NEAR_RADII[radiusIndex(r)]); }
  function radiusStep(r, dir) {
    const i = Math.max(0, Math.min(NEAR_RADII.length - 1, radiusIndex(r) + (dir < 0 ? -1 : 1)));
    return NEAR_RADII[i];
  }
  function catCodeOf(id) { return NEAR_CODE[id] || ''; }
  function catOfCode(code) { code = String(code || ''); return code === 'FD6' ? 'food' : code === 'CE7' ? 'cafe' : DATE_CODES.includes(code) ? 'date' : code === 'AG2' ? 'estate' : code === 'AD5' ? 'stay' : (code && NEAR_MORE.find(x => x.code === code)?.id) || ''; }
  function catName(cat) { const L = catList(cat).map(id => (NEAR_CATS.find(c => c.id === id) || moreOf(id)).name); return cat && cat !== 'all' && L[0] === '전체' ? '장소' : L.length > 2 ? L[0] + ' 외 ' + (L.length - 1) + '가지' : L.join('·'); }
  function catColor(group) { return NEAR_COLOR[group] || '#CF3419'; }
  function groupName(group) { return NEAR_GROUP_NAME[group] || moreOf(group)?.name || '장소'; }
  function nearDefaultMode(count) { return (+count || 0) === 0 ? 'near' : 'mine'; }
  const codesOf = id => id === 'all' ? ['FD6', 'CE7', ...DATE_CODES, 'AD5'] : id === 'date' ? DATE_CODES.slice() : NEAR_CODE[id] ? [NEAR_CODE[id]] : moreOf(id)?.code ? [moreOf(id).code] : [];
  function nearSearchCodes(cat) { return cat === 'estate' ? ['AG2'] : cat !== 'all' && catList(cat)[0] === 'all' ? [] : [...new Set(catList(cat).flatMap(codesOf))]; }
  // 분류가 없어 이름으로 찾는 갈래
  function nearSearchWords(cat) { return catList(cat).map(moreOf).filter(x => x && x.q); }
  // 오늘의 추천 순서: 날짜와 장소 번호로만 정한다. 같은 날에는 둘이 같은 곳을 보고, 가 본 곳은 뺀다.
  // 장소마다 정해진 순서로 한 줄을 세우고, 날마다 시작 자리만 일곱 칸쯤 옮긴다. 모두 한 번씩 나온 뒤에야 같은 곳이 다시 첫 번째로 온다.
  function dayPicks(list, day, visited) {
    const h = t => { let x = 2166136261; for (const c of String(t)) { x ^= c.charCodeAt(0); x = Math.imul(x, 16777619); } x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
    const L = (Array.isArray(list) ? list : []).filter(x => x && x.id && !(visited && visited(x))).map(x => [h(x.id), x]).sort((a, b) => a[0] - b[0] || (String(a[1].id) < String(b[1].id) ? -1 : 1)).map(x => x[1]);
    const n = L.length, gcd = (a, b) => b ? gcd(b, a % b) : a, d = dateNum(day);
    if (n < 2 || !Number.isFinite(d)) return L;
    let step = 7; while (gcd(step, n) > 1) step++;
    const at = ((d * step) % n + n) % n;
    return L.slice(at).concat(L.slice(0, at));
  }
  // 오늘 꺼내 볼 추억: 몇 해 전 오늘이 먼저, 없으면 100일이나 한 달 전 오늘. 없으면 아무것도 보이지 않는다.
  function onThisDay(records, today) {
    // 기록마다 날짜 글을 만들지 않고 날 번호로 견준다. 맞는 날의 기록만 골라 글로 바꾼다.
    const t = dateNum(today), want = new Set([t - 100, t - 30]);
    for (let y = +today.slice(0, 4) - 1; y > 1999; y--) { const d = y + today.slice(4); if (parseDate(d)) want.add(dateNum(d)); }
    const L = (Array.isArray(records) ? records : []).filter(r => r && want.has(Math.floor(((+r.at || 0) + KST) / DAY)) && !undated(r) && !savedOnly(r)).map(r => ({ r, d: kstDate(r.at) }));
    const pick = (f, t) => { const m = L.filter(f).sort((a, b) => picsOf(b.r).length - picsOf(a.r).length)[0]; return m ? { rec: m.r, label: t(m) } : null; };
    const y = pick(x => x.d.slice(5) === today.slice(5), x => { const n = +today.slice(0, 4) - +x.d.slice(0, 4); return n === 1 ? '작년 오늘' : n + '년 전 오늘'; });
    const ago = n => pick(x => dateNum(today) - dateNum(x.d) === n, () => n + '일 전');
    return y || ago(100) || ago(30);
  }
  function crowMeters(a, b) {
    const R = 6371000, rad = Math.PI / 180, dLa = (b[0] - a[0]) * rad, dLn = (b[1] - a[1]) * rad;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLn / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // 카카오 categorySearch 결과를 화면에서 쓰는 모양으로 바꾼다. 없는 값은 지어내지 않는다.
  function nearFromKakao(x, center, code) {
    if (!x || typeof x !== 'object') return null;
    const id = String(x.id || '');
    if (!/^\d{3,15}$/.test(id)) return null;
    const la = +x.y, ln = +x.x;
    if (!inKorea(la, ln)) return null;
    let dist = +x.distance;
    if (!Number.isFinite(dist) || dist <= 0) dist = center ? crowMeters(center, [la, ln]) : NaN;
    const cat = String(x.category_name || '').trim().slice(0, 60);
    const parts = cat.split('>').map(t => t.trim()).filter(Boolean);
    let url = safeUrl(x.place_url || '');
    if (/^http:\/\//i.test(url)) url = 'https://' + url.slice(7);
    const group = catOfCode(code || x.category_group_code || '') || catOfCode(x.category_group_code || '') || (/숙박/.test(cat) ? 'stay' : 'etc');
    return {
      id,
      name: String(x.place_name || '').trim().slice(0, 80) || '장소',
      cat, catShort: parts.length ? parts[parts.length - 1].slice(0, 24) : '',
      addr: String(x.road_address_name || x.address_name || '').trim().slice(0, 120),
      jb: String(x.address_name || '').trim().slice(0, 120),
      phone: String(x.phone || '').trim().slice(0, 24),
      url, lat: la, lng: ln, dist: Number.isFinite(dist) ? Math.round(dist) : 0,
      group
    };
  }
  function nearSort(list) {
    return (Array.isArray(list) ? list : []).slice().sort((a, b) => (+a.dist || 0) - (+b.dist || 0) || String(a.name || '').localeCompare(String(b.name || '')));
  }
  function nearMerge(groups) {
    const seen = new Set(), out = [];
    for (const L of (Array.isArray(groups) ? groups : [])) for (const x of (Array.isArray(L) ? L : [])) {
      if (!x || !x.id || seen.has(x.id)) continue;
      seen.add(x.id); out.push(x);
    }
    return nearSort(out);
  }
  // 전체를 볼 때 한 종류가 자리를 다 차지하지 않게, 종류마다 가까운 몇 곳을 먼저 담고 나머지는 가까운 차례로 채운다.
  function nearMix(groups, max, each) {
    const all = nearMerge(groups), n = {}, top = all.filter(x => (n[x.group] = (n[x.group] || 0) + 1) <= (each || 5)), on = new Set(top);
    return nearSort(top.concat(all.filter(x => !on.has(x)).slice(0, Math.max(0, (max || 30) - top.length))));
  }
  // 코스의 들른 곳. 둘만 보는 칸(priv)에 따로 둔 숙소와 찍은 자리를 제자리에 합친다. 공개 글에는 priv가 없어 이름과 위치가 안 나온다.
  function stopsOf(rec) {
    const P = Array.isArray(rec && rec.priv) ? rec.priv : [];
    return (Array.isArray(rec && rec.stops) ? rec.stops : []).map((s, i) => {
      if (!s || typeof s !== 'object') return null;
      const v = P.find(p => p && p.i === i); if (!v) return s;
      const ll = [num(v.la), num(v.ln)];
      return { ...s, ...(v.k ? { k: v.k, h: true } : {}), ...(v.p ? { p: v.p } : {}), ...(v.n ? { n: v.n } : {}), ...(inKorea(ll[0], ll[1]) ? { ll } : {}) };
    }).filter(Boolean);
  }
  function nearKakaoUrl(x) {
    if (!x) return '';
    if (safeUrl(x.url)) return safeUrl(x.url);
    const la = num(x.lat), ln = num(x.lng);
    if (inKorea(la, ln)) return 'https://map.kakao.com/link/map/' + encodeURIComponent(String(x.name || '장소').replace(/[,/]/g, ' ').slice(0, 60)) + ',' + la + ',' + ln;
    return '';
  }

  // ── v105.583 가보니 실후기: 공개 범위(vis) · 공개 실후기 분리 · 한눈 키워드 칩 ──
  // 기록은 기본이 비공개(나·우리 둘만). 사람이 '가보니 공개'를 고른 기록만 실후기로 나눠 보여 준다.
  const VIS_PRIVATE = 'private', VIS_PUBLIC = 'public';
  function visOf(rec) { return rec && rec.vis === VIS_PUBLIC ? VIS_PUBLIC : VIS_PRIVATE; }
  function visLabel(rec) { return visOf(rec) === VIS_PUBLIC ? '공개' : '비공개'; }
  function visIcon(rec) { return visOf(rec) === VIS_PUBLIC ? '🌐' : '🔒'; }

  // 한눈 키워드 칩: 폴더 종류(맛집·카페 / 임장·부동산)에 맞는 것만 보여 준다.
  // 키워드의 수와 길이에는 제한을 두지 않는다.
  const QUICK_KW = {
    food: ['맛있어요', '가성비 좋아요', '친절해요', '매장이 청결해요', '주차 편해요', '분위기가 편안해요'],
    home: ['채광 좋아요', '주차 편해요', '조용해요', '관리비 적당해요', '역 가까워요', '학군·주변 좋아요']
  };
  function quickKwFor(folderId, custom) {
    return (kindOfFolder(folderId || 'food', custom) === 'home' ? QUICK_KW.home : QUICK_KW.food).slice();
  }
  function kwList(rec) {
    const L = Array.isArray(rec && rec.kw) ? rec.kw : [];
    const out = [];
    for (const x of L) { const s = str(x); if (s && !out.includes(s)) out.push(s); }
    return out;
  }
  function toggleKw(cur, k) {
    const list = (Array.isArray(cur) ? cur : []).slice();
    const s = str(k); if (!s) return list;
    const i = list.indexOf(s);
    if (i >= 0) { list.splice(i, 1); return list; }
    list.push(s); return list;
  }
  // 같은 이름을 기록 수만큼 거듭 다듬지 않게 적어 둔다.
  const NAMES = new Map();
  function normPlaceName(s) {
    const k = String(s || ''); let v = NAMES.get(k);
    if (v === undefined) { v = k.replace(/\s+/g, '').toLowerCase(); if (NAMES.size > 4000) NAMES.clear(); NAMES.set(k, v); }
    return v;
  }
  // 공개로 남긴 실제 기록만, 장소 번호가 같거나 이름이 같으면 그 장소의 '가보니 실후기'다.
  function publicReviews(records, place) {
    return placeVisits(records, place).filter(r => visOf(r) === VIS_PUBLIC).reverse();
  }
  // 장소 하나에 남긴 기록을 시간순으로 모은다(공개 범위와 상관없이 장소 번호가 같거나 이름이 같으면 같은 곳).
  function placeVisits(records, place) {
    const p = place || {};
    const pid = /^\d{3,15}$/.test(String(p.id || '')) ? String(p.id) : '';
    const pn = normPlaceName(p.name || p.n || '');
    if (!pid && !pn) return [];
    const out = [];
    for (const r of (records || [])) {
      if (!r || savedOnly(r)) continue;
      const rid = /^\d{3,15}$/.test(String(r.place || '')) ? String(r.place) : '';
      const rn = normPlaceName(str(r.pn) || str(r.alias));
      if (Array.isArray(r.stops) && stopsOf(r).some(s => (s.p ? pid && String(s.p) === pid : pn && normPlaceName(s.n) === pn))) { out.push(r); continue; }
      // 번호가 둘 다 있으면 번호로만 본다. 이름만 같은 다른 지점을 한곳으로 세지 않는다.
      if (pid && rid ? rid === pid : pn && rn === pn) out.push(r);
    }
    return out.sort(timeOrder);
  }
  // 기록이 많아도 가게마다 처음부터 다 훑지 않게, 번호와 이름으로 한 번 나눠 둔다. 고르는 기준은 placeVisits 그대로다.
  function visitSeek(records) {
    const L = records || [], ids = new Map(), names = new Map();
    const put = (m, k, i) => { if (!k) return; const a = m.get(k); if (!a) m.set(k, [i]); else if (a[a.length - 1] !== i) a.push(i); };
    L.forEach((r, i) => {
      if (!r || savedOnly(r)) return;
      put(ids, String(r.place || ''), i); put(names, normPlaceName(str(r.pn) || str(r.alias)), i);
      if (Array.isArray(r.stops)) for (const s of stopsOf(r)) { if (s.p) put(ids, String(s.p), i); else put(names, normPlaceName(s.n), i); }
    });
    return place => {
      const p = place || {}, a = ids.get(String(p.id || '')) || [], b = names.get(normPlaceName(p.name || p.n || '')) || [];
      return a.length || b.length ? [...new Set([...a, ...b])].sort((x, y) => x - y).map(i => L[i]) : [];
    };
  }
  // v105.584 다녀간 곳 표시: 공개 범위와 상관없이 실제 기록 중 장소 번호가 같거나 이름이 같은 기록을 찾는다(가장 최근 것).
  function visitedPlace(records, place) {
    const list = placeVisits(records, place);
    return list.length ? list[list.length - 1] : null;
  }

  // ── v105.588 상세 창: 세게 문장 1줄(첫 방문 / 두 번째 방문 / N번째 방문) ──
  const KO_ORD_ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
  const KO_ORD_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
  function koOrdinal(n) {
    n = Math.floor(+n || 0);
    if (n <= 0) return '';
    if (n === 1) return '첫';
    if (n > 99) return String(n);
    if (n < 10) return KO_ORD_ONES[n];
    const t = Math.floor(n / 10), o = n % 10;
    if (!o) return n === 20 ? '스무' : KO_ORD_TENS[t];
    return (t === 1 ? '열' : KO_ORD_TENS[t]) + KO_ORD_ONES[o];
  }
  function visitHero(total) {
    const t = Math.floor(+total || 0);
    if (t <= 0) return '';
    if (t === 1) return '첫 방문';
    if (t === 2) return '두 번째 방문';
    return koOrdinal(t) + ' 번째 방문';
  }
  // WMO 날씨 번호 → 맑음(clear)·흐림(cloudy)·비(rain)·눈(snow). 모르는 값은 지어내지 않고 빈 값.
  function weatherKind(code) {
    if (code === null || code === undefined || code === '') return '';
    const c = +code;
    if (!Number.isFinite(c)) return '';
    if (c === 0 || c === 1) return 'clear';
    if (c === 2 || c === 3 || c === 45 || c === 48) return 'cloudy';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82) || (c >= 95 && c <= 99)) return 'rain';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
    return '';
  }
  const WEATHER_NAME = { clear: '맑음', cloudy: '흐림', rain: '비', snow: '눈' };
  function weatherName(kind) { return WEATHER_NAME[kind] || ''; }
  // Open-Meteo daily 응답에서 날짜 하나를 { c, t }로. 그날 값이 없거나 모르는 번호면 null(지어내지 않음).
  function weatherFromDaily(daily, day) {
    if (!daily || !Array.isArray(daily.time)) return null;
    const i = daily.time.indexOf(day);
    if (i < 0) return null;
    const c = weatherKind(daily.weather_code ? daily.weather_code[i] : null);
    if (!c) return null;
    const pick = a => { const v = a == null || a === '' ? null : num(a); return v == null || !Number.isFinite(v) ? null : v; };
    const mean = pick(daily.temperature_2m_mean ? daily.temperature_2m_mean[i] : null);
    const mx = pick(daily.temperature_2m_max ? daily.temperature_2m_max[i] : null);
    const mn = pick(daily.temperature_2m_min ? daily.temperature_2m_min[i] : null);
    const t = mean != null ? mean : (mx != null && mn != null ? (mx + mn) / 2 : null);
    return { c, t: t != null ? Math.round(t) : null };
  }
  // 첫 방문일 + 그날 날씨 한 문장. 날짜가 없으면 빈 값. 날씨가 없으면 날짜만(가짜 날씨 0건).
  // 예: '4월 12일 첫 방문 · 맑음 18°' / '4월 12일 첫 방문'
  function firstVisitLine(firstAt, weather, now) {
    const at = +firstAt || 0;
    if (!(at > 0)) return '';
    const day = kstDate(at), p = day.split('-').map(Number);
    const head = (p[0] < +kstDate(now || at).slice(0, 4) ? p[0] + '년 ' : '') + p[1] + '월 ' + p[2] + '일';
    const w = weather && typeof weather === 'object' ? weather[day] : null;
    const kind = w && WEATHER_NAME[w.c] ? w.c : '';
    if (!kind) return head + ' 첫 방문';
    const t = w.t != null && Number.isFinite(+w.t) ? Math.round(+w.t) : null;
    return head + ' 첫 방문 · ' + WEATHER_NAME[kind] + (t != null ? ' ' + t + '°' : '');
  }
  // 기록의 동네 이름: 주소(area·pa)에서 읍·면·동 → 없으면 시·군·구. 없으면 빈 값(동네 순번 숨김).
  function areaNameOf(rec) {
    const r = rec || {};
    const raw = [str(r.area), str(r.pa), str(r.addr)].filter(Boolean).join(' ');
    if (!raw) return '';
    const toks = raw.replace(/[,()]/g, ' ').split(/\s+/).filter(Boolean);
    const pick = re => {
      for (let i = toks.length - 1; i >= 0; i--) {
        const t = toks[i];
        if (t.length <= 8 && re.test(t)) return t;
      }
      return '';
    };
    const dong = pick(/(?:읍|면|동)$/);
    if (dong) return dong.slice(0, 16);
    const gu = pick(/(?:시|군|구)$/);
    return gu ? gu.slice(0, 16) : '';
  }
  // 기록 id → { no: 이 동네 몇 번째 기록, total: 이 동네 총 기록 수, area: 동네 이름 } (동네 이름이 있는 기록만)
  const areaOrdMap = onceFor(records => {
    const list = (Array.isArray(records) ? records : []).filter(r => r && typeof r === 'object');
    const sorted = list.slice().sort(timeOrder);
    const totals = new Map();
    for (const r of sorted) { const a = areaNameOf(r); if (a) totals.set(a, (totals.get(a) || 0) + 1); }
    const seen = new Map(), out = new Map();
    for (const r of sorted) {
      const a = areaNameOf(r); if (!a) continue;
      const n = (seen.get(a) || 0) + 1; seen.set(a, n);
      if (r.id != null) out.set(r.id, { no: n, total: totals.get(a), area: a });
    }
    return out;
  });
  // 사귄 날이 실제로 입력돼 있을 때만: 그 기록을 남긴 날이 사귄 지 며칠째인지. 이전이면 빈 값.
  function loveDayLabel(at, love) {
    const l = typeof love === 'string' ? love.trim() : '';
    if (!parseDate(l) || at == null) return '';
    const d = kstDate(at);
    if (!parseDate(d)) return '';
    const n = dateNum(d) - dateNum(l) + 1;
    if (!(n >= 1)) return '';
    return '사귄 지 ' + fmtNum(n) + '일째';
  }
  // 상세 창 하나에 필요한 방문 정보를 한번에: hero(큰 문장) · firstLine(첫 방문 + 날씨) · aux(사귄 지 · 동네 순번) · listLabel(목록용 'N번째 방문')
  function visitMeta(rec, records, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const r = rec || {}, list = Array.isArray(records) ? records : [];
    const vm = r.id != null ? visitOrdMap(list).get(r.id) : null;
    const no = vm ? vm.no : 1, total = vm ? vm.total : 1, gap = vm ? vm.gap : 0;
    const firstAt = vm ? vm.firstAt : (+r.at || 0);
    const am = r.id != null ? areaOrdMap(list).get(r.id) : null;
    const areaNo = am ? am.no : 0, areaName = am ? am.area : '';
    const love = loveDayLabel(r.at, o.love);
    const areaOrdLabel = areaNo >= 2 ? areaName + ' ' + areaNo + '번째 기록' : '';
    return {
      no, total, gap, firstAt, areaNo, areaName,
      hero: visitHero(total),
      firstLine: firstVisitLine(firstAt, o.weather),
      loveLabel: love,
      areaOrdLabel,
      aux: [love, areaOrdLabel].filter(Boolean).join(' · '),
      visitLabel: no > 1 ? no + '번째 방문' : '첫 방문',
      listLabel: no > 1 ? no + '번째 방문' : ''
    };
  }

  // ── v105.601 내 키워드: 한눈 키워드에 직접 추가해 다음 기록에도 1탭으로 쓴다 ──
  function kwKeyOf(s) { return String(s == null ? '' : s).replace(/\s+/g, '').toLowerCase(); }
  function cleanMyKw(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function cleanMyKws(list) {
    const out = [], seen = new Set();
    for (const x of Array.isArray(list) ? list : []) {
      const s = cleanMyKw(x), k = kwKeyOf(s);
      if (!s || !k || seen.has(k)) continue;
      seen.add(k); out.push(s);
    }
    return out;
  }
  // 빈 값은 버린다. 이미 있는 말(기본 칩 포함)이면 새로 만들지 않고 그 칩을 쓴다. 새 말은 맨 앞에 둔다.
  function addMyKw(list, raw, base) {
    const cur = cleanMyKws(list), s = cleanMyKw(raw), k = kwKeyOf(s);
    if (!s || !k) return { list: cur, kw: '', dup: false, add: false };
    const B = Array.isArray(base) ? base : [];
    const hit = cur.find(x => kwKeyOf(x) === k) || B.find(x => kwKeyOf(x) === k) || '';
    if (hit) return { list: cur, kw: hit, dup: true, add: false };
    return { list: [s].concat(cur), kw: s, dup: false, add: true };
  }
  function removeMyKw(list, k) {
    const key = kwKeyOf(k);
    return cleanMyKws(list).filter(x => kwKeyOf(x) !== key);
  }

  // ── v105.601 대략 위치: 도로명·지번·번호는 빼고 시·군·구·동까지. 도 이름만 남으면 쓰지 않는다 ──
  function approxArea(addr) {
    const tokens = String(addr || '').replace(/[(),]/g, ' ').split(/\s+/).filter(Boolean);
    const DO = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(특별시|광역시|특별자치시|특별자치도|도)?$/;
    const out = [];
    for (const t of tokens) {
      if (/^\d/.test(t) || t.length > 10) break;
      if (/(?:로|길)$/.test(t) && !/(?:구)$/.test(t)) break;
      if (!DO.test(t) && !/(?:시|군|구|동|읍|면|가)$/.test(t)) break;
      out.push(t);
      if (out.length >= 4) break;
    }
    if (!out.length) return '';
    if (out.length === 1 && DO.test(out[0])) return '';
    return out.join(' ').slice(0, 30);
  }

  // 공개 후기 한 줄 메타: N번째 방문 · 최근 방문일 · 현장 체크인 여부(실제 체크인 값이 있을 때만 ✓) · 광고·협찬 유무
  function reviewMetaLine(rec, records) {
    const c = rec || {};
    const vn = visitNumbers(Array.isArray(records) && records.length ? records : [c]);
    const n = vn.get(c.id) || 1;
    const day = kstDate(c.at);
    const out = [n === 1 ? '첫 방문' : n + '번째 방문'];
    if (day && day !== '1970-01-01') out.push('최근 방문 ' + day.replace(/-/g, '.'));
    out.push(c.ck === true ? '현장 체크인 ✓' : '현장 체크인 없음');
    out.push(c.ad === true ? '광고·협찬 받음' : '광고·협찬 없음');
    return out.join(' · ');
  }

  // 공유문: 장소 이름 · 한 줄 코멘트 · 대략 위치 · 지도 링크만. 비공개 일기·사진·집 주소·실시간 위치·상대 이름은 넣지 않는다.
  function shareText(o) {
    const x = o || {};
    const name = String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    const comment = String(x.comment || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const area = String(x.area || '').replace(/\s+/g, ' ').trim().slice(0, 30);
    const url = safeUrl(x.url);
    const head = [name, comment ? '"' + comment + '"' : ''].filter(Boolean).join(' — ');
    const lines = [head, area ? area + ' · 대략 위치' : ''].filter(Boolean);
    return { head, lines, url, text: lines.join('\n') + (url ? (lines.length ? '\n' : '') + url : '') };
  }

  return {
    FOLDERS, LEGACY, PALETTE, HOME_CRIT, FOOD_CRIT, RV_LABEL, BADGES,
    NEAR_RADII, NEAR_CATS, NEAR_MORE, catList, catToggle, nearSearchWords, NEAR_CODE, NEAR_COLOR,
    fmtDist, radiusIndex, radiusLabel, radiusStep, catCodeOf, catOfCode, catName, catColor, groupName,
    nearDefaultMode, nearSearchCodes, dayPicks, onThisDay, nearFromKakao, nearSort, nearMerge, nearMix, stopsOf, nearKakaoUrl, crowMeters,
    QUICK_KW, visOf, visLabel, visIcon, quickKwFor, kwList, toggleKw, publicReviews, visitSeek, visitedPlace, placeVisits, visitDays,
    kwKeyOf, cleanMyKw, cleanMyKws, addMyKw, removeMyKw, approxArea, reviewMetaLine, shareText,
    savedOnly, visitKey, revisitGap, visitOrdMap, rhVisitOrdMap: visitOrdMap, koOrdinal, visitHero,
    weatherKind, weatherName, weatherFromDaily, firstVisitLine, areaNameOf, areaOrdMap, loveDayLabel, visitMeta,
    sanitizeFolder, cleanFolders, allFolders, folderOf, folderInfo, bucketOf, kindOfFolder, criteriaFor, newFolder,
    countByFolder, filterFolder, summarizeFolders,
    parseLink, safeUrl, inKorea, finer, kakaoMapUrl, naverMapUrl, recordCoords,
    picsOf, normRating, ratingLabel, feelOf, rvOf, rvLabel, cycleRv, criteriaList, criteriaLine, criteriaShort, keywordCounts, hasKeyword,
    undated, kstDate, parseDate, dateNum, dayLabel, timeLabel, groupByDay, placeKey, visitNumbers, placeToStore, placeTitle, categoryOf, deriveArea, areaOf, topTaste, topAreas,
    collageLayout,
    daysSince, ddayOf, nextMilestones, nextBirthday, anniversarySummary, fmtNum,
    badgeStats, badgeAt, badgeFor, badgeLevel
  };
});
