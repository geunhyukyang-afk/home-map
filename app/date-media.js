// app/date-media.js — 데이트 첫 화면의 장소 사진(한국관광공사)과 동네 맛집 영상(유튜브)
// 사진은 그 장소의 자료에 붙은 것만 그 장소 이름과 함께 보인다. 맞는 사진이 없으면 비워 둔다.
// 3유형 사진은 바꾸면 안 되므로 자르지 않는다. 영상은 유튜브가 준 차례 그대로 따로 보인다.
// 브라우저에서는 window.DateMedia, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DateMedia = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  const TOUR = 'facts/tour/', CLIPS = 'https://raw.githubusercontent.com/geunhyukyang-afk/home-map/clips/clips.json';
  const KEEP = 30 * 86400, NEAR = 5000, SAME = 150;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const deg = Math.PI / 180;
  const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * Math.cos((a[0] + b[0]) / 2 * deg));
  const cell = (lat, lng) => Math.floor(lat * 10 + 1e-6) + '_' + Math.floor(lng * 10 + 1e-6);

  // 고른 자리에서 5km 안에 걸치는 칸.
  function cellsNear(ll) {
    const y = NEAR / 111195, x = y / Math.cos(ll[0] * deg);
    return [...new Set([-y, 0, y].flatMap(a => [-x, 0, x].map(b => cell(ll[0] + a, ll[1] + b))))];
  }
  function toPlace(r) {
    return Array.isArray(r) && r[1] && (r[5] === 1 || r[5] === 3) && /^https:\/\/[a-z0-9.-]+\.visitkorea\.or\.kr\/[^\s"'<>]+$/i.test(r[6] || '')
      ? { id: 't' + r[0], name: String(r[1]).replace(/\s*\(외국어\s*사이트용\)/, ''), lat: +r[2], lng: +r[3], kind: r[4], whole: r[5] === 3, pic: r[6] } : null;
  }

  const kept = new Map();
  function json(url) {
    if (!kept.has(url)) kept.set(url, root.fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { kept.delete(url); return null; }));
    return kept.get(url);
  }
  // 가까운 차례로 { food:[], cafe:[], date:[] }. 자료가 없으면 모두 빈 줄.
  async function places(ll) {
    const out = { food: [], cafe: [], date: [] };
    if (!Array.isArray(ll) || !ll.every(Number.isFinite)) return out;
    const index = await json(TOUR + 'index.json'), has = new Set(index?.cells || []);
    const all = await Promise.all(cellsNear(ll).filter(c => has.has(c)).map(c => json(TOUR + c + '.json')));
    for (const r of all.flat()) {
      const p = toPlace(r); if (!p || !out[p.kind]) continue;
      p.dist = Math.round(metres(ll, [p.lat, p.lng]));
      if (p.dist <= NEAR) out[p.kind].push(p);
    }
    for (const L of Object.values(out)) L.sort((a, b) => a.dist - b.dist);
    // 자료가 없는 것과 받지 못한 것을 나눈다. 줄 이름만 도는 곳이 많아 숨은 값으로 둔다.
    if (!index || all.includes(null)) Object.defineProperty(out, 'lost', { value: true });
    return out;
  }

  // 오늘의 한 곳 후보: 둘이 걷고 구경하기 좋은 곳, 자를 수 있는 1유형 사진만, 가까운 열둘. auto/media/tour.py의 first와 같은 기준이다.
  const GOOD = /숲|공원|미술관|갤러리|거리|골목|호수|박물관|뮤지엄|궁|한옥|시장|타워|전망|해변|해수욕장|식물원|수목원|가옥|마을|섬|폭포|계곡|정원|성곽|다리$|책|길$|산$|등대/, SKIP = /^\[|전적|기념|추모|전쟁|체육|고분|묘|교육|광고|회관|병원|성당|교회|사찰|순교|독립|형무소/;
  const dayList = L => (L || []).filter(p => p.kind === 'date' && !p.whole && GOOD.test(p.name) && !SKIP.test(p.name)).slice(0, 12);

  // 다른 곳에서 찾은 가게와 같은 가게일 때만 그 가게 사진으로 본다. 하나로 정해지지 않으면 없는 것으로 친다.
  // 먼저 이름이 똑같고 150m 안인 곳. 없으면 끝에 지점, 동네, 음식 이름만 더 붙었고 100m 안인 곳(얼스어스 = 얼스어스 연남).
  const plain = s => String(s || '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[^0-9a-z가-힣]/g, '');
  const ALIKE = 100, TYPE = /^(칼국수|커피|카페|케이크|베이커리|식당|갈비|국밥|냉면)$/, OTHER = /\d|호점|별관|신관|리저브|포장|협동조합/;
  // 이름을 [가게, 끝에 붙은 말]로 나눈 것들. 붙은 말이 없으면 ''. "본점", "직영점"은 "점"으로 본다.
  function split(name) {
    const w = String(name || '').trim().split(/\s+/), all = plain(name), out = [[all, '']];
    const last = plain(w[w.length - 1]), base = plain(w.slice(0, -1).join(' '));
    if (w.length > 1 && base.length > 1 && !OTHER.test(last) && (/점$/.test(last) || TYPE.test(last) || base.length > 3 && /^[가-힣]{2,4}$/.test(last))) out.push([base, last.replace(/(본|직영)?점$/, '점')]);
    if (w.length === 1 && all.endsWith('칼국수') && all.length > 5) out.push([all.slice(0, -3), '칼국수']);
    return out;
  }
  const alike = (a, b) => split(a).some(([n, t]) => split(b).some(([m, u]) => n === m && (!t || !u || t === u)));
  function match(x, list) {
    const n = plain(x?.name); if (!n) return null;
    const near = (list || []).map(p => [p, metres([+x.lat, +x.lng], [p.lat, p.lng])]).filter(r => r[1] <= SAME);
    let hit = near.filter(r => plain(r[0].name) === n);
    if (!hit.length) hit = near.filter(r => r[1] <= ALIKE && alike(x.name, r[0].name));
    return hit.length === 1 ? hit[0][0] : null;
  }
  // 맛집, 카페, 나들이를 번갈아 가까운 차례로. 한쪽만 몰리지 않는다.
  const mix = (T, n) => Array.from({ length: n }, (_, i) => ['food', 'cafe', 'date'].map(k => T?.[k]?.[i])).flat().filter(Boolean).slice(0, n);

  const mapUrl = p => 'https://map.kakao.com/link/map/' + encodeURIComponent(p.name.replace(/,/g, ' ')) + ',' + p.lat + ',' + p.lng;
  // 사진이 안 열리면 카드를 통째로 감춘다. 다른 사진으로 메우지 않는다.
  const photo = p => '<span class="dmPic' + (p.whole ? ' whole' : '') + '"><img src="' + esc(p.pic) + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="DateMedia.gone(this)"></span>';
  // 안 열린 사진은 모았다가 한 번에 감춘다. 하나씩 감추면 그때마다 화면 전체를 다시 셈한다.
  let lost = null;
  function gone(img) {
    const hide = () => { const L = lost; lost = null; L.forEach(i => { const c = i.closest('.dmCard') || i.parentNode; if (c) c.hidden = true; }); };
    if (lost) lost.push(img); else { lost = [img]; root.setTimeout(hide, 120); }
  }
  function placesHTML(title, list) {
    return list?.length ? '<section class="dmRow"><h2 class="dmH">' + esc(title) + '</h2><div class="dmRail">' + list.map(p =>
      '<a class="dmCard" href="' + esc(mapUrl(p)) + '" target="_blank" rel="noopener noreferrer">' + photo(p) + '<b>' + esc(p.name) + '</b></a>').join('') +
      '</div><p class="dmBy">사진 <a href="https://korean.visitkorea.or.kr" target="_blank" rel="noopener noreferrer">한국관광공사</a></p></section>' : '';
  }

  // key는 이름난 곳 이름이나 시군구 번호. 앞에 d:를 붙이면 데이트 코스 영상이다. 30일이 지난 결과는 보이지 않는다.
  function readClips(doc, key, now) {
    const v = doc && Object.prototype.hasOwnProperty.call(doc, key) ? doc[key] : null;
    if (!v || !(now / 1000 - v.at < KEEP)) return { name: '', list: [] };
    return { name: String(v.n || ''), list: (v.v || []).filter(x => /^[A-Za-z0-9_-]{11}$/.test(x?.[0] || '') && x[1]).map(([id, title, by]) => ({ id, title, by: by || '' })) };
  }
  const clips = async key => readClips(key ? await json(CLIPS) : null, String(key || ''), Date.now());
  const searchUrl = (name, word) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' ' + word);
  // 재생은 share-in.js가 맡는다(.siPlay). 받아 둔 영상이 없으면 유튜브로 가는 단추만 보인다.
  function clipsHTML(name, list, word) {
    word = word || '맛집';
    if (!name) return '';
    return '<section class="dmRow"><h2 class="dmH">' + esc(name) + ' ' + esc(word) + ' 영상</h2>' + (list?.length ? '<div class="dmRail">' + list.map(c =>
      '<div class="dmClip"><button type="button" class="siPlay" data-si="https://www.youtube.com/watch?v=' + esc(c.id) + '" aria-label="' + esc(c.title) + ' 재생"><img src="https://i.ytimg.com/vi/' + esc(c.id) + '/mqdefault.jpg" alt="" width="320" height="180" loading="lazy" decoding="async"></button><b>▶ ' + esc(c.title) + '</b><small>' + esc(c.by) + '</small></div>').join('') + '</div>' : '') +
      '<p class="dmBy"><a href="' + esc(searchUrl(name, word)) + '" target="_blank" rel="noopener noreferrer">유튜브에서 ' + (list?.length ? '더 ' : '') + '보기 ↗</a></p></section>';
  }

  const CSS = '.dmRow{margin:32px 0 0}.dmH{margin:0 20px 8px;font-size:20px;font-weight:700;color:#1D1B1A}' +
    '.dmRail{display:flex;gap:12px;overflow-x:auto;padding:0 20px;scroll-padding:0 20px;scrollbar-width:none}.dmRail::-webkit-scrollbar{display:none}' +
    '.dmCard{flex:none;width:240px;color:#1D1B1A;text-decoration:none}.dmCard[hidden]{display:none}.dmPic{display:block;height:180px;border-radius:14px;overflow:hidden;background:#EFEAE2}.dmPic img{display:block;width:100%;height:100%;object-fit:cover}.dmPic.whole{border-radius:0}.dmPic.whole img{object-fit:contain}' +
    '.dmCard b,.dmClip b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin-top:8px;font-size:16px;font-weight:700;line-height:1.4;color:#1D1B1A;overflow-wrap:anywhere}' +
    '.dmClip{flex:none;width:280px}.dmClip>.siPlay,.dmClip>.siFrame{display:block;width:280px;height:200px;margin:0;padding:0;border:0;background:#000}.dmClip>.siPlay img{display:block;width:100%;height:100%;object-fit:contain}.dmClip small{display:block;margin-top:4px;font-size:13px;color:#716B67}' +
    '.dmBy{margin:8px 20px 0;font-size:13px;color:#716B67}.dmBy a{display:inline-block;padding:12px 0;color:inherit}';

  return { places, match, mix, dayList, placesHTML, photo, gone, clips, readClips, clipsHTML, cellsNear, toPlace, mapUrl, CSS };
});
