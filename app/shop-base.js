// app/shop-base.js — 바탕에 까는 식당과 카페(행정안전부 인허가 자료, auto/media/eat.py가 만든다)
// 이름, 위치, 주소, 업종만 있다. 영업시간, 메뉴, 사진, 점수는 없으니 비워 둔다. 허가가 살아 있다는 뜻이지 지금 문을 열었다는 뜻이 아니다.
// 동네를 잘게 나눈 칸에서 보고 있는 자리 둘레만 읽는다. 카카오에서 찾은 가게와 같은 가게면 카카오 쪽만 남긴다.
// 브라우저에서는 window.ShopBase, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.ShopBase = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  const DIR = (root && root.location && /\/admin\//.test(root.location.pathname) ? '../' : '') + 'facts/eat/', STEP = 2000, MAX = 300, deg = Math.PI / 180;
  // 갈래 이름은 카카오의 음식 종류와 같은 말로 적어, 있던 '음식 종류로 거르기'에 그대로 걸린다. 업종이 '기타'면 종류를 적지 않는다.
  const KIND = { h: '한식', c: '중식', j: '일식', b: '분식', w: '양식', s: '술집', k: '치킨', f: '패스트푸드', n: '뷔페', g: '외국음식', d: '간식', e: '', a: '카페', t: '전통찻집' };
  const cafe = k => k === 'a' || k === 't';
  const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * Math.cos((a[0] + b[0]) / 2 * deg));

  const kept = new Map(); let lost = 0;
  function json(url) {
    if (!kept.has(url)) kept.set(url, root.fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { lost++; kept.delete(url); return null; }));
    return kept.get(url);
  }
  // 자리에서 r미터 안에 걸치는 칸을 가까운 차례로: [[칸 이름, 가장 가까운 거리]]
  function cells(ll, r) {
    const dy = r / 111195, dx = dy / Math.cos(ll[0] * deg), s = STEP / 1e5, out = [], f = v => Math.floor(v / s + 1e-9);
    for (let y = f(ll[0] - dy); y <= f(ll[0] + dy); y++) for (let x = f(ll[1] - dx); x <= f(ll[1] + dx); x++) {
      const near = [Math.min(Math.max(ll[0], y * s), (y + 1) * s), Math.min(Math.max(ll[1], x * s), (x + 1) * s)], d = metres(ll, near);
      if (d <= r) out.push([y + '_' + x, d]);
    }
    return out.sort((a, b) => a[1] - b[1]);
  }
  // 칸 하나를 화면에서 쓰는 모양으로. 번호는 이름과 자리로 만들어, 자료를 새로 받아도 같은 가게면 같다.
  const hash = t => { let x = 2166136261; for (const c of t) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619); } return (x >>> 0).toString(36); };
  function read(cell, doc) {
    const [y0, x0] = cell.split('_').map(v => v * STEP);
    const out = [];
    for (const [gu, S] of Object.entries(doc || {})) for (const [street, L] of Object.entries(S)) for (const [name, y, x, k, no] of L) {
      const lat = (y0 + y) / 1e5, lng = (x0 + x) / 1e5, kind = KIND[k] || '';
      out.push({ id: 'b' + hash(name + '|' + (y0 + y) + '|' + (x0 + x)), name, base: true, group: cafe(k) ? 'cafe' : 'food', cat: cafe(k) ? '음식점 > 카페' + (k === 't' ? ' > 전통찻집' : '') : kind ? '음식점 > ' + kind : '음식점', catShort: kind, addr: [gu, street, no].join(' '), jb: gu, phone: '', url: 'https://map.kakao.com/link/search/' + encodeURIComponent((gu.split(' ').slice(1).join(' ') + ' ' + name).trim().replace(/[,/]/g, ' ').slice(0, 60)), lat, lng });
    }
    return out;
  }
  let info = null;
  // 가까운 차례로 많아야 max곳. group은 'food', 'cafe' 또는 둘의 배열. 자료가 없거나 못 받으면 빈 줄.
  async function near(ll, radius, group, max) {
    max = max || MAX; const G = [].concat(group || ['food', 'cafe']);
    if (!Array.isArray(ll) || !ll.every(Number.isFinite)) return [];
    const index = await json(DIR + 'index.json'); if (!index) return [];
    info = index; const has = c => { const [y, x] = c.split('_'); return (index.cells[y] || []).includes(+x); }, C = cells(ll, radius).filter(c => has(c[0]));
    let out = [];
    // 가까운 칸부터 넉 장씩. 이미 모은 곳이 다음 칸보다 모두 가까우면 더 읽지 않는다.
    for (let i = 0; i < C.length; i += 4) {
      if (out.length >= max && out[max - 1].dist <= C[i][1]) break;
      const T = C.slice(i, i + 4), D = await Promise.all(T.map(c => json(DIR + c[0] + '.json')));
      D.forEach((d, k) => { for (const x of read(T[k][0], d)) { x.dist = Math.round(metres(ll, [x.lat, x.lng])); if (x.dist <= radius && G.includes(x.group)) out.push(x); } });
      out.sort((a, b) => a.dist - b.dist);
    }
    return out.slice(0, max);
  }

  // ── 같은 가게인지 ── 하나로 정해지지 않으면 합치지 않는다.
  const plain = s => String(s || '').toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]|㈜|주식회사/g, '').replace(/[^0-9a-z가-힣]/g, '');
  // 끝에 붙은 지점 이름. '성남시청점', '2호점', '본점'. 두 이름에 서로 다른 지점이 붙어 있으면 다른 가게다.
  const branch = s => { const w = String(s || '').replace(/\([^)]*\)/g, ' ').trim().split(/\s+/), l = plain(w[w.length - 1]); return w.length > 1 && /점$/.test(l) && !/(본|직영)점$/.test(l) ? l : ''; };
  const road = a => { const m = String(a || '').match(/([가-힣0-9.·]+(?:로|길))\s*(\d+(?:-\d+)?)/); return m ? m[1] + m[2] : ''; };
  const pairs = s => { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
  function like(a, b) { const A = pairs(a), B = pairs(b); if (!A.size || !B.size) return 0; let n = 0; for (const x of A) if (B.has(x)) n++; return 2 * n / (A.size + B.size); }
  function same(a, b) {
    const n = plain(a.name), m = plain(b.name), d = metres([+a.lat, +a.lng], [+b.lat, +b.lng]); if (!n || !m || !(d <= 150)) return false;
    if (n === m) return true;
    const p = branch(a.name), q = branch(b.name); if (p && q && p !== q) return false;
    // 지점 이름까지 같으면 상표를 조금 다르게 적은 것이다(스타벅스, 스타벅스커피).
    if (p && p === q) { const a1 = n.slice(0, -p.length), b1 = m.slice(0, -p.length); if (a1.length > 1 && b1.length > 1 && (a1.startsWith(b1) || b1.startsWith(a1))) return true; }
    // 이름 끝의 번호가 다르면(청계산장, 청계산장2) 다른 가게다.
    const no = x => (x.match(/[^\d](\d{1,2})$/) || [])[1] || ''; if (no(n) !== no(m)) return false;
    if (/\d호점|별관|신관/.test(n) !== /\d호점|별관|신관/.test(m)) return false;
    const [s, l] = n.length < m.length ? [n, m] : [m, n], at = road(a.addr) && road(a.addr) === road(b.addr);
    if (at && (s.length > 1 && l.includes(s) || like(n, m) >= 0.8)) return true;
    return d <= 60 && s.length > 2 && l.startsWith(s);
  }
  // 바탕 자료 L에서 이미 찾은 가게 known과 같은 곳을 뺀다. 칸으로 나눠 둘레만 견준다.
  function fresh(L, known) {
    const at = new Map(), key = (y, x) => y + '_' + x, cy = v => Math.floor(v / 0.002), K = (known || []).filter(k => k && Number.isFinite(+k.lat) && Number.isFinite(+k.lng));
    for (const k of K) { const c = key(cy(+k.lat), cy(+k.lng)); at.has(c) ? at.get(c).push(k) : at.set(c, [k]); }
    // 이름이나 주소까지 똑같은 곳이 있으면 그 곳만 뺀다. 그래야 옆의 비슷한 이름(청계산장, 청계산장식당)이 함께 사라지지 않는다.
    const hit = new Map(), out = new Set(), sure = (x, k) => plain(x.name) === plain(k.name) || !!road(x.addr) && road(x.addr) === road(k.addr);
    for (const x of L) { const y = cy(x.lat), z = cy(x.lng); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const k of at.get(key(y + i, z + j)) || []) if (same(x, k)) hit.has(k) ? hit.get(k).push(x) : hit.set(k, [x]); }
    for (const [k, xs] of hit) { const s = xs.filter(x => sure(x, k)); for (const x of s.length ? s : xs) out.add(x); }
    return L.filter(x => !out.has(x));
  }
  // 친 말로 보고 있는 자리 둘레의 가게를 찾는다. 낱말이 모두 이름이나 주소에 있고, 하나는 이름에 있어야 한다. 이름이 같은 곳, 그 말로 시작하는 곳, 가까운 곳 차례.
  async function find(q, ll, radius, max) {
    const W = String(q || '').split(/\s+/).map(plain).filter(Boolean), all = W.join(''); if (all.length < 2) return [];
    const rank = x => { const n = plain(x.name); return n === all ? 0 : n.startsWith(all) ? 1 : n.includes(all) ? 2 : 3; };
    return (await near(ll, radius || 3000, null, 1e5)).filter(x => { const n = plain(x.name), a = plain(x.addr); return n.includes(all) || W.some(w => w.length > 1 && n.includes(w)) && W.every(w => n.includes(w) || a.includes(w)); })
      .map(x => [rank(x), x]).sort((a, b) => a[0] - b[0] || a[1].dist - b[1].dist).slice(0, max || 8).map(r => r[1]);
  }
  const from = () => '행정안전부 인허가 자료' + (info && /^\d{4}-\d\d-\d\d$/.test(info.asOf) ? '(' + (+info.asOf.slice(5, 7)) + '월 ' + (+info.asOf.slice(8)) + '일)' : '');
  return { fails: () => lost, near, find, fresh, same, read, cells, from, KIND, MAX };
});
