// app/anniv-card.js: 기념일 카드. 100일이나 1년이 되면 둘이 다닌 곳을 하트 지도와 데이트 영수증으로 만든다.
// 인공지능을 부르지 않고 서버에도 저장하지 않는다. 볼 때마다 기록에서 다시 세어 이 기기에서 그린다. 밖으로 나가는 것은 본인이 저장이나 공유를 눌렀을 때의 그림뿐이다.
// 그림에는 가게 이름, 주소, 두 사람 이름, 집과 직장 둘레를 싣지 않는다. 카카오 지도 그림도 쓰지 않는다(data/card-ground.json의 점으로 그린다).
// 브라우저에서는 window.AnnivCard, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.AnnivCard = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const DAY = 864e5, num = s => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY, str = n => new Date(n * DAY).toISOString().slice(0, 10);
  // 해마다 오는 날. 그해에 없는 날(2월 29일)은 그달의 마지막 날로 본다. 우리 기념일(ourDates)과 같은 셈이다.
  const year = (s, n) => { const [y, m, d] = s.split('-').map(Number), last = new Date(Date.UTC(y + n, m, 0)).getUTCDate(); return str(Date.UTC(y + n, m - 1, Math.min(d, last)) / DAY); };
  const FEW = 3, TOWNS = 8, FAR = 45;

  // 오늘까지 지나온 기념일. 100일마다(1,000일까지), 그 뒤 1,000일마다, 해마다. 새로운 것이 앞에 온다.
  function past(start, kind, today) {
    if (!/^\d{4}-\d\d-\d\d$/.test(start || '') || start > today) return [];
    const who = kind === 'wed' ? '결혼 ' : '우리 ', all = num(today) - num(start) + 1, L = [];
    for (let n = 100; n <= all; n += n < 1000 ? 100 : 1000) L.push({ date: str(num(start) + n - 1), t: who + n.toLocaleString('ko-KR') + '일' });
    for (let y = 1; year(start, y) <= today; y++) L.push({ date: year(start, y), t: who + y + '년' });
    return L.map(x => ({ ...x, kind, from: start, id: kind + x.date + (/년$/.test(x.t) ? 'y' : 'd') })).sort((a, b) => b.date.localeCompare(a.date) || (/년$/.test(b.t) ? 1 : -1));
  }

  // rows: 다녀온 기록 한 줄씩 {k 같은 곳을 가리키는 열쇠(장소가 없으면 ''), day(모르면 ''), g 종류, pics:[사진 번호]}. from부터 to까지의 기록만. all이면 날짜를 모르는 것도 넣는다.
  const within = (rows, from, to, all) => rows.filter(r => r.day ? r.day >= from && r.day <= to : all);
  function tally(rows) {
    const P = new Map(), days = new Set(), pics = new Set();
    for (const r of rows) {
      if (r.day) days.add(r.day); for (const p of r.pics || []) pics.add(p);
      if (!r.k) continue; const o = P.get(r.k) || { k: r.k, g: '', days: new Set(), rows: [] };
      if (!o.g || o.g === 'etc') o.g = r.g || 'etc'; if (r.day) o.days.add(r.day); o.rows.push(r); P.set(r.k, o);
    }
    const n = {}; for (const o of P.values()) n[o.g] = (n[o.g] || 0) + 1;
    return { places: [...P.values()], all: P.size, n, again: [...P.values()].filter(o => o.days.size > 1).length, days: days.size, pics: pics.size };
  }
  const count = (rows, from, to) => new Set(within(rows, from, to).filter(r => r.k).map(r => r.k)).size;

  // 동네별로 모은다. L: [{k, town, gu, sd, ll}]. 이름이 같아도 시군구가 다르면 다른 동네다. 하트의 자리는 그 동네에서 다닌 곳들의 가운데를 1km쯤으로 뭉뚱그린 것이라 어느 가게인지 알 수 없다.
  const km = (a, b) => Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 111 * Math.cos(a[0] * Math.PI / 180));
  function towns(L) {
    const M = new Map();
    for (const x of L) { const id = [x.sd, x.gu || '', x.town].join('|'), o = M.get(id) || { id, town: x.town, sd: x.sd, n: 0, a: 0, b: 0, ks: [] }; o.n++; o.a += x.ll[0]; o.b += x.ll[1]; o.ks.push(x.k); M.set(id, o); }
    return [...M.values()].map(({ a, b, ...o }) => ({ ...o, ll: [Math.round(a / o.n * 100) / 100, Math.round(b / o.n * 100) / 100] })).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id, 'ko'));
  }
  // 하트가 가장 많이 모인 둘레만 지도에 담고, 먼 곳은 시도 이름과 수로만 적는다. 그래야 동네가 겹치지 않는다.
  function frame(T) {
    if (!T.length) return { on: [], far: [], rest: 0, all: 0 };
    const best = T.map(c => T.filter(t => km(c.ll, t.ll) <= FAR)).sort((a, b) => b.reduce((n, t) => n + t.n, 0) - a.reduce((n, t) => n + t.n, 0))[0], S = new Set(best), F = new Map();
    for (const t of T) if (!S.has(t)) F.set(t.sd, (F.get(t.sd) || 0) + t.n);
    return { on: best.slice(0, TOWNS), rest: best.slice(TOWNS).reduce((n, t) => n + t.n, 0), far: [...F].sort((a, b) => b[1] - a[1]), all: T.reduce((n, t) => n + t.n, 0) };
  }
  // 지도 자리와 배율. 한 동네뿐이어도 적어도 8km는 담는다. 하트끼리 겹치면 조금씩 밀어낸다.
  function place(on, box) {
    const la = on.map(t => t.ll[0]), ln = on.map(t => t.ll[1]), c = [(Math.min(...la) + Math.max(...la)) / 2, (Math.min(...ln) + Math.max(...ln)) / 2], cos = Math.cos(c[0] * Math.PI / 180);
    const mx = 130, top = 120, low = 150, h = Math.max((Math.max(...la) - Math.min(...la)) * 111, 8), w = Math.max((Math.max(...ln) - Math.min(...ln)) * 111 * cos, 8), px = Math.min((box.w - mx * 2) / w, (box.h - top - low) / h);
    const at = ([a, b]) => [box.x + box.w / 2 + (b - c[1]) * 111 * cos * px, box.y + top + (box.h - top - low) / 2 - (a - c[0]) * 111 * px], max = on[0].n;
    const P = on.map(t => { const [x, y] = at(t.ll); return { ...t, x, y, s: 96 + 84 * Math.sqrt(t.n / max) + (t.pic ? 44 : 0) }; });
    for (let i = 0; i < 160; i++) {
      for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
        const p = P[a], q = P[b], need = (p.s + q.s) / 2 + 46; let dx = q.x - p.x, dy = (q.y - p.y) * .86, d = Math.hypot(dx, dy); if (d >= need) continue;
        if (d < 1) { dx = Math.cos(a + b * 2); dy = Math.sin(a + b * 2); d = 1; } const m = (need - d) / 2 / d; p.x -= dx * m; q.x += dx * m; p.y -= dy * m; q.y += dy * m;
      }
      for (const p of P) { p.x = Math.min(box.x + box.w - p.s / 2 - 34, Math.max(box.x + p.s / 2 + 34, p.x)); p.y = Math.min(box.y + box.h - p.s / 2 - 74, Math.max(box.y + p.s / 2 + 34, p.y)); }
    }
    return { P, at, px };
  }
  const KIND = [['food', '밥집'], ['cafe', '카페'], ['date', '나들이'], ['show', '전시·공연'], ['etc', '그 밖']];

  // ── 그리기 ── 그림은 세로 1080x1920. 인스타 스토리의 위아래 단추에 가리지 않게 글은 가운데 1,500쯤에 둔다.
  const W = 1080, H = 1920, RED = '#FF4F38', SOFT = '#FF8A73', INK = '#1D1B1A', DIM = '#716B67', FONT = 'Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const HP = 'M12 20.8S2.8 15.3 2.8 8.9A5 5 0 0 1 12 6.1a5 5 0 0 1 9.2 2.8c0 6.4-9.2 11.9-9.2 11.9Z';
  const heartAt = (x, y, s) => { const p = new Path2D(), k = s / 18.4; p.addPath(new Path2D(HP), new DOMMatrix([k, 0, 0, k, x - 12 * k, y - 12.4 * k])); return p; };
  const say = (c, t, x, y, size, color, o = {}) => { c.font = (o.w || 700) + ' ' + size + 'px ' + FONT; c.fillStyle = color; c.textAlign = o.a || 'left'; c.textBaseline = 'alphabetic'; if ('letterSpacing' in c) c.letterSpacing = -Math.round(size * .03) + 'px'; if (o.max) { let s = size; while (s > 20 && c.measureText(t).width > o.max) c.font = (o.w || 700) + ' ' + (s -= 2) + 'px ' + FONT; } c.fillText(t, x, y); };
  const cover = (c, im, x, y, w, h, up = .5) => { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(w / iw, h / ih); c.drawImage(im, x + (w - iw * k) / 2, y + (h - ih * k) * up, iw * k, ih * k); };
  function ground(c, G, box, { at, px }) {
    c.save(); c.beginPath(); c.roundRect ? c.roundRect(box.x, box.y, box.w, box.h, 56) : c.rect(box.x, box.y, box.w, box.h); c.clip(); c.fillStyle = '#F8EBDD'; c.fillRect(box.x, box.y, box.w, box.h);
    if (G?.rows) {
      const cell = G.la * 111 * px, k = Math.max(1, Math.ceil(15 / cell)), seen = new Set(), r = Math.min(cell * k * .36, 15); c.fillStyle = '#EDD5BF';
      G.rows.forEach((s, i) => { if (!s) return; let x = 0; const y = Math.floor((G.y0 + i) / k); for (const v of s.split(' ')) { x += parseInt(v, 36); const xx = Math.floor(x / k), id = y + ',' + xx; if (seen.has(id)) continue; const p = at([(y + .5) * k * G.la, (xx + .5) * k * G.ln]); seen.add(id); if (p[0] < box.x - 20 || p[0] > box.x + box.w + 20 || p[1] < box.y - 20 || p[1] > box.y + box.h + 20) continue; c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.fill(); } });
      const Q = (G.han || []).map(at); c.beginPath(); Q.forEach((q, i) => { const z = Q[i + 1] || q; i ? c.quadraticCurveTo(q[0], q[1], (q[0] + z[0]) / 2, (q[1] + z[1]) / 2) : c.moveTo(q[0], q[1]); }); c.strokeStyle = '#CDE3EF'; c.lineWidth = Math.max(10, px * .95); c.lineJoin = c.lineCap = 'round'; c.stroke();
    }
    c.restore();
  }
  // 하트 지도. d: {t, all, on, far, rest, G, img:{동네 id: 그림}}
  function drawMap(c, d) {
    c.fillStyle = '#FFF6EC'; c.fillRect(0, 0, W, H);
    say(c, d.t, 80, 262, 54, RED); say(c, '하트 ' + d.all.toLocaleString('ko-KR') + '개가', 80, 380, 104, INK, { w: 800 }); say(c, '지도에 생겼어요', 80, 502, 104, INK, { w: 800 });
    const box = { x: 60, y: 566, w: 960, h: 964 }, S = place(d.on.map(t => ({ ...t, pic: !!d.img?.[t.id] })), box); ground(c, d.G, box, S);
    for (const p of S.P.slice().sort((a, b) => a.n - b.n)) {
      const im = d.img?.[p.id], h = heartAt(p.x, p.y, p.s);
      c.save(); c.shadowColor = 'rgba(120,60,30,.22)'; c.shadowBlur = 22; c.shadowOffsetY = 8; c.fillStyle = im ? '#fff' : p === S.P[0] ? RED : SOFT; c.fill(h); c.restore();
      if (im) {
        c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#fff'; c.stroke(h); c.save(); c.clip(h); cover(c, im, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s, .3); c.restore();
        const r = 30, x = p.x + p.s * .4, y = p.y - p.s * .36; c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = RED; c.fill(); c.lineWidth = 6; c.strokeStyle = '#fff'; c.stroke(); say(c, String(p.n), x, y + 12, 34, '#fff', { a: 'center', w: 800, max: 46 });
      } else say(c, String(p.n), p.x, p.y + p.s * .1, Math.round(p.s * .36), '#fff', { a: 'center', w: 800 });
      c.lineWidth = 10; c.lineJoin = 'round'; c.strokeStyle = '#FFF6EC'; c.font = '700 34px ' + FONT; c.textAlign = 'center'; if ('letterSpacing' in c) c.letterSpacing = '-1px'; c.strokeText(p.town, p.x, p.y + p.s / 2 + 42); say(c, p.town, p.x, p.y + p.s / 2 + 42, 34, INK, { a: 'center' });
    }
    const top = d.on[0]; say(c, top.n > 1 ? '제일 많이 간 동네는 ' + top.town : '동네마다 하나씩 남겼어요', 80, 1616, 48, INK, { max: 920 });
    const more = [...(d.rest ? ['그 밖의 동네 ' + d.rest + '곳'] : []), ...(d.far.length ? ['멀리 ' + d.far.slice(0, 3).map(([s, n]) => s + ' ' + n + '곳').join(', ') + (d.far.length > 3 ? ' 등' : '')] : [])].join(' · ');
    if (more) say(c, more, 80, 1674, 36, DIM, { w: 500, max: 920 }); say(c, '가보니', 80, 1756, 42, RED, { w: 800 });
  }
  // 영수증의 줄. 0인 줄은 싣지 않는다. 앱이 모르는 것(가장 늦게까지, 싸운 횟수)은 적지 않는다.
  function lines(T, top) {
    return { sum: KIND.filter(([k]) => T.n[k]).map(([k, t]) => [t, T.n[k] + '곳']), more: [...(top && top.n > 1 ? [['단골 동네', top.town + ' ' + top.n + '곳']] : []), ...(T.again ? [['또 간 곳', T.again + '곳']] : []), ...(T.days ? [['기록한 날', T.days + '일']] : []), ...(T.pics ? [['함께 남긴 사진', T.pics.toLocaleString('ko-KR') + '장']] : [])] };
  }
  function drawBill(c, d) {
    const L = lines(d.T, d.top), rows = L.sum.length * 92 + L.more.length * 80, h = 250 + rows + 60 + 190 + 60 + 190, y0 = Math.max(200, Math.round((1700 - h) / 2) + 90), x0 = 130, x1 = 950, z = 22;
    c.fillStyle = RED; c.fillRect(0, 0, W, H);
    c.save(); c.shadowColor = 'rgba(90,10,0,.28)'; c.shadowBlur = 40; c.shadowOffsetY = 16; c.fillStyle = '#FFFDFA'; c.beginPath(); const n = 20, s = (x1 - x0) / n; c.moveTo(x0, y0); for (let i = 0; i < n; i++) { c.lineTo(x0 + s * (i + .5), y0 + z); c.lineTo(x0 + s * (i + 1), y0); } c.lineTo(x1, y0 + h); for (let i = n; i > 0; i--) { c.lineTo(x0 + s * (i - .5), y0 + h - z); c.lineTo(x0 + s * (i - 1), y0 + h); } c.closePath(); c.fill(); c.restore();
    const cut = y => { c.save(); c.strokeStyle = '#B8B2AD'; c.lineWidth = 3; c.setLineDash([12, 12]); c.beginPath(); c.moveTo(x0 + 60, y); c.lineTo(x1 - 60, y); c.stroke(); c.restore(); }, row = (a, b, y, s, ca, w) => { say(c, a, x0 + 60, y, s, ca, { w: 500 }); say(c, b, x1 - 60, y, s, INK, { a: 'right', w, max: 480 }); };
    let y = y0 + 136; say(c, '데이트 영수증', W / 2, y, 72, INK, { a: 'center', w: 800 }); say(c, d.t + ' · ' + d.date.replace(/-/g, '.'), W / 2, y += 66, 38, DIM, { a: 'center', w: 500 }); cut(y += 54);
    y += 4; for (const [a, b] of L.sum) row(a, b, y += 92 - (a === L.sum[0][0] ? 8 : 0), 48, INK, 700); cut(y += 54);
    say(c, '모두', x0 + 60, y += 112, 56, INK, { w: 800 }); say(c, d.T.all.toLocaleString('ko-KR') + '곳', x1 - 60, y + 6, 88, RED, { a: 'right', w: 800 }); cut(y += 62);
    y += 4; for (const [a, b] of L.more) row(a, b, y += 80, 42, DIM, 700);
    c.fillStyle = RED; c.fill(heartAt(W / 2, y0 + h - 104, 78)); say(c, '가보니', W / 2, Math.min(y0 + h + 100, 1790), 44, '#fff', { a: 'center', w: 800 });
  }
  function drawPhoto(c, d) {
    c.fillStyle = '#12100F'; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.rect(0, 0, W, 1240); c.clip(); cover(c, d.img, 0, 0, W, 1240, .35); c.restore();
    const g = (y, h, a, b) => { const v = c.createLinearGradient(0, y, 0, y + h); v.addColorStop(0, 'rgba(18,16,15,' + a + ')'); v.addColorStop(1, 'rgba(18,16,15,' + b + ')'); c.fillStyle = v; c.fillRect(0, y, W, h); }; g(0, 420, .5, 0); g(900, 342, 0, 1);
    say(c, d.t, 80, 262, 60, '#fff'); const n = d.T.all.toLocaleString('ko-KR'); say(c, n, 80, 1496, 290, '#fff', { w: 800 }); const w = c.measureText(n).width; say(c, '곳을 함께', 80 + w + 24, 1496, 100, '#fff', { w: 800, max: W - 160 - w });
    if (d.top && d.top.n > 1) say(c, '제일 많이 간 동네는 ' + d.top.town + ', ' + d.top.n + '곳', 80, 1612, 48, '#fff', { w: 500, max: 920 }); say(c, '가보니', 80, 1756, 42, '#fff', { w: 800 });
  }
  const draw = { map: drawMap, bill: drawBill, photo: drawPhoto };
  // 화면을 못 보는 사람에게 읽어 줄 글. 그림에 적힌 것만 말한다.
  const alt = (k, d) => d.t + ' ' + (k === 'map' ? '하트 지도. 하트 ' + d.all + '개. ' + d.on.map(t => t.town + ' ' + t.n + '곳').join(', ') : k === 'bill' ? '데이트 영수증. ' + (L => [...L.sum, ['모두', d.T.all + '곳'], ...L.more])(lines(d.T, d.top)).map(x => x.join(' ')).join(', ') : '사진 한 장 카드. ' + d.T.all + '곳을 함께');

  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const CSS = `dialog.anD:not(#_):not(#__){border-radius:0;box-shadow:none}.anD{position:fixed;inset:0;width:100%;max-width:480px;height:100%;max-height:none;margin:0 auto;padding:0;border:0;background:#fff;color:#1D1B1A;overflow-y:auto;overscroll-behavior:contain;word-break:keep-all}.anD[open]{display:flex;flex-direction:column}.anD::backdrop{background:rgba(30,37,48,.4)}
html[data-design] body .anD button:not(#_):not(#__):not(#___){margin:0;border:0;box-shadow:none;letter-spacing:-.02em}
.anT{flex:none;display:flex;align-items:center;height:56px;padding:0 6px;background:#fff}.anT b{flex:1;padding-right:44px;text-align:center;font-size:17px;font-weight:700}html[data-design] body .anD .anT button:not(#_):not(#__):not(#___){width:44px;height:44px;min-height:44px;padding:10px;background:none;color:#1D1B1A}.anT svg{display:block;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
.anS{--w:min(74vw,calc((100dvh - 268px)*.5625),340px);flex:none;display:flex;gap:12px;margin:0;padding:4px calc((100% - var(--w))/2) 12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;list-style:none}.anS::-webkit-scrollbar{display:none}.anS li{flex:none;width:var(--w);aspect-ratio:9/16;scroll-snap-align:center;border-radius:18px;overflow:hidden;background:#F7F4F2;box-shadow:0 6px 20px rgba(60,30,20,.14)}.anS :is(canvas,img){display:block;width:100%;height:100%}
.anP{flex:none;display:flex;justify-content:center;gap:7px;height:7px}.anP i{width:7px;height:7px;border-radius:50%;background:#1D1B1A;opacity:.2}.anP i.on{opacity:1}
.anN{padding:12px 20px 0;text-align:center}html[data-design] body .anD :is(.anN p,.anW p,.anO small):not(#_):not(#__):not(#___){margin:0;font-size:14px!important;line-height:1.5;color:#716B67}html[data-design] body .anD .anLk:not(#_):not(#__):not(#___){display:inline-flex;align-items:center;justify-content:center;width:auto;min-height:44px;padding:0 12px;background:none;color:#1D1B1A;font-size:14px!important;font-weight:500;text-decoration:underline;text-underline-offset:3px}
.anF{flex:none;position:sticky;bottom:0;display:flex;gap:8px;margin-top:auto;padding:12px 20px calc(16px + env(safe-area-inset-bottom));background:#fff}html[data-design] body .anD .anF button:not(#_):not(#__):not(#___){flex:1;min-height:54px;border-radius:14px;background:#F7F4F2;color:#1D1B1A;font-size:16px!important;font-weight:700}html[data-design] body .anD .anF .on:not(#_):not(#__):not(#___){background:#CF3419;color:#fff}html[data-design] body .anD .anF button:disabled:not(#_):not(#__):not(#___){opacity:.45}
.anW{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:40px 28px;text-align:center}html[data-design] body .anD .anW h2:not(#_):not(#__):not(#___){margin:0;font-size:20px!important;font-weight:700;line-height:1.4}
.anO{padding:8px 20px 20px}html[data-design] body .anD .anO button:not(#_):not(#__):not(#___){display:flex;align-items:center;justify-content:space-between;width:100%;min-height:52px;padding:0;background:none;border-bottom:1px solid #EFEBE8;border-radius:0;color:#1D1B1A;font-size:16px!important;font-weight:500;text-align:left}.anO i{font-style:normal;color:#716B67}.anO [aria-checked=true] i{color:#CF3419;font-weight:700}
html[data-design] body .anL{margin:18px 0 0}html[data-design] body .anL h3:not(#_):not(#__):not(#___){margin:0 0 4px;font-size:18px!important;font-weight:700;color:#1D1B1A}html[data-design] body .anL button:not(#_):not(#__):not(#___){display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:0;padding:8px 0;border:0;border-bottom:1px solid #EFEBE8;border-radius:0;background:none;box-shadow:none;color:#1D1B1A;text-align:left}.anL button>svg{flex:none;width:30px;height:28px}.anL span{flex:1;min-width:0}html[data-design] body .anL :is(b,small):not(#_):not(#__):not(#___){display:block;font-size:16px!important;line-height:1.4;font-weight:700}html[data-design] body .anL :is(small,p):not(#_):not(#__):not(#___){font-size:14px!important;font-weight:400;color:#716B67}html[data-design] body .anL details:not(#_):not(#__):not(#___){margin:0;padding:0;border:0;background:none}html[data-design] body .anL summary:not(#_):not(#__):not(#___){display:flex;align-items:center;min-height:48px;font-size:14px!important;color:#716B67;cursor:pointer}`;
  const ICON = '<svg viewBox="2 3 20 19" aria-hidden="true"><path d="' + HP + '" fill="' + RED + '"/></svg>';
  // 기념일 화면의 카드 목록. 새것 셋만 펴고 나머지는 접는다. next는 아직 하나도 없을 때 처음 나올 날.
  function list(L, next) {
    const one = x => '<button type="button" data-ancard="' + x.id + '">' + ICON + '<span><b>' + x.t + '</b><small>' + x.date.replace(/-/g, '.') + ' · ' + x.n.toLocaleString('ko-KR') + '곳</small></span><i class="mGo" aria-hidden="true"></i></button>';
    if (!L.length && !next) return '';
    return '<section class="anL"><h3>기념일 카드</h3>' + (L.length ? L.slice(0, 3).map(one).join('') + (L.length > 3 ? '<details><summary>지난 카드 ' + (L.length - 3) + '개</summary>' + L.slice(3).map(one).join('') + '</details>' : '') : '<p>' + next + '</p>') + '</section>';
  }
  const shell = (t, b) => '<div class="anT"><button type="button" data-anx aria-label="닫기">' + X + '</button><b>' + t + '</b></div>' + b;
  const wait = (h, p, again) => '<div class="anW"><h2 tabindex="-1">' + h + '</h2>' + (p ? '<p>' + p + '</p>' : '') + (again ? '<button type="button" class="anLk" data-anagain>다시 만들기</button>' : '') + '</div>';
  return { FEW, W, H, CSS, past, within, tally, count, towns, frame, place, lines, draw, alt, list, shell, wait, KIND };
});
