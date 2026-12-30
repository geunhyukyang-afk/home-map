// app/perks.js — 정부와 우리 동네 혜택 찾기.
// 자료: 행정안전부 대한민국 공공서비스(혜택) 정보(data.go.kr 15113968). 모으는 곳은 auto/perks/perks.py.
// 정부 전체와 고른 시도의 파일을 통째로 받아 기기 안에서 고른다. 나이, 사는 곳, 상황은 저장하거나 보내지 않는다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.Perks = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  const AT = 'facts/perks/', PAGE = 'https://www.gov.kr/portal/rcvfvrSvc/dtlEx/';
  const SIDO = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
  const AGES = [[13, 18, '10대'], [19, 29, '19~29세'], [30, 34, '30~34세'], [35, 39, '35~39세'], [40, 49, '40대'], [50, 64, '50~64세'], [65, 99, '65세부터']];
  // 이름의 낱말로 먼저 나누고, 없으면 자료의 분야로 나눈다. 설명 글로 나누면 엉뚱한 것이 섞인다.
  const TOPICS = [
    ['집', /주거|주택|전세|월세|임대|임차|보증금|보증료|이사|집수리|중개보수|입주|내 ?집|디딤돌|버팀목|모기지|공공분양|주택 ?분양|아파트|보금자리|전입/],
    ['결혼·출산', /결혼|혼인|신혼|예식|임신|임산|난임|출산|출생|신생아|산후|산모|가임|부부|육아|첫만남/],
    ['문화·여행', /문화|예술|공연|관광|여행|체육|스포츠|도서|박물관|미술관|휴양|숙박/],
    ['일·저축', /취업|구직|일자리|면접|자격증|적금|저축|통장|자산|근로|채용|창업|훈련/],
    ['교통', /교통|버스|지하철|택시|운전면허|자동차|주차/]
  ];
  const FIELD = { '주거·자립': '집', '임신·출산': '결혼·출산', '문화·환경': '문화·여행', '고용·창업': '일·저축' };
  // 조건 칸이 빈 자료가 많아, 이름에 누구 것인지 적혀 있으면 그것을 조건으로 본다.
  const SAID = [[/장애/, 'd'], [/한부모|미혼모/, 'o'], [/다문화|결혼이민|이주여성/, 'm'], [/유공|보훈|참전|제대군인/, 'v'], [/북한이탈/, 'n'], [/환자|치매|투석|암 ?치료|의료비/, 's'], [/농업|농촌|임업|어업|축산|귀농|귀어|농어/, 'f'], [/다자녀|셋째/, '3'], [/임산부|임신|난임|산모|산후/, 'p'], [/노인|어르신|경로|독거|기초연금|노후/, 'E']];
  const LOW = /저소득|수급|차상위|생계|긴급복지|명절위문|취약/;
  // 본인이 고를 때만 보이는 상황. 민감할 수 있어 저장하지 않는다.
  const LIVES = [['p', '임신·출산'], ['3', '다자녀'], ['u', '대학생'], ['j', '구직 중'], ['o', '한부모'], ['m', '다문화'], ['d', '장애'], ['v', '보훈'], ['s', '질환']];
  const NAMED = Object.fromEntries([...LIVES, ['j', '일자리를 찾을 때'], ['w', '직장인만'], ['h', '집이 없을 때'], ['1', '혼자 살 때'], ['r', '이사 왔을 때']]);
  // 흔한 조건은 숨기지 않고 "확인할 것"으로 적는다. 나머지는 그 상황을 고른 사람에게만 보인다.
  const COMMON = 'wh1rj';

  const topic = r => (TOPICS.find(t => t[1].test(r[1])) || [FIELD[r[7]] || '그 밖'])[0];
  const link = r => PAGE + encodeURIComponent(r[0]);
  const pad = n => String(n).padStart(2, '0');
  // 기한 글의 마지막 날짜. 연도가 없거나 날짜가 아니면 null(모름).
  function until(text) {
    const L = [...String(text || '').replace(/(^|\D)(20\d\d)(\d\d)(\d\d)(?!\d)/g, '$1$2.$3.$4').matchAll(/(20\d\d)\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/g)].filter(m => +m[2] >= 1 && +m[2] <= 12 && +m[3] >= 1 && +m[3] <= 31);
    if (!L.length) return null;
    const m = L[L.length - 1];
    return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  }
  // 상황 묶음: 아무 조건이 없거나 하나라도 맞으면 통과. 흔한 조건만 남으면 "확인".
  function group(need, have) {
    if (!need) return { ok: true, ask: [] };
    const N = [...need];
    if (N.some(k => have.includes(k) || k === 'b' && have.includes('p'))) return { ok: true, ask: [] };
    const C = N.filter(k => COMMON.includes(k));
    return C.length ? { ok: true, ask: C } : { ok: false, ask: [] };
  }
  // me: { sido, sgg, lo, hi(나이 범위, 모르면 null), lives:['p',…] }
  function judge(r, me, today) {
    if (r[6] && !(me.sgg && (r[6] === me.sgg || me.sgg.startsWith(r[6] + ' ')))) return null;
    const ask = [];
    if (r[8] || r[9]) {
      if (me.lo == null) ask.push('나이 확인');
      else if (me.hi < (r[8] || 0) || r[9] && me.lo > r[9]) return null;
      else if (me.lo < (r[8] || 0) || r[9] && me.hi > r[9]) ask.push('나이 확인');
    }
    const old = /(20\d\d)년/.exec(r[1]); if (old && old[1] < today.slice(0, 4)) return null;   // 지난해 공고
    if (!r[10] && !r[11]) { const said = SAID.filter(s => s[0].test(r[1])).map(s => s[1]); if (said.length && !said.some(k => k === 'E' ? me.lo == null || me.hi >= 60 : (me.lives || []).includes(k))) return null; }
    for (const need of [r[10], r[11]]) { const g = group(need, me.lives || []); if (!g.ok) return null; ask.push(...g.ask.map(k => NAMED[k])); }
    const low = LOW.test(r[1]) || r[12] === '1'; if (r[12] || low) ask.push('소득 기준 있음');
    const end = until(r[5]);
    return { r, ask, end, over: !!end && end < today, topic: topic(r), near: !!r[6], low };
  }
  // 먼저 보일 순서: 많이 본 것을 바탕으로 우리 지역 것과 집·결혼·문화를 올리고, 형편이 어려운 집만 받는 것과 확인할 것이 많은 것을 내린다.
  const UP = { '집': 1.2, '결혼·출산': 1.2, '문화·여행': .8, '일·저축': .2, '교통': .2 };
  const rank = x => Math.log10(10 + x.r[13]) + (x.near ? 2.2 : x.local ? 1.4 : 0) + (UP[x.topic] || 0) - (x.low ? 2 : 0) - x.ask.length * .15;
  function find(rows, me, today) {
    const seen = new Set(), L = [];
    for (const r of rows) { if (seen.has(r[0])) continue; const j = judge(r, me, today); if (j) { j.local = rows.near ? rows.near.has(r[0]) : false; seen.add(r[0]); L.push(j); } }
    return L.sort((a, b) => a.over - b.over || rank(b) - rank(a));
  }
  const search = (L, q) => { const W = String(q || '').trim().split(/\s+/).filter(Boolean); return W.length ? L.filter(x => W.every(w => (x.r[1] + ' ' + x.r[2] + ' ' + x.r[3]).includes(w))) : L; };
  const ageBand = n => AGES.find(a => n >= a[0] && n <= a[1]) || null;

  // ── 자료 받기: 없거나 끊기면 null ──
  const got = {};
  const load = name => got[name] ??= fetch(AT + name.split('/').map(encodeURIComponent).join('/') + '.json').then(r => r.ok ? r.json() : null).then(d => d || (delete got[name], null)).catch(() => (delete got[name], null));

  // ── 화면 ──
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  // 기관이 한 줄로 이어 쓴 글을 동그라미 자리에서 끊는다.
  const lines = s => esc(String(s || '').replace(/^["“\s○❍]+/, '')).replace(/\s*[○❍]\s*/g, '<br>');
  const FIRST = 5, STEP = 10;
  const S = { sido: '', sgg: '', age: '', lives: [], topic: '', q: '', n: FIRST, more: false, touched: false };
  const day = s => s.slice(5).replace('-', '.');
  function cardHTML(x) {
    const r = x.r, lend = /대출|융자|모기지/.test(r[1]) && !/이자|보증료/.test(r[1]), when = x.over ? '접수 끝 · ' + x.end.slice(0, 4) + '.' + day(x.end) : x.end ? day(x.end) + '까지' : /상시|연중|수시/.test(r[5]) ? '상시' : '';
    return `<details class="pkIt"><summary><span><b>${esc(r[1])}</b>${r[2] && r[2] !== r[1] ? `<i>${esc(r[2])}</i>` : ''}<small>${esc([lend ? '빌리는 돈' : '', x.near ? r[6] : x.local ? S.sido : '', when, x.ask.length ? [...new Set(x.ask)].join(' · ') : ''].filter(Boolean).join(' · '))}</small></span></summary><div>
    ${r[4] ? `<p><b>${lend ? '빌리는 조건' : '받는 것'}</b>${lines(r[4])}</p>` : r[2] ? `<p>${esc(r[2])}</p>` : ''}${r[3] ? `<p><b>대상</b>${lines(r[3])}</p>` : ''}${r[5] ? `<p><b>기한</b>${lines(r[5])}</p>` : ''}
    <a href="${link(r)}" target="_blank" rel="noopener">정부24에서 신청 방법 보기</a>${root && root.X_keepPerk && !x.over ? `<button type="button" class="pkM" data-pk-keep="${esc(r[0])}">챙기기</button>` : ''}</div></details>`;
  }
  function listHTML(L, asOf) {
    const T = [...TOPICS.map(t => t[0]), '그 밖'].filter(t => L.some(x => x.topic === t));
    const V = search(S.topic ? L.filter(x => x.topic === S.topic) : L, S.q);
    return `<p class="pkN"><b>먼저 볼 혜택</b><small>행정안전부 ${esc(String(asOf || '').replace(/-/g, '.'))} 기준 · 모두 ${L.filter(x => !x.over).length.toLocaleString('ko-KR')}개</small></p>
    <div class="pkCh" role="group" aria-label="주제">${['', ...T].map(t => `<button type="button" data-pk-t="${esc(t)}" aria-pressed="${t === S.topic}">${esc(t || '전체')}</button>`).join('')}</div>
    ${V.slice(0, S.n).map(cardHTML).join('') || '<p class="pkE">맞는 혜택이 없어요.</p>'}
    ${V.length > S.n ? `<button type="button" class="pkM" data-pk-more>더 보기</button>` : ''}
    <p class="pkS">예상이에요. 실제 대상과 금액은 정부24에서 확인해 주세요.</p>`;
  }
  const CSS = `.gvB{margin:20px 0 28px;white-space:normal;font-weight:400;color:#1D1B1A}.gvB h3{font-size:18px;font-weight:700;color:#1D1B1A;margin:0 0 12px}.gvB select,.gvB input{font:inherit;font-size:16px;height:46px;border:1px solid #dfe3e8;border-radius:12px;background:#fff;color:inherit;padding:0 12px;width:100%;box-sizing:border-box;min-width:0}
.pkF{display:grid;grid-template-columns:1fr 1fr;gap:8px}.pkF .w{grid-column:1/-1}.pkCh{display:flex;gap:4px 16px;flex-wrap:wrap;margin:6px 0 4px}.pkCh button{font:inherit;font-size:15px;min-height:44px;border:0;background:none;padding:0;color:#716B67}.pkCh button[aria-pressed=true]{color:#1D1B1A;font-weight:700;box-shadow:inset 0 -2px #1D1B1A}
.pkL summary{min-height:44px;display:flex;align-items:center;font-size:15px;color:#716B67;cursor:pointer}.pkL .pkCh button[aria-pressed=true]{box-shadow:inset 0 -2px #1D1B1A}.pkN{font-size:15px;margin:14px 0 0}.pkN b{display:block;font-size:17px;font-weight:700}.pkN small{display:block;font-size:13px;color:#716B67;margin-top:2px}
.gvB details{margin:0;padding:0;border:0}.pkIt{border-bottom:1px solid #EFEBE8!important}.pkIt summary{list-style:none;padding:14px 0;min-height:44px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px}.pkIt summary::-webkit-details-marker{display:none}.pkIt summary::after{content:"";flex:none;width:7px;height:7px;border:solid #716B67;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}.pkIt[open] summary::after{transform:rotate(-135deg)}
.pkIt summary b{display:block;font-size:16px;font-weight:500;color:#1D1B1A;line-height:1.4;word-break:keep-all;overflow-wrap:anywhere}.pkIt summary i{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-style:normal;font-weight:400;font-size:15px;line-height:1.45;color:#1D1B1A;margin-top:3px;word-break:keep-all;overflow-wrap:anywhere}.pkIt small{display:block;font-size:13px;font-weight:400;color:#716B67;margin-top:3px;word-break:keep-all}.pkIt div p{font-size:15px;color:#1D1B1A;line-height:1.6;margin:0 0 10px;word-break:keep-all;overflow-wrap:anywhere}.pkIt div p b{display:block;font-size:13px;color:#716B67;font-weight:500}
.pkIt a,.pkM{display:flex;align-items:center;justify-content:center;min-height:46px;border-radius:12px;font:inherit;font-size:15px;font-weight:500;text-decoration:none;box-sizing:border-box;width:100%}.pkIt a{background:#1D1B1A;color:#fff;margin:4px 0 16px}.pkM{border:1px solid #dfe3e8;background:#fff;color:inherit;margin-top:14px}.pkE{font-size:15px;color:#716B67;padding:18px 0}.pkS{font-size:13px;color:#716B67;line-height:1.5;margin:14px 0 0;word-break:keep-all}`;
  const opt = (v, t, on) => `<option value="${esc(v)}"${on ? ' selected' : ''}>${esc(t)}</option>`;
  function formHTML(sggs) {
    return `<div class="pkF"><select data-pk="sido" aria-label="사는 시도">${opt('', '사는 곳', !S.sido)}${SIDO.map(s => opt(s, s, s === S.sido)).join('')}</select>
    <select data-pk="age" aria-label="나이">${opt('', '나이', !S.age)}${AGES.map(a => opt(a[0], a[2], String(a[0]) === S.age)).join('')}</select>
    ${S.sido && sggs.length ? `<select class="w" data-pk="sgg" aria-label="사는 시군구">${opt('', S.sido + ' 전체', !S.sgg)}${sggs.map(s => opt(s, s, s === S.sgg)).join('')}</select>` : ''}</div>`;
  }
  // 자리(el)에 그린다. me: { sido, sgg, age } 앱이 이미 아는 값. 처음 한 번만 채우고, 고친 뒤에는 건드리지 않는다.
  async function mount(el, me) {
    if (!el || !root) return false;
    const ix = await load('index'); if (!ix || !el.isConnected) return false;
    if (!S.touched && me) { S.sido = SIDO.includes(me.sido) ? me.sido : ''; S.sgg = S.sido && me.sgg || ''; const b = me.age == null ? null : ageBand(me.age); S.age = b ? String(b[0]) : ''; }
    const doc = root.document;
    if (!doc.getElementById('pkCss')) { const s = doc.createElement('style'); s.id = 'pkCss'; s.textContent = CSS.replace(/([^{},]+)(?=[,{])/g, m => m.trim().replace(/(::[\w-]+)?$/, ':not(#_):not(#__):not(#___)$1')); doc.head.append(s); }
    const person = () => { const b = AGES.find(a => String(a[0]) === S.age), n = !S.touched && me && me.age != null ? me.age : null; return { sido: S.sido, sgg: S.sgg, lo: n ?? (b ? b[0] : null), hi: n ?? (b ? b[1] : null), lives: S.lives }; };
    let rows = [], sggs = [], ask = 0;
    const out = () => el.querySelector('[data-pk-out]');
    const today = () => new Date(Date.now() + 324e5).toISOString().slice(0, 10);
    const list = () => { const o = out(); if (o) o.innerHTML = S.sido || S.age ? listHTML(find(rows, person(), today()), ix.asOf) : ''; };
    async function draw() {
      const mine = ++ask, [all, near] = await Promise.all([load('정부'), S.sido ? load(S.sido) : []]);
      if (mine !== ask || !el.isConnected) return;
      const bad = !all || !near; rows = [...(near || []), ...(all || [])]; rows.near = new Set((near || []).map(r => r[0]));
      sggs = [...new Set((near || []).map(r => r[6]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ko'));
      // 앱은 "성남시 수정구"까지 알지만 자료는 시 단위다.
      if (S.sgg && !sggs.includes(S.sgg)) S.sgg = sggs.find(s => S.sgg.startsWith(s + ' ')) || '';
      el.innerHTML = `<section class="gvB"><h3>사는 곳과 나이만 골라 찾기</h3>${formHTML(sggs)}
      ${S.sido || S.age ? `<details class="pkL"${S.more ? ' open' : ''}><summary>내 상황 더하기, 찾기</summary><div class="pkCh" role="group" aria-label="내 상황">${LIVES.map(([k, t]) => `<button type="button" data-pk-l="${k}" aria-pressed="${S.lives.includes(k)}">${t}</button>`).join('')}</div><input type="search" data-pk="q" placeholder="월세, 이사, 결혼" aria-label="혜택 이름 찾기" value="${esc(S.q)}"></details>` : ''}
      ${bad ? '<p class="pkE">혜택을 불러오지 못했어요.</p>' : ''}<div data-pk-out aria-live="polite"></div></section>`;
      if (!bad) list();
    }
    el.onchange = e => { const k = e.target.dataset?.pk; if (!k || k === 'q') return; const keep = person(); S[k] = e.target.value; S.touched = true; if (k !== 'age' && !S.age && keep.lo != null) S.age = String(ageBand(keep.lo)?.[0] ?? ''); if (k === 'sido') S.sgg = ''; S.n = FIRST; S.topic = ''; draw().then(() => el.querySelector(`[data-pk="${k}"]`)?.focus({ preventScroll: true })); };
    el.oninput = e => { if (e.target.dataset?.pk === 'q') { S.q = e.target.value; S.n = FIRST; list(); } };
    el.onclick = e => {
      const b = e.target.closest?.('button'); if (!b) return; const d = b.dataset;
      if ('pkT' in d) { S.topic = d.pkT; S.n = FIRST; list(); el.querySelector(`[data-pk-t="${d.pkT}"]`)?.focus({ preventScroll: true }); }
      else if (d.pkL) { const i = S.lives.indexOf(d.pkL); if (i < 0) S.lives.push(d.pkL); else S.lives.splice(i, 1); b.setAttribute('aria-pressed', i < 0); S.n = FIRST; list(); }
      else if (d.pkKeep) { const r = rows.find(r => r[0] === d.pkKeep); if (r) root.X_keepPerk(r, rows.near.has(r[0]) ? S.sido : ''); }
      else if ('pkMore' in d) { S.n += STEP; list(); }
    };
    el.addEventListener('toggle', e => { if (e.target.classList?.contains('pkL')) S.more = e.target.open; }, true);
    await draw(); return true;
  }
  return { SIDO, AGES, TOPICS, LIVES, topic, link, until, judge, find, search, ageBand, load, mount, _: S };
});
