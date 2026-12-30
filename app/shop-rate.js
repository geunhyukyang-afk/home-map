// app/shop-rate.js — 가게의 평점, 가격, 영업시간, 메뉴를 한자리에서 보여 준다.
// 점수는 하나다. 가보니 사람이 매긴 별점과 블로그 글의 반응을 모아 100점으로 셈한다. 글이 적고 별점도 없으면 점수를 내지 않는다.
// 블로그 반응은 볼 때마다 중계 서버(worker/photos/rate.js)가 새로 세고, 어디에도 저장하지 않는다.
// 가격은 착한가격업소(행정안전부), 영업시간과 메뉴는 한국관광공사 소개정보. 없는 값은 짐작하지 않고 비운다.
// 브라우저에서는 window.ShopRate, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.ShopRate = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const WEEK = '일월화수목금토';
  // 시도 이름을 자료의 이름으로. 자료는 '서울특별시 송파구', '경기도 수원시'처럼 적혀 있다.
  const SD = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '전남광주통합특별시', 전남: '전남광주통합특별시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };
  function area(addr) { const w = String(addr || '').trim().split(/\s+/), s = SD[(w[0] || '').slice(0, 2)]; return s && w[1] ? s + ' ' + (s === SD.세종 ? s : w[1]) : ''; }

  const won = n => n >= 10000 && n % 1000 === 0 ? (n / 10000) + '만원' : n.toLocaleString('ko-KR') + '원';
  // 목록에는 대표 하나만: 가장 싼 것의 값. 여러 개면 '부터'.
  const priceSay = M => { const L = (M || []).filter(m => m && m[1] > 0); return L.length ? won(Math.min(...L.map(m => m[1]))) + (L.length > 1 ? '부터' : '') : ''; };
  const hm = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  // 때가 하나로 정해진 가게만 지금 문을 열었는지 말한다. 명절처럼 다른 날은 알 수 없어 창에서 확인하게 한다.
  function openNow(o, at) {
    if (!Array.isArray(o) || !(o[1] > o[0])) return '';
    const d = new Date((at || Date.now()) + 9 * 36e5), m = d.getUTCHours() * 60 + d.getUTCMinutes();
    return (o[2] || []).includes(d.getUTCDay()) ? '오늘 휴무' : m < o[0] ? hm(o[0]) + ' 영업 시작' : m < o[1] ? '영업 중' : '영업 종료';
  }

  // 요일마다 다르거나 준비시간이 있는 가게는 적힌 글에서 오늘 것을 읽는다. 하나로 읽히지 않으면 짐작하지 않고 비운다.
  function openText(t, rest, at) {
    const s = String(t || '').replace(/익일|다음 ?날/g, ''), d = new Date((at || Date.now()) + 9 * 36e5), w0 = d.getUTCDay(), now0 = d.getUTCHours() * 60 + d.getUTCMinutes(), R = String(rest || '');
    if (!/\d{1,2}:\d\d\s*~\s*\d{1,2}:\d\d/.test(s) || /…|시즌|계절|동절기|하절기|여름|겨울|\d월|재료|격주|첫째|둘째|셋째|넷째|다섯째|마지막 주 |짝수|홀수/.test(s + R)) return '';
    const D = '[일월화수목금토]요일', days = k => { if (k === '매일') return [0, 1, 2, 3, 4, 5, 6]; if (k === '평일') return [1, 2, 3, 4, 5]; if (k === '주말') return [0, 6]; const L = []; for (const p of k.split(/[,·]/)) { const m = p.match(/[일월화수목금토](?=요일)/g); if (!m) return null; let i = WEEK.indexOf(m[0]); const e = WEEK.indexOf(m[m.length - 1]); L.push(i); while (i !== e) L.push(i = (i + 1) % 7); } return L; };
    if (/요일/.test(R) && !/^\s*(매주\s*)?[일월화수목금토]요일(\s*[,·~]\s*[일월화수목금토]요일)*\s*$/.test(R)) return '';
    // 자정을 넘겨 여는 가게는 새벽에 어제 시간으로도 본다.
    if (now0 < 360 && !(/요일/.test(R) && (days(R.replace(/매주|\s/g, '')) || []).includes((w0 + 6) % 7)) && one((w0 + 6) % 7, now0 + 1440) === '영업 중') return '영업 중';
    return one(w0, now0);
    function one(w, now) {
    if (/요일/.test(R) && (days(R.replace(/매주|\s/g, '')) || []).includes(w)) return '오늘 휴무';
    const parts = s.split(new RegExp('(?=\\[?(?:매일|평일|주말|' + D + ')(?:\\s*[~,·]\\s*' + D + ')*\\]?[\\s-]*\\d{1,2}:)')).reduce((L, p) => { if (L.length && /[~,·]\s*$/.test(L[L.length - 1])) L[L.length - 1] += p; else L.push(p); return L; }, []).filter(p => /\d:\d\d\s*~/.test(p)), head = new RegExp('^\\[?(매일|평일|주말|' + D + '(?:\\s*[~,·]\\s*' + D + ')*)');
    const L = parts.filter(p => { const m = p.match(head); return m ? (days(m[1].replace(/\s/g, '')) || []).includes(w) : parts.length === 1; });
    if (L.length !== 1) return '';
    const min = x => { const [h, m] = x.split(':').map(Number); return h * 60 + m; }, T = [...L[0].matchAll(/([가-힣()\s]*)(\d{1,2}:\d\d)\s*~\s*(\d{1,2}:\d\d)/g)].map(m => ({ rest: /준비|휴게|브레이크/.test(m[1]), a: min(m[2]), b: min(m[3]) }));
    const O = T.filter(x => !x.rest); if (O.length !== 1) return '';
    let { a, b } = O[0]; if (b <= a) b += 1440;
    if (now < a) return hm(a) + ' 영업 시작'; if (now >= b) return '영업 종료';
    const p = T.find(x => x.rest && now >= x.a && now < x.b); return p ? hm(p.b) + '까지 준비시간' : '영업 중';
    }
  }

  // 준비시간이 있거나 요일마다 다른 가게가 그 요일 그 시각부터 stay분 동안 여는지: true, false, null(모름). 2026년 1월 4일이 일요일이다.
  const openFor = (t, rest) => openText(t, rest, Date.UTC(2026, 0, 5) + 3 * 36e5) || openText(t, rest, Date.UTC(2026, 0, 10) + 3 * 36e5) ? (at, stay, day) => {
    const say = m => openText(t, rest, Date.UTC(2026, 0, 4 + day) - 9 * 36e5 + m * 6e4), a = say(at), z = say(at + Math.max(1, stay) - 1);
    return !a || !z ? null : a === '영업 중' && z === '영업 중';
  } : null;

  // 자료의 글을 읽기 좋게: 붙어 있는 '- 준비시간', '가능요금 (무료)'을 띄우고 줄표는 점으로.
  const neat = t => String(t || '').replace(/^\s*-\s*/, '').replace(/\s*\/?\s*-\s*(?=[가-힣\[])/g, ' · ').replace(/(가능|불가능|불가)(?=요금)/, '$1 · ').replace(/\](?=\S)/g, '] ').replace(/\]\s*-\s*/g, '] ').replace(/( · )+/g, ' · ').trim();

  const kept = new Map();
  function json(url) {
    if (!kept.has(url)) kept.set(url, root.fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { kept.delete(url); return null; }));
    return kept.get(url);
  }
  // 한 가게의 값과 시간. { menu:[[이름, 값]], menuAt, info:{t,r,f,m,p,c,o}, infoAt }
  // 나들이 곳(관광공사 장소, x.group==='date')은 운영 정보(play)를 같이 읽는다.
  async function facts(x) {
    const B = root.DateBudget, M = root.DateMedia, out = { menu: [], info: {} }, ll = [+x.lat, +x.lng], a = area(x.jb || x.addr);
    const [D, I] = await Promise.all([B && (a || x.group === 'date') ? B.load(a || '').catch(() => null) : null, M && ll.every(Number.isFinite) ? json('facts/shop/index.json') : null]);
    const g = D && B.good(x, D.shops); if (g) { out.menu = g[3]; out.menuAt = D.shopsAsOf; }
    if (x.group === 'date' && /^t\d+$/.test(x.id || '')) { const p = D && D.play && D.play[x.id.slice(1)]; if (p) { out.play = p[1] || {}; out.playAt = p[0] || null; } }
    const has = new Set(I && I.cells || []), C = has.size ? M.cellsNear(ll).filter(c => has.has(c)) : [];
    if (C.length) {
      let id = /^t\d+$/.test(x.id || '') ? x.id : '';
      if (!id) { const P = await M.places(ll), hit = M.match(x, [...P.food, ...P.cafe]); id = hit ? hit.id : ''; }
      if (id) for (const S of await Promise.all(C.map(c => json('facts/shop/' + c + '.json')))) { const v = S && S[id.slice(1)]; if (v) { out.info = v[1] || {}; out.infoAt = v[0]; break; } }
    }
    return out;
  }

  const day = () => { const d = new Date(Date.now() + 324e5); return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일'; };
  // ── 블로그 참고 점수 ── 한 번에 둘씩, 화면에 보이는 가게만 묻는다. 막히면 한동안 쉰다.
  let off = 0, busy = 0; const wait = [], seen = new Map();
  function next() { while (busy < 6 && wait.length) { const f = wait.shift(); busy++; f().finally(() => { busy--; next(); }); } }
  // 한 가게를 묻는 말: [찾을 말, 가게 이름, 동네들]. 물을 수 없으면 null.
  function asking(x) {
    const S = root.ShopPhotos, base = S && Date.now() < S.END ? String(S.RELAY || '').replace(/\/$/, '') : '', A = S && S.areas ? S.areas([x.jb, x.addr].filter(Boolean).join(' ')) : [], n = String(x.name || '').trim();
    if (!base || /\/exec$/.test(base) || n.length < 2 || !A.length || Date.now() < off) return null;
    return { base, q: 'q=' + encodeURIComponent((A[0] + ' ' + n).slice(0, 80)) + '&n=' + encodeURIComponent(n.slice(0, 40)) + '&a=' + encodeURIComponent(A.join(',').slice(0, 60)) };
  }
  function get(u) {
    return root.fetch(u, { cache: 'no-store', credentials: 'omit' }).then(r => {
      if (r.status === 429 || r.status === 503) off = Date.now() + (r.status === 503 ? 30 : 1) * 60000;
      if (!r.ok) throw Error(r.status); return r.json();
    });
  }
  const good = v => Number.isFinite(v && v.n) ? v : null;
  function rate(x) {
    const a = asking(x); if (!a) return Promise.resolve(null);
    if (!seen.has(a.q)) seen.set(a.q, new Promise(done => { wait.push(() => get(a.base + '/rate?' + a.q).then(v => done(good(v))).catch(() => { seen.delete(a.q); done(null); })); next(); }));
    return seen.get(a.q);
  }
  // 여러 가게는 다섯 곳씩 묶어 한 번에 묻는다. 답은 rate(x)가 그대로 이어 쓴다. 묶어 묻는 길이 안 되면 한 곳씩 묻는다.
  let many = true;
  function prime(L) {
    if (!many) return;
    const T = [], had = new Set(); for (const x of L || []) { const a = asking(x); if (a && !seen.has(a.q) && !had.has(a.q)) { had.add(a.q); T.push(a); } }
    while (T.length) {
      const G = T.splice(0, 5), done = []; if (G.length < 2) return;
      G.forEach((a, i) => seen.set(a.q, new Promise(ok => { done[i] = ok; })));
      const none = a => { seen.delete(a.q); return null; };
      wait.push(() => get(G[0].base + '/rates?' + G.map(a => a.q).join('&')).then(R => G.forEach((a, i) => done[i](good(R[i]) || none(a)))).catch(e => {
        // 옛 서버에는 이 길이 없다. 그때는 이번 것부터 한 곳씩 묻는다.
        if (/^(404|400)$/.test(e.message)) { many = false; G.forEach((a, i) => { wait.push(() => get(a.base + '/rate?' + a.q).then(v => done[i](good(v) || none(a))).catch(() => done[i](none(a)))); }); return; }
        G.forEach((a, i) => done[i](none(a)));
      }));
      next();
    }
  }
  const count = v => v.full && v.n >= 45 ? v.n + '개 이상' : v.n + '개';

  // 100점 점수: 이용자 별점 하나를 글 다섯 개만큼 치고, 모두 모은 뒤 72점짜리 열 개를 섞는다.
  // 그래서 한두 명이 5점을 준 가게가 많은 사람이 좋다고 한 가게를 앞지르지 않는다. 글이 적고 별점도 없으면 점수를 내지 않는다.
  const points = (us, v) => {
    const a = us && us.n ? us.n * 5 : 0, b = v && v.rate != null ? v.n : 0;
    return a + b ? Math.round((a * (us ? us.avg : 0) * 20 + b * (v ? v.rate : 0) * 20 + 720) / (a + b + 10)) : null;
  };
  // 한 줄 리뷰: 블로그 글에서 많이 나온 말 둘과, 있으면 아쉽다는 글까지. 좋은 말만 골라 적지 않는다. 수는 그 말이 나온 글의 수다. 글을 옮기지 않고 센 수만 적는다.
  const SAID = { taste: '맛있어요', much: '푸짐해요', kind: '친절해요', again: '또 갈래요', mood: '분위기 좋아요', fresh: '신선해요', clean: '깔끔해요' };
  function said(v) {
    const s = v && v.say || {}, L = Object.keys(SAID).filter(k => s[k] > 1).sort((a, b) => s[b] - s[a]).slice(0, 2).map(k => SAID[k] + ' <b>' + s[k] + '</b>');
    if (s.sorry > 0) L.push('아쉬워요 <b>' + s.sorry + '</b>'); return L.map(t => '<i>' + t + '</i>').join('');
  }
  // 가게의 특징 낱말: [말, 그 말이 나온 글의 수]. 많이 나온 셋과, 있으면 아쉽다는 글.
  function words(v) { const s = v && v.say || {}; return [...Object.keys(SAID).filter(k => s[k] > 1).sort((a, b) => s[b] - s[a]).slice(0, 3).map(k => [SAID[k], s[k]]), ...(s.sorry > 0 ? [['아쉬워요', s.sorry]] : [])]; }
  // 목록 한 줄: 가보니 평점이나 블로그 참고 점수, 그리고 가장 싼 값. 글을 늘어놓지 않는다.
  // 점수가 없을 때는 왜 없는지 정직하게 적는다. 글이 모자란 것과 반응(좋다·아쉽다)이 모자란 것을 나눠 적는다.
  function whyNoScore(v) {
    if (!v || !v.n) return '';
    const saidN = (v.good || 0) + (v.bad || 0);
    if (v.n < 10) return '점수 전 · 글 10개부터';
    if (saidN < 5) return '점수 전 · 좋다·아쉽다 담긴 글 ' + saidN + '/5';
    return '점수 전 · 자료 부족';
  }
  // ── 엄격 S~E 등급(가보니 채점 엔진 app/grade.js) ── 장소 화면에서는 이 점수·등급을 쓴다.
  // 대표값·문구가 없을 때(옛 시험 호출)는 예전 line/box 그대로 돌려준다.
  // 이용자 별점도 블로그 글도 없으면 점수와 등급을 내지 않는다. 기본 점수만 보이면 평가가 있는 가게보다 높아 보인다.
  const heard = (us, v) => !!(us && us.n || v && v.n);
  const todayStr = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);
  const GRADE_WORD = { S: '압도적 근거', A: '근거 충분', B: '무난', C: '보통', D: '감점 요인', E: '근거 매우 취약' };
  const gradeModule = () => root && root.GaboniGrade;
  function strictGrade(x, us, v, f) {
    const G = gradeModule(); if (!G || !x || !x.group) return null;
    const kind = x.group === 'date' ? 'date' : 'food', F = {}; let infoDate = null;
    if (kind === 'date') {
      const p = f && f.play; if (p) { F.open = !!p.open; F.fee = p.fee != null; F.show = p.show != null; F.spend = !!p.spend; }
      infoDate = f && f.playAt || null;
    } else {
      const I = (f && f.info) || {};
      F.hours = !!(I.t || I.o); F.menu = !!((f && f.menu && f.menu.length) || I.m || I.f); F.phone = !!I.c; F.rest = !!I.r; F.parking = !!I.p;
      infoDate = f && (f.infoAt || f.menuAt) || null;
    }
    let sample = null;
    if (v || us) sample = {
      posts: v && v.n ? Math.max(0, (+v.n || 0) - (+v.ad || 0)) : 0,
      rate: v && v.rate != null ? +v.rate : null,
      good: v && v.good != null ? +v.good : 0, bad: v && v.bad != null ? +v.bad : 0,
      sorry: v && v.say && v.say.sorry ? +v.say.sorry : 0,
      userN: us && us.n ? +us.n : 0, userAvg: us && us.avg != null ? +us.avg : null
    };
    return G.dateScore({ kind, facts: F, infoDate, today: todayStr(), sample, photo: !!(x.tour || x.pic || x.id) }, G.loadConfig());
  }
  function strictLine(us, v, f, q, x) {
    const g = heard(us, v) && strictGrade(x, us, v, f); if (!g) return lineOld(us, v, f, q);
    const L = [];
    L.push('<b class="srS b">' + g.score + '점</b><em class="gdB g' + g.grade + '" title="가보니 엄격 등급 · ' + esc(GRADE_WORD[g.grade] || '') + '">' + g.grade + '</em>');
    const p = priceSay(f && f.menu), o = openNow(f && f.info && f.info.o);
    if (o) L.push('<span' + (o === '영업 중' ? ' class="srO"' : ' class="srC"') + '>' + esc(o) + '</span>'); if (p) L.push('<span class="srP">' + esc(p) + '</span>');
    if (us && us.n) L.push('<span>이용자 ' + us.n + '명' + (us.good != null ? ' 가운데 호감 ' + us.good + '명' : '') + '</span>');
    if (v && v.n) L.push('<span>블로그 글 ' + count(v) + '</span>');
    if (us && us.n && us.say) L.push('<q class="srQ">' + esc(us.say) + '</q>');
    else if (f && said(v)) L.push('<span class="srY">' + said(v) + '</span>');
    L.push('<span class="gdOne' + (g.warn === '뚜렷한 결점 없음' || g.warn === '아쉽다는 글도 있어요' && f && /아쉬워요/.test(said(v)) ? ' fine' : '') + '"><b>' + esc(g.good) + '</b> ' + esc(g.warn) + '</span>');
    return L.join('');
  }
  function line(us, v, f, q, x) { if (x && x.group && gradeModule()) return strictLine(us, v, f, q, x); return lineOld(us, v, f, q); }
  function lineOld(us, v, f, q) {
    const L = [];
    const pt = points(us, v);
    if (pt != null) L.push('<b class="srS b">' + pt + '점</b>');
    // 지금 갈 수 있는지, 얼마인지가 먼저고, 점수가 어디서 왔는지는 뒤에 적는다.
    const p = priceSay(f && f.menu), o = openNow(f && f.info && f.info.o);
    if (o) L.push('<span' + (o === '영업 중' ? ' class="srO"' : ' class="srC"') + '>' + esc(o) + '</span>'); if (p) L.push('<span class="srP">' + esc(p) + '</span>');
    if (us && us.n) L.push('<span>이용자 ' + us.n + '명' + (us.good != null ? ' 가운데 호감 ' + us.good + '명' : '') + '</span>');
    if (v && v.n) L.push('<span>블로그 글 ' + count(v) + '</span>');
    if (v && v.n && pt == null) { const w = whyNoScore(v); if (w) L.push('<span class="srWhy">' + esc(w) + '</span>'); }
    // 이용자가 전체 공개한 한 줄 평이 있으면 목록에서 바로 읽는다.
    if (us && us.n && us.say) L.push('<q class="srQ">' + esc(us.say) + '</q>');
    else if (f && said(v)) L.push('<span class="srY">' + said(v) + '</span>');
    // 블로그 글에서 고치지 않고 그대로 가져온 실제 한 문장. 지어내지 않고 없으면 비운다.
    if (q && q.t) { const u = String(q.url || ''); L.push('<a class="srQt" href="' + esc(/^https?:\/\//i.test(u) ? u : '#') + '" target="_blank" rel="noopener noreferrer"><q>' + esc(String(q.t).slice(0, 90)) + '</q><small>' + esc(String(q.by || '블로그').slice(0, 24)) + ' ↗</small></a>'); }
    return L.join('');
  }
  // 사진 카드: 평점 한 줄, 그 아래 영업과 거리 한 줄.
  // 좁은 카드에는 점수, 등급, 근거 글 수만 둔다. 반응 수와 확인 항목은 목록과 가게 화면에 있다.
  const brief = (us, v, f, x) => {
    const g = x && x.group && gradeModule() && heard(us, v) ? strictGrade(x, us, v, f) : null, pt = g ? g.score : gradeModule() && x && x.group ? null : points(us, v);
    return (pt != null ? '<b class="srS b">' + pt + '점</b>' : '') + (g ? '<em class="gdB g' + g.grade + '">' + g.grade + '</em>' : '') + (us && us.n ? '<span>이용자 ' + us.n + '명</span>' : v && v.n ? '<span>블로그 글 ' + count(v) + '</span>' : '');
  };
  const card = (us, v, f, far, x) => '<span class="srL1">' + brief(us, v, f, x) + '</span><span class="srL2">' + esc([openNow(f && f.info && f.info.o), far].filter(Boolean).join(' · ')) + '</span>';
  // 가게 창: 평점 하나를 크게, 그 아래 메뉴와 시간. 셈한 법과 출처는 접어 둔다.
  function box(us, v, f, x, part) {
    if (x && x.group && heard(us, v) && gradeModule() && strictGrade(x, us, v, f)) {
      const g = strictGrade(x, us, v, f);
      const from = [us && us.n ? '이용자 ' + us.n + '명' : '', v && v.n ? '블로그 글 ' + count(v) : ''].filter(Boolean).join(' · ');
      const head = '<p class="srH"><b>' + g.score + '점</b><em class="gdB g' + g.grade + '">' + g.grade + '</em><span>' + esc(from || (GRADE_WORD[g.grade] || '')) + '</span></p>';
      if (part === 'head') return head;
      const good = g.good === '확인된 자료 있음' ? '' : '<p class="g"><b>강점</b> ' + esc(g.good) + '</p>', warn = g.warn === '뚜렷한 결점 없음' ? '' : '<p class="w"><b>주의</b> ' + esc(g.warn) + '</p>', rev = good || warn ? '<div class="gdBox">' + good + warn + '</div>' : '';
      // 셈하는 법은 접힌 점수 계산과 출처의 첫 줄에 둔다.
      const how = '<p>100점 만점 · 기본 60점대에서 실제 자료로만 감점·가점 · ' + esc(g.grade) + '등급(' + esc(GRADE_WORD[g.grade] || '') + ')</p>';
      const old = boxOld(us, v, f, x, part);
      const rest = old.replace(/^<p class="srH[^"]*">[\s\S]*?<\/p>/, '');
      // 점수를 이미 위에 보인 자리(info)에서는 되풀이하지 않는다.
      return (part ? '' : head) + rev + (rest.includes('<details class="srW">') ? rest.replace(/(<details class="srW"><summary>[^<]*<\/summary>)/, m => m + how) : rest + '<details class="srW"><summary>점수 계산</summary>' + how + '</details>');
    }
    return boxOld(us, v, f, x, part);
  }
  function boxOld(us, v, f, x, part) {
    const I = f && f.info || {}, M = f && f.menu || [], row = (k, t) => t ? '<div><dt>' + k + '</dt><dd>' + esc(t) + '</dd></div>' : '', o = openNow(I.o);
    const menu = M.length ? '<ul class="srM">' + M.map(m => '<li><span>' + esc(m[0]) + '</span><b>' + won(m[1]) + '</b></li>').join('') + '</ul>' : '';
    const list = menu ? '' : I.m && I.f && !I.m.includes(I.f) ? I.f + ', ' + I.m : I.m || I.f || '';
    const pt = points(us, v), from = [us && us.n ? '이용자 ' + us.n + '명이 준 점수 ' + Math.round(us.avg * 20) + '점' : '', v && v.n ? '블로그 글 ' + count(v) : ''].filter(Boolean).join(' · ');
    const head = pt != null ? '<p class="srH"><b>' + pt + '점</b><span>' + from + '</span></p>' : '', blog = pt == null && v ? '<p class="srH no"><span>블로그 글 ' + count(v) + ' · 점수를 내기엔 자료 부족' + (v.n < 10 ? ' · 글 10개부터' : (v.good || 0) + (v.bad || 0) < 5 ? ' · 좋다·아쉽다 담긴 글 ' + ((v.good || 0) + (v.bad || 0)) + '개(5개부터)' : '') + '</span></p>' : '';
    const why = [pt != null ? '점수는 100점 만점이에요. 이용자가 준 점수와 블로그 글 반응을 모아 셈하고, 사람과 글이 많을수록 더 크게 반영해요.' : '', v && v.rate != null ? '블로그 반응은 다음 블로그 글 가운데 가게 이름과 동네가 맞는 ' + count(v) + '를 앱이 셈한 값이에요. 좋다는 글 ' + Math.round(v.good) + ', 아쉽다는 글 ' + Math.round(v.bad) + (v.ad ? ', 협찬 글 ' + v.ad + '개는 뺐어요' : '') + '. ' + day() + '에 셌고, 볼 때마다 새로 세요.' : '', M.length ? '가격은 행정안전부 착한가격업소, ' + String(f.menuAt || '').replace(/-/g, '.') + ' 기준이에요.' : '', I.t || I.m || I.r || I.p ? '영업시간과 메뉴는 한국관광공사, ' + String(f.infoAt || '').replace(/-/g, '.') + ' 확인이에요. 가기 전에 전화로 확인하세요.' : ''].filter(Boolean);
    const ph = String(x && x.phone || I.c || '').trim(), tel = ph.replace(/[^0-9+]/g, ''), where = x && (x.addr || x.jb) || '';
    const dl = (where ? '<div class="srAd"><dt>주소</dt><dd>' + '<span>' + esc(where) + '</span><button type="button" class="srCp" data-rhcopy="' + esc(where) + '">복사</button></dd></div>' : '') + (tel.length > 6 ? '<div><dt>전화</dt><dd><a href="tel:' + esc(tel) + '">' + esc(ph) + '</a></dd></div>' : '') + row('영업', [o, neat(I.t)].filter(Boolean).join(' · ')) + row('쉬는 날', neat(I.r)) + row('메뉴', list.replace(/\s*\/\s*/g, ', ')) + row('주차', neat(I.p));
    const url = x && x.url, none = !M.length && !I.t && !I.m;
    if (part === 'head') return head + blog;
    return (part ? '' : head + blog) + (dl ? '<dl class="srD">' + dl + '</dl>' : '') + menu +
      (url ? '<a class="srK" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + (none ? '영업시간·메뉴·후기 보기' : '사진·후기 더 보기') + ' ↗</a>' : '') +
      (why.length ? '<details class="srW"><summary>' + (pt != null ? '점수 계산과 출처' : '출처') + '</summary>' + why.map(t => '<p>' + esc(t) + '</p>').join('') + '</details>' : '');
  }

  // 자리만 먼저 두고, 눈에 들어오면 채운다. couple(id)는 가보니 평점 { n, avg }를 주는 함수다.
  const slot = (x, big) => '<span class="' + (big === 'card' ? 'srCd' : big === 'mini' ? 'srL1' : big ? 'srBox' : 'srL') + '" data-sr="' + esc(JSON.stringify([x.id, x.name, x.addr || '', x.jb || '', x.lat, x.lng, big ? x.url || '' : '', x.group || '', big ? x.phone || '' : '', big === 'card' ? x.far || '' : ''])) + '"' + (big ? ' data-big="' + (big === 'info' || big === 'card' || big === 'mini' ? big : 'head') + '"' : '') + '>' + (big === 'card' ? card(null, null, null, x.far) : '') + '</span>';
  let eye = null, couple = null;
  // 줄마다 따로 쓰면 그때마다 화면을 다시 셈한다. 잠깐 모아 한 번에 쓴다.
  const puts = new Map(); let due = 0;
  const later = (el, f) => { puts.set(el, f); if (!due) due = setTimeout(() => { due = 0; const L = [...puts.values()]; puts.clear(); L.forEach(f => f()); }, 60); };
  async function load(el) {
    const [id, name, addr, jb, lat, lng, url, group, phone, far] = JSON.parse(el.dataset.sr), x = { id, name, addr, jb, lat, lng, url, phone, group }, big = 'big' in el.dataset, shop = !group || group === 'food' || group === 'cafe', fact = shop || group === 'date';
    const R = { us: null, v: null, f: null }, draw = () => { if (el.isConnected) { const h = el.dataset.big === 'mini' ? brief(R.us, R.v, R.f, x) : el.dataset.big === 'card' ? card(R.us, R.v, R.f, far, x) : big ? box(R.us, R.v, R.f, x, el.dataset.big) : line(R.us, R.v, R.f, null, x); if (el.srWas !== h) el.innerHTML = el.srWas = h; } }, put = () => later(el, draw);
    await Promise.all([couple ? couple(id).then(u => { R.us = u; put(); }).catch(() => {}) : 0, fact ? facts(x).then(f => { R.f = f; put(); }).catch(() => {}) : 0]);
    // 목록에서는 가게만 블로그 반응을 묻는다. 호수나 공원에 점수가 붙으면 무슨 뜻인지 알 수 없다.
    R.v = shop || (big && group !== 'date') ? await rate(x) : null;
    put();
  }
  function fill(boxEl, get) {
    if (get) couple = get;
    eye = eye || (root.IntersectionObserver ? new root.IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); load(e.target); } }), { rootMargin: '700px' }) : { observe: load, unobserve() {} });
    (boxEl || root.document).querySelectorAll('[data-sr]:not([data-on])').forEach(el => { el.dataset.on = ''; eye.observe(el); });
  }
  const CSS = '.srQ{flex:1 0 100%;margin:2px 0 0!important;color:#716B67;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.srL1 .srQ{display:none}.srL .srY{flex:1 0 100%;margin:2px 0 0!important;color:#716B67;display:flex;flex-wrap:wrap;gap:2px 10px}.srL .srY::before{content:none!important}.srY i{flex:none;font-style:normal;white-space:nowrap}.srY i{margin-right:0}.srY b{font-weight:700;color:#1D1B1A}.srWhy{color:#716B67;font-size:12.5px}.srQt{flex:1 0 100%;display:block;margin:4px 0 0!important;padding:7px 10px;border-radius:9px;background:#F7F4F2;color:#1D1B1A;text-decoration:none;font-size:13.5px;line-height:19px}.srQt::before{content:none!important}.srQt q{font-style:normal;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.srQt small{display:block;margin-top:2px;color:#716B67;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rkI .srQt,.rhNItem .srQt{margin-top:8px!important}.srL{display:flex;flex-wrap:wrap;align-items:baseline;gap:0;margin-top:3px;font-size:14px;line-height:20px;color:#716B67}.srCd,.srL1,.srL2{display:block;font-size:14px;line-height:20px;color:#716B67}.srL1{min-height:20px;white-space:nowrap;overflow:hidden}.srL2{color:#716B67}:is(.srL,.srL1)>*+*{margin-left:5px}:is(.srL,.srL1)>span+span::before{content:"·";margin-right:5px;color:#716B67}.srS{font-weight:700;color:#1D1B1A}.srS.b{color:#CF3419}.srS i,.srH i{font-style:normal;color:#CF3419;margin-right:1px}.srO{color:#1A6249;font-weight:700}.srBox{display:block;margin:12px 0 4px}.srH{display:flex;align-items:baseline;gap:8px;margin:0 0 8px;color:#716B67;font-size:14px}.srH b{font-size:28px;line-height:34px;font-weight:700;letter-spacing:-.5px;color:#1D1B1A}.srH.sub b{font-size:18px;line-height:24px}.srM{list-style:none;margin:8px 0;padding:0}.srM li{display:flex;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid #F7F4F2;font-size:15px}.srM b{flex:none;font-weight:700}.srD{margin:8px 0}.srD div{display:flex;gap:12px;padding:5px 0;font-size:15px;line-height:1.5}.srD dt{flex:none;width:52px;color:#716B67}.srD a{color:#1D1B1A;font-weight:700;text-underline-offset:3px}.srD .srCp:not(#_):not(#__):not(#___){display:inline!important;width:auto!important;min-height:0!important;margin:0!important;padding:1px 0 6px 12px!important;flex:none;line-height:1.5!important;border:0!important;background:none!important;color:#716B67!important;font-size:14px!important;font-weight:500!important;text-decoration:underline;text-underline-offset:3px}.srD .srAd dd{flex:1;display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.srD dd{margin:0;min-width:0;word-break:keep-all;overflow-wrap:anywhere}.srK{display:flex;align-items:center;justify-content:center;min-height:48px;margin:10px 0 0;border-radius:12px;background:#F7F4F2;color:#1D1B1A;font-weight:700;text-decoration:none}.srW{margin:4px 0 0;color:#716B67;font-size:13px}.srW summary{display:inline-flex;align-items:center;min-height:36px;cursor:pointer}.srW p{margin:0 0 6px;line-height:1.5}';
  // 점수순: 점수가 높은 곳부터. 점수가 없는 곳은 뒤로 간다. 가까운 열 곳만 묻고, 순서는 저장하지 않는다.
  const score = (us, v, x, f) => {
    if (x && x.group && gradeModule()) { const g = heard(us, v) && strictGrade(x, us, v, f || null); return [g ? 1 : 0, g ? g.score : 0, v ? v.n : 0]; }
    const p = points(us, v); return [p != null ? 1 : 0, p || 0, v ? v.n : 0];
  };
  async function rank(list, get, max) {
    const L = (list || []).slice(0, max || 10); prime(L); const P = await Promise.all(L.map(async x => { const us = get ? await Promise.resolve(get(x.id)).catch(() => null) : null; const [v, f] = await Promise.all([rate(x), x.group ? facts(x).catch(() => null) : null]); return { x, s: score(us, v, x, f) }; }));
    if (!P.some(p => p.s[0])) return null;
    const R = P.sort((a, b) => b.s[0] - a.s[0] || b.s[1] - a.s[1] || b.s[2] - a.s[2]).map(p => p.x.id);
    R.known = P.filter(p => p.s[0]).length; R.of = L.length; R.pt = Object.fromEntries(P.filter(p => p.s[0]).map(p => [p.x.id, Math.round(p.s[1])])); return R;
  }
  // 어디쯤인지 짧게: 길 이름과 번호만.
  const spot = addr => String(addr || '').trim().split(/\s+/).slice(2).filter(w => !/^\(/.test(w)).slice(0, 2).join(' ');
  return { said, words, openText, openFor, rest: () => Math.max(0, off - Date.now()), rank, score, points, neat, spot, slot, fill, facts, rate, prime, line, card, box, strictGrade, area, priceSay, openNow, CSS };
});
