// app/card-fit.js — 나에게 맞는 카드 찾기.
// 특정 카드의 이름을 권하지 않는다. 금융위원회(2021-09-07)가 온라인의 금융상품 비교·추천을 중개로 보기 때문이다.
// 쓰는 돈으로 어떤 조건의 카드가 맞는지 알려 주고, 사용자가 적은 카드 두 장의 1년 할인액을 견준다.
// 적은 값은 앱이 열려 있는 동안에만 기억한다. 저장하거나 보내지 않는다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CardFit = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';
  const PLACES = ['장보기', '외식', '카페', '배달', '온라인 쇼핑', '주유', '대중교통', '통신비', '구독', '병원·약국', '여행·해외'];
  const MAXP = 3;
  const TAX = { floorPct: 25, credit: 15, check: 30, basis: '조세특례제한법 제126조의2 · 2026년 12월 27일 확인' };
  const SITE = 'https://gongsi.crefia.or.kr/';

  // 빈칸은 null, 숫자가 아니면 NaN. 쉼표는 받아 준다. 소수는 한 자리까지.
  const read = (s, dec) => {
    const t = String(s ?? '').replace(/[,\s]/g, '');
    if (!t) return null;
    return (dec ? /^\d{1,3}(\.\d)?$/ : /^\d{1,9}$/).test(t) ? Number(t) : NaN;
  };
  const cnt = p => Math.max(0, p.total - (p.fixed || 0));
  const man = n => n.toLocaleString('ko-KR') + '만\u00a0원';
  // 원 → "12만 3,400원"
  const won = n => {
    const a = Math.abs(n), m = Math.floor(a / 10000), r = a % 10000;
    return (n < 0 ? '-' : '') + (m ? m.toLocaleString('ko-KR') + '만' + (r ? '\u00a0' + r.toLocaleString('ko-KR') : '\u00a0') : r.toLocaleString('ko-KR')) + '원';
  };

  // 연말정산: 1년 카드값(만 원)과 연봉(만 원)만 본다. 연봉의 25%까지는 공제가 없다.
  function tax(month, inc) {
    if (!Number.isFinite(inc) || inc <= 0) return null;
    const year = month * 12, floor = Math.floor(inc * TAX.floorPct / 100);
    return { year, floor, over: year * 100 > inc * TAX.floorPct };
  }
  // people: [{who,total,fixed}] 만 원
  function plan(people, places, care, inc) {
    const each = people.map(p => ({ who: p.who, n: cnt(p) })), sum = each.reduce((t, p) => t + p.n, 0);
    const pick = PLACES.filter(p => places.includes(p));
    const area = care && pick.length > 0 && sum > 0;
    return { each, sum, area, pick, title: area ? pick.join(', ') + ' 할인\u00a0카드' : '전월 실적 없는 카드', tax: each.length ? tax(each[0].n, inc) : null };
  }
  // c: {fee 원, need 만 원, rate %, cap 만 원 또는 null(한도 없음), spend 만 원} · all: 이 카드로 한 달에 쓰는 돈(만 원)
  function year(c, all) {
    const met = all >= c.need, raw = Math.floor(c.spend * 10000 * Math.round(c.rate * 10) / 1000);
    const month = met ? (c.cap == null ? raw : Math.min(raw, c.cap * 10000)) : 0;
    return { met, month, capped: met && c.cap != null && raw > c.cap * 10000, net: month * 12 - c.fee };
  }
  function versus(a, b) {
    if (a.net === b.net) return { best: null, diff: 0 };
    return { best: a.net > b.net ? 0 : 1, diff: Math.abs(a.net - b.net) };
  }

  // ── 화면 ──
  const CSS = `
html[data-design] body dialog.cfDlg{width:min(430px,calc(100vw - 24px));max-height:90dvh;margin:auto;padding:0;border:0;border-radius:20px;background:#fff;color:#243048;overflow:auto}
.cfDlg .cfTop{position:sticky;top:0;z-index:1;display:grid;grid-template-columns:44px 1fr 44px;align-items:center;min-height:56px;padding:0 6px;background:#fff}
.cfDlg .cfBody{padding:4px 20px 20px;display:grid;gap:24px}
.cfDlg fieldset{margin:0;padding:0;border:0;min-width:0}
.cfDlg .cfTwo{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.cfDlg .cfTwo>label{display:grid;gap:6px;min-width:0;align-content:start}
.cfDlg .cfIn{display:flex;align-items:center;border-bottom:1px solid #CFC8C0}
.cfDlg .cfIn:focus-within{border-bottom:2px solid #243048;margin-bottom:-1px}
.cfDlg .cfPick{display:flex;flex-wrap:wrap;gap:8px}
.cfDlg .cfRow{display:grid;gap:4px;padding:14px 0;border-top:1px solid #F1EEEA}
.cfDlg .cfNote{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.cfDlg .cfOut{padding:16px;border-radius:14px;background:#F7F5F2;display:grid;gap:12px}
.cfDlg .cfOut>div{display:grid;grid-template-columns:1fr auto;gap:2px 12px;align-items:baseline}
.cfDlg .cfOut small{grid-column:1/-1}
.cfDlg :is(p,b,span,small,legend,h2,h3,label){word-break:keep-all;overflow-wrap:anywhere}
`;
  // 앱 전체의 글자 크기 규칙보다 앞서도록 이름표를 겹친다.
  const Q = ':not(#_):not(#__):not(#___)', R = (sel, css) => sel.split(',').map(s => 'html body .cfDlg ' + s.trim() + Q).join(',') + '{' + css + '}\n';
  const STRONG =
    R('h2', 'margin:0;font-size:17px!important;font-weight:700;text-align:center;color:#243048') +
    R('h3, legend', 'margin:0 0 10px;padding:0;font-size:16px!important;line-height:1.4;font-weight:700;color:#243048') +
    R('.cfBig', 'margin:0;font-size:24px!important;line-height:1.35;font-weight:800;color:#243048') +
    R('.cfRow span, .cfSub, .cfNote li, .cfOut small, label > span', 'margin:0;font-size:14px!important;line-height:1.5;font-weight:400;color:#5B6474') +
    R('.cfRow b, .cfOut span, .cfOut b', 'font-size:16px!important;line-height:1.45;font-weight:700;color:#243048') +
    R('.cfSrc', 'margin:0;font-size:13px!important;line-height:1.5;color:#667085') +
    R('.cfErr', 'margin:0;font-size:14px!important;line-height:1.5;color:#B42318') +
    R('.cfIn input', 'flex:1;width:100%;min-width:0;height:44px;min-height:44px;margin:0;padding:0;border:0!important;border-radius:0;background:none!important;box-shadow:none!important;outline:0!important;font-size:18px!important;font-weight:600;color:#243048!important') +
    R('.cfIn i', 'flex:none;font-style:normal;font-size:14px!important;color:#5B6474') +
    R('.cfIc', 'width:44px;height:44px;min-height:44px;padding:0;border:0;background:none!important;box-shadow:none;color:#243048!important;font-size:22px!important;line-height:1') +
    R('.cfPick button', 'min-height:44px;margin:0;padding:0 14px;border:1px solid #DDD7D0!important;border-radius:12px;background:#fff!important;box-shadow:none;color:#243048!important;font-size:15px!important;font-weight:500') +
    R('.cfPick button[aria-pressed=true]', 'border-color:#243048!important;background:#243048!important;color:#fff!important;font-weight:600') +
    R('.cfGo', 'width:100%;min-height:52px;margin:0;border:0;border-radius:14px;background:var(--primary,#E8552F)!important;color:#fff!important;font-size:17px!important;font-weight:700') +
    R('.cfLink', 'justify-self:center;display:inline-flex;align-items:center;min-height:44px;padding:0 8px;border:0;background:none!important;box-shadow:none;color:#243048!important;font-size:15px!important;font-weight:600;text-decoration:underline;text-underline-offset:4px');

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const field = (name, label, unit, val, hold) => `<label><span>${label}</span><div class="cfIn"><input name="${name}" inputmode="${unit === '%' ? 'decimal' : 'numeric'}" maxlength="9" autocomplete="off" value="${esc(val)}" placeholder="${hold || ''}" aria-label="${esc(label)} (${unit})"><i>${unit}</i></div></label>`;

  function askHTML(S) {
    const row = (p, i) => `<fieldset><legend>${S.who.length > 1 ? esc(p) + ' · ' : ''}한 달 카드값</legend><div class="cfTwo">${field('t' + i, '모두', '만 원', S.v['t' + i], '')}${field('f' + i, '그중 관리비·보험·세금', '만 원', S.v['f' + i], '0')}</div></fieldset>`;
    return S.who.map(row).join('') +
      `<fieldset><legend>많이 쓰는 곳 ${MAXP}곳까지</legend><div class="cfPick">${PLACES.map(p => `<button type="button" data-cf-p="${p}" aria-pressed="${S.places.includes(p)}">${p}</button>`).join('')}</div></fieldset>` +
      `<fieldset><legend>매달 정해진 금액을 채워 쓸 수 있나요?</legend><div class="cfPick"><button type="button" data-cf-c="1" aria-pressed="${S.care === true}">채울 수 있어요</button><button type="button" data-cf-c="0" aria-pressed="${S.care === false}">신경 쓰기 싫어요</button></div></fieldset>` +
      (S.from ? `<p class="cfSrc">${S.from}</p>` : '') + `<p class="cfErr" role="alert" hidden></p><button type="button" class="cfGo" data-cf-go="fit">맞는 카드 조건 보기</button>`;
  }
  function fitHTML(S) {
    const r = S.r, two = r.each.length > 1, t = r.tax, rows = [];
    if (r.area) rows.push(['전월 실적', two ? r.each.map(p => p.who + ' ' + man(p.n)).join(', ') + ' 이하' : man(r.sum) + ' 이하', two ? '지난달에 채워야 할인되는 금액이에요. 가족카드로 모으면 ' + man(r.sum) + '까지 채울 수 있지만, 결혼 전에는 가족카드가 안 될 수 있어요.' : '지난달에 채워야 할인되는 금액이에요.']);
    else if (S.places.length && S.care) rows.push(['할인', '어디서 써도 되는 카드', '실적으로 칠 카드값이 없어요.']);
    else rows.push(['할인', '어디서 써도 되는 카드', '금액을 채우지 않아도 할인돼요. 대신 할인율은 낮은 편이에요.']);
    if (t) rows.push(['연말정산' + (two ? ' · ' + r.each[0].who : ''), t.over ? man(t.floor) + '까지는 신용카드, 그 뒤는 체크카드' : '신용카드, 체크카드 모두 공제 없음', t.over ? `1년에 쓴 돈이 연봉의 ${TAX.floorPct}%를 넘으면 넘은 돈만 공제돼요. 신용카드 ${TAX.credit}%, 체크카드 ${TAX.check}%예요.` : `1년 카드값이 연봉의 ${TAX.floorPct}%인 ${man(t.floor)}을 넘지 않아요. 할인이 큰 카드를 쓰면 돼요.`]);
    else rows.push(['연말정산', `연봉의 ${TAX.floorPct}%를 넘긴 뒤에는 체크카드`, `넘은 돈만 공제돼요. 신용카드 ${TAX.credit}%, 체크카드 ${TAX.check}%예요.`]);
    return `<div><p class="cfBig">${esc(r.title)}</p></div><div>${rows.map(x => `<div class="cfRow"><span>${esc(x[0])}</span><b>${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('')}</div>` +
      `<div><h3>신청 전에 볼 것</h3><ul class="cfNote"><li>할인은 한 달 한도까지만 돼요.</li><li>관리비, 세금, 상품권은 실적에서 빠지는 카드가 많아요.</li><li>혼수나 가전을 무이자 할부로 사면 할인이 안 되는 카드가 많아요.</li></ul></div>` +
      `<button type="button" class="cfGo" data-cf-go="vs">카드 두 장 비교하기</button><a class="cfLink" href="${SITE}" target="_blank" rel="noopener noreferrer">여신금융협회에서 카드 찾기</a>${S.canSpend && !S.from ? '<button type="button" class="cfLink" data-cf-to="spend">카드 내역으로 더 정확하게</button>' : ''}` +
      `<p class="cfSrc">참고용이에요. 공제 한도는 따로 있어요. ${TAX.basis}</p>`;
  }
  function vsHTML(S) {
    const card = (n, i) => `<fieldset><legend>${n} 카드</legend><div class="cfTwo">${field(i + 'fee', '연회비', '원', S.v[i + 'fee'], '0')}${field(i + 'need', '전월 실적', '만 원', S.v[i + 'need'], '0')}${field(i + 'rate', '할인율', '%', S.v[i + 'rate'])}${field(i + 'cap', '한 달 할인 한도', '만 원', S.v[i + 'cap'], '없음')}${field(i + 'spend', '할인되는 곳에 쓰는 돈', '만 원', S.v[i + 'spend'])}</div></fieldset>`;
    return `<div class="cfTwo">${field('all', '한 달에 이 카드로 쓸 돈', '만 원', S.v.all)}</div>${card('첫 번째', 'a')}${card('두 번째', 'b')}<div class="cfOut" aria-live="polite" data-cf-out>${outHTML(S)}</div><p class="cfSrc">매달 똑같이 쓸 때의 참고용 계산이에요. 관리비와 세금은 빼고 적어 주세요.</p>`;
  }
  function cardOf(S, i) {
    const g = (k, d) => read(S.v[i + k], d), c = { fee: g('fee') ?? 0, need: g('need') ?? 0, rate: g('rate', true), cap: g('cap'), spend: g('spend') };
    if ([c.fee, c.need, c.rate, c.cap, c.spend].some(Number.isNaN)) return { bad: '숫자만 적어 주세요. 할인율은 소수 한 자리까지 돼요.' };
    if (c.rate == null || c.spend == null) return null;
    if (c.rate > 100) return { bad: '할인율은 100%까지예요.' };
    return c;
  }
  function outHTML(S) {
    const all = read(S.v.all), L = ['a', 'b'].map(i => cardOf(S, i)), bad = L.find(c => c?.bad);
    if (Number.isNaN(all) || bad) return `<p class="cfErr">${bad ? bad.bad : '숫자만 적어 주세요.'}</p>`;
    if (all == null || !L.some(Boolean)) return '<p class="cfSub">할인율과 쓰는 돈을 적으면 1년에 아끼는 돈이 나와요.</p>';
    if (L.some(c => c && c.spend > all)) return '<p class="cfErr">할인되는 곳에 쓰는 돈이 이 카드로 쓸 돈보다 많아요.</p>';
    const R = L.map(c => c && year(c, all)), N = ['첫 번째 카드', '두 번째 카드'];
    let top = '';
    if (R[0] && R[1]) { const v = versus(R[0], R[1]); top = `<p class="cfBig">${v.best == null ? '두 카드가 같아요' : N[v.best] + '가 1년에 ' + won(v.diff) + ' 더 아껴요'}</p>`; if (Math.max(R[0].net, R[1].net) <= 0) top = '<p class="cfBig">두 카드 모두 아끼는 돈이 없어요</p>'; }
    return top + R.map((r, i) => r ? `<div><span>${N[i]}</span><b>1년 ${won(r.net)}</b><small>${r.met ? `한 달 할인 ${won(r.month)}${r.capped ? ' (한도까지)' : ''}, 연회비 ${won(L[i].fee)}` : `전월 실적 ${man(L[i].need)}을 못 채워 할인이 없어요`}</small></div>` : '').join('') + (S.canSpend && R.some(r => r && r.net > 0) ? '<button type="button" class="cfLink" data-cf-to="save">아낀 돈만큼 저축액 고치기</button>' : '');
  }

  // ctx: { key: 쓰는 사람, who:['나','상대방'], inc: 내 연봉(만 원) 또는 null, past:[{ym,total,fixed}], canSpend, go(어디로) }
  // 다시 열면 적던 값이 그대로 있다. 다른 사람이 쓰거나 혼자·둘이 바뀌면 새로 시작한다.
  let kept = null;
  const filled = past => (past || []).filter(Boolean);
  function start(ctx) {
    const who = ctx?.who?.length ? ctx.who : ['나'], tag = JSON.stringify([ctx?.key || '', who, ctx?.inc ?? null, ctx?.past || []]);
    if (kept?.tag !== tag) {
      const v = {}, P = ctx?.past || [], ms = [...new Set(filled(P).map(p => p.ym))].sort();
      who.forEach((_, i) => { if (P[i]) { v['t' + i] = String(P[i].total); v['f' + i] = String(P[i].fixed); } });
      kept = { tag, who, inc: ctx?.inc ?? null, places: [], care: null, v, r: null, from: ms.length ? ms.map(m => m.slice(0, 4) + '년 ' + +m.slice(5) + '월').join(', ') + ' 카드 내역이에요. 고쳐도 돼요.' : '' };
    }
    return Object.assign(kept, { step: 'ask', canSpend: !!(ctx?.canSpend && ctx.go) });
  }
  function open(ctx) {
    const doc = root.document, S = start(ctx);
    doc.querySelector('dialog.cfDlg')?.remove();
    if (!doc.getElementById('cfCss')) { const s = doc.createElement('style'); s.id = 'cfCss'; s.textContent = CSS + STRONG; doc.head.append(s); }
    const d = doc.createElement('dialog'); d.className = 'cfDlg'; d.setAttribute('aria-labelledby', 'cfHead');
    const T = { ask: '나에게 맞는 카드', fit: '맞는 카드 조건', vs: '카드 두 장 비교' };
    const paint = () => {
      d.innerHTML = `<div class="cfTop">${S.step === 'ask' ? '<span></span>' : '<button type="button" class="cfIc" data-cf-back aria-label="이전">‹</button>'}<h2 id="cfHead" tabindex="-1">${T[S.step]}</h2><button type="button" class="cfIc" data-cf-x aria-label="닫기">×</button></div><div class="cfBody">${S.step === 'ask' ? askHTML(S) : S.step === 'fit' ? fitHTML(S) : vsHTML(S)}</div>`;
      d.scrollTop = 0;
    };
    const fail = m => { const e = d.querySelector('.cfErr'); e.textContent = m; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); };
    d.addEventListener('input', e => { if (!e.target.name) return; S.v[e.target.name] = e.target.value; if (S.step === 'vs') d.querySelector('[data-cf-out]').innerHTML = outHTML(S); else d.querySelector('.cfErr').hidden = true; });
    d.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('cfX' in b.dataset) return d.close();
      if ('cfBack' in b.dataset) { S.step = S.step === 'vs' ? 'fit' : 'ask'; return paint(); }
      if (b.dataset.cfTo) { d.close(); return ctx.go(b.dataset.cfTo); }
      if (b.dataset.cfP) {
        const p = b.dataset.cfP, i = S.places.indexOf(p);
        if (i >= 0) S.places.splice(i, 1); else if (S.places.length < MAXP) S.places.push(p); else return fail(MAXP + '곳까지 고를 수 있어요. 하나를 빼고 골라 주세요.');
        d.querySelector('.cfErr').hidden = true; b.setAttribute('aria-pressed', i < 0); return;
      }
      if (b.dataset.cfC) { S.care = b.dataset.cfC === '1'; for (const x of d.querySelectorAll('[data-cf-c]')) x.setAttribute('aria-pressed', x === b); d.querySelector('.cfErr').hidden = true; return; }
      if (b.dataset.cfGo === 'fit') {
        const P = S.who.map((who, i) => ({ who, total: read(S.v['t' + i]), fixed: read(S.v['f' + i]) ?? 0 }));
        if (P.some(p => Number.isNaN(p.total) || Number.isNaN(p.fixed))) return fail('카드값은 숫자만 적어 주세요.');
        if (P[0].total == null) return fail((S.who.length > 1 ? '내 ' : '') + '한 달 카드값을 적어 주세요.');
        if (P.some(p => p.fixed > (p.total ?? 0))) return fail('관리비·보험·세금이 카드값보다 많아요.');
        if (S.care == null) return fail('금액을 채워 쓸 수 있는지 골라 주세요.');
        // 상대 카드값을 비워 두면 내 것만 본다.
        S.r = plan(P.filter(p => p.total != null), S.places, S.care, S.inc); S.step = 'fit'; return paint();
      }
      if (b.dataset.cfGo === 'vs') { if (S.v.all == null) S.v.all = String(S.r.each[0].n); S.step = 'vs'; return paint(); }
    });
    d.addEventListener('close', () => d.remove());
    doc.body.append(d); paint(); d.showModal(); d.querySelector('#cfHead').focus();
  }
  return { PLACES, MAXP, TAX, SITE, read, tax, plan, year, versus, won, start, open };
});
