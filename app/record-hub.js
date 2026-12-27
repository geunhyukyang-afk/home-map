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
    { id: 'apt', name: '임장 아파트', color: '#E8552F', kind: 'home' },
    { id: 'estate', name: '부동산', color: '#243048', kind: 'home' },
    { id: 'food', name: '데이트 맛집', color: '#E11D48', kind: 'food' },
    { id: 'must', name: '꼭 가야돼!', color: '#D97706', kind: 'food' }
  ];
  const LEGACY = { id: 'etc', name: '기타', color: '#64748B', kind: 'food' };
  const PALETTE = ['#E8552F', '#243048', '#E11D48', '#D97706', '#059669', '#2563EB', '#7C3AED', '#64748B'];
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
    { lv: 1, name: '첫 발자국', color: '#64748B', rec: 1, pic: 0 },
    { lv: 2, name: '동네 탐방객', color: '#D97706', rec: 5, pic: 2 },
    { lv: 3, name: '임장 기록가', color: '#059669', rec: 15, pic: 6 },
    { lv: 4, name: '깐깐한 감별사', color: '#E11D48', rec: 30, pic: 12 },
    { lv: 5, name: '발품 심사관', color: '#2563EB', rec: 60, pic: 25 },
    { lv: 6, name: '동네 권위자', color: '#7C3AED', rec: 120, pic: 50 },
    { lv: 7, name: '절대 안목', color: '#E8552F', rec: 250, pic: 100 }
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
  function ratingLabel(v) { const n = normRating(v); if (!n) return ''; return Number.isInteger(n) ? String(n) : n.toFixed(1); }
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
  function dayLabel(key, today) {
    if (key === today) return '오늘';
    if (parseDate(key) && parseDate(today) && dateNum(today) - dateNum(key) === 1) return '어제';
    const [y, m, d] = String(key).split('-').map(Number);
    return y + '년 ' + m + '월 ' + d + '일';
  }
  function timeLabel(ts) {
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
  function placeKey(rec) {
    const r = rec || {};
    if (r.place && /^\d{3,15}$/.test(String(r.place))) return 'p:' + r.place;
    if (r.np && /^\d{5,20}$/.test(String(r.np))) return 'n:' + r.np;
    const t = str(r.pn) || str(r.alias) || str(r.hn);
    if (t) return 't:' + t.replace(/\s+/g, '').toLowerCase();
    if (r.item && r.item !== 'us') return 'i:' + r.item;
    return 'u:' + (r.id || Math.random());
  }
  function visitNumbers(records) {
    const out = new Map(), seen = new Map();
    for (const r of (records || []).slice().sort((a, b) => (+a.at || 0) - (+b.at || 0))) {
      const k = placeKey(r), n = (seen.get(k) || 0) + 1; seen.set(k, n); out.set(r.id, n);
    }
    return out;
  }
  // 서버에 남겨도 되는 장소 값만 고른다. 카카오 검색 결과의 이름, 주소, 좌표, 분류는 저장할 수 없다
  // (devtalk.kakao.com 153448, 153568). 장소 번호와 사람이 직접 적은 이름, 직접 정한 자리만 남긴다.
  function placeToStore(p, alias) {
    const o = p || {}, out = {};
    if (!p) return out;
    if (/^\d{3,15}$/.test(String(o.id || ''))) out.place = String(o.id);
    if (o.ps === 'll' && Array.isArray(o.ll) && o.ll.length === 2) {
      const la = num(o.ll[0]), ln = num(o.ll[1]);
      if (inKorea(la, ln)) { out.lat = la; out.lng = ln; }
    }
    if (o.ps === 'naver' && safeUrl(o.url)) out.pu = safeUrl(o.url).slice(0, 400);
    if (o.ps) out.ps = String(o.ps).slice(0, 10);
    const a = str(alias).slice(0, 30);
    if (a) out.alias = a;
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
    const L = records || [];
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
    { id: 'estate', name: '부동산', code: 'AG2' }
  ];
  const NEAR_CODE = { food: 'FD6', cafe: 'CE7', estate: 'AG2' };
  const NEAR_COLOR = { food: '#E8552F', cafe: '#B45309', estate: '#243048' };
  const NEAR_GROUP_NAME = { food: '맛집', cafe: '카페', estate: '부동산' };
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
  function catOfCode(code) { code = String(code || ''); return code === 'FD6' ? 'food' : code === 'CE7' ? 'cafe' : code === 'AG2' ? 'estate' : ''; }
  function catName(id) { const x = NEAR_CATS.find(c => c.id === id); return x ? x.name : NEAR_CATS[0].name; }
  function catColor(group) { return NEAR_COLOR[group] || '#C9431F'; }
  function groupName(group) { return NEAR_GROUP_NAME[group] || '장소'; }
  function nearDefaultMode(count) { return (+count || 0) === 0 ? 'near' : 'mine'; }
  function nearSearchCodes(catId) { return catId === 'all' ? ['FD6', 'CE7', 'AG2'] : (NEAR_CODE[catId] ? [NEAR_CODE[catId]] : []); }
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
    const group = catOfCode(code || x.category_group_code || '') || catOfCode(x.category_group_code || '') || 'food';
    return {
      id,
      name: String(x.place_name || '').trim().slice(0, 80) || '장소',
      cat, catShort: parts.length ? parts[parts.length - 1].slice(0, 24) : '',
      addr: String(x.road_address_name || x.address_name || '').trim().slice(0, 120),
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
  function nearKakaoUrl(x) {
    if (!x) return '';
    if (safeUrl(x.url)) return safeUrl(x.url);
    const la = num(x.lat), ln = num(x.lng);
    if (inKorea(la, ln)) return 'https://map.kakao.com/link/map/' + encodeURIComponent(String(x.name || '장소').replace(/[,/]/g, ' ').slice(0, 60)) + ',' + la + ',' + ln;
    return '';
  }

  // ── v105.583 우리터 실후기: 공개 범위(vis) · 공개 실후기 분리 · 한눈 키워드 칩 ──
  // 기록은 기본이 비공개(나·우리 둘만). 사람이 '우리터 공개'를 고른 기록만 실후기로 나눠 보여 준다.
  const VIS_PRIVATE = 'private', VIS_PUBLIC = 'public';
  function visOf(rec) { return rec && rec.vis === VIS_PUBLIC ? VIS_PUBLIC : VIS_PRIVATE; }
  function visLabel(rec) { return visOf(rec) === VIS_PUBLIC ? '공개' : '비공개'; }
  function visIcon(rec) { return visOf(rec) === VIS_PUBLIC ? '🌐' : '🔒'; }

  // 한눈 키워드 칩: 폴더 종류(맛집·카페 / 임장·부동산)에 맞는 것만 보여 준다.
  const KW_MAX = 5;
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
    for (const x of L) { const s = str(x).slice(0, 14); if (s && !out.includes(s)) out.push(s); if (out.length >= KW_MAX) break; }
    return out;
  }
  function toggleKw(cur, k, max) {
    const list = (Array.isArray(cur) ? cur : []).slice();
    const s = str(k); if (!s) return list;
    const i = list.indexOf(s);
    if (i >= 0) { list.splice(i, 1); return list; }
    if (list.length >= (max || KW_MAX)) return list;
    list.push(s); return list;
  }
  function normPlaceName(s) { return String(s || '').replace(/\s+/g, '').toLowerCase(); }
  // 공개로 남긴 실제 기록만, 장소 번호가 같거나 이름이 같으면 그 장소의 '우리터 실후기'다.
  function publicReviews(records, place) {
    const p = place || {};
    const pid = /^\d{3,15}$/.test(String(p.id || '')) ? String(p.id) : '';
    const pn = normPlaceName(p.name || p.n || '');
    if (!pid && !pn) return [];
    const out = [];
    for (const r of (records || [])) {
      if (!r || visOf(r) !== VIS_PUBLIC) continue;
      const rid = /^\d{3,15}$/.test(String(r.place || '')) ? String(r.place) : '';
      const rn = normPlaceName(str(r.pn) || str(r.alias));
      if ((pid && rid && rid === pid) || (pn && rn && rn === pn)) out.push(r);
    }
    return out.sort((a, b) => (+b.at || 0) - (+a.at || 0));
  }
  // v105.584 다녀간 곳 표시: 공개 범위와 상관없이 실제 기록 중 장소 번호가 같거나 이름이 같은 기록을 찾는다(가장 최근 것).
  function visitedPlace(records, place) {
    const p = place || {};
    const pid = /^\d{3,15}$/.test(String(p.id || '')) ? String(p.id) : '';
    const pn = normPlaceName(p.name || p.n || '');
    if (!pid && !pn) return null;
    let hit = null;
    for (const r of (records || [])) {
      if (!r) continue;
      const rid = /^\d{3,15}$/.test(String(r.place || '')) ? String(r.place) : '';
      const rn = normPlaceName(str(r.pn) || str(r.alias));
      if ((pid && rid && rid === pid) || (pn && rn && rn === pn)) {
        if (!hit || (+r.at || 0) > (+hit.at || 0)) hit = r;
      }
    }
    return hit;
  }

  return {
    FOLDERS, LEGACY, PALETTE, HOME_CRIT, FOOD_CRIT, RV_LABEL, BADGES,
    NEAR_RADII, NEAR_CATS, NEAR_CODE, NEAR_COLOR,
    fmtDist, radiusIndex, radiusLabel, radiusStep, catCodeOf, catOfCode, catName, catColor, groupName,
    nearDefaultMode, nearSearchCodes, nearFromKakao, nearSort, nearMerge, nearKakaoUrl, crowMeters,
    KW_MAX, QUICK_KW, visOf, visLabel, visIcon, quickKwFor, kwList, toggleKw, publicReviews, visitedPlace,
    sanitizeFolder, cleanFolders, allFolders, folderOf, folderInfo, bucketOf, kindOfFolder, criteriaFor, newFolder,
    countByFolder, filterFolder, summarizeFolders,
    parseLink, safeUrl, inKorea, kakaoMapUrl, naverMapUrl, recordCoords,
    picsOf, normRating, ratingLabel, rvOf, rvLabel, cycleRv, criteriaList, criteriaLine, criteriaShort, keywordCounts, hasKeyword,
    kstDate, parseDate, dateNum, dayLabel, timeLabel, groupByDay, placeKey, visitNumbers, placeToStore, placeTitle, categoryOf, deriveArea, areaOf, topTaste, topAreas,
    collageLayout,
    daysSince, ddayOf, nextMilestones, nextBirthday, anniversarySummary, fmtNum,
    badgeStats, badgeAt, badgeFor, badgeLevel
  };
});
