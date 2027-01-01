// app/photo-sort.js — 여러 장 고른 사진을 찍은 때로 나누고, 이어 찍은 닮은 사진을 겹친다.
// 사진은 휴대전화 안에서만 읽는다. 머리말에서 읽는 것은 찍은 날짜와 시각뿐이고, 사진 속 위치는 읽지 않는다.
// 브라우저에서는 window.PhotoSort, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.PhotoSort = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const MIN = 6e4, DAY = 864e5, KST = 324e5, HEAD = 262144;

  // JPEG 머리말(Exif)의 찍은 때. 시간대가 안 적혀 있으면 한국 시각으로 본다. 없거나 깨졌으면 null.
  function taken(buf) {
    try {
      const v = new DataView(buf); if (v.byteLength < 4 || v.getUint16(0) !== 0xFFD8) return null;
      for (let p = 2; p + 10 < v.byteLength && v.getUint8(p) === 255;) {
        const m = v.getUint8(p + 1), n = v.getUint16(p + 2); if (m === 0xDA || n < 2) break;
        if (m === 0xE1 && v.getUint32(p + 4) === 0x45786966) return tiff(v, p + 10);
        p += 2 + n;
      }
    } catch { }
    return null;
  }
  function tiff(v, T) {
    const L = v.getUint16(T) === 0x4949, u2 = i => v.getUint16(i, L), u4 = i => v.getUint32(i, L);
    const tags = at => { const R = {}, n = Math.min(u2(T + at), 200); for (let i = 0; i < n; i++) { const e = T + at + 2 + i * 12; R[u2(e)] = e; } return R; };
    const str = e => { const n = Math.min(u4(e + 4), 40), s = n > 4 ? T + u4(e + 8) : e + 8; let r = ''; for (let i = 0; i < n; i++) { const c = v.getUint8(s + i); if (!c) break; r += String.fromCharCode(c); } return r; };
    const a = tags(u4(T + 4)); if (!a[0x8769]) return null;
    const x = tags(u4(a[0x8769] + 8)), d = x[0x9003] && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(str(x[0x9003])); if (!d || +d[1] < 1991) return null;
    let z = null; try { z = x[0x9011] && /^[+-]\d\d:\d\d$/.exec(str(x[0x9011])); } catch { }
    const t = Date.parse(`${d[1]}-${d[2]}-${d[3]}T${d[4]}:${d[5]}:${d[6]}${z ? z[0] : '+09:00'}`);
    return Number.isNaN(t) ? null : t;
  }
  const when = async f => taken(await f.slice(0, HEAD).arrayBuffer());

  // 128×128 그림 한 장의 생김새: 밝기 무늬 64칸(h), 색 16칸(C), 또렷함(sharp).
  function look(D) {
    const Y = new Float32Array(16384); for (let i = 0; i < 16384; i++) Y[i] = .299 * D[i * 4] + .587 * D[i * 4 + 1] + .114 * D[i * 4 + 2];
    const h = [], C = [];
    for (let y = 0; y < 8; y++) {
      const r = []; for (let x = 0; x < 9; x++) { let s = 0, n = 0; const l = Math.floor(x * 14.2); for (let j = y * 16; j < y * 16 + 16; j += 2) for (let i = l; i < l + 14; i += 2) { s += Y[j * 128 + i]; n++; } r.push(s / n); }
      for (let x = 0; x < 8; x++) h.push(r[x] < r[x + 1] ? 1 : 0);
    }
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { let R = 0, G = 0, B = 0; for (let j = 0; j < 32; j += 4) for (let i = 0; i < 32; i += 4) { const o = ((y * 32 + j) * 128 + x * 32 + i) * 4; R += D[o]; G += D[o + 1]; B += D[o + 2]; } C.push(R / 64, G / 64, B / 64); }
    let a = 0, b = 0, n = 0; for (let y = 1; y < 127; y++) for (let x = 1; x < 127; x++) { const i = y * 128 + x, k = 4 * Y[i] - Y[i - 1] - Y[i + 1] - Y[i - 128] - Y[i + 128]; a += k; b += k * k; n++; }
    return { h, C, sharp: b / n - (a / n) ** 2 };
  }
  const ham = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0), col = (a, b) => a.reduce((n, v, i) => n + Math.abs(v - b[i]), 0) / a.length;
  const alike = (a, b) => !!(a.h && b.h) && Math.abs(a.t - b.t) <= 2 * MIN && ham(a.h, b.h) <= 18 && col(a.C, b.C) <= 12;

  // 앞 사진과 45분 넘게 벌어지면 다른 곳으로 본다. 날짜를 모르는 사진은 따로 모은다.
  function group(L, gap = 45) {
    const G = []; for (const x of L.filter(x => x.t != null).sort((a, b) => a.t - b.t)) { const g = G[G.length - 1]; if (g && x.t - g[g.length - 1].t <= gap * MIN) g.push(x); else G.push([x]); }
    return { G, no: L.filter(x => x.t == null) };
  }
  // 이어 찍은 닮은 사진을 겹친다. 맨 앞이 가장 또렷한 한 장이고, 나머지는 지우지 않고 뒤에 둔다.
  function stacks(g) {
    const S = []; for (const x of g) { const s = S[S.length - 1]; if (s && x.t != null && alike(s[s.length - 1], x)) s.push(x); else S.push([x]); }
    return S.map(s => s.sort((a, b) => b.sharp - a.sharp));
  }
  // 들른 곳 한 줄: P는 겹친 사진 묶음의 목록. t는 그곳의 첫 사진 시각(모르면 null).
  const stop = P => ({ P, t: P.flat().reduce((m, x) => x.t == null ? m : m == null ? x.t : Math.min(m, x.t), null) });
  const stops = L => { const { G, no } = group(L); return [...G, ...(no.length ? [no] : [])].map(g => stop(stacks(g))); };
  const split = (s, i) => i > 0 && i < s.P.length ? [stop(s.P.slice(0, i)), stop(s.P.slice(i))] : [s];
  const join = (a, b) => ({ ...a, ...stop([...a.P, ...b.P]) });
  const order = S => S.sort((a, b) => (a.t ?? Infinity) - (b.t ?? Infinity));

  const day = t => new Date(t + KST).toISOString().slice(0, 10);
  // 날짜만 바꾸고 시각은 그대로 둔다. 시각을 모르던 사진은 그날 낮 12시로 둔다.
  function move(s, iso) {
    const to = Date.parse(iso + 'T00:00:00+09:00'); if (Number.isNaN(to)) return s;
    const by = s.t == null ? 0 : to - Date.parse(day(s.t) + 'T00:00:00+09:00');
    for (const x of s.P.flat()) x.t = x.t == null ? to + DAY / 2 : x.t + by;
    return { ...s, ...stop(s.P) };
  }
  const hour = t => { const d = new Date(t + KST), h = d.getUTCHours(); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const date = (t, now = Date.now()) => { const d = new Date(t + KST), y = d.getUTCFullYear(); return (y === new Date(now + KST).getUTCFullYear() ? '' : y + '년 ') + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + '일월화수목금토'[d.getUTCDay()] + '요일'; };
  const many = n => (['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'][n] || n) + ' 곳'.slice(n > 10 ? 1 : 0), days = n => ['', '', '이틀', '사흘', '나흘', '닷새'][n] || n + '일';
  const said = (d, n) => (d > 1 ? days(d) + ', ' : '') + many(n) + '을 남겼어요';
  return { taken, when, look, ham, col, group, stacks, stop, stops, split, join, order, move, day, hour, date, said };
});
