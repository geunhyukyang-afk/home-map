// app/news.js: 알림창. 놓친 혜택을 나에게 해당되는지부터 말하고, 관심 있다고 한 것은 신청할 때까지 때맞춰 다시 알린다.
// 셈과 판정은 모두 기기 안에서 한다. 나이, 소득, 넣은 돈을 밖으로 보내지 않는다. 신청은 공식 신청하는 곳으로 이어 주기만 한다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.News = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  const DAY = 864e5, day0 = s => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
  const gap = (a, b) => Math.round(day0(b) - day0(a));                       // a에서 b까지 며칠
  const plus = (s, n) => new Date((day0(s) + n) * DAY).toISOString().slice(0, 10);
  const md = s => +s.slice(5, 7) + '월 ' + +s.slice(8, 10) + '일';
  const dot = s => s.replace(/-/g, '.');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const man = n => (Math.round(n * 10) / 10).toLocaleString('ko-KR') + '만 원';

  // ── 혜택 자료. 공식 글에서 확인한 것만 싣고, 확인한 날(at)과 출처를 함께 둔다. ──
  // need: 조건. age 만 나이, inc 한 해 총급여(만 원), noHome 무주택, first 집을 산 적 없음, tax 낼 세금이 있음
  // draft: 세부 조건이 확정되기 전. 조건이 다 맞아도 "해당돼요"라고 하지 않는다.
  // open·due: 날짜(YYYY-MM-DD). 모르면 비우고 openSay에 공식 글이 말한 만큼만 적는다. yearly면 해마다 그 날.
  const ITEMS = [
    {
      id: 'pension', n: '연금저축·퇴직연금 세액공제', yearly: '12-31', dueSay: '넣으면 올해 연말정산에 들어가요', tool: 'pension', at: '2026-12-29',
      gain: me => me.inc > 0 ? '최대 ' + man(900 * rate(me.inc)) + ' 돌려받아요' : '최대 148.5만 원 돌려받아요',
      need: [{ k: 'tax' }],
      todo: ['올해 이미 넣은 돈 확인하기', '금융회사에 마감 날 몇 시까지 받는지 묻기', '올해 안에 넣기', '1월 연말정산 자료에 넣은 돈이 떴는지 보기'],
      docs: ['새로 열 때: 신분증', '개인형 퇴직연금을 새로 열 때: 소득이 있다는 확인(금융회사마다 달라요)', '연말정산 때: 연금납입확인서(간소화 자료에 뜨면 따로 안 내도 돼요)'],
      care: ['12월 31일은 금융회사마다 일찍 끝날 수 있어요.', '세금을 덜 낸 사람은 낸 세금까지만 돌려받아요.', '집 살 돈이면 먼저 따져 보세요. 공제받은 돈과 불어난 돈은 중간에 꺼낼 때 16.5%를 세금으로 내요.'],
      go: ['연금저축 회사별 수수료 견주기', 'https://www.fss.or.kr/fss/lifeplan/goodsCmpr/list.do?menuNo=200961'],
      src: [['국세청 연금계좌 세액공제', 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7875'], ['금융감독원 퇴직연금 계좌 해지 안내', 'https://www.fss.or.kr/fss/lifeplan/bnacCncltn/list.do?menuNo=200956']]
    },
    {
      id: 'hometown', n: '고향사랑기부 10만 원', yearly: '12-31', dueSay: '결제하면 올해 연말정산에 들어가요', at: '2026-12-29',
      gain: () => '10만 원을 세금에서 돌려받고 답례품도 받아요', need: [{ k: 'tax' }],
      todo: ['사는 곳이 아닌 지역 고르기', '올해 안에 결제하기', '답례품 고르기(기부금의 30%까지)'], docs: ['따로 준비할 서류는 없어요'], noDocs: true,
      care: ['주민등록이 된 지역에는 기부할 수 없어요.', '낸 세금이 10만 원보다 적으면 그만큼만 돌려받아요.'],
      go: ['고향사랑e음에서 기부하기', 'https://ilovegohyang.go.kr'], src: [['행정안전부 고향사랑기부제', 'https://www.mois.go.kr/frt/sub/a06/b06/hometownLovedonation/screen.do']]
    },
    {
      id: 'youth-rent', n: '청년 전월세결합보증', draft: true, openSay: '시작하는 날은 아직 발표 전이에요', at: '2026-12-29',
      gain: () => '전세와 월세 대출을 최대 2억 원까지 보증(신혼 3억 원)', short: '전세·월세 대출 보증이에요', need: [{ k: 'age', max: 39 }, { k: 'noHome' }, { k: 'inc', max: 7000, one: true }],
      todo: ['시작 발표 기다리기', '계약할 집의 보증금과 월세 적어 두기', '은행에서 한도 물어보기'], docs: ['필요한 서류는 아직 발표 전이에요. 나오면 여기에 바로 채울게요'], noDocs: true,
      care: ['세부 조건은 바뀔 수 있어요.', '보증은 빌리는 돈이에요. 받는 돈이 아니에요.', '이자를 덜어 주는 것은 지방이나 소득이 낮은 청년이 먼저예요.'],
      src: [['금융위원회 2027년 예산 확정(2026.12.3)', 'https://fsc.go.kr/no010101/88308'], ['금융위원회 다섯 가지 물음과 답(2026.11.3)', 'https://fsc.go.kr/no000000?cnId=3524']], seen: '나이, 소득, 한도는 금융위원회가 인스타그램에 올린 안내 그림에서 봤어요.'
    },
    {
      id: 'youth-buy', n: '청년미래보금자리론', draft: true, openMonth: '2027-01', openSay: '2027년 1월에 나올 예정이에요', at: '2026-12-29',
      gain: () => '4억 원 이하 빌라·오피스텔을 살 때 낮은 금리로 대출', limit: '아파트는 안 돼요', short: '빌라·오피스텔 살 때 대출이에요. 아파트는 안 돼요', need: [{ k: 'age', max: 39 }, { k: 'first' }, { k: 'inc', max: 7000, one: true }],
      todo: ['1월 출시 발표 확인하기', '사려는 집이 아파트가 아니고 4억 원 이하인지 보기', '보금자리론, 디딤돌대출과 금리 견주기'], docs: ['필요한 서류는 아직 발표 전이에요. 나오면 여기에 바로 채울게요'], noDocs: true,
      care: ['아파트를 사려면 지금 있는 보금자리론과 디딤돌대출을 쓰면 돼요.', '전용 85㎡ 이하 집만 돼요.', '금리는 아직 정해지지 않았어요.'],
      src: [['금융위원회 설명(2026.8.18)', 'https://fsc.go.kr/no010102/87550'], ['금융위원회 2027년 예산 확정(2026.12.3)', 'https://fsc.go.kr/no010101/88308']], seen: '나이, 소득, 집 크기는 금융위원회가 인스타그램에 올린 안내 그림에서 봤어요.'
    }
  ];
  // 정부와 시군구 혜택(perks.js 자료의 한 줄)을 알림창 혜택과 같은 모양으로 만든다. 조건 칸이 빈 자료가 있어 "해당돼요"라고 하지 않는다.
  // r: [번호, 이름, 한 줄, 대상, 내용, 기한, 시군구, 분야, 나이 시작, 나이 끝, 상황, 가구, 소득, …], o: {sd 시도, ask 확인할 것, end 마지막 날, asOf, chg, link, papers, how}
  const LEFT = { '소득 기준 있음': '소득 기준', '직장인만': '직장인인지', '일자리를 찾을 때': '일자리를 찾는 중인지', '혼자 살 때': '혼자 사는지', '이사 왔을 때': '이사 온 때' };
  function gov(r, o) {
    const need = [];
    if (r[8] || r[9]) need.push({ k: 'age', min: r[8] || 0, max: r[9] || 120 });
    if (String(r[11] || '') === 'h') need.push({ k: 'noHome' });
    return {
      id: 'g-' + r[0], n: r[1], gov: true, row: r, sd: o.sd || '', due: o.end || '', openSay: r[5] || '정부24에서 기한을 확인하세요', at: o.asOf || '', chg: o.chg || null, isNew: !!o.isNew, gone: !!o.gone,
      gain: () => r[4] || r[2] || '정부24에서 확인하세요', short: [r[6] || o.sd || '', r[2] && r[2] !== r[1] ? r[2] : ''].filter(Boolean).join(' · '), who: r[3] || '', need,
      left: [...new Set((o.ask || []).filter(t => t !== '나이 확인' && t !== '집이 없을 때').map(t => LEFT[t] || t))],
      todo: [], docs: o.papers || [], noDocs: !(o.papers || []).length, how: o.how || '', care: [], go: ['정부24에서 신청 방법 보기', o.link], src: [['행정안전부 공공서비스 정보', o.link]]
    };
  }
  const byId = id => ITEMS.find(x => x.id === id) || null;
  const dueOf = (x, today) => x.due || (x.yearly ? (t => t < today ? (+today.slice(0, 4) + 1) + '-' + x.yearly : t)(today.slice(0, 4) + '-' + x.yearly) : '');

  // ── 나에게 해당되는지. me: {age, inc, noHome, first, reg}. 모르는 값은 null ──
  const V = { yes: '해당돼요', check: '이것만 확인하면 돼요', no: '안 돼요' };
  const ASK = { age: '생년월일', inc: '연봉', tax: '연봉', noHome: '집이 있는지', first: '집을 산 적이 있는지' };
  function cond(c, me) {
    if (c.k === 'age') { const t = c.min && c.max < 120 ? '만 ' + c.min + '~' + c.max + '세' : c.min ? '만 ' + c.min + '세 이상' : '만 ' + c.max + '세 이하'; return me.age == null ? { ok: null, t } : { ok: me.age <= c.max && me.age >= (c.min ?? 19), t, mine: '만 ' + me.age + '세' }; }
    if (c.k === 'inc') return me.inc == null ? { ok: null, t: '한 해 소득 ' + c.max.toLocaleString('ko-KR') + '만 원 이하' } : { ok: me.inc <= c.max, t: '한 해 소득 ' + c.max.toLocaleString('ko-KR') + '만 원 이하', mine: me.inc.toLocaleString('ko-KR') + '만 원' };
    if (c.k === 'tax') return me.inc == null ? { ok: null, t: '낼 세금이 있는 사람' } : { ok: me.inc > 0, t: '낼 세금이 있는 사람', mine: me.inc > 0 ? '연봉 ' + me.inc.toLocaleString('ko-KR') + '만 원' : '소득 없음' };
    if (c.k === 'noHome') return { ok: me.noHome ?? null, t: '무주택', mine: me.noHome == null ? '' : me.noHome ? '무주택' : '집 있음' };
    if (c.k === 'first') return { ok: me.first ?? null, t: '처음 집을 사는 사람', mine: me.first == null ? '' : me.first ? '산 적 없음' : '산 적 있음' };
    return { ok: null, t: '' };
  }
  function judge(x, me) {
    const rows = x.need.map(c => ({ k: c.k, ...cond(c, me) })), bad = rows.find(r => r.ok === false), un = rows.filter(r => r.ok === null);
    if (bad) return { v: 'no', why: bad.t + '만 돼요 · 나는 ' + bad.mine, rows };
    if (un.length) return { v: 'check', why: ASK[un[0].k] + '만 알려 주시면 바로 나와요', ask: un[0].k, rows };
    if (x.draft) return { v: 'check', wait: true, why: '지금 나온 조건에는 맞아요. 확정되면 다시 알려 드려요', rows };
    if (x.gov) return { v: 'check', why: x.left.length ? x.left.join(', ') + '만 확인하면 돼요' : '대상 글만 확인하면 돼요', rows };
    return { v: 'yes', why: x.need.length ? rows.map(r => r.mine).filter(Boolean).join(' · ') : '누구나 받을 수 있어요', rows };
  }

  // ── 언제 다시 알릴지 ──
  // 고르기 전: 처음 한 번, 마감 3일 전부터 한 번 더. 관심 있어요: 열리기 7일 전, 열린 날, 마감 7일·3일·하루 전과 마감 날. 신청했거나 관심 없으면 멈춘다.
  const stOf = (st, id) => st?.i?.[id] || {};
  function phase(x, s, today) {
    if (s.w === 'n' || s.done) return '';
    if (x.gone) return s.w === 'y' ? 'gone' : '';
    const due = dueOf(x, today), n = due ? gap(today, due) : null, o = x.open ? gap(today, x.open) : null;
    if (n != null && n < 0) return '';
    if (s.w === 'y') {
      if (n != null && n <= 7) return n === 0 ? 'due0' : n === 1 ? 'due1' : n <= 3 ? 'due3' : 'due7';
      if (o != null && o <= 0 && o > -7) return 'open';
      if (o != null && o > 0 && o <= 7) return 'soon';
      return 'keep';
    }
    return n != null && n <= 3 ? 'last' : 'new';
  }
  // 바뀐 것(chg)이 있으면 관심 있는 사람에게 바뀐 점만 알린다.
  const keyOf = (x, s, today) => { const p = phase(x, s, today); return p ? p + (dueOf(x, today) || '').slice(0, 4) + (x.chg ? ':' + x.chg.at : '') : ''; };
  const left = n => n === 0 ? '오늘까지' : n === 1 ? '내일까지' : n === 2 ? '이틀 남았어요' : n + '일 남았어요';
  function when(x, today) {
    if (x.gone) return '끝났어요';
    if (x.chg && x.chg.at >= plus(today, -7)) return x.chg.what + ' 바뀜';
    if (x.isNew && !(x.due && gap(today, x.due) <= 7)) return '새로 생겼어요';
    const due = dueOf(x, today);
    if (due) { const n = gap(today, due); return n <= 30 ? left(n) : md(due) + '까지'; }
    if (x.open) { const n = gap(today, x.open); return n > 0 ? (n <= 30 ? n + '일 뒤 열려요' : md(x.open) + '에 열려요') : '신청 받는 중'; }
    return x.openMonth ? +x.openMonth.slice(5) + '월 예정' : x.openSay ? '시작 전' : '늘 받아요';
  }
  // 다음에 알릴 날들. 화면에 그대로 적어, 언제 다시 울릴지 알게 한다.
  function next(x, today) {
    const due = dueOf(x, today), L = [];
    if (x.open) L.push([plus(x.open, -7), '열리기 일주일 전'], [x.open, '열리는 날']);
    if (due) L.push([plus(due, -7), '마감 일주일 전'], [plus(due, -3), '마감 사흘 전'], [plus(due, -1), '마감 하루 전'], [due, '마감 날']);
    return L.filter(d => d[0] > today || d[0] === due && due >= today).sort((a, b) => a[0] < b[0] ? -1 : 1);
  }
  // 혜택 갈래의 목록. 급한 것, 해당되는 것이 먼저다.
  // more: 정부·동네 혜택 가운데 챙기는 것과 새로 생긴 것(gov로 만든 것)
  function gains(me, st, today, more) {
    const L = [...ITEMS, ...(more || [])].map(x => { const s = stOf(st, x.id), j = judge(x, me), due = dueOf(x, today), key = keyOf(x, s, today); return { x, s, j, due, n: due ? gap(today, due) : null, key, fresh: !!key && (key.indexOf('keep') !== 0 || !!x.chg && s.w === 'y') && j.v !== 'no' && s.seen !== key }; });
    const R = { yes: 0, check: 1, no: 2 }, up = r => r.fresh && (r.x.gov || r.x.chg) ? 1 : 0, by = (a, b) => (a.n ?? 999) > 30 && (b.n ?? 999) > 30 && up(b) - up(a) || ((a.n ?? 999) > 30 && (b.n ?? 999) > 30 ? R[a.j.v] - R[b.j.v] || (b.s.w === 'y') - (a.s.w === 'y') : (a.n ?? 999) - (b.n ?? 999) || R[a.j.v] - R[b.j.v]);
    return { on: L.filter(r => r.j.v !== 'no' && r.s.w !== 'n' && !r.s.done).sort(by), done: L.filter(r => r.s.done), off: L.filter(r => r.s.w === 'n' && !r.s.done), no: L.filter(r => r.j.v === 'no' && r.s.w !== 'n' && !r.s.done) };
  }

  // ── 연금저축과 퇴직연금: 국세청 기준(연금저축 600만, 합쳐 900만, 총급여 5,500만 이하 15%, 넘으면 12%, 지방소득세 10% 더함) ──
  const rate = inc => inc != null && inc <= 5500 ? .165 : .132;
  const pos = v => { const n = +String(v ?? '').replace(/[^\d.]/g, ''); return Number.isFinite(n) ? Math.min(n, 100000) : 0; };
  // tax: 결정세액(만 원). 적지 않으면 null. 세액공제는 낼 세금까지만이라, 여기에 지방소득세를 더한 값을 넘지 않는다.
  function back(inc, pen, irp, tax) {
    const base = Math.min(Math.min(pen, 600) + irp, 900), full = base * rate(inc), cap = tax == null ? null : tax * 1.1;
    return { base, full, got: cap == null ? full : Math.min(full, cap), capped: cap != null && cap < full };
  }
  function pension({ inc, pen = 0, irp = 0, add = 0, tax = null }) {
    const now = back(inc, pen, irp, tax), p1 = Math.max(0, 600 - pen), room = Math.max(0, 900 - now.base), first = Math.min(add, p1);
    const way = (id, n, p, i) => { const r = back(inc, pen + p, irp + i, tax); return { id, n, p, i, ...r, more: Math.max(0, r.got - now.got), waste: Math.max(0, p + i - (r.base - now.base)) }; };
    return { now, room, rate: rate(inc), ways: [way('pen', '연금저축에만', add, 0), way('irp', '개인형 퇴직연금에만', 0, add), way('mix', '나눠 넣기', first, add - first)] };
  }

  // ── 화면 ──
  const CSS = `.nwP{color:#1D1B1A;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.02em}.nwP button{font:inherit;color:inherit;background:none;border:0;padding:0;margin:0;cursor:pointer;text-align:left;box-shadow:none;border-radius:0;min-width:0}
.nwP .nwTop{display:flex;align-items:center;justify-content:space-between;min-height:44px}.nwP .nwTop b{font-size:18px;font-weight:700}.nwP .nwTop button{min-height:44px;font-size:14px;color:#716B67}
.nwP .nwTabs{display:flex;gap:20px;border-bottom:1px solid #EFEBE8;margin-bottom:4px}.nwP .nwTabs button{display:block;text-align:center;min-height:44px;font-size:16px;color:#716B67}.nwP .nwTabs button[aria-selected=true]{color:#1D1B1A;font-weight:700;box-shadow:inset 0 -2px #1D1B1A}.nwP .nwTabs i{font-style:normal;color:#CF3419;font-weight:700;margin-left:4px}
.nwP .nwIt{display:block;width:100%;padding:14px 0;border-bottom:1px solid #EFEBE8}.nwP .nwL1{display:flex;justify-content:space-between;gap:12px;font-size:14px}.nwP .nwV{font-weight:700;color:#716B67}.nwP .nwV.yes{color:#CF3419}.nwP .nwV.check{color:#1D1B1A}.nwP .nwW{color:#716B67;flex:none}.nwP .nwW.hot{color:#CF3419;font-weight:700}
.nwP .nwIt strong{display:block;font-size:16px;font-weight:700;line-height:1.4;margin-top:2px}.nwP .nwIt small{display:block;font-size:14px;color:#716B67;line-height:1.45;margin-top:2px}
.nwP .nwMore{display:block;width:100%;min-height:44px;font-size:15px;color:#716B67}.nwP details summary{min-height:44px;display:flex;align-items:center;font-size:15px;color:#716B67;cursor:pointer;list-style:none}.nwP details summary::-webkit-details-marker{display:none}.nwP details summary::after{content:"";width:7px;height:7px;border:solid #716B67;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin-left:8px}.nwP details[open]>summary::after{transform:rotate(-135deg)}
.nwP .nwE{font-size:15px;color:#716B67;padding:18px 0;margin:0}.nwP .nwS{font-size:13px;color:#716B67;line-height:1.5;margin:10px 0 0}.nwP .nwS a{color:#716B67;text-decoration:underline}
.nwP .nwSet{display:flex;align-items:center;justify-content:space-between;min-height:48px;font-size:16px;width:100%}.nwP .nwSet i{flex:none;width:44px;height:26px;border-radius:13px;background:#D9D4D0;position:relative}.nwP .nwSet i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff}.nwP [aria-checked=true] i{background:#CF3419}.nwP [aria-checked=true] i::after{left:21px}
.nwD{padding:4px 20px 28px}.nwD .nwBig{padding:0;border:0;background:none;font-size:22px;font-weight:700;line-height:1.35;margin:4px 0 4px}.nwD .nwBig.yes{color:#CF3419}.nwD p{font-size:15px;line-height:1.55;margin:0}.nwD .nwSub{color:#716B67}.nwD h3{color:#1D1B1A;font-size:18px;font-weight:700;margin:28px 0 6px;padding:0;border:0;background:none}
.nwD .nwAsk{margin-top:14px;padding:14px;border-radius:12px;background:#F7F4F2}.nwD .nwAsk>b{font-size:16px;font-weight:700}.nwD .nwAsk .nwBt{margin-top:10px}.nwD .nwAsk .nwBt button{background:#fff}.nwD .nwAsk .nwBt .on{background:#CF3419}.nwD .nwAsk input{padding:0 12px;height:50px;text-align:left}
.nwD .nwRow{width:100%;display:flex;justify-content:space-between;gap:12px;font-size:15px;min-height:36px;align-items:center;margin:0}.nwD .nwRow b{font-weight:700;text-align:right}.nwD .nwRow b.x{color:#CF3419}
.nwD .nwCk{display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;min-height:48px;font-size:15px;line-height:1.45}.nwD .nwCk i{flex:none;width:22px;height:22px;border-radius:50%;border:1.5px solid #BDB6B1;box-sizing:border-box;display:grid;place-items:center;font-style:normal;font-size:13px;color:#fff}.nwD .nwCk[aria-checked=true] i{background:#CF3419;border-color:#CF3419}.nwD .nwCk[aria-checked=true] span{color:#716B67}
.nwD ul{margin:0;padding:0;list-style:none}.nwD li{font-size:15px;line-height:1.55;padding:5px 0 5px 14px;position:relative}.nwD li::before{content:"";position:absolute;left:2px;top:14px;width:4px;height:4px;border-radius:50%;background:#716B67}
.nwD .nwBt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px}.nwD .nwBt button,.nwD .nwGo{display:flex;align-items:center;justify-content:center;text-align:center;min-height:50px;border-radius:12px;font-size:16px;font-weight:700;background:#F7F4F2;color:#1D1B1A;text-decoration:none;box-sizing:border-box;padding:0 10px}.nwD .nwBt .on{background:#CF3419;color:#fff}.nwD .nwBt .w{grid-column:1/-1}.nwD .nwGo{margin-top:14px;width:100%}
.nwD label{display:grid;grid-template-columns:1fr 128px;align-items:center;gap:12px;min-height:54px;font-size:15px}.nwD label small{display:block;font-size:13px;color:#716B67;line-height:1.4}.nwD label span+span{position:relative;display:block}.nwD input{font:inherit;font-size:16px;width:100%;height:46px;border:1px solid #DFD9D5;border-radius:12px;background:#fff;color:#1D1B1A;padding:0 40px 0 12px;text-align:right;box-sizing:border-box}.nwD label em{position:absolute;right:12px;top:0;line-height:46px;font-style:normal;font-size:14px;color:#716B67}
.nwD .nwTip{font-weight:700;margin:10px 0 2px}.nwD .nwWay{padding:12px 0;border-bottom:1px solid #EFEBE8}.nwD .nwWay div{display:flex;justify-content:space-between;gap:12px;font-size:16px;font-weight:700}.nwD .nwWay div b{font-weight:700}.nwD .nwWay.top div b{color:#CF3419}.nwD .nwWay p{font-size:14px;color:#716B67;margin-top:2px}
@media(max-width:359px){.nwD label{grid-template-columns:1fr 104px}}`;
  function style(doc) {
    if (doc.getElementById('nwCss')) return;
    const s = doc.createElement('style'); s.id = 'nwCss';
    // 앱의 겹친 모양 규칙보다 앞서도록 무게만 더한다. perks.js와 같은 방법이다.
    s.textContent = CSS.replace(/([^{},]+)(?=[,{])/g, m => m.trim().replace(/(::[\w-]+)?$/, ':not(#_):not(#__):not(#___)$1')); doc.head.append(s);
  }
  const KINDS = [['gain', '혜택'], ['home', '집'], ['us', '우리 둘']];
  const FIRST = 4;
  // 목록의 한 줄: 되면 얼마인지와 무엇을 보고 판정했는지, 아직이면 무엇이 남았는지, 안 되면 까닭
  const line = (r, me) => r.j.v === 'no' ? r.j.why : r.j.v === 'yes' ? r.x.gain(me) + (r.j.why ? ' · ' + r.j.why + ' 기준' : '') : r.x.gov ? govLine(r) : (r.x.short || r.x.gain(me)).replace(/\.?$/, '. ') + (r.j.wait ? '조건은 맞고 확정 발표만 남았어요' : r.j.why);
  const cut = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
  const govLine = r => paperLeft(r) || cut(r.x.short, 30) + (r.x.short ? '. ' : '') + r.j.why;
  // 마감이 이레 안인데 서류가 남았으면 그것부터 말한다.
  const paperLeft = r => { const n = r.s.w === 'y' && r.x.gov && !r.x.noDocs && r.n != null && r.n <= 7 ? r.x.docs.filter((d, i) => !(r.s.d || []).includes('d' + i)).length : 0; return n ? '서류 ' + n + '개 남았어요' : ''; };
  function gainHTML(r, me, today) {
    const w = when(r.x, today);
    return `<button type="button" class="nwIt" data-nw="${r.x.id}"><span class="nwL1"><b class="nwV ${r.j.v}">${V[r.j.v]}</b><span class="nwW${r.n != null && r.n <= 7 ? ' hot' : ''}">${esc(r.s.w === 'y' && r.n == null ? '챙기는 중 · ' + w : w)}</span></span><strong>${esc(r.x.n)}</strong><small>${esc(line(r, me))}</small></button>`;
  }
  // rows: 집과 우리 둘의 소식. {v,vt,t,s,w,hot,go,id,fresh}. 앱 본문이 저장된 자료에서 만들어 넘긴다. t와 s는 이미 안전하게 바꾼 글이다.
  const lineHTML = r => `<button type="button" class="nwIt" data-nbgo="${esc(r.go || '')}" data-nbapt="${esc(r.apt || '')}">${r.vt || r.w ? `<span class="nwL1"><b class="nwV ${r.v || ''}">${r.vt || ''}</b><span class="nwW${r.hot ? ' hot' : ''}">${r.w || ''}</span></span>` : ''}<strong>${r.t}</strong>${r.s ? `<small>${r.s}</small>` : ''}</button>`;
  function panel({ me, st, today, home, us, kind, all, set, asOf, gov: govN, more: extra }) {
    const old = asOf ? gap(asOf, today) : 0, G = gains(me, st, today, extra), off = st?.off || [], on = KINDS.filter(k => !off.includes(k[0])), N = { gain: G.on.filter(r => r.fresh).length, home: home.filter(r => r.fresh).length, us: us.filter(r => r.fresh).length };
    if (set) return `<div class="nwTop"><b>알림 고르기</b><button type="button" data-nwset="0">닫기</button></div>${KINDS.map(([k, t]) => `<button type="button" role="switch" class="nwSet" data-nwoff="${k}" aria-checked="${!off.includes(k)}"><span>${t}</span><i aria-hidden="true"></i></button>`).join('')}<p class="nwS">앱을 열었을 때만 알려요. 휴대전화를 울리지 않아요. 관심 있다고 한 혜택은 열리기 일주일 전과 열린 날, 마감 일주일·사흘·하루 전과 마감 날에 다시 떠요.</p>`;
    const k = on.some(x => x[0] === kind) ? kind : on[0]?.[0];
    const cut = L => all ? L : L.slice(0, FIRST), more = L => !all && L.length > FIRST ? `<button type="button" class="nwMore" data-nwall>${L.length - FIRST}개 더 보기</button>` : '';
    const fold = (t, L) => L.length ? `<details><summary>${t} ${L.length}개</summary>${L.map(r => gainHTML(r, me, today)).join('')}</details>` : '';
    let b = '';
    if (k === 'gain') b = (cut(G.on).map(r => gainHTML(r, me, today)).join('') || '<p class="nwE">지금 챙길 혜택이 없어요.</p>') + more(G.on) + `<button type="button" class="nwMore" data-nbgo="ben">${govN ? '내 조건으로 볼 정부·동네 혜택 ' + govN.toLocaleString('ko-KR') + '개' : '다른 혜택 모두 보기'} ›</button>` + fold('신청했어요', G.done) + fold('안 돼요', G.no) + fold('관심 없어요', G.off) + `<p class="nwS">공식 글을 ${dot(ITEMS.map(x => x.at).sort().at(-1))}에 확인했어요.${asOf ? old > 2 ? ' 정부 혜택 자료는 ' + old + '일째 새로 받지 못해 ' + dot(asOf) + ' 것이에요.' : ' 정부 혜택 자료는 ' + dot(asOf) + '에 받았어요.' : ''}</p>`;
    else if (k) { const L = k === 'home' ? home : us; b = (cut(L).map(lineHTML).join('') || `<p class="nwE">${k === 'home' ? '놓친 집 소식이 없어요.' : '새로 온 소식이 없어요.'}</p>`) + more(L); }
    else b = '<p class="nwE">모든 알림을 꺼 두었어요.</p>';
    return `<div class="nwTop"><b>알림</b><button type="button" data-nwset="1">알림 고르기</button></div>${on.length > 1 ? `<div class="nwTabs" role="tablist">${on.map(([x, t]) => `<button type="button" role="tab" data-nwk="${x}" aria-selected="${x === k}">${t}${N[x] ? `<i>${N[x]}</i>` : ''}</button>`).join('')}</div>` : ''}${b}`;
  }
  const count = o => { const off = o.st?.off || []; return (off.includes('gain') ? 0 : gains(o.me, o.st, o.today, o.more).on.filter(r => r.fresh).length) + (off.includes('home') ? 0 : o.home.filter(r => r.fresh).length) + (off.includes('us') ? 0 : o.us.filter(r => r.fresh).length); };

  // 혜택 한 장. peer: 상대의 판정(보이게 해 둔 때만)
  function pensionHTML(me, f) {
    if (me.inc == null) return '<p class="nwSub">위에서 연봉을 알려 주시면 바로 계산해 드려요.</p>';
    const o = { inc: me.inc, pen: pos(f.pen), irp: pos(f.irp), add: pos(f.add), tax: f.tax === '' || f.tax == null ? null : pos(f.tax) }, r = pension(o);
    const why = { pen: '중간에 꺼낼 수 있어요. 공제받은 돈은 꺼낼 때 세금 16.5%를 내요.', irp: '정해진 사유에만 꺼낼 수 있어요. 무주택자가 집을 살 때는 돼요. 주식 같은 위험한 상품은 70%까지만 담아요.', mix: '연금저축을 600만 원까지 채우고 나머지만 개인형 퇴직연금에 넣어요.' };
    // 한도 안이면 나눠 넣기는 연금저축에만 넣는 것과 같아 줄을 하나 줄인다.
    const W = r.ways.filter(w => w.id !== 'mix' || w.i > 0), best = Math.max(...W.map(w => w.more)), same = W.filter(w => Math.abs(w.more - best) < .05), pick = W.find(w => w.id === 'mix') || W[0];
    const tip = !o.add || best <= 0 ? '' : W.length === 2 && same.length === 2 ? '돌려받는 돈은 같아요. 중간에 꺼내기 쉬운 쪽은 연금저축이에요.' : pick.id === 'mix' && same.includes(pick) ? '나눠 넣으면 가장 많이 돌려받고, 퇴직연금에만 넣는 것보다 꺼내기도 쉬워요.' : '';
    return `<p class="nwRow"><span>지금까지 돌려받을 돈</span><b>${man(r.now.got)}</b></p><p class="nwRow"><span>올해 더 공제받을 수 있는 한도</span><b>${man(r.room)}</b></p>${r.now.capped ? '<p class="nwSub">낼 세금이 적어 여기까지예요. 더 넣어도 늘지 않아요.</p>' : ''}
    ${o.add ? (tip ? `<p class="nwTip">${tip}</p>` : '') + W.map(w => `<div class="nwWay${W.length > 2 && w === pick && same.includes(w) ? ' top' : ''}"><div><span>${w.n}</span><b>+${man(w.more)}</b></div><p>${w.id === 'mix' ? `연금저축 ${man(w.p)}, 퇴직연금 ${man(w.i)}. ` : ''}${why[w.id]}${w.waste ? ` ${man(w.waste)}은 한도를 넘어 공제받지 못해요.` : w.capped ? ' 낼 세금이 적어 여기까지예요.' : ''}</p></div>`).join('') : `<p class="nwSub">더 넣을 돈을 적으면 세 가지 방법을 견줘 드려요.</p>`}`;
  }
  // 비어 있거나 틀린 값 하나를 그 자리에서 묻는다. 저장은 앱 본문이 늘 쓰던 자리(내 조건)에 한다.
  function askHTML(k) {
    const two = (q, a) => `<div class="nwAsk"><b>${q}</b><div class="nwBt">${a.map(([v, t]) => `<button type="button" data-nwans="${v}">${t}</button>`).join('')}</div></div>`;
    if (k === 'first') return two('집을 산 적이 있나요?', [['first:y', '없어요'], ['first:n', '있어요']]);
    if (k === 'noHome') return two('지금 집이 있나요?', [['hold:none', '없어요'], ['hold:keep', '있어요']]);
    return `<form class="nwAsk" data-nwask="${k === 'age' ? 'birth' : 'inc'}" novalidate><b>${k === 'age' ? '생년월일이 언제예요?' : '세전 연봉이 얼마예요?'}</b><div class="nwBt">${k === 'age' ? '<input type="date" name="v" min="1920-01-01" aria-label="생년월일">' : '<input name="v" inputmode="numeric" autocomplete="off" placeholder="예: 4800" aria-label="세전 연봉 만원">'}<button class="on">저장하기</button></div></form>`;
  }
  function sheet(x, me, s, today, f = {}, peer = null) {
    const j = judge(x, me), due = dueOf(x, today), n = due ? gap(today, due) : null, nx = next(x, today), ck = (i, t) => `<button type="button" class="nwCk" role="checkbox" data-nwck="${i}" aria-checked="${!!s.d?.includes(i)}"><i aria-hidden="true">${s.d?.includes(i) ? '✓' : ''}</i><span>${esc(t)}</span></button>`;
    const num = (k, t, sub, ph) => `<label><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><span><input inputmode="numeric" autocomplete="off" data-nwf="${k}" value="${esc(f[k] ?? '')}" placeholder="${ph || 0}"><em>만</em></span></label>`;
    return `<div class="nwP nwD"><h2 class="nwBig ${j.v}">${V[j.v]}</h2><p>${esc(j.why)}${j.v === 'check' && x.limit ? '. ' + esc(x.limit) : ''}</p>
    ${f.fix || j.ask ? askHTML(f.fix || j.ask) : ''}
    <details${f.fix ? ' open' : ''}><summary>무엇으로 판정했는지 보기</summary>${j.rows.map(r => `<button type="button" class="nwRow" data-nwfix="${r.k}"><span>${esc(r.t)}</span><b class="${r.ok === false ? 'x' : ''}">${esc(r.mine || '적지 않음')}</b></button>`).join('')}${peer ? `<p class="nwRow"><span>${esc(peer.n)}</span><b>${peer.v ? V[peer.v] : '보이지 않게 해 두었어요'}</b></p>` : ''}<p class="nwS">틀린 것은 누르면 고칠 수 있어요.${x.need.some(c => c.one) ? ' 신혼부부는 둘 중 한 사람의 소득으로 봐요.' : ''}</p></details>
    <h3>언제</h3><p>${due ? `<b>${dot(due)}까지</b> · ${left(n)}` : x.open ? `<b>${dot(x.open)}부터</b>` : esc(x.openSay || '늘 받아요')}</p>${x.dueSay ? `<p class="nwSub">${esc(x.dueSay)}</p>` : ''}${x.gone ? '<p>정부 자료에서 빠졌어요. 끝났을 수 있으니 정부24에서 확인하세요.</p>' : x.chg ? `<p><b>${dot(x.chg.at)}에 ${esc(x.chg.what)} 바뀜</b>${x.chg.was ? ` · 전에는 ${esc(x.chg.was)}` : ''}</p>` : ''}
    <div class="nwBt">${s.done ? '<button type="button" class="w" data-nww="undo">신청했어요 ✓ 되돌리기</button>' : s.w === 'n' ? '<button type="button" class="w" data-nww="">관심 없어요 ✓ 되돌리기</button>' : s.w === 'y' ? `<button type="button" class="on" data-nww="done">${x.tool === 'pension' ? '다 넣었어요' : '신청했어요'}</button><button type="button" data-nww="">그만 챙기기</button>` : '<button type="button" class="on" data-nww="y">관심 있어요</button><button type="button" data-nww="n">관심 없어요</button>'}</div>
    ${s.w === 'y' && !s.done ? `<p class="nwS">${nx.length ? '다음 알림: ' + nx.slice(0, 2).map(d => md(d[0]) + '(' + d[1] + ')').join(', ') : x.gov ? '기한이나 조건이 바뀌면 알려 드려요.' : '날짜가 나오면 바로 알려 드려요.'}</p>` : ''}
    ${x.tool === 'pension' ? `<h3>어떻게 하면 더 좋은지</h3>${num('pen', '올해 연금저축에 넣은 돈')}${num('irp', '올해 개인형 퇴직연금에 내가 넣은 돈', '회사가 넣어 준 돈은 빼요')}${num('add', '더 넣을 수 있는 돈')}${num('tax', '낼 세금', "작년 원천징수영수증의 '결정세액'. 몰라도 돼요", '몰라요')}<div data-nwout aria-live="polite">${pensionHTML(me, f)}</div>${me.sme ? '<p class="nwS">중소기업 청년 감면을 받으면 낼 세금이 적어서 돌려받을 돈도 적을 수 있어요. 낼 세금을 적으면 바로 맞춰요.</p>' : ''}` : `<h3>무엇을 받는지</h3><p>${esc(x.gain(me))}</p>`}
    ${x.who ? `<h3>받을 수 있는 사람</h3><p>${esc(x.who)}</p>` : ''}${x.how ? `<h3>신청 방법</h3><p>${esc(x.how)}</p>` : ''}
    ${x.todo.length ? `<h3>할 일</h3>${x.todo.map((t, i) => ck('t' + i, t)).join('')}` : ''}
    <h3>필요한 서류</h3>${x.noDocs ? `<p>${esc(x.docs[0] || '정부24의 신청 방법에서 확인하세요.')}</p>` : x.docs.map((t, i) => ck('d' + i, t)).join('')}
    ${x.care.length ? `<h3>주의할 점</h3><ul>${x.care.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${x.go ? `<a class="nwGo" href="${x.go[1]}" target="_blank" rel="noopener">${esc(x.go[0])}</a>` : ''}
    <p class="nwS">${dot(x.at)} 확인 · ${x.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}${x.seen ? '<br>' + esc(x.seen) : ''}<br>예상이에요. 실제로 되는지는 신청하는 곳에서 정해요. 적은 것은 나만 볼 수 있어요.</p></div>`;
  }
  return { ITEMS, V, KINDS, byId, gov, dueOf, judge, phase, keyOf, when, next, gains, pension, back, panel, count, sheet, pensionHTML, style, gap, plus, pos };
});
