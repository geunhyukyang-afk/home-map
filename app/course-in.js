// app/course-in.js — 영상이나 글에서 본 데이트 코스를 내 코스로 바꾼다.
// 읽는 것은 본인이 붙여 넣거나 적은 글뿐이다. 유튜브에서 받은 자료로 새 자료를 만드는 것은 유튜브 규칙(III.E.4.h)이 막아 설명글을 저절로 읽지 않는다.
// 글은 저장하지 않고 장소 이름만 뽑는다. 지도에서 못 찾은 곳은 지어내지 않고 못 찾았다고 돌려준다.
// 브라우저에서는 window.CourseIn, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.CourseIn = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  const MAX = 10, NEAR = 30000, SRC = 'facts/course.json';
  const ADDR = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|충청|전북|전남|전라|경북|경남|경상|제주)\S*\s+\S+(시|군|구|읍|면|동|로|길)(\s|\d|$)/;
  const NOISE = /https?:|www\.|@|구독|좋아요|알림|협찬|문의|광고|음악|bgm|music|카메라|렌즈|촬영|편집|인스타|instagram|이메일|영업|휴무|주차|가격|메뉴|전화|예약|오프닝|엔딩|인트로|아웃트로|intro|outro|시작|마무리/i;
  // 줄 앞의 표시. 앞에 있을수록 장소를 적은 줄일 가능성이 크다.
  const MARKS = [/^\s*(?:📍|📌|🚩|✔️?|✅|☑️?|▶️?|▪️?|■|●|◆|★)\s*/u, /^\s*(?:[①-⑳]|[0-9]️⃣|(?:코스\s*)?\d{1,2}\s*(?:[.)]|번째?|차|코스)(?!\d)\s*[:.)-]?)\s*/u, /^\s*[\[(]?(?:\d{1,2}:)?\d{1,2}:\d{2}[\])]?\s*[-~]?\s*/, /^\s*[-•·*]\s+/];
  const norm = s => String(s || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

  // 이름 뒤에 붙은 주소, 설명, 태그를 뗀다.
  function clean(s) {
    s = String(s || '').replace(/#\S+/g, ' ').replace(/["'“”‘’「」<>]/g, ' ').replace(/[(\[【][^)\]】]*[)\]】]?/g, ' ');
    s = s.split(/\s[-–—|/:]\s|[|:：,]|\s{3,}/)[0].replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, ' ').replace(/\s+/g, ' ').trim().replace(/[.!~\-–—]+$/, '').trim();
    const a = s.search(/\s(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)\S*\s+\S+(시|군|구)(\s|$)/);
    return a > 0 ? s.slice(0, a).trim() : s;
  }
  const good = s => s.length > 1 && s.length <= 30 && /[가-힣A-Za-z]/.test(s) && !NOISE.test(s) && !ADDR.test(s) && s.split(' ').length <= 6;

  // 붙인 글에서 장소 이름을 적힌 차례대로. [{name, addr}]
  function read(text) {
    const lines = String(text || '').slice(0, 6000).replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const tidy = L => { const seen = new Set(), out = []; for (const x of L) { const k = norm(x.name); if (k && !seen.has(k)) { seen.add(k); out.push(x); } } return out.slice(0, MAX); };
    for (const l of lines) {
      const P = l.replace(/^[^:：]{0,12}[:：]/, '').split(/\s*(?:→|➡️?|⇒|->|=>|▶️?|›|>)\s*/u).map(clean).filter(good);
      if (P.length > 1 && /→|➡|⇒|->|=>|▶|›|>/.test(l)) return tidy(P.map(name => ({ name, addr: '' })));
    }
    for (const m of MARKS) {
      const out = [];
      lines.forEach((l, i) => {
        if (!m.test(l)) return;
        const name = clean(l.replace(m, '')); if (!good(name)) return;
        const next = (lines[i + 1] || '').replace(/^[^가-힣]*(?:주소\s*[:：]?\s*)?/, ''), own = l.match(/[(\[]([^)\]]+)[)\]]/)?.[1] || '';
        out.push({ name, addr: ADDR.test(own) ? own : ADDR.test(next) ? next.slice(0, 60) : '' });
      });
      if (out.length > 1) return tidy(out);
    }
    // 표시가 없으면 짧은 줄만 적은 글일 때만 장소로 본다. 긴 글에서 짐작하지 않는다.
    const P = (lines.length === 1 ? lines[0].split(/[,，、]/) : lines).map(clean);
    return P.length && P.length <= MAX && P.every(good) ? tidy(P.map(name => ({ name, addr: '' }))) : [];
  }

  const far = (a, b) => { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371000; };
  const same = (a, b) => { const x = norm(a), y = norm(b); return x === y || (Math.min(x.length, y.length) > 1 && (x.startsWith(y) || y.startsWith(x) || (Math.min(x.length, y.length) > 2 && (x.includes(y) || y.includes(x))))); };
  const gu = s => (String(s || '').match(/\S+(?:시|군|구)(?=\s|$)/g) || []).slice(-1)[0] || '';

  // 이름을 지도에서 찾는다. search(말)은 [{name, lat, lng, addr, jb, …}]를 주는 카카오 장소 찾기, near는 고른 동네의 자리.
  // {stops: 찾은 곳(받은 모양 그대로, 차례대로), miss: 못 찾은 이름, ask: 같은 이름이 여러 곳이라 골라야 하는 것}
  async function locate(names, search, near) {
    const found = await Promise.all((names || []).slice(0, MAX).map(async p => {
      const L = await Promise.resolve(search(p.name + (p.addr ? ' ' + gu(p.addr) : ''))).catch(() => []);
      const hit = (L || []).filter(x => x && Number.isFinite(+x.lat) && Number.isFinite(+x.lng) && same(x.name, p.name));
      const g = gu(p.addr); return { p, hit: g ? hit.filter(x => ((x.addr || '') + ' ' + (x.jb || '')).includes(g)) : hit };
    }));
    // 하나로 정해지는 곳들의 가운데를 기준으로 삼아, 같은 이름의 먼 가게를 고르지 않는다.
    const sure = found.filter(f => f.hit.length === 1).map(f => [+f.hit[0].lat, +f.hit[0].lng]).sort((a, b) => a[0] - b[0]);
    const mid = near && near.every(Number.isFinite) ? near : sure[sure.length >> 1] || null, stops = [], miss = [], ask = [];
    for (const { p, hit } of found) {
      const L = mid ? hit.map(x => [far(mid, [+x.lat, +x.lng]), x]).filter(x => x[0] <= NEAR).sort((a, b) => a[0] - b[0]).map(x => x[1]) : hit;
      const one = L.find(x => norm(x.name) === norm(p.name)) || L[0];
      if (!one) miss.push(p.name);
      else if (!mid && L.length > 1) ask.push({ name: p.name, list: L.slice(0, 5) });
      else if (!stops.some(s => s.lat === one.lat && s.lng === one.lng)) stops.push(one);
    }
    return { stops, miss, ask };
  }

  // 한국관광공사가 만든 여행 코스 가운데 가까운 것. 자료의 차례와 이름을 그대로 쓴다.
  let kept = null;
  const load = () => kept = kept || root.fetch(SRC).then(r => r.ok ? r.json() : null).catch(() => null).then(d => { if (!d) kept = null; return d; });
  function near(doc, ll, km, max) {
    if (!doc?.list || !ll?.every?.(Number.isFinite)) return [];
    return doc.list.map(([id, title, S]) => ({ id: 'tour' + id, title, stops: S.map(([sid, name, lat, lng, kind]) => ({ sid, name, lat, lng, kind })), dist: Math.round(Math.min(...S.map(s => far(ll, [s[2], s[3]])))) }))
      .filter(c => c.dist <= (km || 5) * 1000).sort((a, b) => a.dist - b.dist).slice(0, max || 8);
  }
  const official = async (ll, km, max) => near(await load(), ll, km, max);

  return { read, locate, near, official, CREDIT: '한국관광공사 여행코스' };
});
