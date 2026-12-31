// app/date-ask.js — 하루 코스를 상대에게 물어보고, 상대가 한 번에 답하는 화면(근혁 님 2026-12-31 07:50 "A 한 번에 답하기").
// 둘만의 공간에 사람마다 한 칸씩만 둔다. ask/{보낸 사람}: 보낸 코스, askre/{답한 사람}: 그 코스에 한 답. 새로 보내면 덮어쓰고, 약속을 잡거나 날이 지나면 지운다.
// 카카오에서 찾은 가게는 번호와 찾는 말만 적는다. 주소와 자리, 사진은 적지 않고 받는 쪽에서 다시 찾는다.
// 브라우저에서는 window.DateAsk, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DateAsk = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const KIND = { food: '맛집', cafe: '카페', date: '나들이', stay: '숙소', etc: '장소', pin: '찍은 곳', own: '직접 쓴 곳' };
  const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', day = v => /^\d{4}-\d\d-\d\d$/.test(v || '') && !isNaN(Date.parse(v)), clock = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v || '');
  // 한 곳: {c, id, q?, u?} 또는 {c, w, ll?}. q는 공공 자료의 이름이나 본인이 친 말이고 u가 그 표시다. 카카오에서 찾은 이름은 적지 않는다. nm은 볼 때 다시 찾은 이름이라 저장하지 않는다. 상대가 적은 값이라 모양이 맞는 것만 받는다.
  function stop(s) {
    if (!s || !Object.hasOwn(KIND, s.c)) return null;
    const id = /^\d{3,15}$/.test(s.id || '') ? String(s.id) : '', q = str(s.q, 60), w = str(s.w, 60), L = Array.isArray(s.ll) ? s.ll.slice(0, 2).map(Number) : [], tm = clock(s.tm) ? { tm: s.tm } : {};
    if (id) return { c: s.c, id, ...(q ? { q } : {}), ...(s.u === 1 ? { u: 1 } : {}), ...tm };
    if (!w) return null;
    return { c: s.c, w, ...(L.length === 2 && L[0] > 32 && L[0] < 39.5 && L[1] > 124 && L[1] < 132 ? { ll: L } : {}), ...tm };
  }
  const nameOf = s => s.nm || s.w || s.q || KIND[s.c];
  function ask(v) {
    if (!v || !(+v.at > 0) || !day(v.iso) || !clock(v.t) || !Array.isArray(v.s)) return null;
    const s = v.s.slice(0, 12).map(stop).filter(Boolean); if (!s.length) return null;
    return { at: +v.at, iso: v.iso, t: v.t, s, sd: str(v.sd, 20), sg: str(v.sg, 20), n: str(v.n, 40), meet: str(v.meet, 40), cost: str(v.cost, 30) };
  }
  // 답은 셋 가운데 하나: ok 이대로, swap 한 곳만 바꾸기(to가 없으면 아무 데나), when 날짜나 시간 바꾸기.
  function reply(v, a) {
    if (!v || !a || +v.at !== a.at) return null; const o = { at: a.at, v: v.v, say: str(v.say, 100) };
    if (v.v === 'ok') return o;
    if (v.v === 'swap' && Number.isInteger(v.i) && a.s[v.i]) { const to = v.to ? stop(v.to) : null; return { ...o, i: v.i, ...(to ? { to } : {}) }; }
    if (v.v === 'when' && day(v.iso) && clock(v.t)) return { ...o, iso: v.iso, t: v.t };
    return null;
  }
  // 지금 보일 것. got 받은 코스, told 내가 답함, back 답이 옴, wait 기다림. 날이 지난 것은 없는 것으로 본다.
  function state(o) {
    const { me, p, asks = {}, res = {}, today } = o, out = []; if (!p) return out;
    const live = v => { const a = ask(v); return a && a.iso >= today ? a : null; }, A = live(asks[p]), B = live(asks[me]);
    if (A) { const r = reply(res[me], A); out.push({ k: r ? 'told' : 'got', a: A, r }); }
    if (B) { const r = reply(res[p], B); out.push({ k: r ? 'back' : 'wait', a: B, r }); }
    const rank = { got: 0, back: 1, wait: 2, told: 3 }; return out.sort((x, y) => rank[x.k] - rank[y.k]);
  }
  // 답을 넣은 마지막 코스. 바꾼 곳은 원래 시각을 그대로 잇고, 시간이 바뀌면 모두 같은 만큼 옮긴다.
  function settle(a, r) {
    const m = t => +t.slice(0, 2) * 60 + +t.slice(3), f = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'), out = { iso: a.iso, t: a.t, s: a.s.map(s => ({ ...s })) };
    if (r?.v === 'swap' && r.to) { const { tm, ...to } = r.to; out.s[r.i] = { ...to, ...(a.s[r.i].tm ? { tm: a.s[r.i].tm } : {}) }; }
    if (r?.v === 'when') { const by = m(r.t) - m(a.t); out.iso = r.iso; out.t = r.t; out.s = out.s.map(s => s.tm ? { ...s, tm: f((m(s.tm) + by + 1440) % 1440) } : s); }
    return out;
  }
  // 바꿀 곳을 부르는 말: 같은 갈래가 하나뿐이면 갈래로, 둘이면 이름으로.
  const call = (a, i) => a.s.filter(s => s.c === a.s[i].c).length > 1 || !/^(food|cafe)$/.test(a.s[i].c) ? nameOf(a.s[i]) : KIND[a.s[i].c];
  const josa = (w, a, b) => { const n = String(w).charCodeAt(String(w).length - 1) - 44032; return w + (n >= 0 && n < 11172 && n % 28 ? a : b); };
  const ro = w => { const n = String(w).charCodeAt(String(w).length - 1) - 44032, k = n >= 0 && n < 11172 ? n % 28 : 0; return w + (k && k !== 8 ? '으로' : '로'); };
  const line = (a, r, o) => r.v === 'ok' ? '이대로 좋대요' : r.v === 'swap' ? call(a, r.i) + '만 바꾸고 싶대요' + (r.to ? '' : ' · 어디든 좋대요') : o.when(r.iso, r.t) + '에 보고 싶대요';
  // o: {esc, when(iso,t), pic(s,i), sub(s,i), name}
  const row = (s, i, o, end = '') => '<li><span class="akT">' + o.pic(s, i) + '<i aria-hidden="true">' + (i + 1) + '</i></span><span class="akN"><b>' + o.esc(nameOf(s)) + '</b><small>' + o.esc(o.sub(s, i)) + '</small></span>' + end + '</li>';
  function card(x, o) {
    const { a, r } = x, e = o.esc, n = e(o.name);
    if (x.k === 'got') return '<section class="akC"><h2>' + n + ' 님이 데이트 코스를 보냈어요</h2><p>' + e(o.when(a.iso, a.t)) + ' · ' + e(nameOf(a.s[0]) + (a.s.length > 1 ? ' 외 ' + (a.s.length - 1) + '곳' : '')) + '</p><button type="button" class="dGo" data-akopen>코스 보고 답하기</button></section>';
    if (x.k === 'told') return '<section class="akC akS"><p><b>' + n + ' 님에게 답했어요</b>' + e(r.v === 'ok' ? '이대로 좋아요' : r.v === 'swap' ? call(a, r.i) + ' 바꾸기' : o.when(r.iso, r.t)) + '</p><button type="button" data-akopen>다시 답하기</button></section>';
    if (x.k === 'wait') return '<section class="akC akS"><p><b>' + n + ' 님의 답을 기다려요</b>' + e(o.when(a.iso, a.t)) + ' 코스</p><button type="button" data-aktell>알리기</button><button type="button" data-akdrop>취소</button></section>';
    const F = settle(a, r), i = r.v === 'swap' && r.to ? r.i : -1;
    return '<section class="akC"><h2>' + n + ' 님이 답했어요</h2><p>' + e(line(a, r, o)) + (r.say ? ' · “' + e(r.say) + '”' : '') + '</p>' + (i < 0 ? '' : '<ol class="akL">' + row(F.s[i], i, { ...o, sub: () => nameOf(a.s[i]) + ' 대신' }) + '</ol>') +
      (r.v === 'swap' && !r.to ? '<button type="button" class="dGo" data-akfix>' + e(josa(call(a, r.i), '을', '를')) + ' 바꾸기</button>' : '<button type="button" class="dGo" data-akyes>이대로 약속 잡기</button>') + '<button type="button" class="akNo" data-akdrop>그만두기</button></section>';
  }
  const top = '<header><button type="button" data-akx aria-label="뒤로"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button></header>';
  const first = (a, o, say = '') => top + '<div class="akB"><h2>' + o.esc(o.name) + ' 님이 데이트 코스를 보냈어요</h2><p>' + o.esc([o.when(a.iso, a.t), a.meet ? a.meet + '에서 만나요' : '', a.cost].filter(Boolean).join(' · ')) + '</p><ol class="akL">' + a.s.map((s, i) => row(s, i, o, /^(food|cafe|date)$/.test(s.c) ? '<button type="button" data-akswap="' + i + '" aria-label="' + o.esc(nameOf(s)) + ' 바꾸기">바꾸기</button>' : '')).join('') + '</ol><p class="akCr" hidden>사진 한국관광공사</p><input type="text" data-aksay maxlength="100" enterkeyhint="done" placeholder="한마디 남기기" aria-label="한마디 남기기" value="' + o.esc(say) + '"></div><footer><button type="button" class="dGo" data-akok>좋아요, 이대로 가요</button><button type="button" class="akNo" data-akwhen>날짜나 시간 바꾸기</button></footer>';
  // L: null 찾는 중, [] 없음, [{to, name, sub}]
  function swap(a, i, o, L, on) {
    const w = call(a, i), P = L && L[on];
    return top + '<div class="akB"><h2>' + o.esc(josa(w, '을', '를')) + ' 어디로 바꿀까요?</h2><p>' + (L && L.length ? o.esc(o.from) : '') + '</p>' + (!L ? '<p role="status">근처를 찾는 중</p>' : L.length ? '<ol class="akL" role="group" aria-label="바꿀 곳">' + L.map((x, k) => '<li><span class="akT">' + o.pic(x.to, i, x) + '</span><span class="akN"><b>' + o.esc(x.name) + '</b><small>' + o.esc(x.sub) + '</small></span><button type="button" data-akpick="' + k + '" aria-pressed="' + (k === on) + '" aria-label="' + o.esc(x.name) + '">' + (k === on ? '고름' : '고르기') + '</button></li>').join('') + '</ol>' : '<p role="status">근처에서 다른 곳을 찾지 못했어요</p>') + '<p class="akCr" hidden>사진 한국관광공사</p></div><footer>' + (P ? '<button type="button" class="dGo" data-akto>' + o.esc(P.name.length > 13 ? '이곳으로' : ro(P.name)) + ' 답하기</button>' : '') + '<button type="button" class="' + (P ? 'akNo' : 'dGo') + '" data-akany>아무 데나 좋아요</button></footer>';
  }
  const when = (a, o, today) => top + '<div class="akB"><h2>언제가 좋아요?</h2><p>지금은 ' + o.esc(o.when(a.iso, a.t)) + '</p><div class="akW"><label><small>날짜</small><input type="date" data-akday min="' + today + '" value="' + a.iso + '"></label><label><small>시간</small><input type="time" data-aktime value="' + a.t + '"></label></div></div><footer><button type="button" class="dGo" data-akat>이때로 답하기</button></footer>';
  return { stop, ask, reply, state, settle, call, josa, ro, line, card, first, swap, when, nameOf, KIND };
});
