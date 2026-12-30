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
  const monthEnd = (s, n) => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) + n, 0)).toISOString().slice(0, 10);   // n달 뒤의 말일
  // 군 복무로 뺄 만큼 생일을 늦춘다. 혜택마다 한도(해)가 달라 cap을 따로 받는다. 끝난 날까지 센다.
  const milDays = m => m?.a && m?.b && m.b >= m.a ? gap(m.a, m.b) + 1 : 0;
  const yearsOn = (d, n) => { const t = (+d.slice(0, 4) + n) + d.slice(4); return t.slice(5) === '02-29' && new Date(t).getUTCDate() !== 29 ? t.slice(0, 5) + '02-28' : t; };
  const shift = (birth, m, cap) => { const a = plus(birth, milDays(m)), b = yearsOn(birth, cap); return a < b ? a : b; };
  const ageAt = (birth, d) => +d.slice(0, 4) - +birth.slice(0, 4) - (d.slice(5) < birth.slice(5) ? 1 : 0);
  const man = n => (Math.round(n * 10) / 10).toLocaleString('ko-KR') + '만 원';

  // ── 혜택 자료. 공식 글에서 확인한 것만 싣고, 확인한 날(at)과 출처를 함께 둔다. ──
  // need: 조건. age 만 나이, inc 한 해 총급여(만 원), noHome 무주택, first 집을 산 적 없음, tax 낼 세금이 있음
  // draft: 세부 조건이 확정되기 전. 조건이 다 맞아도 "해당돼요"라고 하지 않는다.
  // open·due: 날짜(YYYY-MM-DD). 모르면 비우고 openSay에 공식 글이 말한 만큼만 적는다. yearly면 해마다 그 날.
  const ITEMS = [
    {
      id: 'pension', one: '낸 세금까지만 돌려받고, 중간에 깨면 세금 16.5%를 내요.', n: '연금저축·퇴직연금 세액공제', yearly: '12-31', dueSay: '넣으면 올해 연말정산에 들어가요', tool: 'pension', at: '2026-12-29',
      gain: me => me.inc > 0 ? '최대 ' + man(900 * rate(me.inc)) + ' 돌려받아요' : '최대 148.5만 원 돌려받아요',
      need: [{ k: 'tax' }],
      todo: ['올해 이미 넣은 돈 확인하기', '금융회사에 마감 날 몇 시까지 받는지 묻기', '올해 안에 넣기', '1월 연말정산 자료에 넣은 돈이 떴는지 보기'],
      docs: ['새로 열 때: 신분증', '개인형 퇴직연금을 새로 열 때: 소득이 있다는 확인(금융회사마다 달라요)', '연말정산 때: 연금납입확인서(간소화 자료에 뜨면 따로 안 내도 돼요)'],
      care: ['12월 31일은 금융회사마다 일찍 끝날 수 있어요.', '세금을 덜 낸 사람은 낸 세금까지만 돌려받아요.', '집 살 돈이면 먼저 따져 보세요. 공제받은 돈과 불어난 돈은 중간에 꺼낼 때 16.5%를 세금으로 내요.'],
      go: ['연금저축 회사별 수수료 견주기', 'https://www.fss.or.kr/fss/lifeplan/goodsCmpr/list.do?menuNo=200961'],
      src: [['국세청 연금계좌 세액공제', 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=7875'], ['금융감독원 퇴직연금 계좌 해지 안내', 'https://www.fss.or.kr/fss/lifeplan/bnacCncltn/list.do?menuNo=200956']]
    },
    {
      id: 'hometown', one: '사는 곳이 아닌 지역에 해야 해요. 낸 세금까지만 돌려받아요.', n: '고향사랑기부 10만 원', yearly: '12-31', dueSay: '결제하면 올해 연말정산에 들어가요', at: '2026-12-29',
      gain: () => '10만 원을 세금에서 돌려받고 답례품도 받아요', need: [{ k: 'tax' }],
      todo: ['사는 곳이 아닌 지역 고르기', '올해 안에 결제하기', '답례품 고르기(기부금의 30%까지)'], docs: ['따로 준비할 서류는 없어요'], noDocs: true,
      care: ['주민등록이 된 지역에는 기부할 수 없어요.', '낸 세금이 10만 원보다 적으면 그만큼만 돌려받아요.'],
      go: ['고향사랑e음에서 기부하기', 'https://ilovegohyang.go.kr'], src: [['행정안전부 고향사랑기부제', 'https://www.mois.go.kr/frt/sub/a06/b06/hometownLovedonation/screen.do']]
    },
    {
      id: 'youth-rent', one: '빌리는 돈에 붙는 보증이에요. 조건은 바뀔 수 있어요.', n: '청년 전월세결합보증', draft: true, openSay: '시작하는 날은 아직 발표 전이에요', at: '2026-12-29',
      gain: () => '전세와 월세 대출을 최대 2억 원까지 보증(신혼 3억 원)', short: '전세·월세 대출 보증이에요', need: [{ k: 'age', max: 39 }, { k: 'noHome' }, { k: 'inc', max: 7000, one: true }],
      todo: ['시작 발표 기다리기', '계약할 집의 보증금과 월세 적어 두기', '은행에서 한도 물어보기'], docs: ['필요한 서류는 아직 발표 전이에요. 나오면 여기에 바로 채울게요'], noDocs: true,
      care: ['세부 조건은 바뀔 수 있어요.', '보증은 빌리는 돈이에요. 받는 돈이 아니에요.', '이자를 덜어 주는 것은 지방이나 소득이 낮은 청년이 먼저예요.'],
      src: [['금융위원회 2027년 예산 확정(2026.12.3)', 'https://fsc.go.kr/no010101/88308'], ['금융위원회 다섯 가지 물음과 답(2026.11.3)', 'https://fsc.go.kr/no000000?cnId=3524']], seen: '나이, 소득, 한도는 금융위원회가 인스타그램에 올린 안내 그림에서 봤어요.'
    },
    {
      id: 'youth-buy', one: '아파트는 안 돼요. 금리는 아직 정해지지 않았어요.', n: '청년미래보금자리론', draft: true, openMonth: '2027-01', openSay: '2027년 1월에 나올 예정이에요', at: '2026-12-29',
      gain: () => '4억 원 이하 빌라·오피스텔 살 때 낮은 금리 대출', limit: '아파트는 안 돼요', short: '빌라·오피스텔 살 때 대출이에요. 아파트는 안 돼요', need: [{ k: 'age', max: 39 }, { k: 'first' }, { k: 'inc', max: 7000, one: true }],
      todo: ['1월 출시 발표 확인하기', '사려는 집이 아파트가 아니고 4억 원 이하인지 보기', '보금자리론, 디딤돌대출과 금리 견주기'], docs: ['필요한 서류는 아직 발표 전이에요. 나오면 여기에 바로 채울게요'], noDocs: true,
      care: ['아파트를 사려면 지금 있는 보금자리론과 디딤돌대출을 쓰면 돼요.', '전용 85㎡ 이하 집만 돼요.', '금리는 아직 정해지지 않았어요.'],
      src: [['금융위원회 설명(2026.8.18)', 'https://fsc.go.kr/no010102/87550'], ['금융위원회 2027년 예산 확정(2026.12.3)', 'https://fsc.go.kr/no010101/88308']], seen: '나이, 소득, 집 크기는 금융위원회가 인스타그램에 올린 안내 그림에서 봤어요.'
    },
    // quiet: 급하지 않은 것. 목록에는 있지만 날짜가 다가오기 전에는 새 소식으로 세지 않는다.
    {
      id: 'sme', one: '임원이나 대표의 가족이면 안 돼요.', n: '중소기업 청년 소득세 감면', quiet: true, always: '회사에 신청', at: '2026-12-29', dueOf: me => me.join ? monthEnd(me.join, 1) : '', openSay: '취업한 달의 다음 달 말일까지 회사에 내요',
      dueSay: '취업한 달의 다음 달 말일이에요', gain: () => '소득세 90%를 5년 동안 덜 내요(한 해 200만 원까지)', short: '소득세 90%를 덜 내요', need: [{ k: 'hire' }, { k: 'prev' }], left: ['회사가 감면 업종인 중소기업인지'],
      todo: ['회사에 감면 업종인 중소기업인지 묻기', '전에 감면받은 적이 있는지 확인하기', '감면신청서를 회사에 내기'], docs: ['중소기업 취업자 소득세 감면신청서', '군 복무를 했다면 병적증명서(간부였다면 군경력증명서)'],
      care: ['취업할 때 만 34세까지예요. 군 복무 기간은 6년까지 빼 줘요. 병사, 부사관, 장교 모두 돼요.', '5년은 처음 감면받은 회사에 들어간 날부터 세요. 회사를 옮겨도 다시 시작하지 않아요.', '통관업, 가상자산, 수의업, 부동산 임대업 회사는 안 돼요(2025년 2월 28일부터 취업한 사람).', '2026년 12월 31일까지 취업한 사람까지예요.', '임원이나 대표의 가족이면 안 돼요.'],
      src: [['국세청 중소기업 취업자 소득세 감면', 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=239023'], ['생활법령 중소기업 취업 청년 감면', 'https://m.easylaw.go.kr/MOB/OnhunqnaInfoRetrieve.laf?onhunqnaAstSeq=82&onhunqueSeq=5875']], seen: '5년을 세는 법은 국세청 답변(서면-2024-법규소득-2150, 2024.12.23)에서 봤어요.'
    },
    {
      id: 'settle', one: '회사가 정한 날까지 내면 돼요.', n: '연말정산 간소화 자료 확인', quiet: true, open: '2027-01-15', until: '2027-03-10', openSay: '1월 15일에 열려요', at: '2026-12-29',
      gain: () => '빠진 공제를 챙기면 낸 세금을 더 돌려받아요', need: [{ k: 'tax' }],
      todo: ['홈택스에서 간소화 자료 받기', '연금과 기부한 돈이 빠지지 않았는지 보기', '회사가 정한 날까지 내기'], docs: ['간소화 자료', '간소화에 안 뜬 것의 영수증(월세 계약서와 이체 내역 등)'],
      care: ['내는 날은 회사마다 달라요.', '회사가 자료를 한꺼번에 받는 곳이면 1월 19일까지 홈택스에서 동의해야 해요.'],
      go: ['홈택스 열기', 'https://www.hometax.go.kr'], src: [['국세청 연말정산 안내(2026.12.16)', 'https://www.nts.go.kr/nts/na/ntt/selectNttInfo.do?nttSn=1356780']]
    },
    {
      id: 'rent', one: '한 해 낸 월세 1,000만 원까지만 쳐 줘요.', n: '월세 세액공제', quiet: true, open: '2027-01-15', until: '2027-03-10', openSay: '연말정산 때 내요', at: '2026-12-29',
      gain: me => me.inc != null ? '낸 월세의 ' + (me.inc <= 5500 ? 17 : 15) + '%, 최대 ' + man(1000 * (me.inc <= 5500 ? .17 : .15)) : '낸 월세의 15~17%를 돌려받아요', need: [{ k: 'rent' }, { k: 'noHome' }, { k: 'inc', max: 8000 }], left: ['집이 85㎡ 이하나 기준시가 4억 원 이하인지, 전입신고를 했는지'],
      todo: ['전입신고한 주소와 계약서 주소가 같은지 보기', '한 해 낸 월세 이체 내역 받기', '연말정산 때 회사에 내기'], docs: ['주민등록등본', '임대차계약서 사본', '월세를 보낸 이체 내역'],
      care: ['한 해 낸 월세 1,000만 원까지만 쳐 줘요.', '낸 세금까지만 돌려받아요.'],
      src: [['국세청 월세 세액공제 안내', 'https://www.nts.go.kr/nts/cm/cntnts/cntntsView.do?mi=40613&cntntsId=239025']]
    },
    {
      id: 'dream', one: '이미 당첨된 통장은 바꿀 수 없어요.', n: '청년주택드림 청약통장', quiet: true, always: '늘 받아요', at: '2026-12-29', openSay: '은행에서 늘 받아요', gain: () => '금리 최고 연 4.5%, 소득공제 한 해 120만 원까지', short: '금리 최고 연 4.5%, 소득공제도 돼요', need: [{ k: 'age', max: 34, mil: 6 }, { k: 'noHome' }, { k: 'inc', max: 7000, min: 1 }], left: ['지금 있는 청약통장을 바꿀 수 있는지'],
      todo: ['지금 쓰는 청약통장 종류 보기', '은행에서 가입하거나 바꾸기', '연말정산 때 소득공제 신청하기'], docs: ['신분증', '지난해 소득을 보여 주는 서류(소득확인증명서 등)', '무주택확약서(은행에서 써요)', '군 복무로 나이를 뺄 때: 병적증명서(간부였다면 군경력증명서)'],
      care: ['이미 당첨된 통장은 바꿀 수 없어요.', '금리는 2년 넘게 둘 때 가장 높아요.', '소득 기준은 2026년 10월에 5,000만 원에서 7,000만 원으로 넓힌다고 발표했어요. 은행에서 한 번 더 확인하세요.'],
      src: [['국토교통부 청년주택드림 청약통장', 'https://www.molit.go.kr/2024dreamaccount/main.jsp']], seen: '군 복무를 6년까지 빼 준다는 것은 하나은행 상품 안내(2026.1.1)에서 봤어요.'
    },
    {
      id: 'future', one: '가구 소득도 함께 봐요. 3차 조건은 바뀔 수 있어요.', n: '청년미래적금 3차 모집', quiet: true, draft: true, at: '2026-12-29', openSay: '2027년에 모집할 예정이고, 날짜는 아직 발표 전이에요', gain: () => '3년 적금에 정부가 돈을 보태고 이자에 세금이 없어요', short: '정부가 돈을 보태는 3년 적금이에요', need: [{ k: 'age', max: 34, mil: 6 }, { k: 'inc', max: 7500, min: 1 }],
      todo: ['모집 날짜 발표 기다리기', '은행 앱에서 신청하기'], docs: ['전산으로 확인해서 따로 낼 서류는 없어요. 요청받으면 가족관계증명서나 중소기업확인서를 내요'], noDocs: true,
      care: ['가구 소득도 함께 봐요(중위소득 200% 이하).', '총급여가 6,000만 원을 넘으면 정부가 보태는 돈은 없고 세금만 없어요.', '3차 조건은 바뀔 수 있어요.'],
      src: [['금융위원회 2차 모집 안내(2026.9.30)', 'https://fsc.go.kr/no010101/87820']]
    },
    // only: 해당될 수 있는 사람에게만 목록에 둔다. 기한이 지난 것(전직지원금 6개월, 직업능력개발 교육비 3년)은 된다고 하지 않는다.
    {
      id: 'vet', one: '교육을 신청하기 전에 센터에 먼저 등록해야 해요.', n: '제대군인 교육비 지원', quiet: true, always: '늘 받아요', at: '2026-12-29', only: me => me.vet >= 5, openSay: '제대군인지원센터에서 늘 받아요', gain: () => '전문 교육비를 한 과정에 120만 원까지, 평생 세 과정', short: '전문 교육비를 한 과정에 120만 원까지 줘요',
      need: [{ k: 'vet' }], left: ['지금 직장에 다녀도 되는지'], who: '장교, 준사관, 부사관으로 5년 넘게 복무하고 전역한 사람',
      todo: ['제대군인지원센터에 전화하기(1666-9279)', '센터 누리집에 가입하고 보훈청에 등록하기', '듣고 싶은 교육 고르기'], docs: ['필요한 서류는 센터에서 알려 줘요'], noDocs: true,
      care: ['교육비의 10%는 내가 내요. 새 기술 분야는 180만 원까지예요.', '취업과 창업 상담도 함께 받을 수 있어요.', '전직지원금은 전역하고 6개월 안, 직업능력개발 교육비는 3년 안에만 받아요.', '나라 대출과 주택 우선 공급은 10년 넘게 복무한 사람만 돼요.'],
      go: ['제대군인지원센터 열기', 'https://www.vnet.go.kr'], src: [['국가보훈부 교육훈련지원', 'https://mpva.go.kr/mpva/contents.do?key=138'], ['국가보훈부 대상요건', 'https://www.mpva.go.kr/mpva/contents.do?key=136']]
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
  const dueOf = (x, today) => x.due || (x.mine || '') || (x.yearly ? (t => t < today ? (+today.slice(0, 4) + 1) + '-' + x.yearly : t)(today.slice(0, 4) + '-' + x.yearly) : '');

  // ── 나에게 해당되는지. me: {age, inc, noHome, first, reg}. 모르는 값은 null ──
  const V = { yes: '해당돼요', check: '이것만 확인하면 돼요', no: '안 돼요' };
  const ASK = { age: '생년월일', inc: '연봉', tax: '연봉', noHome: '집이 있는지', rent: '월세로 사는지', hire: '입사한 날', mil: '군 복무 기간', prev: '전에 이 감면을 받았는지', first: '집을 산 적이 있는지' };
  // 무엇을 알려 주면 되는지까지 적는다.
  const sayV = j => j.v === 'check' && ASK[j.ask] ? ASK[j.ask] + '만 적으면 해당되는지 나와요' : V[j.v];
  function cond(c, me) {
    if (c.k === 'age') { const t = c.min && c.max < 120 ? '만 ' + c.min + '~' + c.max + '세' : c.min ? '만 ' + c.min + '세 이상' : '만 ' + c.max + '세 이하'; if (me.age == null) return { ok: null, t }; const a = c.mil && me.birth && me.today && milDays(me.mil) ? ageAt(shift(me.birth, me.mil, c.mil), me.today) : me.age, over = me.age > c.max;
      // 군 복무를 빼면 될 수도 있는 나이는 복무 기간부터 묻는다.
      if (c.mil && over && !me.mil && me.age <= c.max + c.mil) return { ok: null, ask: 'mil', t, mine: '만 ' + me.age + '세' };
      return { ok: a <= c.max && me.age >= (c.min ?? 19), t, mine: '만 ' + me.age + '세' + (over && a !== me.age ? ', 군 복무 빼면 만 ' + a + '세' : '') }; }
    if (c.k === 'rent') return { ok: me.rent ?? null, t: '월세로 사는 사람', mine: me.rent == null ? '' : me.rent ? '월세' : '월세 아님' };
    // 취업한 날의 나이. 군 복무는 6년까지 빼 준다(조세특례제한법 시행령 제27조).
    if (c.k === 'hire') {
      const t = '취업할 때 만 34세 이하'; if (me.hire == null) return { ok: null, t, ask: me.join && !me.birth ? 'age' : 'hire' };
      if (me.hire > 34 && me.hire <= 40 && !me.mil) return { ok: null, ask: 'mil', t, mine: '만 ' + me.hire + '세' };
      const a = me.hire > 34 && me.birth && me.join && milDays(me.mil) ? ageAt(shift(me.birth, me.mil, 6), me.join) : me.hire;
      return { ok: a <= 34, t, mine: '만 ' + me.hire + '세' + (a !== me.hire ? ', 군 복무 빼면 만 ' + a + '세' : '') };
    }
    // 전에 받은 적이 있으면 처음 감면받은 날부터 5년이 되는 달까지만 남는다. 회사를 옮겨도 다시 시작하지 않는다.
    if (c.k === 'prev') {
      const t = '감면 기간 5년', p = me.prev, from = p === 'n' ? me.join : p; if (!from) return { ok: null, t };
      const end = monthEnd(yearsOn(from, 5), 0), say = +end.slice(0, 4) + '년 ' + +end.slice(5, 7) + '월까지'; return { ok: end >= (me.today || from), t, mine: say, end: say, no: '처음 감면받은 때부터 5년이 ' + say.replace('까지', '') + '에 끝났어요' };
    }
    if (c.k === 'vet') return { ok: me.vet >= 5, t: '장교, 준사관, 부사관으로 5년 넘게 복무', mine: me.vet ? Math.floor(me.vet) + '년 복무' : '' };
    if (c.k === 'inc') return me.inc == null ? { ok: null, t: '한 해 소득 ' + c.max.toLocaleString('ko-KR') + '만 원 이하' } : { ok: me.inc <= c.max && me.inc >= (c.min || 0), t: '한 해 소득 ' + c.max.toLocaleString('ko-KR') + '만 원 이하', mine: me.inc.toLocaleString('ko-KR') + '만 원' };
    if (c.k === 'tax') return me.inc == null ? { ok: null, t: '낼 세금이 있는 사람' } : { ok: me.inc > 0, t: '낼 세금이 있는 사람', mine: me.inc > 0 ? '연봉 ' + me.inc.toLocaleString('ko-KR') + '만 원' : '소득 없음' };
    if (c.k === 'noHome') return { ok: me.noHome ?? null, t: '무주택', mine: me.noHome == null ? '' : me.noHome ? '무주택' : '집 있음' };
    if (c.k === 'first') return { ok: me.first ?? null, t: '처음 집을 사는 사람', mine: me.first == null ? '' : me.first ? '산 적 없음' : '산 적 있음' };
    return { ok: null, t: '' };
  }
  function judge(x, me) {
    const rows = x.need.map(c => ({ k: c.k, ...cond(c, me) })), bad = rows.find(r => r.ok === false), un = rows.filter(r => r.ok === null);
    if (bad) return { v: 'no', why: bad.no || bad.t + '만 돼요 · 나는 ' + bad.mine, rows };
    if (un.length) return { v: 'check', why: ASK[un[0].ask || un[0].k] + '만 알려 주시면 바로 나와요', ask: un[0].ask || un[0].k, rows };
    if (x.draft) return { v: 'check', wait: true, why: '지금 나온 조건에는 맞아요. 확정되면 다시 알려 드려요', rows };
    if (!x.gov && x.left) return { v: 'check', why: (x.id === 'sme' ? '나이는 맞고(' + rows[0].mine + '), ' + rows[1].end + ' 받아요. ' : '') + x.left.join(', ') + '만 확인하면 돼요', rows };
    if (x.gov) return { v: 'check', why: x.left.length ? x.left.join(', ') + '만 확인하면 돼요' : '대상 글만 확인하면 돼요', rows };
    return { v: 'yes', why: x.need.length ? rows.map(r => r.mine).filter(Boolean).join(' · ') : '누구나 받을 수 있어요', rows };
  }

  // ── 언제 다시 알릴지 ──
  // 고르기 전: 처음 한 번, 마감 3일 전부터 한 번 더. 관심 있어요: 열리기 7일 전, 열린 날, 마감 7일·3일·하루 전과 마감 날. 신청했거나 관심 없으면 멈춘다.
  // 해마다 오는 혜택은 지난해에 신청했다고 한 것을 새해에는 다시 챙긴다.
  const stOf = (st, id, x, today) => { const s = st?.i?.[id] || {}; return x?.yearly && s.done && new Date(s.done + 324e5).getUTCFullYear() < +dueOf(x, today).slice(0, 4) ? { ...s, done: 0, d: [] } : s; };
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
    if (o != null && o <= 7 && o > -14) return o > 0 ? 'soon' : 'open';
    if (n != null && n <= 3) return 'last';
    return (x.quiet && !(n != null && n <= 35)) || (x.yearly && n > 60) ? '' : 'new';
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
    return x.openMonth ? +x.openMonth.slice(5) + '월 예정' : x.always || (x.openSay ? '시작 전' : '늘 받아요');
  }
  // 다음에 알릴 날들. 화면에 그대로 적어, 언제 다시 울릴지 알게 한다.
  function next(x, today) {
    const due = dueOf(x, today), L = [];
    if (x.open) L.push([plus(x.open, -7), '열리기 일주일 전'], [x.open, '열리는 날']);
    if (due) L.push([plus(due, -7), '마감 일주일 전'], [plus(due, -3), '마감 사흘 전'], [plus(due, -1), '마감 하루 전'], [due, '마감 날']);
    return L.filter(d => d[0] > today || d[0] === due && due >= today).sort((a, b) => a[0] < b[0] ? -1 : 1);
  }
  // 입사한 날처럼 내 정보로 정해지는 마감을 채운다. 이미 지난 마감은 쓰지 않는다.
  const own = (x, me, today) => { if (!x.dueOf) return x; const d = x.dueOf(me); return { ...x, mine: d && d >= today ? d : '' }; };
  // 혜택 갈래의 목록. 급한 것, 해당되는 것이 먼저다.
  // more: 정부·동네 혜택 가운데 챙기는 것과 새로 생긴 것(gov로 만든 것)
  function gains(me, st, today, more) {
    const L = [...ITEMS.filter(x => !(x.until && today > x.until) && (!x.only || x.only(me))).map(x => own(x, me, today)), ...(more || [])].map(x => { const s = stOf(st, x.id, x, today), j = judge(x, me), due = dueOf(x, today), key = keyOf(x, s, today); return { x, s, j, due, n: due ? gap(today, due) : null, key, fresh: !!key && (key.indexOf('keep') !== 0 || !!x.chg && s.w === 'y') && j.v !== 'no' && s.seen !== key }; });
    const R = { yes: 0, check: 1, no: 2 }, up = r => r.fresh && (r.x.gov || r.x.chg) ? 1 : 0, by = (a, b) => (a.n ?? 999) > 35 && (b.n ?? 999) > 35 && up(b) - up(a) || ((a.n ?? 999) > 35 && (b.n ?? 999) > 35 ? R[a.j.v] - R[b.j.v] || (b.s.w === 'y') - (a.s.w === 'y') : (a.n ?? 999) - (b.n ?? 999) || R[a.j.v] - R[b.j.v]);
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
.nwP .nwTabs{display:flex;gap:20px;border-bottom:1px solid #EFEBE8;margin-bottom:4px}.nwP .nwTabs button{display:block;white-space:nowrap;border:0!important;text-align:center;min-height:44px;font-size:16px;color:#716B67}.nwP .nwTabs button[aria-selected=true]{color:#1D1B1A;font-weight:700;box-shadow:inset 0 -2px #1D1B1A}.nwP .nwTabs i{font-style:normal;color:#CF3419;font-weight:700;margin-left:4px}
.nwP .nwIt{display:block;width:100%;padding:14px 0;border-bottom:1px solid #EFEBE8}.nwP .nwL1{display:flex;justify-content:space-between;gap:12px;font-size:14px}.nwP .nwV{font-weight:700;color:#716B67}.nwP .nwV.yes{color:#CF3419}.nwP .nwV.check{color:#1D1B1A}.nwP .nwW{color:#716B67;flex:none}.nwP .nwW.hot{color:#CF3419;font-weight:700}
.nwP .nwIt strong{display:block;font-size:16px;font-weight:700;line-height:1.4;margin-top:2px}.nwP .nwIt small{display:block;font-size:14px;color:#716B67;line-height:1.45;margin-top:2px}
.nwP .nwPick{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:0 0 14px;margin-top:-2px;border-bottom:1px solid #EFEBE8}.nwP .nwIt[aria-expanded=true]{border-bottom:0;padding-bottom:10px}.nwP .nwPick button{display:flex;align-items:center;justify-content:center;text-align:center;min-height:46px;border-radius:12px;background:#F7F4F2;font-size:14px;font-weight:700;padding:0;white-space:nowrap}.nwP .nwPick .on{background:#CF3419;color:#fff}.nwP .nwPick.two{grid-template-columns:1fr 1fr}
.nwP .nwUndo{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:6px 0;border-bottom:1px solid #EFEBE8;font-size:15px;color:#716B67}.nwP .nwUndo button{flex:none;min-height:44px;padding:0 4px;font-size:15px;font-weight:700;color:#1D1B1A;text-decoration:underline}
.nwP .nwMore{display:block;width:100%;min-height:44px;font-size:15px;color:#716B67}.nwP details summary{min-height:44px;display:flex;align-items:center;font-size:15px;color:#716B67;cursor:pointer;list-style:none}.nwP details summary::-webkit-details-marker{display:none}.nwP details summary::after{content:"";width:7px;height:7px;border:solid #716B67;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin-left:8px}.nwP details[open]>summary::after{transform:rotate(-135deg)}
.nwP .nwE{font-size:15px;color:#716B67;padding:18px 0;margin:0}.nwP .nwS{font-size:13px;color:#716B67;line-height:1.5;margin:10px 0 0}.nwP .nwS a{color:#716B67;text-decoration:underline}
.nwP .nwSet{display:flex;align-items:center;justify-content:space-between;min-height:48px;font-size:16px;width:100%}.nwP .nwSet i{flex:none;width:44px;height:26px;border-radius:13px;background:#D9D4D0;position:relative}.nwP .nwSet i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff}.nwP [aria-checked=true] i{background:#CF3419}.nwP [aria-checked=true] i::after{left:21px}
.nwD{padding:4px 20px 28px}.nwD .nwBig{padding:0;border:0;background:none;font-size:22px;font-weight:700;line-height:1.35;margin:4px 0 4px}.nwD .nwBig.yes{color:#CF3419}.nwD p{font-size:15px;line-height:1.55;margin:0}.nwD .nwSub{color:#716B67}.nwD h3{color:#1D1B1A;font-size:18px;font-weight:700;margin:28px 0 6px;padding:0;border:0;background:none}
.nwD .nwAsk{margin-top:14px;padding:14px;border-radius:12px;background:#F7F4F2}.nwD .nwAsk>b{font-size:16px;font-weight:700}.nwD .nwAsk .nwBt{margin-top:10px}.nwD .nwAsk .nwBt button{background:#fff}.nwD .nwAsk .nwBt .on{background:#CF3419}.nwD .nwAsk input{padding:0 12px;height:50px;text-align:left}
.nwD .nwRow{width:100%;display:flex;justify-content:space-between;gap:12px;font-size:15px;min-height:36px;align-items:center;margin:0}.nwD .nwRow b{font-weight:700;text-align:right}.nwD .nwRow b.nwNo{color:#CF3419}
.nwD .nwCk{display:flex;align-items:center;justify-content:flex-start;gap:12px;width:100%;min-height:48px;font-size:15px;line-height:1.45}.nwD .nwCk i{flex:none;width:22px;height:22px;border-radius:50%;border:1.5px solid #BDB6B1;box-sizing:border-box;display:grid;place-items:center;font-style:normal;font-size:13px;color:#fff}.nwD .nwCk[aria-checked=true] i{background:#CF3419;border-color:#CF3419}.nwD .nwCk[aria-checked=true] span{color:#716B67}
.nwD ul{margin:0;padding:0;list-style:none}.nwD li{font-size:15px;line-height:1.55;padding:5px 0 5px 14px;position:relative}.nwD li::before{content:"";position:absolute;left:2px;top:14px;width:4px;height:4px;border-radius:50%;background:#716B67}
.nwD .nwBt{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:18px}.nwD .nwBt button,.nwD .nwGo{display:flex;align-items:center;justify-content:center;text-align:center;min-height:50px;border-radius:12px;font-size:16px;font-weight:700;background:#F7F4F2;color:#1D1B1A;text-decoration:none;box-sizing:border-box;padding:0 10px}.nwD .nwBt .on{background:#CF3419;color:#fff}.nwD .nwBt .w{grid-column:1/-1}.nwD .nwGo{margin-top:14px;width:100%}
.nwD label{display:grid;grid-template-columns:1fr 128px;align-items:center;gap:12px;min-height:54px;font-size:15px}.nwD label small{display:block;font-size:13px;color:#716B67;line-height:1.4}.nwD label span+span{position:relative;display:block}.nwD input{font:inherit;font-size:16px;width:100%;height:46px;border:1px solid #DFD9D5;border-radius:12px;background:#fff;color:#1D1B1A;padding:0 40px 0 12px;text-align:right;box-sizing:border-box}.nwD label em{position:absolute;right:12px;top:0;line-height:46px;font-style:normal;font-size:14px;color:#716B67}
.nwD .nwTip{font-weight:700;margin:16px 0 0}.nwD .nwLead{display:flex;justify-content:space-between;gap:12px;font-size:15px}.nwD .nwHero{font-size:24px!important;font-weight:700!important;line-height:1.35!important;margin:10px 0 0!important;padding:0!important;border:0!important}.nwD .nwHero span{display:block;font-weight:700}.nwD .nwHero b{font-weight:700}.nwD .nwHero span+b{color:#CF3419}.nwD .nwOne{color:#716B67;margin-top:10px}
.nwD .nwRange{display:block;height:44px;margin:8px 0 0;padding:0;border:0;background:none;accent-color:#CF3419;touch-action:pan-y}.nwD .nwEnds{display:flex;justify-content:space-between;font-size:13px;color:#716B67;margin-top:-6px}
.nwD .nwGo{width:100%;margin-top:16px}.nwD .nwGo.on{background:#CF3419;color:#fff}.nwD .nwLink{display:flex;align-items:center;min-height:44px;font-size:15px;color:#1D1B1A;text-decoration:underline}.nwD [hidden]{display:none}
.nwD .nwFolds{margin-top:16px}.nwP details{margin:0!important;padding:0!important;border:0!important;background:none!important}.nwD .nwFolds>details{border-top:1px solid #EFEBE8!important}.nwD .nwFolds>details>summary{justify-content:space-between;color:#1D1B1A}.nwD .nwFolds>details[open]{padding-bottom:12px!important}
.nwD .nwActs{display:flex;justify-content:center;gap:8px;border-top:1px solid #EFEBE8;padding-top:4px}.nwD .nwActs button{min-height:44px;padding:0 10px;font-size:14px;color:#716B67;text-align:center}.nwD .nwAt{text-align:center;margin-top:0}.nwD .nwPast{opacity:.45}.nwD .nwInfo{align-items:flex-start;padding:6px 0}.nwD .nwInfo span{flex:none}.nwD .nwInfo b{font-weight:400}.nwD .nwWay{padding:12px 0;border-bottom:1px solid #EFEBE8}.nwD .nwWay div{display:flex;justify-content:space-between;gap:12px;font-size:16px;font-weight:700}.nwD .nwWay div b{font-weight:700;flex:none;white-space:nowrap}.nwD .nwWay.top div b{color:#CF3419}.nwD .nwWay p{font-size:14px;color:#716B67;margin-top:2px}
@media(max-width:359px){.nwP .nwTabs{gap:12px}.nwP .nwTabs button{font-size:14px}.nwD label{grid-template-columns:1fr 104px}}`;
  function style(doc) {
    if (doc.getElementById('nwCss')) return;
    const s = doc.createElement('style'); s.id = 'nwCss';
    // 앱의 겹친 모양 규칙보다 앞서도록 무게만 더한다. perks.js와 같은 방법이다.
    s.textContent = CSS.replace(/([^{},]+)(?=[,{])/g, m => m.trim().replace(/(::[\w-]+)?$/, ':not(#_):not(#__):not(#___)$1')); doc.head.append(s);
  }
  const KINDS = [['gain', '혜택'], ['home', '청약·집'], ['us', '좋아요·데이트']];
  const FIRST = 4;
  // 목록의 한 줄: 되면 얼마인지와 무엇을 보고 판정했는지, 아직이면 무엇이 남았는지, 안 되면 까닭
  const line = (r, me) => r.j.v === 'no' ? r.j.why : r.j.v === 'yes' ? r.x.gain(me) + (r.j.why ? ' · ' + r.j.why + ' 기준' : '') : r.x.gov ? govLine(r) : (r.x.short || r.x.gain(me)).replace(/\.?$/, '. ') + (r.j.wait ? '조건은 맞고 확정 발표만 남았어요' : r.j.why);
  const cut = (t, n) => t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t;
  const govLine = r => paperLeft(r) || cut(r.x.short, 30) + (r.x.short ? '. ' : '') + r.j.why;
  // 마감이 이레 안인데 서류가 남았으면 그것부터 말한다.
  const paperLeft = r => { const n = r.s.w === 'y' && r.x.gov && !r.x.noDocs && r.n != null && r.n <= 7 ? r.x.docs.filter((d, i) => !(r.s.d || []).includes('d' + i)).length : 0; return n ? '서류 ' + n + '개 남았어요' : ''; };
  // 줄을 누르면 화면을 바꾸지 않고 바로 밑에서 고른다. 관심 있어요는 내용으로 들어가고, 관심 없어요와 완료했어요는 목록에서 빠진다.
  const pickHTML = (id, s, open) => {
    if (open !== id) return '';
    const b = (v, t, c) => `<button type="button"${c ? ' class="on"' : ''} data-nwp="${v}" data-nwid="${esc(id)}">${t}</button>`;
    return s.done || s.w === 'n' ? `<div class="nwPick two">${b('see', '내용 보기')}${b(s.done ? 'undo' : '', '되돌리기', 1)}</div>`
      : `<div class="nwPick">${s.w === 'y' ? b('see', '내용 보기', 1) + b('n', '그만 보기') : b('y', '관심 있어요', 1) + b('n', '관심 없어요')}${b('done', '완료했어요')}</div>`;
  };
  const undoHTML = u => `<div class="nwUndo" role="status"><span>${u.v === 'done' ? '완료함으로 옮겼어요' : '다시 띄우지 않을게요'}</span><button type="button" data-nwp="back" data-nwid="${esc(u.id)}">되돌리기</button></div>`;
  // 방금 치운 줄의 자리에 되돌리기를 잠깐 둔다.
  const withUndo = (L, u) => { if (u) L.splice(Math.min(u.at, L.length), 0, undoHTML(u)); return L.join(''); };
  function gainHTML(r, me, today, open) {
    const w = when(r.x, today);
    return `<button type="button" class="nwIt" data-nw="${r.x.id}"${r.j.v === 'no' ? '' : ` aria-expanded="${open === r.x.id}"`}><span class="nwL1"><b class="nwV ${r.j.v}">${sayV(r.j)}</b><span class="nwW${r.n != null && r.n <= 7 ? ' hot' : ''}">${esc(r.s.w === 'y' && r.n == null ? '챙기는 중 · ' + w : w)}</span></span><strong>${esc(r.x.n)}</strong><small>${esc(line(r, me))}</small></button>${r.j.v === 'no' ? '' : pickHTML(r.x.id, r.s, open)}`;
  }
  // ── 날짜를 따라가는 소식(청약) ── 새 공고, 접수, 당첨 발표, 계약을 한 줄로 이어 알린다.
  // x: {id, n, v, why, ann 나온 날, near 가까운 까닭, w·ap 공고 화면에서 표시한 관심과 신청, steps:[{k 이름, a 시작, b 끝, t: entry|win|sign}]}. 이미 끝난 단계는 앱 본문이 뺀다.
  const trS = (st, x) => { const s = { ...st?.i?.[x.id] }; if (s.w == null && x.w) s.w = x.w; if (s.w === '-') s.w = ''; if (x.ap) s.ap = 1; if (s.seen == null && x.old) s.seen = 'new'; return s; };
  const trNext = (x, s, today) => x.steps.find(p => !p.over && (p.b || p.a) >= today && !(s.ap && p.t === 'entry')) || null;
  // 행사(ev)는 접수 대신 시작과 끝을 말한다.
  const trName = p => p.t === 'entry' && !/접수/.test(p.k) ? p.k + ' 접수' : p.k;
  function trWhen(p, today) {
    if (!p) return ''; const b = p.b || p.a, k = trName(p), n = gap(today, p.a), m = gap(today, b);
    if (p.t === 'ev') return n > 0 ? (n === 1 ? '내일' : md(p.a)) + (b !== p.a ? '부터' : n === 1 ? ' 하루' : ' 하루') : m === 0 ? '오늘까지' : m === 1 ? '내일까지' : md(b) + '까지';
    if (n > 0) return (n === 1 ? '내일 ' : md(p.a) + ' ') + k + (n === 1 && b !== p.a ? ' 시작' : '');
    return m === 0 ? '오늘 ' + k + (b !== p.a ? ' 마감' : '') : m === 1 ? '내일 ' + k + ' 마감' : k + ' ' + md(b) + '까지';
  }
  // 고르기 전에는 처음 한 번과 접수가 끝나기 전 한 번. 관심 있으면 접수 이레 전, 단계마다 하루 전과 그날, 발표일, 계약 하루 전과 그날.
  function trKey(x, s, today) {
    if (s.w === 'n' || s.done) return ''; const p = trNext(x, s, today); if (!p) return '';
    const n = gap(today, p.a), m = gap(today, p.b || p.a);
    if (p.t === 'ev') return s.w !== 'y' ? 'new' : n > 7 ? '' : n > 1 ? 'soon' : n === 1 ? 'in' : n === 0 ? 'on' : m === 7 || m === 3 ? 'end' + m : m <= 1 ? 'end' + m : '';
    if (s.w !== 'y') { const last = x.steps.filter(q => q.t === 'entry').at(-1); return p.t !== 'entry' ? '' : gap(today, last.b || last.a) <= 1 ? 'last' : gap(x.ann || '2000-01-01', today) <= 14 || n <= 7 ? 'new' : ''; }
    if (n > 1) return p.t === 'entry' && n <= 7 ? 'soon:' + p.k : '';
    return p.k + ':' + (n === 1 ? 'in' : n === 0 ? 'on' : m <= 1 ? 'end' + m : 'on');
  }
  // max: 고르기 전 소식을 몇 개까지 보일지. 행사는 앱 본문이 매긴 차례(rank)를 따른다.
  function tracks(st, list, today, max = 6) {
    const L = (list || []).map(x => { const s = trS(st, x), p = trNext(x, s, today), key = trKey(x, s, today); return { x, s, p, n: p ? Math.max(0, gap(today, p.a > today ? p.a : p.b || p.a)) : 999, key, fresh: !!key && !(x.far && s.w !== 'y') && s.seen !== key && !(key === 'new' && s.seen === 'last') }; });
    const by = (a, b) => (b.s.w === 'y') - (a.s.w === 'y') || (a.x.rank ?? 0) - (b.x.rank ?? 0) || a.n - b.n, live = L.filter(r => !r.s.done && r.s.w !== 'n' && r.p && (r.s.w === 'y' || r.p.t !== 'win' && r.p.t !== 'sign')).sort(by);
    return { on: [...live.filter(r => r.s.w === 'y'), ...live.filter(r => r.s.w !== 'y' && !r.x.far).slice(0, max), ...live.filter(r => r.s.w !== 'y' && r.x.far).slice(0, 3)], done: L.filter(r => r.s.done), off: L.filter(r => r.s.w === 'n' && !r.s.done) };
  }
  const trHTML = (r, today, open) => `<button type="button" class="nwIt" data-nw="${esc(r.x.id)}" aria-expanded="${open === r.x.id}"><span class="nwL1"><b class="nwV ${r.x.v || ''}">${esc(r.x.vt || V[r.x.v])}</b><span class="nwW${r.p && r.n <= 3 ? ' hot' : ''}">${esc(trWhen(r.p, today))}</span></span><strong>${esc(r.x.n)}</strong><small>${esc([r.x.place, r.x.near].filter(Boolean).join(' · '))}<br>${esc(r.x.why)}</small></button>${pickHTML(r.x.id, r.s, open)}`;
  function trSheet(x, st, today) {
    const s = trS(st, x), p = trNext(x, s, today), ck = (i, t) => `<button type="button" class="nwCk" role="checkbox" data-nwck="${i}" aria-checked="${!!s.d?.includes(i)}"><i aria-hidden="true">${s.d?.includes(i) ? '✓' : ''}</i><span>${esc(t)}</span></button>`, act = (v, t) => `<button type="button" data-nww="${v}">${t}</button>`;
    const list = [...x.todo.map((t, i) => ['t' + i, t]), ...x.docs.map((t, i) => ['d' + i, t])], got = list.filter(([i]) => s.d?.includes(i)).length, began = x.steps.some(q => q.t === 'entry' && q.a <= today) || !x.steps.some(q => q.t === 'entry' && (q.b || q.a) >= today);
    return `<div class="nwP nwD"><p class="nwLead"><b class="nwV ${x.v || ''}">${esc(x.vt || V[x.v])}</b><span class="nwW">${esc(x.place)}</span></p><h2 class="nwHero"><b>${esc(trWhen(p, today) || '일정이 끝났어요')}</b></h2>
    <p class="nwOne">${esc(x.why)}</p>${x.note ? `<p class="nwOne">${esc(x.note)}</p>` : ''}
    ${x.go ? `<a class="nwGo on" href="${esc(x.go[1])}" target="_blank" rel="noopener">${esc(x.go[0])}</a>` : `<button type="button" class="nwGo on" data-nwgo="${esc(x.apt)}">공고와 신청하는 곳 보기</button>`}
    <div class="nwFolds"><details data-k="days" open><summary>${x.info ? '언제 어디서' : '날짜'}</summary>${x.steps.map(q => `<p class="nwRow${q.over || (q.b || q.a) < today ? ' nwPast' : ''}"><span>${esc(trName(q))}</span><b>${md(q.a)}${q.b && q.b !== q.a ? ' ~ ' + md(q.b) : ''}</b></p>`).join('')}${(x.info || []).map(([t, v]) => `<p class="nwRow nwInfo"><span>${esc(t)}</span><b>${esc(v)}</b></p>`).join('')}</details>
    ${list.length ? `<details data-k="todo"><summary>준비할 것 ${got ? got + '/' : ''}${list.length}개</summary>${list.map(([i, t]) => ck(i, t)).join('')}</details>` : ''}
    ${x.care?.length ? `<details data-k="care"><summary>주의할 점</summary><ul>${x.care.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>` : ''}</div>
    <div class="nwActs">${s.done ? act('undo', '완료함 ✓ 되돌리기') : s.w === 'n' ? act('', '관심 없어요 ✓ 되돌리기') : (s.w === 'y' ? began && !x.info ? s.ap ? act('ap0', '신청했어요 ✓') : act('ap', '신청했어요') : '' : act('y', '관심 있어요')) + act('done', '완료했어요') + (s.w === 'y' ? act('', '그만 챙기기') : act('n', '관심 없어요'))}</div>
    <p class="nwS nwAt">${s.ap && !s.done ? '당첨 발표일과 계약일에 알려 드려요. ' : ''}${esc(x.src)}</p></div>`;
  }
  // rows: 집과 상대의 소식. {v,vt,t,s,w,hot,go,id,fresh}. 앱 본문이 저장된 자료에서 만들어 넘긴다. t와 s는 이미 안전하게 바꾼 글이다.
  const lineHTML = r => `<button type="button" class="nwIt" data-nbgo="${esc(r.go || '')}" data-nbapt="${esc(r.apt || '')}">${r.vt || r.w ? `<span class="nwL1"><b class="nwV ${r.v || ''}">${r.vt || ''}</b><span class="nwW${r.hot ? ' hot' : ''}">${r.w || ''}</span></span>` : ''}<strong>${r.t}</strong>${r.s ? `<small>${r.s}</small>` : ''}</button>`;
  function panel({ me, st, today, home, us, apts, evs, kind, all, set, asOf, gov: govN, more: extra, open, undo }) {
    const old = asOf ? gap(asOf, today) : 0, G = gains(me, st, today, extra), A = tracks(st, apts, today), E = tracks(st, evs, today, 3), off = st?.off || [], on = KINDS.filter(k => !off.includes(k[0])), N = { gain: G.on.filter(r => r.fresh).length, home: home.filter(r => r.fresh).length + A.on.filter(r => r.fresh).length, us: us.filter(r => r.fresh).length + E.on.filter(r => r.fresh).length };
    if (set) return `<div class="nwTop"><b>알림 고르기</b><button type="button" data-nwset="0">닫기</button></div>${KINDS.map(([k, t]) => `<button type="button" role="switch" class="nwSet" data-nwoff="${k}" aria-checked="${!off.includes(k)}"><span>${t}</span><i aria-hidden="true"></i></button>`).join('')}<p class="nwS">앱을 열었을 때만 떠요. 휴대전화는 울리지 않아요.</p><details class="nwWhen"><summary>언제 알려 주나요?</summary><p class="nwS">관심 있다고 한 혜택은 열리기 일주일 전과 열린 날, 마감 일주일·사흘·하루 전과 마감 날에 다시 떠요. 관심 있는 청약은 접수, 당첨 발표, 계약 때마다 떠요.</p></details>`;
    const k = on.some(x => x[0] === kind) ? kind : on[0]?.[0];
    const cut = L => all ? L : L.slice(0, FIRST), more = L => !all && L.length > FIRST ? `<button type="button" class="nwMore" data-nwall>${L.length - FIRST}개 더 보기</button>` : '';
    const fold = (t, L) => L.length ? `<details${L.some(r => r.x.id === open) ? ' open' : ''}><summary>${t} ${L.length}개</summary>${L.map(r => gainHTML(r, me, today, open)).join('')}</details>` : '';
    let b = '';
    if (k === 'gain') b = (withUndo(cut(G.on).map(r => gainHTML(r, me, today, open)), undo) || '<p class="nwE">지금 챙길 혜택이 없어요.</p>') + more(G.on) + `<button type="button" class="nwMore" data-nbgo="ben">${govN ? '내 조건으로 볼 정부·동네 혜택 ' + govN.toLocaleString('ko-KR') + '개' : '다른 혜택 모두 보기'} ›</button>` + fold('안 돼요', G.no) + fold('관심 없어요', G.off) + fold('완료함', G.done) + `<p class="nwS">공식 글을 ${dot(ITEMS.map(x => x.at).sort().at(-1))}에 확인했어요.${asOf ? old > 2 ? ' 정부 혜택 자료는 ' + old + '일째 새로 받지 못해 ' + dot(asOf) + ' 것이에요.' : ' 정부 혜택 자료는 ' + dot(asOf) + '에 받았어요.' : ''}</p>`;
    const F = (t, R) => R.length ? `<details${R.some(r => r.x.id === open) ? ' open' : ''}><summary>${t} ${R.length}개</summary>${R.map(r => trHTML(r, today, open)).join('')}</details>` : '';
    if (k === 'gain') ;
    else if (k === 'home') {
      // 계약과 잔금처럼 날짜가 정해진 것(top), 청약, 나머지 집 소식 차례
      const L = [...home.filter(r => r.top).map(lineHTML), ...A.on.map(r => trHTML(r, today, open)), ...home.filter(r => !r.top).map(lineHTML)];
      b = (withUndo(cut(L), undo) || '<p class="nwE">내 예산과 동네에 맞는 청약 공고나 찜한 집의 새 소식이 생기면 여기에 떠요.</p>') + more(L) + '<button type="button" class="nwMore" data-nbgo="apply">청약 공고 모두 보기 ›</button>' + F('관심 없어요', A.off) + F('완료함', A.done);
    }
    else if (k) {
      // 상대 소식과 기념일이 먼저, 그 아래 두 사람 동네의 데이트 행사
      const L = [...us.map(lineHTML), ...E.on.map(r => trHTML(r, today, open))];
      b = (withUndo(cut(L), undo) || '<p class="nwE">상대가 좋아요를 누르거나 새 기록을 남기면, 또 기념일이나 가까운 데이트 행사가 다가오면 여기에 떠요.</p>') + more(L) + F('관심 없어요', E.off) + F('완료함', E.done);
    }
    else b = '<p class="nwE">모든 알림을 꺼 두었어요.</p>';
    return `<div class="nwTop"><b>알림</b><button type="button" data-nwset="1">알림 고르기</button><button type="button" class="nwX" data-nwx aria-label="알림 닫기">×</button></div>${on.length > 1 ? `<div class="nwTabs" role="tablist">${on.map(([x, t]) => `<button type="button" role="tab" data-nwk="${x}" aria-selected="${x === k}">${t}${N[x] ? `<i>${N[x]}</i>` : ''}</button>`).join('')}</div>` : ''}${b}`;
  }
  const count = o => { const off = o.st?.off || []; return (off.includes('gain') ? 0 : gains(o.me, o.st, o.today, o.more).on.filter(r => r.fresh).length) + (off.includes('home') ? 0 : o.home.filter(r => r.fresh).length + tracks(o.st, o.apts, o.today).on.filter(r => r.fresh).length) + (off.includes('us') ? 0 : o.us.filter(r => r.fresh).length + tracks(o.st, o.evs, o.today, 3).on.filter(r => r.fresh).length); };

  // 연금: 처음부터 예(100만 원)를 채워 두고, 밀어서 바꾼다. 낸 세금을 모르면 연봉에 맞는 비율로만 셈한다.
  const won = n => { const v = Math.round(n * 1e4), m = Math.floor(v / 1e4), r = v % 1e4; return (m || !r ? m.toLocaleString('ko-KR') + '만' : '') + (r ? (m ? ' ' : '') + (r % 1000 ? r.toLocaleString('ko-KR') + '원' : r / 1000 + '천 원') : ' 원'); };
  function pensionParts(me, f) {
    if (me.inc == null) return { hero: '', where: '', now: '<p class="nwSub">위에서 연봉을 알려 주시면 바로 계산해 드려요.</p>', room: 900, add: 0 };
    const used = { inc: me.inc, pen: pos(f.pen), irp: pos(f.irp), tax: f.tax === '' || f.tax == null ? null : pos(f.tax) }, room = Math.floor(pension(used).room / 10) * 10, add = Math.min(room, f.add === '' || f.add == null ? 100 : pos(f.add)), r = pension({ ...used, add });
    const now = `<p class="nwRow"><span>지금까지 돌려받을 돈</span><b>${won(r.now.got)}</b></p><p class="nwRow"><span>올해 더 공제받을 수 있는 한도</span><b>${man(r.room)}</b></p>`;
    if (!room) return { hero: '<h2 class="nwHero">올해 한도를 다 채웠어요</h2>', where: '', now, room, add: 0 };
    const why = { pen: '중간에 꺼내기 쉬워요.', irp: '집을 살 때처럼 정해진 때만 꺼낼 수 있고, 위험한 상품은 70%까지만 담아요.', mix: '연금저축은 600만 원까지만 쳐 줘서 나머지를 퇴직연금에 넣어요.' };
    // 한도 안이면 나눠 넣기는 연금저축에만 넣는 것과 같아 뺀다.
    const W = r.ways.filter(w => w.id !== 'mix' || w.i > 0), best = Math.max(...W.map(w => w.more)), pick = W.find(w => w.id === 'mix') || W[0], tie = W.filter(w => Math.abs(w.more - best) < .05).length === W.length;
    const row = w => `<div class="nwWay"><div><span>${w.id === 'mix' ? '연금저축 ' + man(w.p) + ', 퇴직연금 ' + man(w.i) : (w.id === 'pen' ? '연금저축에 ' : '개인형 퇴직연금에 ') + man(add)}</span><b>${won(w.more)}</b></div><p>${w === pick && tie && W.length === 2 ? '돌려받는 돈은 같고 ' : ''}${why[w.id]}${w.waste ? ` ${man(w.waste)}은 한도를 넘어 못 돌려받아요.` : ''}</p></div>`;
    return {
      hero: `<h2 class="nwHero"><span>${man(add)} 넣으면</span> <b>${best > 0 ? won(best) + ' 돌려받아요' : '더 돌려받을 세금이 없어요'}</b></h2>`,
      where: `<p class="nwTip">이렇게 넣는 걸 권해요</p>${row(pick)}<details data-k="ways"><summary>다른 방법 보기</summary>${W.filter(w => w !== pick).map(row).join('')}</details>`,
      now, room, add
    };
  }
  const pensionHTML = (me, f) => { const p = pensionParts(me, f); return p.hero + p.where + p.now; };
  // 비어 있거나 틀린 값 하나를 그 자리에서 묻는다. 저장은 앱 본문이 늘 쓰던 자리(내 조건)에 한다.
  function askHTML(k) {
    const two = (q, a) => `<div class="nwAsk"><b>${q}</b><div class="nwBt">${a.map(([v, t]) => `<button type="button" data-nwans="${v}">${t}</button>`).join('')}</div></div>`;
    if (k === 'first') return two('집을 산 적이 있나요?', [['first:y', '없어요'], ['first:n', '있어요']]);
    if (k === 'rent') return two('지금 월세로 사나요?', [['live:월세', '월세예요'], ['live:', '아니에요']]);
    if (k === 'noHome') return two('지금 집이 있나요?', [['hold:none', '없어요'], ['hold:keep', '있어요']]);
    if (k === 'mil') return `<div class="nwAsk"><b>군 복무를 하셨나요?</b><div class="nwBt"><button type="button" data-nwmil="open">기간 적기</button><button type="button" data-nwmil="no">안 했어요</button></div></div>`;
    if (k === 'prev') return `<div class="nwAsk"><b>전에 이 감면을 받은 적이 있나요?</b><div class="nwBt"><button type="button" data-nwprev="n">없어요</button><button type="button" data-nwprev="y">있어요</button></div></div>`;
    if (k === 'prevday') return `<form class="nwAsk" data-nwask="prev" novalidate><b>처음 감면받은 회사에 언제 들어갔어요?</b><div class="nwBt"><input type="date" name="v" min="2012-01-01" aria-label="처음 감면받은 회사에 들어간 날"><button class="on">저장하기</button></div></form>`;
    return `<form class="nwAsk" data-nwask="${k === 'age' ? 'birth' : k === 'hire' ? 'join' : 'inc'}" novalidate><b>${k === 'age' ? '생년월일이 언제예요?' : k === 'hire' ? '지금 회사에 언제 들어갔어요?' : '세전 연봉이 얼마예요?'}</b><div class="nwBt">${k === 'age' || k === 'hire' ? `<input type="date" name="v" min="1920-01-01" aria-label="${k === 'age' ? '생년월일' : '입사한 날'}">` : '<input name="v" inputmode="numeric" autocomplete="off" placeholder="예: 4800" aria-label="세전 연봉 만원">'}<button class="on">저장하기</button></div></form>`;
  }
  // 혜택 한 장: 해당되는지와 남은 날, 얻는 것, 놓치면 안 되는 한 줄, 큰 단추 하나. 나머지는 모두 접는다. 휴대전화 한 화면에 들어오게 짧게 쓴다.
  // peer: 상대의 판정(보이게 해 둔 때만)
  function sheet(x, me, s, today, f = {}, peer = null) {
    x = own(x, me, today);
    const j = judge(x, me), due = dueOf(x, today), n = due ? gap(today, due) : null, nx = next(x, today), ck = (i, t) => `<button type="button" class="nwCk" role="checkbox" data-nwck="${i}" aria-checked="${!!s.d?.includes(i)}"><i aria-hidden="true">${s.d?.includes(i) ? '✓' : ''}</i><span>${esc(t)}</span></button>`;
    const num = (k, t, sub, ph) => `<label><span>${t}${sub ? `<small>${sub}</small>` : ''}</span><span><input inputmode="numeric" autocomplete="off" data-nwf="${k}" value="${esc(f[k] ?? '')}" placeholder="${ph || 0}"><em>만</em></span></label>`;
    const pen = x.tool === 'pension' ? pensionParts(me, f) : null, ask = f.fix || j.ask, gain = x.gain(me), more = !!x.gov && gain.length > 44;
    const time = x.gone ? '끝났어요' : due ? n <= 30 ? md(due) + '까지, ' + left(n) : dot(due) + '까지' : when(x, today);
    const list = [...x.todo.map((t, i) => ['t' + i, t]), ...(x.noDocs ? [] : x.docs.map((t, i) => ['d' + i, t]))], got = list.filter(([i]) => s.d?.includes(i)).length;
    const fold = (k, t, h, open) => h ? `<details data-k="${k}"${open ? ' open' : ''}><summary>${t}</summary>${h}</details>` : '';
    const say = t => esc(t).replace(/만 원/g, '만\u00a0원').replace(/%(?=[가-힣])/g, '%\u2060');
    const act = (v, t) => `<button type="button" data-nww="${v}">${t}</button>`;
    return `<div class="nwP nwD"><p class="nwLead"><b class="nwV ${j.v}">${sayV(j)}</b><span class="nwW${n != null && n <= 7 ? ' hot' : ''}">${esc(time)}</span></p>
    ${pen && !j.ask ? `<div data-nwo="hero">${pen.hero}</div>` : `<h2 class="nwHero"><b>${say(cut(gain, 44))}</b></h2>`}
    ${pen && !j.ask && pen.room ? `<input type="range" class="nwRange" data-nwf="add" min="10" max="${pen.room}" step="10" value="${pen.add}" aria-label="더 넣을 돈" aria-valuetext="${man(pen.add)}"><p class="nwEnds"><span>10만 원</span><span>${man(pen.room)}</span></p>` : ''}
    ${x.gone ? '<p class="nwOne">정부 자료에서 빠졌어요. 끝났을 수 있으니 정부24에서 확인하세요.</p>' : x.chg ? `<p class="nwOne"><b>${dot(x.chg.at)}에 ${esc(x.chg.what)} 바뀜</b>${x.chg.was ? ` · 전에는 ${esc(x.chg.was)}` : ''}</p>` : ''}
    ${ask ? askHTML(ask) : j.v === 'yes' ? '' : `<p class="nwOne">${esc(j.why)}</p>`}
    ${x.one ? `<p class="nwOne">${say(x.one)}${pen && me.sme && !pos(f.tax) ? ' 중소기업 소득세 감면을 받으면 돌려받는 돈이 줄 수 있어요.' : ''}</p>` : ''}
    ${pen ? !j.ask && pen.room ? `<button type="button" class="nwGo${f.where ? '' : ' on'}" data-nwwhere aria-expanded="${!!f.where}">${f.where ? '접기' : '어디에 넣을지 보기'}</button><div data-nwo="where"${f.where ? '' : ' hidden'} aria-live="polite">${pen.where}${x.go ? `<a class="nwLink" href="${x.go[1]}" target="_blank" rel="noopener">${esc(x.go[0])} ›</a>` : ''}</div>` : '' : `<a class="nwGo${ask ? '' : ' on'}" href="${x.go ? x.go[1] : x.src[0][1]}" target="_blank" rel="noopener">${esc(x.go ? x.go[0] : '공식 안내 보기')}</a>`}
    <div class="nwFolds">${pen && me.inc != null ? fold('mine', '이미 넣은 돈과 낼 세금', `${num('pen', '올해 연금저축에 넣은 돈')}${num('irp', '올해 개인형 퇴직연금에 넣은 돈', '회사가 넣어 준 돈은 빼요')}${num('tax', '낼 세금', "작년 원천징수영수증의 '결정세액'", '몰라요')}<div data-nwo="now">${pen.now}</div>`) : ''}
    ${fold('todo', list.length ? `준비할 것 ${got ? got + '/' : ''}${list.length}개` : '준비할 것', list.map(([i, t]) => ck(i, t)).join('') + (x.noDocs ? `<p class="nwSub">${esc(x.docs[0] || '서류는 정부24의 신청 방법에서 확인하세요.')}</p>` : '') + (x.how ? `<p class="nwSub">신청 방법: ${esc(x.how)}</p>` : ''))}
    ${fold('care', '주의할 점', x.care.length ? `<ul>${x.care.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '')}
    ${fold('why', '더 알아보기', `${more ? `<p>${esc(gain)}</p>` : ''}${x.who ? `<p>받을 수 있는 사람: ${esc(x.who)}</p>` : ''}${j.rows.map(r => `<button type="button" class="nwRow" data-nwfix="${r.k}"><span>${esc(r.t)}</span><b class="${r.ok === false ? 'nwNo' : ''}">${esc(r.mine || '적지 않음')}</b></button>`).join('')}${peer ? `<p class="nwRow"><span>${esc(peer.n)}</span><b>${peer.v ? V[peer.v] : '보이지 않게 해 두었어요'}</b></p>` : ''}${j.rows.length ? `<p class="nwS">틀린 것은 누르면 고칠 수 있어요.${x.need.some(c => c.one) ? ' 신혼부부는 둘 중 한 사람의 소득으로 봐요.' : ''}</p>` : ''}
    <p class="nwSub">${[x.dueSay || (x.openSay && !due ? x.openSay : ''), s.w === 'y' && !s.done ? nx.length ? '다음 알림은 ' + nx.slice(0, 2).map(d => md(d[0]) + '(' + d[1] + ')').join(', ') : x.gov ? '기한이나 조건이 바뀌면 알려 드려요' : '날짜가 나오면 알려 드려요' : ''].filter(Boolean).map(t => esc(t.replace(/\.$/, '')) + '.').join('<br>')}</p>
    <p class="nwS">${x.src.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join(' · ')}${x.seen ? '<br>' + esc(x.seen) : ''}<br>예상이에요. 실제로 되는지는 신청하는 곳에서 정해요. 적은 것은 나만 볼 수 있어요.</p>`, !!f.fix)}</div>
    <div class="nwActs">${s.done ? act('undo', '완료함 ✓ 되돌리기') : s.w === 'n' ? act('', '관심 없어요 ✓ 되돌리기') : (s.w === 'y' ? '' : act('y', '관심 있어요')) + act('done', '완료했어요') + (s.w === 'y' ? act('', '그만 챙기기') : act('n', '관심 없어요'))}</div>
    <p class="nwS nwAt">${dot(x.at)} 공식 자료 기준</p></div>`;
  }
  return { tracks, trKey, trWhen, trSheet, milDays, ageAt, shift, own, stOf, ITEMS, V, KINDS, byId, gov, dueOf, judge, phase, keyOf, when, next, gains, pension, back, panel, count, sheet, pensionHTML, pensionParts, style, gap, plus, pos };
});
