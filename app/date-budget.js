// app/date-budget.js — 예산만 고르면 하루 코스와 예상 비용을 짠다. 화면과 떨어져 있어 tests/date-budget.test.js에서 그대로 시험한다.
// 값은 두 사람 기준. 확인한 값(shop, fee, free, fare)과 짐작한 값(avg, guess)을 섞지 않고 갈래(by)를 붙인다.
// 근거가 없는 값은 만들지 않는다. 저녁처럼 고르기 나름인 것은 "얼마까지 쓸 수 있는지"를 남은 예산에서 거꾸로 셈한다.
// 브라우저에서는 window.DateBudget, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DateBudget = api;
})(typeof window !== 'undefined' ? window : null, function (root) {
  'use strict';

  // 서울 음식점 평균(한 사람). 행정안전부 지방물가정보 2026년 11월. 원문은 못 열어 두 보도의 같은 숫자를 옮겼다.
  // https://www.fnnews.com/news/202612211330403942 , http://www.mediadale.com/news/articleView.html?idxno=300518
  const AVG = { asOf: '2026-11', where: '서울', source: '행정안전부 지방물가정보',
    menu: { 김밥: 3923, 자장면: 7808, 김치찌개: 8923, 칼국수: 10115, 비빔밥: 12077, 냉면: 12692, 삼계탕: 18192, '삼겹살 200g': 21509 } };
  // ── 둘이 흔히 시키는 대로 ── 한 사람에 메뉴 하나씩이 아니라 상에 오르는 것을 모두 더한다. lo와 hi는 두 사람 값이고, 사람 수가 다르면 그만큼 곱한다. 술값은 넣지 않는다.
  // 값은 2026-12-30에 확인했다. A: 위의 행정안전부 서울 평균(2026년 11월), G: 착한가격업소(2026-09-30)의 서울·경기 가운데값, 나머지는 줄마다 주소를 적었다.
  // 여기 없는 음식은 한 끼 평균(ETC)으로 어림하고, 훨씬 비싼 갈래(DEAR)는 어림하지 않는다.
  const M = AVG.menu, SETS = [
    // A: 삼겹살 200g 둘 + 찌개 하나 ~ 셋 + 냉면 둘. 둘이 4인분에 소주 3병이면 10만 원이었다는 계산서(https://v.daum.net/v/20260801050313565 제목)와도 어긋나지 않는다.
    { k: 'grill', re: /육류|고기|삼겹|갈비(?!탕|찜)|곱창|막창|양꼬치|오리/, not: /국수|냉면|칼국수|국밥|닭갈비/, lo: M['삼겹살 200g'] * 2 + M.김치찌개, hi: M['삼겹살 200g'] * 3 + M.냉면 * 2, say: '고기 2~3인분+식사' },
    // 무한리필 샤브샤브 평일 점심 24,900원 ~ 저녁과 주말 29,900원. https://23expo.com/shabuallday-price/
    { k: 'shabu', re: /샤브/, lo: 49800, hi: 59800, say: '샤브샤브 2인' },
    // 뷔페 초밥 평일 점심 25,900원 ~ 주말 33,900원(쿠우쿠우). https://23expo.com/sushi-buffet-price/
    { k: 'sushi', re: /초밥|스시|롤$/, lo: 51800, hi: 67800, say: '초밥 2인' },
    // 모둠회 소 60,000원 ~ 중 80,000원(부산 자갈치). https://jagalchisujeong.com/best/busan-hoe-price-guide
    { k: 'raw', re: /회$|횟집|해물|생선|조개|굴,|주꾸미|낙지/, lo: 60000, hi: 80000, say: '모둠회 소~중' },
    // A와 G: 자장면 둘 + 탕수육 16,500 ~ 27,000원
    { k: 'china', re: /중식|중국/, lo: M.자장면 * 2 + 16500, hi: M.자장면 * 2 + 27000, say: '식사 둘+탕수육' },
    // 파스타 한 접시 2만 원대(https://news.nate.com/view/20261227n12736) 둘 ~ 파스타 26,900원과 스테이크 49,900원(https://23expo.com/outback-menu/)
    { k: 'west', re: /양식|이탈|파스타|스파게티|스테이크|프랑스|스페인|피자|브런치/, not: /피자나라|배달/, lo: 40000, hi: 76800, say: '파스타 둘 또는 파스타+스테이크' },
    // 돈까스 11,000원(https://23expo.com/misoya-menu/)과 라멘 11,000원 둘 ~ 전문점 18,000원 둘(https://baby.tali.kr/seoul-restaurants)
    { k: 'japan', re: /일식|돈까스|돈가스|돈카츠|라멘|일본|우동|소바|덮밥/, lo: 22000, hi: 36000, say: '식사 둘' },
    // 쌀국수 11,000원 둘 ~ 팟타이 13,000원과 커리 23,000원(https://www.diningcode.com/profile.php?rid=FLbo9Sd8PVoo)
    { k: 'asia', re: /베트남|태국|아시아|쌀국수|인도/, lo: 22000, hi: 36000, say: '식사 둘' },
    // 한 마리 18,000 ~ 24,000원(https://23expo.com/chicken-price-compare/)
    { k: 'fry', re: /치킨|통닭/, lo: 18000, hi: 24000, say: '치킨 한 마리' },
    // 닭갈비 13,000원(https://www.diningcode.com/profile.php?rid=YgFP1o6U5iMR) 둘 ~ 삼계탕 둘
    { k: 'hen', re: /닭|삼계탕/, lo: 26000, hi: M.삼계탕 * 2, say: '닭갈비나 삼계탕 2인분' },
    // 버거 세트 7,400원 둘(https://biz.newdaily.co.kr/site/data/html/2026/01/21/2026012100076.html)
    { k: 'burger', re: /패스트푸드|햄버거/, lo: 14800, hi: 14800, say: '세트 둘' },
    // A와 G: 김밥 둘 + 떡볶이 4,000 ~ 16,000원
    { k: 'snack', re: /분식|김밥|떡볶이/, lo: M.김밥 * 2 + 4000, hi: M.김밥 * 2 + 16000, say: '김밥 둘+떡볶이' },
    // A와 G: 칼국수 둘 ~ 냉면 둘 + 전 12,000원
    { k: 'bowl', re: /국수|냉면|찌개|전골|백반|기사식당|한식뷔페|비빔밥|국밥|해장국|설렁탕|감자탕|곰탕|갈비탕|순대|만두|쌈밥|죽$|한식|수제비|보리밥/, lo: M.칼국수 * 2, hi: M.냉면 * 2 + 12000, say: '한 그릇씩+곁들임' }
  ];
  // 갈래를 못 가린 밥집: 어른이 밖에서 먹는 한 끼 23,297원(한국농촌경제연구원 2026 식품소비행태조사, https://biz.heraldcorp.com/article/10982034) 둘 ~ 둘이 맛집 65,000원(https://thorkit.kr/tables/date-course-cost-2026/)
  const ETC = { k: 'etc', lo: 23297 * 2, hi: 65000, say: '한 끼 평균' };
  // 카페: 음료 둘과 디저트 하나. 아메리카노 4,700원 둘 + 조각케이크 5,900원(https://23expo.com/twosome-menu/) ~ 디저트 카페 27,500원(위 thorkit). 싸게 파는 가맹점은 2,000원 둘 + 3,300원 ~ 3,600원 둘 + 4,900원(https://23expo.com/megacoffee-menu/)
  const CUP = { k: 'cup', lo: 15300, hi: 27500, say: '음료 둘+디저트' }, TOGO = { k: 'togo', lo: 7300, hi: 12100, say: '음료 둘+디저트' };
  // 놀 곳: 둘이 드는 값(위 thorkit, 2026년 5월)
  // 서울스카이 어른 29,000~31,000원(https://www.ktriptips.com/kor/tourspot/2492348, 2026-12-18), 아쿠아리움 온라인 27,000원 ~ 정가 35,000원(코엑스, https://kr.trip.com/blog/coex-aquarium-guide/)
  // 남산케이블카 어른 왕복 15,000원(2026-08-26 기준, https://www.kgosu.com/2026/07/blog-post_276.html 와 stronghealthboy.com 두 곳이 같음)
  const PLAY = [{ k: 'cable', re: /남산\s?케이블카/, lo: 30000, hi: 30000, say: '왕복 2장' }, { k: 'sky', re: /서울스카이/, lo: 58000, hi: 62000, say: '입장권 2장' }, { k: 'aqua', re: /아쿠아리움|아쿠아플라넷/, lo: 54000, hi: 70000, say: '입장권 2장' }, { k: 'movie', re: /영화관|시네마|CGV|메가박스|롯데시네마/i, lo: 30000, hi: 30000, say: '영화표 2장' }, { k: 'room', re: /방탈출/, lo: 44000, hi: 60000, say: '한 번' }, { k: 'board', re: /보드게임|보드카페/, lo: 20000, hi: 30000, say: '2인' }, { k: 'make', re: /공방|원데이/, lo: 60000, hi: 120000, say: '2인 체험' }];
  const BITE = /간식|제과|베이커리|떡,한과|도시락|샌드위치|토스트|아이스크림|도넛|푸드코트/; // 끼니로 치지 않아 한 끼 값을 붙이지 않는다
  const setOf = p => { const c = String(p.cat || ''), n = String(p.name || ''), last = c.split('>').pop(), hit = t => SETS.find(s => s.re.test(t) && !(s.not && s.not.test(t))); return hit(last) || hit(c) || hit(n) || null; };
  const CHEAP = /메가MGC|메가커피|컴포즈|빽다방|더벤티|바나프레소|매머드|테이크아웃/i;
  // 교통카드 어른 한 사람. 버스 https://news.seoul.go.kr/traffic/archives/1706 , 지하철 http://www.sillimlrt.com/kr/html/sub01/010201.html (2026-12-27 확인)
  const FARE = { asOf: '2026-12', where: '수도권', bus: 1500, rail: 1550, teenBus: 900, teenRail: 900, step: 100, far: 30000 };
  // 머무는 시간은 우리가 정한 어림값이다. 장소 자료에 관람 시간이 있으면 그것을 쓴다.
  const STAY = { food: 60, dinner: 80, cafe: 70, walk: 60, show: 90, night: 40 };
  const TIERS = [50000, 100000, 200000];
  const PUB = /술집|호프|요리주점|포장마차|와인바|칵테일|이자카야|맥주|단란|유흥/;
  // 이름만 남은 자리나 볼일이 있어야 가는 곳은 놀 곳으로 넣지 않는다.
  const NOTGO = /도서관|문화원|어학|학원|문화회관|문화센터|공연장|극장|아트홀|콘서트홀|교육|사택|전투지|의거지|자결|집결지|관광특구|씨어터|시어터|소극장|상담|심리|연수원|복지| 터$|센터/;
  const NOTKIND = /공연장|연극극장|도서관|문화원|교육|학원|상담|복지/;
  // 여는 시간을 모르는 곳은 늘 드나드는 바깥 자리만 저녁(6시 넘어서까지)에 넣는다. 그것도 밤 10시까지만.
  const OUTSIDE = /공원|거리|광장|한강|호수|해변|해수욕장|산책|둘레길|야경|전망|하천|천$|길$/, DUSK = 18 * 60, LATE = 22 * 60;
  // 비나 눈이 오는 날 먼저 고를 실내. 이름이나 갈래에 적힌 것만 실내로 친다.
  const INSIDE = /박물관|미술관|뮤지엄|갤러리|전시|아쿠아|수족관|영화|시네마|CGV|메가박스|백화점|쇼핑|아울렛|몰$|서점|책방|문고|기념관|과학관|역사관|문학관|체험관|홍보관|실내|공방|방탈출|보드게임|보드카페|만화|볼링|찜질|스파$|스파,|어드벤처/;
  const inside = p => !!p && (p.show === true || INSIDE.test(p.name || '') || INSIDE.test(p.cat || '')) && !/공원|광장|거리|터$/.test(p.name || '');
  const dark = (p, end) => !(p.open && (p.open.h || p.open.m)) && end > (OUTSIDE.test(p.name || '') || (p.open && p.open.always) ? LATE : DUSK);
  // 하루를 통째로 쓰고 입장료가 큰 놀이공원은 한 시간짜리 자리에 넣지 않는다. 찜해 둔 곳이면 넣는다.
  const BIG = /놀이공원|테마파크|워터파크|어드벤처|에버랜드|서울랜드|이월드|캐리비안|경주월드|^롯데월드$|^부산 ?롯데월드$/;
  const fun = p => !NOTGO.test(p.name || '') && !NOTKIND.test(p.cat || '');
  // 골프장 클럽하우스·장례식장처럼 데이트 코스에 넣기 어색한 시설은 후보에서 뺀다. 찜해 둔 곳은 그대로 넣는다.
  const NOCOURSE = /골프|컨트리클럽|클럽하우스|스크린골프|장례식장|추모공원|납골|화장장|봉안당|(?:^|[\s(·\[-])[가-힣A-Za-z]{0,8}CC(?=$|[\s)·\]-])/;
  const noCourse = (name, cat) => NOCOURSE.test(String(name || '') + ' ' + String(cat || ''));
  // 밤 10시를 넘겨 머무는데 여는지 모르는 가게와, 자정 가까이 버스와 지하철로 돌아가는 길은 확인하라고 적는다.
  const unsure = q => q.end > LATE && q.open !== true && !OUTSIDE.test((q.x && q.x.name) || ''), lastRide = f => f.back.way === 'transit' && f.home > 23 * 60 + 30;
  const LEG = 1500, GAP = 270, DINNER = 17 * 60 + 30;

  const deg = Math.PI / 180;
  const metres = (a, b) => Math.hypot((a.lat - b.lat) * 111195, (a.lng - b.lng) * 111195 * Math.cos((a.lat + b.lat) / 2 * deg));
  const hm = t => { const [h, m] = String(t || '').split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) && h >= 0 && h < 30 && m >= 0 && m < 60 ? h * 60 + m : NaN; };
  const clock = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const five = m => Math.ceil(m / 5) * 5;
  const won = (lo, hi, by, more) => ({ lo, hi, by, ...more });

  // 두 곳 사이. 실제 길을 받았으면(leg) 그것을 쓰고, 없으면 직선거리에 3할을 더해 걷는 시간으로 어림한다.
  function hop(a, b, leg) {
    const v = leg && leg(a, b);
    if (v && v.min > 0) return { min: v.min, m: v.m || 0, way: v.way || 'walk', real: true, fare: v.fare == null ? null : v.fare };
    const m = metres(a, b) * 1.3;
    return m <= LEG ? { min: Math.max(1, Math.ceil(m / 67)), m: Math.round(m), way: 'walk', real: false, fare: 0 }
      : { min: Math.ceil(12 + m / 300), m: Math.round(m), way: 'ride', real: false, fare: null };
  }

  // 그 시각에 들어가 머물 수 있는지: true, false, null(모름). open: {off:[쉬는 요일 0~6], h:[[여는 분, 닫는 분]], last: 마지막 입장 분, always: 늘 엶, hol: 명절이나 공휴일에 쉼, m: 열두 달마다 [여는 분, 닫는 분, 마지막 입장]}
  function openAt(p, at, stay, day, holiday, month) {
    const o = p.open;
    if (!o) return null;
    if (o.always) return true;
    if (holiday && o.hol) return null;
    if (o.f) return holiday ? null : o.f(at, stay, day);
    if (Array.isArray(o.off) && o.off.includes(day)) return holiday ? null : false;
    const M = o.m && o.m[(month || 0) - 1], H = o.m ? M && [[M[0], M[1]]] : o.h, last = o.m ? M && M[2] : o.last;
    if (!Array.isArray(H) || !H.length) return null;
    const ok = H.some(([a, b]) => at >= a && at + stay <= b) && !(last != null && at > last);
    return ok ? (Array.isArray(o.off) ? true : null) : false;
  }

  // 닫는 시각. 일찍 닫는 곳은 낮에 먼저 간다.
  const endOf = (o, month) => o.always ? 1440 : o.m ? (o.m[(month || 0) - 1] || [0, 1440])[1] : o.h ? Math.max(...o.h.map(h => h[1])) : 1440;

  // 누구나 지나다니는 길과 거리, 나라의 도시공원 자료에 있는 공원은 입장료가 없다. 받는 곳이 있는 숲길과 가로수길 명소는 뺀다.
  // 낙산공원 입장료 없음: https://www.ktriptips.com/kor/tourspot/129501 (한국관광공사 자료, 2026-03-12)
  const OPENWAY = /(한옥마을|낙산공원|호수|호수공원|한강공원|거리|골목|골목길|로데오|광장|시장|둘레길|산책로|가로수길|[가-힣]{2}천|[가-힣]길)$/, PAYWAY = /메타|숲길|수목|스카이|모노레일|민속|테마/;
  const openWay = p => p.park === 1 || p.pub === 1 || OPENWAY.test(String(p.name || '').replace(/\s*[\[(].*$/, '').trim()) && !PAYWAY.test(String(p.name).replace(/테마 ?거리/, '거리')) && !/음식점|카페/.test(p.cat || '');
  // 끼니로 세지 않는 곁들임과 마실 것
  const SIDE = /공기 ?밥|공깃밥|사리|추가|음료|소주|맥주|콜라|사이다/;
  // 장소 하나의 값(사람 수만큼). 확인한 값이 없으면 null.
  function known(p, n, day) {
    if (Array.isArray(p.free) && p.free.includes(day)) return won(0, 0, 'free', { asOf: p.asOf });
    if (p.fee === 0) return won(0, 0, 'free', { asOf: p.asOf });
    if (p.fee == null && !(p.menu || []).length && !p.stage && openWay(p)) return won(0, 0, 'free', { open: 1 }); // 자료로 확인한 곳보다 앞세우지는 않는다
    if (p.fee > 0) return won(p.fee * n, (p.feeMax || p.fee) * n, 'fee', { asOf: p.asOf });
    // 그 집 메뉴를 알면 사람 수만큼에 하나를 더 시키는 데까지로 본다. 가장 싼 것 하나씩만 더하지 않게 공깃밥 같은 곁들임은 뺀다.
    const M = (p.menu || []).filter(m => m && m[1] > 0), L = M.filter(m => !SIDE.test(m[0]));
    if (M.length) { const v = (L.length ? L : M).map(m => m[1]), more = n + Math.max(1, Math.round(n / 2)); return won(Math.min(...v) * n, Math.max(...v) * more, 'shop', { asOf: p.asOf, menu: M, say: '이 집 메뉴 ' + n + '~' + more + '개' }); }
    return null;
  }

  // 예산에 맞춘 차림: 한 사람이 점심, 저녁, 카페에 쓸 만한 돈. 저녁에 가장 많이 쓰고, 예산이 커도 끝없이 늘리지 않는다. 나누는 비율은 우리가 정했다.
  // left: 넉넉한 예산에서 값을 어림할 수 없는 저녁(한우, 오마카세)은 남은 돈을 알려 준다.
  function shape(budget, people) {
    const each = budget / people;
    return { lunch: Math.min(each * .3, 26000), dinner: Math.min(each * .42, 45000), cup: Math.min(each * .22, 14000), left: each >= 80000 };
  }
  const mid = c => (c.lo + c.hi) / 2;
  // 쓸 돈에 견줘 너무 싼 끼니. 모두 가장 싼 집으로만 채우지 않게 조금 뒤로 미룬다.
  const thin = (c, w) => Number.isFinite(w) && mid(c) < w * .6;
  // 놀 곳 한 곳에 한 사람이 쓸 수 있는 돈. 밥, 카페에 쓸 몫과 교통비를 먼저 뺀다.
  function feeCap(S, want, budget, n, move) {
    const eat = want.reduce((a, k) => a + (k === 'cafe' ? S.cup : k === 'lunch' || k === 'dinner' ? S[k] : 0), 0);
    return Math.max(0, (budget - move.hi) / n - eat);
  }
  // 같은 한식이라도 평균보다 훨씬 비싼 갈래에는 평균값을 붙이지 않는다.
  const DEAR = /한정식|한우|소고기|게,|대게|장어|아구|뷔페|오마카세|코스/;
  // 둘이 흔히 시키는 값을 사람 수에 맞춘다. 어림할 근거가 없으면 null.
  function rough(p, c, n) {
    const cat = String(p.cat || ''), of = c === 'cafe' ? CHEAP.test(p.name + ' ' + cat) ? TOGO : CUP : c === 'food' ? DEAR.test(cat) && !/한식뷔페/.test(cat) ? null : setOf(p) || (BITE.test(cat) ? null : ETC) : PLAY.find(v => v.re.test(cat + ' ' + p.name));
    return of ? won(Math.round(of.lo * n / 2), Math.round(of.hi * n / 2), c === 'food' ? 'avg' : 'guess', { set: of.k, say: n === 2 ? of.say : '' }) : null;
  }
  // ── 예산에 맞춘 차림 ── 정한 예산은 가장 많이 나올 때의 값이 닿을 위쪽이다. 딱 떨어지지 않으므로 8%까지만 넘긴다(12만 원이면 12만 9천 원).
  const lim = b => Math.floor(b * 1.08);
  // 가장 많이 나올 때의 값이 예산의 90%는 되게 고른다. 그보다 적으면 얼마가 남는지 적는다.
  const NEAR = .9;
  // 한 집에서 둘이 시키는 차림을 싼 것부터 [값, 높은 값, 말]. 무엇을 시키는지 정해 두면 값의 폭이 좁아진다. 값의 근거는 SETS, ETC, CUP에 적은 것과 같다.
  const SIZE = {
    grill: () => [[M['삼겹살 200g'] * 2 + M.김치찌개, 0, '고기 2인분+찌개'], [M['삼겹살 200g'] * 3 + M.김치찌개, M['삼겹살 200g'] * 3 + M.냉면, '고기 3인분+식사 하나'], [M['삼겹살 200g'] * 3 + M.냉면 * 2, 0, '고기 3인분+냉면 둘']],
    shabu: w => [[w.rest || w.eve ? 59800 : 49800, 0, '샤브샤브 2인']],
    sushi: w => [w.rest ? [67800, 0, '초밥 2인'] : w.eve ? [51800, 67800, '초밥 2인'] : [51800, 0, '초밥 2인']],
    raw: () => [[60000, 0, '모둠회 소'], [80000, 0, '모둠회 중']],
    west: () => [[40000, 53800, '파스타 둘'], [76800, 0, '파스타+스테이크']],
    asia: () => [[22000, 0, '쌀국수 둘'], [36000, 0, '팟타이+커리']],
    hen: (w, t) => /삼계탕/.test(t) ? [[M.삼계탕 * 2, 0, '삼계탕 둘']] : /닭갈비/.test(t) ? [[26000, 0, '닭갈비 2인분']] : null,
    bowl: () => [[M.칼국수 * 2, M.냉면 * 2, '한 그릇씩'], [M.칼국수 * 2 + 12000, M.냉면 * 2 + 12000, '한 그릇씩+전']],
    etc: () => [[ETC.lo, 0, '한 끼 평균'], [ETC.hi, 0, '맛집 평균']],
    cup: (w, t) => /스타벅스|투썸|이디야|파스쿠찌|할리스|엔제리너스|커피빈|폴 ?바셋/.test(t) ? [[CUP.lo, 0, CUP.say]] : /디저트|베이커리|제과/.test(t) ? [[CUP.hi, 0, CUP.say]] : null
  };
  // o: 요일과 휴일, at: 그 집에 닿는 시각(분). 돌려주는 값은 cost와 같은 모양이고 tier(차림 번호)가 붙는다. 값을 모르면 빈 목록.
  function orders(p, c, n, o, at) {
    const sure = known(p, n, o && o.day), L = [], put = (lo, hi, by, more) => L.push(won(Math.round(lo), Math.round(hi || lo), by, { ...more, tier: L.length }));
    if (sure && sure.by !== 'shop') return [sure];
    if (sure) {
      // 그 집 메뉴를 알면 무엇을 시킬지까지 정해 값을 하나로 만든다. 고깃집은 한 사람 몫을 더 시키고, 둘이면 서로 다른 것 하나씩.
      const V = sure.menu.filter(m => !SIDE.test(m[0])), W = V.length ? V : sure.menu, more = { asOf: sure.asOf, menu: sure.menu }, set = setOf(p), k = n + Math.max(1, Math.round(n / 2)), nm = m => String(m[0]).replace(/\s*[(\[].*$/, '').trim() || String(m[0]);
      const T = c === 'food' && set && set.k === 'grill' ? W.map(m => [m[1] * k, nm(m) + ' ' + k + '인분']) : n === 2 && W.length > 1 ? W.flatMap((a, i) => W.slice(i + 1).map(b => [a[1] + b[1], nm(a) + '+' + nm(b)])) : W.map(m => [m[1] * n, nm(m) + (n > 1 ? ' ' + n + '개' : '')]);
      T.sort((a, b) => a[0] - b[0]).filter((v, i, A) => !i || v[0] !== A[i - 1][0]).slice(-4).forEach(v => put(v[0], 0, 'shop', { ...more, say: v[1] })); return L;
    }
    const g = rough(p, c, n); if (!g) return [];
    const w = { rest: !!o && (o.day === 0 || o.day === 6 || o.holiday === true), eve: at >= 17 * 60 }, S = SIZE[g.set] && SIZE[g.set](w, String(p.cat || '') + ' ' + p.name);
    if (!S) return [{ ...g, tier: 0 }];
    for (const [lo, hi, say] of S) put(lo * n / 2, (hi || lo) * n / 2, g.by, { set: g.set, say: n === 2 ? say : '' }); return L;
  }
  // 칸마다의 차림(lists)에서 하나씩 골라, 가장 많이 나올 때의 값이 room을 넘지 않으면서 aim에 가장 가깝게 한다. 못 맞추면 가장 싼 차림이고 fit이 false다.
  function serve(lists, aim, room) {
    let P = [{ hi: 0, at: [] }];
    for (const L of lists) { const N = new Map(); for (const a of P) (L.length ? L : [null]).forEach((c, i) => { const hi = a.hi + (c ? c.hi : 0); if (!N.has(hi)) N.set(hi, { hi, at: [...a.at, i] }); }); P = [...N.values()]; }
    const ok = P.filter(a => a.hi <= room), b = ok.length ? ok.reduce((a, b) => Math.abs(b.hi - aim) < Math.abs(a.hi - aim) ? b : a) : P.reduce((a, b) => b.hi < a.hi ? b : a);
    return { hi: b.hi, fit: ok.length > 0, costs: lists.map((L, i) => L[b.at[i]] || null) };
  }
  // 쓸 돈에 맞는지 견줄 때만 쓰는 값. 화면에는 적지 않는다. 한우와 오마카세처럼 값을 모르는 비싼 갈래는 한 사람 6만 원으로 본다.
  const weigh = (p, c, cost, cap, n) => cost ? mid(cost) : c !== 'food' ? 0 : DEAR.test(p.cat || '') ? 60000 * n : Number.isFinite(cap) ? cap * n : 0;
  // 시작 시각에 맞춘 차례. 밥과 밥 사이는 네 시간 반을 비우고, 밥 바로 뒤에 카페를 두지 않는다.
  function slots(start) {
    if (start < 10 * 60 + 30) return ['cafe', 'play', 'lunch', 'play'];
    if (start < 14 * 60) return ['lunch', 'play', 'cafe', 'play', 'dinner'];
    if (start < 16 * 60) return ['play', 'cafe', 'play', 'dinner'];
    if (start < DINNER - 60) return ['play', 'dinner', 'night', 'late'];
    return ['dinner', 'night', 'late']; // late: 저녁에 갈 만한 바깥이 없으면 늦게까지 여는 카페
  }

  // spots: {food:[], cafe:[], date:[]}. 장소마다 {id,name,lat,lng} 와 있으면 cat, fee, free(무료인 요일), menu, open, spend(분), asOf.
  // 돌려주는 값: {ok, stops:[{c,x,at,end,stay,hop,cost,open}], move, sum:{lo,hi}, over, left, miss:[…]}
  function plan(o) {
    const budget = +o.budget, n = o.people || 2, day = o.day, start = Number.isFinite(hm(o.start)) ? hm(o.start) : 12 * 60;
    if (!(budget > 0) || !(n > 0)) return { ok: false, why: 'budget' };
    const S = shape(budget, n), used = new Set(o.skip || []), move = o.moved || ways(o, n), adult = o.adult === true, turn = o.turn || 0;
    const okPlace = (p, k) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !used.has(p.id) && p.group !== 'stay' && !(k === 'play' && !p.love && BIG.test(p.name || '')) && !((k === 'play' || k === 'night') && !fun(p)) && (p.love || !noCourse(p.name, p.cat)) && (adult || !PUB.test((p.cat || '') + ' ' + (p.name || '')));
    const sure0 = p => Array.isArray(p.free) && p.free.includes(day) ? 0 : p.fee || 0;
    const stops = []; let now = start, at = o.from || null, fed = -1e9;
    const want = slots(start); let purse = feeCap(S, want, budget, n, move);
    for (let i = 0; i < want.length; i++) {
      const k = want[i], c = k === 'lunch' || k === 'dinner' ? 'food' : k === 'cafe' || k === 'late' ? 'cafe' : 'date';
      if (k === 'cafe' && stops.length && stops[stops.length - 1].c === 'food') continue;
      if (k === 'late' && stops.some(s => s.k === 'night')) continue;
      const list = [];
      for (const p of (o.spots && o.spots[c]) || []) {
        if (!okPlace(p, k)) continue;
        const h = at ? hop(at, p, o.leg) : { min: 0, m: 0, way: 'walk', real: true, fare: 0 };
        if (stops.length && h.way !== 'walk' && !(h.m <= (o.way === 'car' ? 8000 : o.way === 'transit' ? 5000 : 0))) continue; // 걸어갈 곳이 먼저이고, 모자랄 때만 타고 간다
        const show = p.show === true;
        const stay = (o.stay && o.stay[stops.length]) || p.spend || (k === 'dinner' ? STAY.dinner : c === 'food' ? STAY.food : c === 'cafe' ? STAY.cafe : k === 'night' ? STAY.night : show ? STAY.show : STAY.walk);
        let t = five(now + h.min);
        if (k === 'dinner') t = Math.max(t, Math.min(DINNER, start >= 14 * 60 ? DINNER : 24 * 60), five(fed + GAP));
        const open = openAt(p, t, stay, day, o.holiday, o.month);
        const out = o.wet === true && c === 'date' && !inside(p);
        if (out && k === 'night') continue;
        if (open === false || (c === 'date' && dark(p, t + stay)) || (k === 'late' && open == null && t + stay > LATE)) continue;
        // 경복궁과 경복궁 건청궁처럼 한 곳의 안팎은 두 곳으로 치지 않는다.
        if (c === 'date' && (sure0(p) > Math.max(0, purse) || stops.some(s => s.c === 'date' && (metres(s.x, p) <= 60 || p.name.startsWith(s.x.name) || s.x.name.startsWith(p.name))))) continue;
        const od = o.fit ? orders(p, c, n, o, t) : null, sure = known(p, n, day), cost = od ? od[0] || null : sure || rough(p, c, n), cap = c === 'cafe' ? S.cup : c === 'food' ? S[k] : Infinity;
        if (o.fit && c === 'food' && !cost && !p.love) continue; // 예산을 정했으면 값을 어림할 수 없는 집은 넣지 않는다
        if (sure && sure.by === 'shop' && (od ? od[0].hi : sure.lo) > cap * n) continue;
        // 찜해 둔 곳, 값과 여는 시간을 아는 곳, 가까운 곳, 앞에서 고른 놀 곳과 갈래가 다른 곳부터.
        const same = stops.some(s => s.c === c && (c === 'date' ? !!s.x.show === show : (s.x.cat || '') === (p.cat || '')));
        const fit = cost && !cost.open ? mid(cost) > cap * n ? 200 + (mid(cost) / n - cap) / 50 : c === 'food' && thin(cost, cap * n) ? 150 : 0 : k === 'dinner' && S.left ? 0 : 900;
        list.push({ p, h, t, stay, open, cost, cap, od, rank: fit - (k === 'play' && open && !stops.some(s => s.c === 'date') && endOf(p.open, o.month) <= 19 * 60 ? 350 : 0) - (sure && c === 'date' && !sure.open ? 200 : 0) + (open ? 0 : 300) + (same ? 400 : 0) - (p.love ? 1500 : 0) + (out ? 1200 : 0) + (stops.length ? h.m + (h.m < 120 ? 300 : 0) : 0) });
      }
      if (!list.length) continue;
      list.sort((a, b) => a.rank - b.rank || String(a.p.id).localeCompare(String(b.p.id)));
      const g = list[stops.length ? 0 : turn % list.length];
      used.add(g.p.id);
      stops.push({ k, c, x: g.p, at: g.t, end: g.t + g.stay, stay: g.stay, hop: g.h, cost: g.cost, open: g.open, ...(g.od ? { od: g.od } : {}) });
      now = g.t + g.stay; at = g.p; if (c === 'food') fed = g.t; // 밥과 카페에서 아낀 만큼 놀 곳에 쓸 수 있다.
      if (c === 'date') purse -= sure0(g.p); else if (g.cost && Number.isFinite(g.cap)) purse += g.cap - mid(g.cost) / n;
    }
    const miss = ['food', 'cafe', 'date'].filter(c => want.some(k => k !== 'late' && (k === 'lunch' || k === 'dinner' ? 'food' : k === 'cafe' || k === 'late' ? 'cafe' : 'date') === c) && !stops.some(s => s.c === c));
    if (stops.length < 2 || !stops.some(s => s.c === 'food')) return { ok: false, why: 'few', miss };
    rest(stops, o.month);
    // 놀 곳이 모자라 저녁까지 한 시간 반 넘게 비면 저녁을 빼고 반나절 코스로 둔다.
    if (stops[stops.length - 1].gap > 90) stops.pop();
    if (o.fit) settle(stops, budget, move.hi);
    for (const s of stops) if (!s.cost) s.cost = won(0, 0, s.k === 'dinner' && S.left && !o.fit ? 'left' : 'ask');
    return total({ ok: true, fit: !!o.fit, budget, people: n, start, stops, move, miss });
  }

  // 고른 곳들의 차림을 예산에 맞춘다. 가장 싼 차림으로도 넘으면 카페, 점심, 돈 드는 놀 곳의 차례로 한 곳씩 뺀다. 밥 한 끼는 남긴다.
  function settle(stops, budget, move) {
    const run = () => serve(stops.map(s => s.od || (s.cost ? [s.cost] : [])), budget - move, lim(budget) - move); let R = run();
    while (!R.fit && stops.length > 2) {
      const i = [s => s.c === 'cafe', s => s.k === 'lunch' && stops.some(q => q.k === 'dinner'), s => s.c === 'date' && s.cost && s.cost.hi > 0].map(f => stops.findIndex(s => f(s) && !s.x.love)).find(i => i >= 0); if (i == null) break;
      stops.splice(i, 1); R = run();
    }
    stops.forEach((s, i) => { s.cost = R.costs[i]; delete s.od; });
  }

  // 저녁까지 시간이 남으면 바로 앞의 놀 곳과 카페에 나누어 더 머문다. 한 곳에 40분 넘게 더하지 않고, 닫는 시각은 넘기지 않는다.
  function rest(stops, month) {
    const time = o => !o || o.always ? null : o.m ? o.m[(month || 0) - 1] && [o.m[month - 1].slice(0, 2)] : o.h;
    const i = stops.findIndex(s => s.k === 'dinner'); if (i < 1) return;
    let gap = stops[i].at - five(stops[i - 1].end + stops[i].hop.min);
    for (let j = i - 1; j >= 0 && gap >= 10; j--) {
      const s = stops[j]; if (s.c === 'food' || s.x.spend) continue;
      const H = time(s.x.open), room = H ? Math.max(0, ...H.filter(([a, b]) => s.at >= a && s.end <= b).map(h => h[1] - s.end)) : 40;
      const add = Math.floor(Math.min(gap, 40, room) / 5) * 5; if (add < 5) continue;
      s.stay += add; s.end += add; gap -= add;
      for (let q = j + 1; q < i; q++) {
        const L = time(stops[q].x.open);
        if (L && !L.some(([a, b]) => stops[q].at + add >= a && stops[q].end + add <= b)) { s.stay -= add; s.end -= add; gap += add; for (let r = j + 1; r < q; r++) { stops[r].at -= add; stops[r].end -= add; } break; }
        stops[q].at += add; stops[q].end += add;
      }
    }
    if (gap > 0) stops[i].gap = gap;
  }

  // 오가는 교통비. 집에서 오가는 길을 모르면 대중교통 기본요금 왕복부터 30km 거리까지의 폭으로 적는다.
  function ways(o, n) {
    const teen = o.teen === true, base = teen ? FARE.teenBus : FARE.bus, rail = teen ? FARE.teenRail : FARE.rail;
    if (o.car) {
      const c = o.car; // {km, perL, won, toll, park} 를 모두 알 때만 셈한다
      if (!(c.km >= 0) || !(c.perL > 0) || !(c.won > 0)) return won(0, 0, 'ask', { way: 'car' });
      const g = Math.round(c.km / c.perL * c.won / 100) * 100 + (c.toll || 0);
      return won(g + (c.park || 0), g + (c.park || 0), 'guess', { way: 'car', noPark: c.park == null });
    }
    if (o.fare > 0) return won(o.fare * 2 * n, o.fare * 2 * n, 'fare', { way: 'ride' });
    return won(base * 2 * n, (rail + 4 * FARE.step) * 2 * n, 'fare', { way: 'ride', asOf: FARE.asOf });
  }

  // 합계. 값을 모르는 저녁(left)은 남은 예산을 그대로 적어 준다. 넘을 수 있으면 over로 알린다.
  function total(p) {
    if (p.stops.some(s => s.cost.by === 'ask')) for (const s of p.stops) if (s.cost.by === 'left') s.cost = won(0, 0, 'ask'); // 모르는 값이 있으면 남은 돈도 알 수 없다
    const L = [...p.stops.map(s => s.cost), p.move];
    const lo = L.reduce((a, c) => a + c.lo, 0), hi = L.reduce((a, c) => a + c.hi, 0), left = p.stops.find(s => s.cost.by === 'left');
    const free = Math.floor((p.budget - hi) / 1000) * 1000;
    if (left) left.cost.upTo = Math.max(0, free);
    return { ...p, sum: { lo, hi }, over: hi > p.budget, sure: lo > p.budget, short: hi > lim(p.budget) ? hi - p.budget : 0, spare: p.fit && hi < p.budget * NEAR ? p.budget - hi : 0, left: Math.max(0, free),
      ask: L.filter(c => c.by === 'ask' && c.way !== 'car').length, guess: L.some(c => c.by === 'avg' || c.by === 'guess') };
  }

  // 5만 원보다 적으면 12,000원처럼, 많으면 7만 8천 원처럼 적는다. 낮은 값은 내리고 높은 값은 올려 천 원까지만 적는다.
  const comma = w => String(w).replace(/\B(?=(\d{3})+$)/g, ',');
  const man = w => { const t = Math.round(w / 1000), m = Math.floor(t / 10); return (m ? m + '만' : '') + (t % 10 ? (m ? ' ' : '') + t % 10 + '천' : '') || '0'; };
  function span(lo, hi) {
    if (!hi) return '0원';
    if (lo === hi) return comma(hi) + '원';
    const a = Math.floor(lo / 1000) * 1000, b = Math.ceil(hi / 1000) * 1000;
    return b < 1000000 ? comma(a) + '~' + comma(b) + '원' : man(a) + '~' + man(b) + ' 원';
  }
  // 예산으로 모자란 돈. 천 원까지만, 올려서 적는다.
  const lack = v => '예산보다 ' + comma(Math.ceil(v / 1000) * 1000) + '원쯤 더 들어요', rest1 = v => '예산에서 ' + comma(Math.floor(v / 1000) * 1000) + '원쯤 남아요';
  // 한 줄 말. 화면은 이 말만 쓴다.
  function say(c, who = '둘이 ') {
    return c.by === 'free' ? '무료' : c.by === 'mine' ? span(c.lo, c.hi) : c.by === 'left' ? who + man(c.upTo) + ' 원까지' : c.by === 'ask' ? '값은 확인 필요' : (c.by === 'avg' || c.by === 'guess' ? '예상 ' : '') + span(c.lo, c.hi);
  }
// 값을 모르는 곳이 있으면 코스 전체의 값처럼 보이지 않게, 무엇만 더한 값인지 앞에 적는다.
  const only = (L, lo, hi) => (L.some(c => c.by !== 'ask' && c.by !== 'left') ? '아는 값만 ' : '교통비만 ') + span(lo, hi);
  const head = p => { const L = p.stops.map(s => s.cost); return (p.ask ? only(L, p.sum.lo, p.sum.hi) + ' · 값 모르는 곳 ' + p.ask + '곳 빼고' : '예상 ' + (L.some(c => c.by === 'left') ? man(p.budget) + ' 원 안' : span(p.sum.lo, p.sum.hi))) + (p.short ? ' · ' + lack(p.short) : p.spare ? ' · ' + rest1(p.spare) : ''); };

  // 착한가격업소와 카카오에서 찾은 가게 잇기. 이름이 같고 길 이름과 번호까지 같을 때만 그 가게 값으로 본다.
  const plain = s => String(s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^0-9a-z가-힣]/g, '');
  const road = s => { const m = String(s || '').replace(/\([^)]*\)/g, ' ').match(/([가-힣0-9.·]+(?:로|길))\s*(\d+(?:-\d+)?)(?!\s*(?:길|로))/); return m ? m[1] + ' ' + m[2] : ''; };
  function good(x, list) {
    const a = road(x && (x.road || x.addr)), nm = plain(x && x.name); if (!a || !nm) return null;
    const hit = (list || []).filter(g => plain(g[0]) === nm && road(g[1]) === a);
    return hit.length === 1 ? hit[0] : null;
  }

  // 받아 둔 값과 시간을 장소에 붙인다. play: facts/cost/play.json의 at, shops: 그 시군구의 착한가격업소 줄.
  // 관광공사 장소는 번호로, 카카오에서 찾은 나들이 곳은 이름이 같고 150m 안일 때만 잇는다. tours는 DateMedia.places가 준 줄이다.
  function dress(spots, data) {
    const D = data || {}, at = D.play || {}, out = {};
    const tours = D.tours || [];
    for (const c of ['food', 'cafe', 'date']) out[c] = ((spots && spots[c]) || []).map(p => {
      if (c !== 'date') { const g = good(p, D.shops); return g ? { ...p, menu: g[3], asOf: D.shopsAsOf } : p; }
      let id = /^t\d+$/.test(p.id || '') ? p.id.slice(1) : '';
      if (!id) { const n = plain(p.name), H = n ? tours.filter(t => plain(t.name) === n && metres(t, p) <= 150) : []; if (H.length === 1) id = String(H[0].id).slice(1); }
      const r = id && Object.prototype.hasOwnProperty.call(at, id) ? at[id] : null;
      return r && r[1] ? { ...p, ...r[1], show: !!r[1].show, asOf: r[0] } : p;
    });
    return out;
  }

  // 시군구 하나의 값 자료를 받는다. area는 '서울특별시 중구' 같은 이름. 못 받으면 비워 두고 값은 확인 필요로 남는다.
  const kept = new Map();
  function json(url) {
    if (!kept.has(url)) kept.set(url, root.fetch(url).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(() => { kept.delete(url); return null; }));
    return kept.get(url);
  }
  async function load(area) {
    const [P, G] = await Promise.all([json('facts/cost/play.json'), json('facts/cost/good/index.json')]);
    const i = G && G.areas && G.areas[area], L = Number.isInteger(i) ? await json('facts/cost/good/' + i + '.json') : null;
    return { play: (P && P.at) || {}, playAsOf: P && P.asOf, shops: L || [], shopsAsOf: G && G.asOf };
  }

  // ── 어떤 코스든 다시 셈하기 ── 추천한 코스와 직접 짠 코스를 같은 셈으로 다룬다. 장소, 차례, 수단, 값 하나만 바뀌어도 tally를 다시 부르면 된다.
  // 휘발유 전국 평균. 오피넷 자료를 옮긴 보도의 2026년 12월 셋째 주 값. https://www.koreancenter.or.kr/news/articleView.html?idxno=1456413
  const GAS = { asOf: '2026-12-17', won: 1833.5, source: '한국석유공사 오피넷(전국 평균 휘발유)' };
  // 1리터로 가는 거리(km)는 차마다 달라 우리가 넓게 잡은 어림값이다. 본인이 고르면 perL로 받는다.
  const PERL = { lo: 10, hi: 16 };
  const NAMES = { food: '밥값', cafe: '카페값', date: '입장료', stay: '숙소값' };
  const placed = p => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng);
  const up100 = v => Math.ceil(v / 100) * 100, down100 = v => Math.floor(v / 100) * 100;

  // 한 사람의 대중교통 값. 10km까지 기본요금, 그 뒤 5km마다 100원, 50km 넘으면 8km마다 100원(수도권 전철과 환승, https://news.seoul.go.kr/traffic/archives/32754).
  // 직선거리는 실제 타는 거리보다 짧으므로 높은 값은 3할을 더한 거리로 셈한다. 100km가 넘으면 기차나 고속버스라 어림하지 않는다.
  function rideFare(m, teen) {
    const add = km => km <= 10 ? 0 : (Math.ceil((Math.min(km, 50) - 10) / 5) + (km > 50 ? Math.ceil((km - 50) / 8) : 0)) * FARE.step;
    if (m > 100000) return null;
    return { lo: (teen ? FARE.teenBus : FARE.bus) + add(m / 1300), hi: (teen ? FARE.teenRail : FARE.rail) + add(m / 1000) };
  }

  // 두 곳을 한 수단으로 옮기는 길. leg(a, b, way)가 실제 길 {min, m, fare, toll}을 주면 그것을 쓰고, 없으면 직선거리에 3할을 더해 어림한다(real:false).
  function path(a, b, way, leg) {
    const v = leg && leg(a, b, way);
    if (v && v.min > 0) return { way, min: Math.ceil(v.min), m: Math.round(v.m || 0), real: true, fare: v.fare == null ? null : v.fare, fareMax: v.fareMax == null ? null : v.fareMax, toll: v.toll == null ? null : v.toll, taxi: v.taxi > 0 ? v.taxi : null, mix: !!v.mix };
    const m = Math.round(metres(a, b) * 1.3), long = Math.max(0, m - 20000);
    const min = way === 'walk' ? Math.max(1, m / 67) : way === 'car' || way === 'taxi' ? 5 + (m - long) / 400 + long / 1000 : 12 + (m - long) / 300 + long / 700;
    return { way, min: Math.ceil(min), m, real: false, fare: null, fareMax: null, toll: null };
  }

  // 장소 하나의 값. 차례는 본인이 고친 값, 확인한 값, 추천할 때 붙인 어림값, 갈래 평균. 없으면 0원이 아니라 ask.
  function price(s, n, day, edits) {
    const e = edits && edits[s.key];
    if (e != null && e !== '' && Number.isFinite(+e) && +e >= 0) return won(Math.round(+e), Math.round(+e), 'mine');
    const p = s.x || {}; if (s.cost && s.cost.tier != null && s.costFor === n) return s.cost; // 예산에 맞춰 고른 차림
    const sure = known(p, n, day); if (sure) return sure;
    if (s.cost && (s.cost.by === 'avg' || s.cost.by === 'guess') && s.costFor === n) return s.cost;
    return rough(p, s.c, n) || won(0, 0, 'ask');
  }

  // 주차 요금 한 번. r: [이름, 위도, 경도, 기본 분, 기본 원, 추가 분, 추가 원, 하루 원, 기준일]
  const parkWon = (r, min) => { const w = r[4] + (min > r[3] && r[5] ? Math.ceil((min - r[3]) / r[5]) * r[6] : 0); return r[7] ? Math.min(w, r[7]) : w; };
  // 걸어서 갈 만한(직선 500m) 주차장 가운데 가장 싼 곳과 가장 비싼 곳의 폭. 자리가 있는지는 모른다.
  function parking(x, min, lots) {
    const L = (lots || []).filter(r => metres(x, { lat: r[1], lng: r[2] }) <= 500).map(r => ({ r, w: parkWon(r, min) })).sort((a, b) => a.w - b.w);
    return L.length ? won(L[0].w, L[L.length - 1].w, 'guess', { near: L.length, name: L[0].r[0], asOf: L[0].r[8] }) : null;
  }

  // o.stops: [{c, x, k?, stay?, tm?('14:00'처럼 본인이 정한 시각), way?(이 칸으로 올 때의 수단), cost?}] 차례대로.
  // o.pick(m, 시각): 섞어 고른 수단으로 한 구간의 수단을 정한다('walk'|'transit'|'taxi'|'car'). 있으면 o.way의 거리 셈 대신 쓴다. 택시 값은 받은 길에 적힌 예상 요금만 쓰고, 없으면 빠진 값으로 적는다.
  // o.way: 'auto'(가까우면 걷고 멀면 대중교통) | 'transit' | 'car' | 'walk'
  // o.homes: [{who, ll:[위도, 경도]}] 출발 동네. 혼자면 하나. 비우면 오가는 값은 빠진 것으로 적는다.
  // o.car: {driver: 0 또는 1, pickup: 데리러 가면 true}. 수단이 차일 때만 본다. 안 태우러 가면 다른 사람은 대중교통으로 오간다.
  // o.leg(a, b, way): 받아 둔 실제 길. o.edits: {열쇠: 원} 본인이 고친 값(모두 합친 값). o.lots: 주차장 줄. o.people, o.day, o.month, o.holiday, o.start, o.budget, o.perL, o.teen
  function tally(o) {
    const n = o.people || (o.homes && o.homes.length) || 2, way = ['transit', 'car', 'walk'].includes(o.way) ? o.way : 'auto', drive = way === 'car';
    const homes = (o.homes || []).filter(h => h && Array.isArray(h.ll) && h.ll.every(Number.isFinite)).map(h => ({ who: h.who, lat: h.ll[0], lng: h.ll[1] }));
    const D = Math.min(Math.max(0, (o.car && o.car.driver) || 0), Math.max(0, homes.length - 1)), pickup = !!(drive && o.car && o.car.pickup && homes.length > 1);
    const miss = [], asks = [], ride = { lo: 0, hi: 0, sure: 0, some: false }, cab = { won: 0, some: false }, seen = {};
    const lack = (what, say, more) => { if (!miss.some(v => v.say === say && v.key === (more && more.key))) miss.push({ what, say, ...more }); };
    let carM = 0, toll = 0, tollLost = false, carUsed = false;

    // 길 하나를 셈에 넣는다. heads는 함께 옮기는 사람 수(대중교통 값에만 쓴다).
    const go = (a, b, w, heads) => {
      const r = path(a, b, w, o.leg);
      if (!r.real) asks.push({ a: [a.lat, a.lng], b: [b.lat, b.lng], way: w === 'taxi' ? 'car' : w });
      if (w === 'taxi') { if (r.taxi) { const t = r.taxi * Math.ceil(heads / 4); r.cost = won(t, t, 'guess'); cab.won += t; cab.some = true; } else { r.cost = won(0, 0, 'ask'); lack('move', '택시비'); } }
      if (w === 'car') { carUsed = true; carM += r.m; if (r.toll == null) tollLost = true; else toll += r.toll; }
      if (w === 'transit') {
        if (r.fare != null) { r.cost = won(r.fare * heads, (r.fareMax == null ? r.fare : r.fareMax) * heads, 'fare'); if (r.cost.lo === r.cost.hi) ride.sure += r.cost.lo; }
        else { const f = rideFare(r.m, o.teen === true); r.cost = f ? won(f.lo * heads, f.hi * heads, 'guess') : won(0, 0, 'ask'); if (!f) lack('move', '먼 길 교통비'); }
        ride.some = true; ride.lo += r.cost.lo; ride.hi += r.cost.hi;
      }
      return r;
    };
    const by = (a, b, at) => o.pick(metres(a, b) * 1.3, at);
    const pickWay = (a, b, own, at) => !own && o.pick ? by(a, b, at) : own === 'walk' || own === 'transit' || (own === 'car' && drive) ? own : way === 'walk' ? 'walk' : metres(a, b) * 1.3 <= (drive ? 1000 : LEG) ? 'walk' : drive ? 'car' : 'transit';

    const stops = []; let now = NaN, last = null, carAt = null; const parks = [];
    (o.stops || []).forEach((s, i) => {
      const x = s.x || {}, base = String(x.id || x.name || 'n' + i), key = seen[base] ? base + '#' + (seen[base] + 1) : base; seen[base] = (seen[base] || 0) + 1;
      const q = { ...s, key, x }, own = hm(s.tm); let h = null;
      if (i && last && placed(x)) {
        const w = pickWay(last, x, s.way, now); h = go(last, x, w, n);
        // 차를 세워 두고 걸어온 뒤 다시 차로 갈 때는 차까지 돌아가는 길을 더한다.
        if (w === 'car') { if (carAt && carAt.x !== last) { const b = go(last, carAt.x, 'walk', n); h.back = b.min; h.min += b.min; } if (carAt) carAt.to = now + (h.back || 0); }
      } else if (i) { h = { way: null, min: 0, m: 0, real: false, lost: true }; lack('time', '옮기는 시간', { key }); }
      const ready = i ? now + h.min : Number.isFinite(own) ? own : Number.isFinite(hm(o.start)) ? hm(o.start) : 720;
      q.hop = h; q.at = i ? five(ready) : ready;
      if (i && Number.isFinite(own)) { if (own >= ready) { q.wait = own - ready; q.at = own; } else q.late = ready - own; }
      const def = x.spend || (s.c === 'food' ? (q.at >= 17 * 60 ? STAY.dinner : STAY.food) : s.c === 'cafe' ? STAY.cafe : s.c === 'stay' ? 0 : x.show ? STAY.show : STAY.walk);
      q.stay = Number.isFinite(s.stay) && s.stay >= 0 ? s.stay : def; q.stayBy = Number.isFinite(s.stay) ? 'mine' : x.spend ? 'place' : 'guess';
      q.end = q.at + q.stay; now = q.end; q.open = openAt(x, q.at, q.stay, o.day, o.holiday, o.month);
      q.cost = price(q, n, o.day, o.edits);
      if (q.cost.by === 'ask') lack('spot', (x.name ? x.name + ' ' : '') + (NAMES[s.c] || '쓴 돈'), { key });
      if (placed(x)) { if (drive && (!carAt || h && h.way === 'car')) { if (carAt) parks.push(carAt); carAt = { x, from: q.at, to: null, key }; } last = x; } else if (drive && carAt) carAt.to = null;
      stops.push(q);
    });
    if (!stops.length) return { ok: false, why: 'empty' };

    // 각자 집에서 첫 장소까지, 마지막 장소에서 각자 집까지.
    const first = stops.find(s => placed(s.x)), end = [...stops].reverse().find(s => placed(s.x)), far = [];
    if (first && homes.length) {
      const solo = (a, b, at) => o.pick ? (w => w === 'car' || w === 'walk' && metres(a, b) * 1.3 > 4000 ? 'transit' : w)(by(a, b, at)) : metres(a, b) * 1.3 <= LEG || way === 'walk' ? 'walk' : 'transit', other = homes[1 - D];
      let backWalk = 0; if (drive && carAt && carAt.x !== end.x) { backWalk = go(end.x, carAt.x, 'walk', n).min; }
      if (drive && carAt) carAt.to = stops[stops.length - 1].end + backWalk;
      const from = drive && carAt ? carAt.x : end.x, start = stops[0].at, fin = stops[stops.length - 1].end;
      if (pickup) {
        const a = go(homes[D], other, 'car', 1), b = go(other, first.x, 'car', 2), c = go(from, other, 'car', 2), d = go(other, homes[D], 'car', 1);
        far[D] = { go: { way: 'car', min: a.min + b.min, real: a.real && b.real }, back: { way: 'car', min: backWalk + c.min + d.min, real: c.real && d.real } };
        far[1 - D] = { go: { way: 'car', min: b.min, real: b.real, picked: true }, back: { way: 'car', min: backWalk + c.min, real: c.real, picked: true } };
      } else homes.forEach((h, i) => {
        const car = drive && i === D, A = go(h, first.x, car ? 'car' : solo(h, first.x, start), 1), B = go(car ? from : end.x, h, car ? 'car' : solo(end.x, h, fin), 1);
        far[i] = { go: A, back: car ? { ...B, min: B.min + backWalk } : B };
      });
      far.forEach((f, i) => { f.who = homes[i].who; f.leave = Math.floor((start - f.go.min) / 5) * 5; f.home = five(fin + f.back.min); f.cost = !drive || (!pickup && i !== D) ? sumOf([f.go.cost, f.back.cost]) : null; });
    } else if (drive && carAt) carAt.to = stops[stops.length - 1].end;
    if (homes.length < n) lack('home', homes.length ? '한 사람이 오가는 값' : '집에서 오가는 값');

    // 교통비. 버스와 지하철, 기름값, 통행료, 주차비를 따로 셈해 둔다.
    const E = o.edits || {}, mine = k => E[k] != null && E[k] !== '' && Number.isFinite(+E[k]) && +E[k] >= 0 ? won(Math.round(+E[k]), Math.round(+E[k]), 'mine') : null, move = [];
    if (ride.some) move.push({ k: 'ride', say: '버스·지하철', cost: mine('ride') || won(ride.lo, ride.hi, ride.sure === ride.hi && ride.lo === ride.hi ? 'fare' : 'guess', { asOf: FARE.asOf, where: FARE.where }) });
    if (cab.some) move.push({ k: 'taxi', say: '택시비', cost: mine('taxi') || won(cab.won, cab.won, 'guess') });
    if (mine('ride')) for (let i = miss.length - 1; i >= 0; i--) if (miss[i].what === 'move') miss.splice(i, 1);
    if (carUsed) {
      const km = carM / 1000, p = +o.perL > 0 ? { lo: +o.perL, hi: +o.perL } : PERL;
      move.push({ k: 'gas', say: '기름값', km: Math.round(km * 10) / 10, cost: mine('gas') || won(down100(km / p.hi * GAS.won), up100(km / p.lo * GAS.won), 'guess', { asOf: GAS.asOf }) });
      const t = mine('toll') || (tollLost ? null : won(toll, toll, 'fee'));
      if (!t) lack('toll', '통행료', { key: 'toll' }); else if (t.hi || t.by === 'mine') move.push({ k: 'toll', say: '통행료', cost: t });
    }
    if (drive && first) {
      if (carAt) parks.push(carAt);
      const m = mine('park'), L = m ? [] : parks.map(v => Number.isFinite(v.to) ? parking(v.x, Math.max(0, v.to - v.from), o.lots) : null), ok = L.filter(Boolean);
      if (m) move.push({ k: 'park', say: '주차비', cost: m });
      else { if (ok.length) move.push({ k: 'park', say: '주차비', at: ok.map(v => v.name), apart: true, cost: { ...sumOf(ok), by: 'guess' } }); if (ok.length < parks.length) lack('park', ok.length ? '주차비 ' + (parks.length - ok.length) + '곳' : '주차비', { key: 'park' }); }
    }

    // 확인한 값과 예상한 값은 끝까지 따로 더한다.
    const costs = [...stops.map(s => s.cost), ...move.filter(v => !v.apart).map(v => v.cost)], isSure = c => ['mine', 'free', 'fee', 'shop', 'fare'].includes(c.by);
    const part = L => ({ ...sumOf(L), ask: L.filter(c => c.by === 'ask').length, guess: L.some(c => c.by === 'avg' || c.by === 'guess') });
    const eat = part(stops.filter(s => s.c === 'food' || s.c === 'cafe').map(s => s.cost)), play = part(stops.filter(s => s.c !== 'food' && s.c !== 'cafe').map(s => s.cost)), trip = part(move.filter(v => !v.apart).map(v => v.cost));
    const known0 = sumOf(costs.filter(isSure)), guess = sumOf(costs.filter(c => c.by === 'avg' || c.by === 'guess')), sum = sumOf(costs), B = +o.budget > 0 ? +o.budget : null, all = sum.hi + move.filter(v => v.apart).reduce((w, v) => w + v.cost.hi, 0);
    const s0 = stops[0].at, s1 = stops[stops.length - 1].end, F = far.filter(Boolean);
    const time = { start: s0, end: s1, stay: stops.reduce((a, s) => a + s.stay, 0), move: stops.reduce((a, s) => a + (s.hop ? s.hop.min : 0), 0), leave: F.length ? Math.min(...F.map(f => f.leave)) : null, home: F.length ? Math.max(...F.map(f => f.home)) : null };
    time.wait = s1 - s0 - time.stay - time.move; time.total = (time.home == null ? s1 : time.home) - (time.leave == null ? s0 : time.leave);
    return { ok: true, people: n, way, stops, homes: far, eat, play, move: { ...trip, items: move }, sum, known: known0, guess, miss, asks, time,
      real: !asks.length, budget: B, over: B != null && all > B, short: B != null && all > lim(B) ? all - B : 0, sure: B != null && sum.lo > B, spare: B != null && all < B * NEAR ? B - all : 0, left: B == null ? null : Math.max(0, B - sum.hi) };
  }
  // 실제 길로 다시 재니 공연 시작에 늦으면, 앞의 곳에서 머무는 시간을 뒤에서부터 줄여 5분 앞서 닿게 한다. low(s): 그곳에서 가장 짧게 머무는 분
  // 돌려주는 값: {자리: 새로 머무는 분}. 늦지 않으면 null.
  function trim(stops, low) {
    const i = (stops || []).findIndex(s => s.x && s.x.stage && s.late > 0); if (i < 1) return null;
    const out = {}; let need = stops[i].late + 5;
    for (let j = i - 1; j >= 0 && need > 0; j--) { const cut = Math.min(Math.ceil(need / 5) * 5, Math.floor((stops[j].stay - low(stops[j])) / 5) * 5); if (cut >= 5) { out[j] = stops[j].stay - cut; need -= cut; } }
    return Object.keys(out).length ? out : null;
  }
  function sumOf(L) { return L.filter(Boolean).reduce((a, c) => ({ lo: a.lo + c.lo, hi: a.hi + c.hi }), { lo: 0, hi: 0 }); }

  // 총액 옆에 붙일 말. big은 큰 글자, sure와 guess는 나눠 적을 값, miss는 총액에서 빠진 것이다. miss가 있으면 반드시 총액 바로 옆에 둔다.
  function lines(t) {
    const m = t.miss.filter(v => v.what !== 'time').map(v => v.say), none = !t.sum.hi && m.length > 0, exact = t.guess.hi === 0 && t.sum.lo === t.sum.hi && !m.length;
    return { big: none ? '아직 모르는 값이 많아요' : t.miss.some(v => v.what === 'spot') ? only(t.stops.map(s => s.cost), t.sum.lo, t.sum.hi) : (exact ? '' : '예상 ') + span(t.sum.lo, t.sum.hi), sure: t.known.hi ? '확인한 값 ' + span(t.known.lo, t.known.hi) : '', guess: t.guess.hi ? '예상한 값 ' + span(t.guess.lo, t.guess.hi) : '',
      miss: m.length ? m.length > 2 ? '아직 값을 모르는 ' + m.length + '가지는 뺐어요' : m.join(', ') + ' 빼고' : '', apart: t.move.items.filter(v => v.apart && v.cost.hi).map(v => v.say + ' ' + span(v.cost.lo, v.cost.hi) + ' 별도').join(', '), over: t.short ? lack(t.short) : '', spare: t.spare ? rest1(t.spare) : '' };
  }

  // 세 수단을 나란히. 같은 코스를 수단만 바꿔 셈한다.
  const compare = o => ['transit', 'car', 'walk'].map(way => ({ way, t: tally({ ...o, way, stops: (o.stops || []).map(s => ({ ...s, way: undefined })) }) }));

  // 추천 코스를 직접 짠 코스와 같은 셈으로 넘긴다. 저녁처럼 값을 정하지 않은 칸은 빠진 값으로 남는다.
  const fromPlan = p => (p && p.stops || []).map((s, i) => ({ k: s.k, c: s.c, x: s.x, stay: s.stay, tm: !i || s.k === 'dinner' || s.x.stage ? clock(s.at) : '', cost: s.cost, costFor: p.people }));

  // 추천 코스를 짜고 각자 집에서 오가는 값까지 셈한다. 교통비 때문에 예산을 넘을 수 있으면 그만큼 아껴 한 번 더 짜 본다.
  function course(o) {
    const one = q => { const p = plan(q); return { plan: p, t: p.ok ? tally({ ...o, stops: fromPlan(p) }) : null }; };
    const a = one(o); if (!a.t || !a.t.over || !(a.t.move.hi > a.plan.move.hi)) return a;
    const b = one({ ...o, moved: won(a.t.move.lo, a.t.move.hi, 'guess') });
    return b.t && b.t.sum.hi < a.t.sum.hi && b.t.stops.length >= a.t.stops.length ? b : a;
  }

  // 코스가 지나는 네모의 주차장만 받는다. 차를 골랐을 때만 부른다.
  async function lots(points) {
    const idx = await json('facts/cost/park/index.json'), has = new Set((idx && idx.tiles) || []), want = new Set();
    for (const p of points || []) if (placed(p)) for (const a of [-.005, .005]) for (const b of [-.006, .006]) want.add(Math.floor((p.lat + a) * 10 + 1e-6) + '_' + Math.floor((p.lng + b) * 10 + 1e-6));
    return (await Promise.all([...want].filter(k => has.has(k)).map(k => json('facts/cost/park/' + k + '.json')))).flatMap(v => v || []);
  }

  return { plan, course, tally, lines, compare, trim, fromPlan, lots, rideFare, GAS, PERL, dress, load, total, shape, slots, hop, openAt, known, good, road, say, head, span, fun, noCourse, inside, unsure, lastRide, man, clock, hm, AVG, SETS, ETC, CUP, TOGO, PLAY, mid, thin, weigh, FARE, STAY, TIERS, ways, feeCap, rough, orders, serve, lim, NEAR, path, PUB };
});
