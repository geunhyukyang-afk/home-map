// app/date-course.js — 하루 코스를 실제 데이트처럼 짠다. 화면과 떨어져 있어 tests/date-course-788.test.js에서 그대로 시험한다.
// 먼저 하루의 중심이 되는 곳 하나를 정하고, 그 둘레에서 밥, 카페, 둘러볼 곳, 저녁, 밤 산책을 여러 가지로 이어 본 뒤 가장 나은 것을 고른다.
// 가까운 순서대로 잇지 않는다. 볼 만한지, 점수가 좋은지, 앞뒤가 다른지, 덜 걷고 되돌아가지 않는지를 함께 본다.
// 여기 있는 점수(w)는 우리가 정한 값이다. 화면에 사실처럼 적지 않는다. 값과 여는 시간은 date-budget.js가 센다.
// 브라우저에서는 window.DateCourse, Node 시험에서는 require()로 쓴다.
(function (root, factory) {
  const api = factory(root, typeof module === 'object' && module.exports ? require('./date-budget.js') : root && root.DateBudget);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (root) root.DateCourse = api;
})(typeof window !== 'undefined' ? window : null, function (root, B) {
  'use strict';

  // ── 어떤 곳인지 ── w: 하루를 걸 만한 정도, stay: [짧게, 보통, 길게] 머무는 분, out: 바깥, eve: 저녁에도 갈 만한 곳
  // 머무는 시간은 우리가 정한 어림값이다. 비석 하나를 한 시간 넘게 보지 않게 갈래마다 다르게 둔다.
  const KINDS = [
    ['play', /방탈출|보드게임|보드카페|만화카페|만화방|놀숲|벌툰|볼링|오락실|VR|아쿠아리움|아쿠아플라넷|찜질|스파/, { w: 17, stay: [60, 80, 100], eve: 1, tag: '함께 놀기' }],
    ['make', /공방|원데이|클래스/, { w: 14, stay: [60, 80, 100], tag: '만들기' }],
    ['movie', /영화관|시네마|CGV|메가박스/i, { w: 13, stay: [120, 130, 130], eve: 1, tag: '영화' }],
    ['stone', /(비|비석|신도비|동상|터|묘|고분군?|묘역|탑|탑지|우물|관천대|번사창|향나무|다래나무|은행나무|지주|장승|표지석|비각|고인돌|건물|별관|문|정|루)$|비&|동상|자결|촬영지|홍보|안내소|사업소|정수센터|체육|문화재단|문화원|총국|칠궁/, { w: -14, stay: [15, 20, 30], out: 1, tag: '잠깐 들르기' }],
    ['view', /전망대|스카이|타워$|타워 |케이블카|야경|천문대/, { w: 25, stay: [50, 60, 80], eve: 1, tag: '전망' }],
    ['water', /호수|한강|해변|해수욕장|저수지|물의 ?정원|두물머리|유원지|수변|포구|[가-힣]{2}천$|[가-힣]항$|섬$/, { w: 26, stay: [40, 60, 90], out: 1, eve: 1, tag: '물가 산책' }],
    ['house', /궁$|궁궐|궁과|경복궁|창덕궁|한옥|고택|가옥|성곽|읍성|산성|행궁|향교|서원|종묘|릉$|유네스코/, { w: 23, stay: [40, 65, 90], out: 1, tag: '옛집 구경' }],
    ['shop', /소품|편집숍|편집샵|셀렉트|서점|책방|문고|백화점|몰$|아울렛|쇼핑|쌈지길|인사동$|굿즈|플리마켓|디자인문구/, { w: 14, stay: [30, 40, 60], tag: '소품 구경' }],
    ['street', /거리|골목|길$|마을|시장|로데오|광장|도산공원/, { w: 24, stay: [40, 60, 80], out: 1, eve: 1, tag: '거리 구경' }],
    ['green', /공원|숲|수목원|정원|식물원|산책|둘레길|산$|세미원/, { w: 20, stay: [40, 60, 80], out: 1, tag: '초록 산책' }],
    ['show', /미술관|박물관|뮤지엄|전시관|과학관|문학관|역사관|기념관|전시/, { w: 19, stay: [50, 75, 100], tag: '전시' }],
    ['small', /갤러리|화랑|아트스페이스|아트센터/, { w: 7, stay: [25, 35, 45], tag: '작은 전시' }],
    ['pray', /(사|절|암)$|성당|교회|선원|사찰/, { w: 5, stay: [20, 30, 40], out: 1, tag: '둘러보기' }]];
  const ETC = { k: 'etc', w: 2, stay: [30, 40, 60], tag: '둘러보기' }, ROOM = /타워|스카이|아쿠아|곤충식물원|온실/;
  const bare = s => String(s || '').replace(/\s*[\[(][^\])]*[\])]?/g, '').trim(), plain = s => bare(s).toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const memo = new Map();
  // 공연(auto/media/shows.py)은 시작 시각과 걸리는 시간이 정해져 있다. stage: {t: [그날의 시작 시각(분)], len: 분, hall: 공연장}
  const STAGE = { k: 'stage', w: 18, stay: [60, 120, 240], eve: 1 };
  function kindOf(p) {
    if (p.stage) return { ...STAGE, tag: [p.catShort, p.stage.hall].filter(Boolean).join(' · ') };
    const n = bare(p.name), key = n + '|' + (p.cat || ''); if (memo.has(key)) return memo.get(key);
    // 노는 곳은 이름보다 갈래를 먼저 본다. 이름에 '숲'이 든 만화카페가 산책으로 읽히지 않게.
    const hit = (KINDS[0][1].test(String(p.cat || '')) ? KINDS[0] : /수변공원$/.test(p.cat || '') ? KINDS.find(k => k[0] === 'water') : null) || KINDS.find(([, re]) => re.test(n)) || KINDS.find(([k, re]) => k !== 'stone' && k !== 'pray' && re.test(String(p.cat || '').split('>').pop())), v = hit ? { k: hit[0], ...hit[2], ...(ROOM.test(n) ? { out: 0 } : {}), ...(hit[0] === 'street' && /마을|벽화/.test(n) ? { eve: 0 } : {}) } : ETC;
    if (memo.size > 3000) memo.clear(); memo.set(key, v); return v;
  }

  // ── 밥과 카페의 어울림 ── 데이트 끼니로 어색한 간식집과 패스트푸드는 뒤로, 앉아서 먹는 집은 앞으로.
  const SNACK = /패스트푸드|간식|제과|베이커리|떡,한과|도시락|구내식당|기사식당|샌드위치|토스트|아이스크림|도넛|닭강정|푸드코트/, CHAIN = /버거킹|맥도날드|롯데리아|맘스터치|KFC|서브웨이|이삭토스트|김밥천국|한솥|본죽|프랭크버거|노브랜드버거|길거리야/i;
  const QUICK = /분식|김밥|순대|해장국|감자탕|설렁탕|국밥|죽$/, LUNCH = /파스타|이탈|양식|브런치|샤브|돈까스|덮밥|국수|칼국수|일식|초밥|한정식|퓨전|태국|베트남|멕시|중국요리|만두|쌈밥|냉면|아시아|비빔밥/;
  const DINNER = /육류|고기|갈비|스테이크|이탈|양식|일식|초밥|회$|횟집|해물|생선|샤브|퓨전|중국요리|중식|양꼬치|한정식|전골|태국|프랑스|스페인|닭요리|곱창|오리|아시아/;
  const CUPS = /스타벅스|이디야|투썸|메가MGC|메가커피|컴포즈|빽다방|할리스|커피빈|파스쿠찌|엔제리너스|탐앤탐스|더벤티|매머드|바나프레소|공차|던킨|배스킨|파리바게|파리크라상|뚜레쥬르|하삼동|카페베네|요거프레소|커피베이|쥬씨|텐퍼센트|만월경|커피에반하다|셀렉토/, NOCAFE = /스터디|키즈|룸카페|무인|애견|독서실|만화|보드|방탈출|PC방/i, SWEET = /디저트|베이커리|제과|전통찻집|한옥|티하우스|빙수|케이크|로스터/;
  // ── 앉아서 먹는 집인지 ── 배달이나 포장만 하는 집은 데이트에 갈 수 없다. 업종이나 이름에 그렇게 적힌 집은 넣지 않는다.
  // 같은 상표도 매장마다 달라 상표 이름만으로는 빼지 않고, 가게마다 다녀온 글로 가린다.
  const TOGO = /배달|포장(?!마차)|테이크 ?아웃|딜리버리|투고(?=$|[\s점])|to ?go\b|도시락|밀키트|반찬|정육점|떡집|떡,한과|닭강정|호두과자|붕어빵|푸드트럭|공유주방/i;
  // 서서 먹는 길거리 간식집. 한 끼로 넣지 않는다.
  const STREET = /타코야[끼키]|핫도그|꽈배기|호떡|탕후루|계란빵|츄러스|와플/;
  const away = p => TOGO.test(p.name || '') || TOGO.test(String(p.cat || '').split('>').slice(1).join(' '));
  // 블로그 글을 센 수로 본다. 1: 앉아서 먹은 글이 있다, 0: 모른다(글이 적거나 한 해 반 넘게 새 글이 없다), -1: 포장이나 배달만 된다. 못 물었으면 undefined.
  // 케이크, 요거트, 아이스크림 가게는 들고 가거나 배달로 먹는 곳이 많아, 앉아서 먹었다는 글이 더 많을 때만 앉는 집으로 본다.
  const CAKE = /케이크|케익|cake|요거트|요거프|요아정|아이스크림|젤라또|찹쌀떡|마카롱|쿠키|도넛/i;
  function seat(v, today, name) {
    if (!v || !Number.isFinite(v.n)) return undefined; const sit = v.sit || 0, go = v.go || 0, only = v.only || 0;
    if (only > 1 && only * 2 >= sit || only === 1 && !sit || go >= 3 && go >= sit * 3) return -1;
    if (v.last && today) { const m = d => +d.slice(0, 4) * 12 + +d.slice(5, 7); if (m(today) - m(v.last) > 18) return 0; }
    if (CAKE.test(name || '') && !(sit > go)) return 0;
    return v.n >= 3 && (v.sit == null || sit > 0 && sit >= go) ? 1 : 0;
  }
  // 이름은 다른데 자리와 전화번호가 같은 집. 한 주방에서 여러 이름으로 배달하는 때가 많아 확실하지 않은 집으로 본다.
  function twins(L) {
    const by = new Map(), out = new Set();
    for (const p of L || []) { const t = String(p.phone || '').replace(/\D/g, ''); if (t.length < 9 || /호텔/.test(p.name)) continue; const q = by.get(t) || []; for (const x of q) if (plain(x.name) !== plain(p.name) && B.hop(x, p).m < 60) { out.add(x.id); out.add(p.id); } q.push(p); by.set(t, q); }
    return out;
  }
  // 음식의 큰 갈래. 다녀온 기록의 갈래 이름과 가게 찾기의 갈래 이름이 달라 큰 갈래로 맞춘다.
  const FAMS = [['고기', /육류|고기|갈비|삼겹|곱창|막창|양꼬치|족발|보쌈|스테이크|오리/], ['해물', /회|해물|생선|조개|초밥|롤|장어|아구|주꾸미|낙지|게장|굴/], ['면', /국수|칼국수|냉면|막국수|우동|소바|라멘|라면|만두/], ['일식', /일식|돈까스|돈가스|덮밥|이자카야/], ['중식', /중식|중국|마라|딤섬|짬뽕|짜장/], ['양식', /양식|이탈|파스타|스파게티|피자|햄버거|프랑스|스페인|멕시|브런치/], ['아시아', /아시아|베트남|태국|인도/], ['국물', /찌개|전골|탕|국밥|샤브|해장국/], ['분식', /분식|떡볶이|김밥/], ['닭', /닭|치킨/], ['한식', /한식|한정식|백반|비빔밥|쌈밥|두부/]];
  const FOODS = FAMS.map(f => f[0]);
  const fam = cat => (FAMS.find(([, re]) => re.test(String(cat || ''))) || [''])[0];
  // 직접 고른 음식(무게가 1보다 크다)은 넓게 본다. 일식을 고르면 초밥집, 라멘집, 돈까스집도 일식이다.
  const WIDE = [['일식', /일식|초밥|라멘|일본/], ['중식', /중식|중국/], ['양식', /양식|이탈|스테이크/], ['한식', /한식/], ['닭', /닭|치킨/], ['아시아', /아시아|베트남|태국|인도/]];
  const suits = (T, t) => { const f = fam(t), L = WIDE.filter(([k, re]) => T[k] > 1 && k !== f && re.test(t)).map(x => x[0]); return f ? [f, ...L] : L; };
  const taste1 = (T, t) => { const L = suits(T, t); return L.length ? Math.max(...L.map(f => T[f] || 0)) : 0; };
  // 다녀온 기록에서 자주 고른 갈래. 열 곳보다 적으면 취향이라고 하지 않는다. 기록은 부른 자리에서만 읽고 어디에도 보내지 않는다.
  // more: 모아 둔 곳의 갈래 이름(date-track.js).
  // cats: 갈래 이름, 또는 [갈래 이름, 5점 만점 점수]. 4점보다 낮게 준 갈래는 덜 좋아하는 것으로 센다. picks: 약속 조건에서 직접 고른 음식. 이것이 기록보다 먼저다.
  function taste(cats, more, picks) {
    const n = {}, w = {}; let all = 0; const add = (f, v) => { if (f) { n[f] = (n[f] || 0) + v; all++; } };
    for (const c of cats || []) { const [t, r] = Array.isArray(c) ? c : [c, 0]; add(fam(t), r > 0 && r < 4 ? -1 : r >= 4.5 ? 1.5 : 1); } for (const f of more || []) add(f, 1);
    if (all >= 10) for (const f in n) w[f] = Math.max(-.6, Math.min(1, n[f] / all * 2.5));
    const P = (picks || []).filter(f => FOODS.includes(f)); if (P.length) { for (const f in w) w[f] = Math.min(.3, w[f] * .4); for (const f of P) w[f] = 1.8; } return w;
  }
  // 취향이라고 말할 만한 갈래. 센 차례다.
  const likes = T => Object.keys(T || {}).filter(f => T[f] >= .4).sort((a, b) => T[b] - T[a]);

  // ── 얼마나 멀리까지 ── 가는 방법마다 중심까지의 거리(hub), 먼 곳을 깎는 정도(hubAt, at: 이만큼 멀 때마다 1점), 가게를 찾는 둘레(shop), 취향 음식을 찾는 둘레(eat). 직선 미터다.
  // 걸어서 밥을 먹으러 간 열 번 가운데 여섯 번은 10분 안쪽이었고 산책은 더 멀리 걸었다(미국 전국 조사, PMC3377942). 숫자는 이것을 보고 우리가 정했다.
  const REACH = { walk: { hub: 1500, hubAt: 70, at: 110, shop: 900, eat: 1100 }, ride: { hub: 2200, hubAt: 90, at: 130, shop: 900, eat: 1500 }, car: { hub: 12000, hubAt: 350, at: 420, shop: 1500, eat: 5000 } };
  const reach = o => { const R = REACH[o && o.way] || REACH.ride; return o && o.way === 'car' && o.lean && o.lean.far ? { ...R, hubAt: 700 } : R; };

  // 취향 게임에서 둘이 똑같이 고른 것만 쓴다. 한 사람만 고른 답이나 서로 다른 답은 쓰지 않는다.
  function lean(a, b) { const ok = v => Array.isArray(v) && v.length === 5, same = (i, v) => a[i] === v && b[i] === v; return ok(a) && ok(b) ? { eat: same(0, 0), walk: same(2, 1), far: same(2, 0), photo: same(3, 0) } : null; }

  const EVE = 16 * 60 + 30, DIN = 17 * 60 + 30, DINL = 19 * 60 + 15, GAP = 270, NIGHT = 22 * 60, DUSK = 18 * 60;
  const five = m => Math.ceil(m / 5) * 5;
  const has = o => !!(o && (o.h || o.m || o.always));

  // 도시공원 자료에만 있는 곳은 사진과 이름난 정도를 모르므로 이름난 곳 뒤에 둔다. 아주 넓은 곳만 조금 앞으로.
  const green = p => (/수변|역사/.test(p.cat) ? -4 : -9) + (p.area >= 300000 ? 5 : p.area >= 100000 ? 2 : 0);
  // ── 해 지는 시각 ── 날짜와 자리로 셈한 한국 시각(분). 해의 윗부분이 지평선 아래로 내려가는 때이고, 한국천문연구원이 낸 2026년 12월 31일 일곱 곳의 값과 분까지 같다(tests/date-dusk.test.js).
  function sunset(lat, lng, iso) {
    const R = Math.PI / 180, day = Date.parse(iso + 'T00:00:00Z') / 864e5 - 10957.5; let m = 540; if (![lat, lng, day].every(Number.isFinite)) return null;
    for (let i = 0; i < 3; i++) {
      const n = day + m / 1440, g = (357.52911 + .98560028 * n) * R, L = 280.46646 + .98564736 * n, l = (L + 1.914602 * Math.sin(g) + .019993 * Math.sin(2 * g)) * R, e = 23.43929 * R;
      const d = Math.asin(Math.sin(e) * Math.sin(l)), q = ((L - .0057183 - Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / R) % 360 + 540) % 360 - 180;
      m = 720 - 4 * (lng + q) + 4 * Math.acos((Math.sin(-.8333 * R) - Math.sin(lat * R) * Math.sin(d)) / Math.cos(lat * R) / Math.cos(d)) / R;
    }
    return Math.round(m + 540);
  }
  const wide = K => K.k === 'view' || K.k === 'water';
  // 해 질 무렵에 있게 되는 물가나 전망 좋은 곳. stops: {c, x, at, end}
  const dusk = (stops, sun) => sun > 0 && (stops || []).find(s => s.c === 'date' && s.x && wide(kindOf(s.x)) && s.at <= sun - 5 && s.end >= sun - 5) || null;
  // 하루의 중심이 물가나 전망이면 해 질 무렵에 오는 차례도 함께 짜 본다.
  function late(L, start, sun) {
    const i = L.indexOf('main'); if (i < 0) return null;
    if (start >= EVE) return sun - start > 15 && sun - start < 90 ? ['main', ...L.filter(k => k !== 'main')] : sun - start >= 90 ? L : null;
    const R = L.slice(), d = R.indexOf('dinner'); if (d < 0) return null;
    if (sun <= DIN + 60) { const s = R.lastIndexOf('side'); if (s > i) { R[i] = 'side'; R[s] = 'main'; } else { R.splice(i, 1); R.splice(R.indexOf('dinner'), 0, 'main'); } return R; }
    const n = R.indexOf('night'); if (n < 0) { R.splice(i, 1); R.push('main'); return R; }
    R[i] = 'side'; R[n] = 'main'; return R;
  }

  // 하루의 중심으로 삼을 만한 정도. co는 그곳이 들어간 한국관광공사 여행 코스 수다.
  function worth(p, o) {
    const K = kindOf(p), n = plain(p.name), t = plain(o.town);
    return K.w + Math.min(p.co || 0, 5) * 6 + (p.tour ? 3 : 0) + (p.park ? green(p) : 0) + (p.love ? 40 : 0) + (t.length > 1 && (n.startsWith(t) || n.endsWith(t)) ? 20 : 0) - (p.seen ? 12 : 0) - (o.wet && K.out ? 34 : 0) - (o.cold && K.out ? 5 : 0) + (o.lean && o.lean.photo && /view|water|street|house/.test(K.k) ? 4 : 0);
  }
  const okDate = (p, o) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && B.fun(p) && !p.no && (p.love || !B.noCourse(p.name, p.cat)) && (p.love || !/놀이공원|테마파크|워터파크|어드벤처|에버랜드|서울랜드|키자니아|뽀로로|키즈|어린이|유아|캐리비안|^롯데월드$/.test(p.name + ' ' + (p.cat || ''))) && !/맛골목|먹자|먹거리|[찜국탕] ?거리|음식|딸기|농장|캠핑|휴게소|리조트|게스트하우스/.test(p.name);
  const opens = (p, o, from, to) => { for (let t = from; t <= to; t += 30) if (B.openAt(p, t, 40, o.day, o.holiday, o.month) !== false) return true; return false; };

  // 중심이 될 곳들을 나은 차례로. "다른 코스 보기"를 누를 때마다 다음 중심으로 넘어가 코스가 통째로 달라진다.
  function hubs(o) {
    const eve = B.hm(o.start) >= EVE, from = B.hm(o.start) + (eve ? 90 : 0), wide = !!o.wide, at = o.from, L = [], R0 = reach(o), max = wide ? 14000 : o.loose ? 2200 : R0.hub;
    for (const p of o.date || []) {
      const K = kindOf(p); if (!okDate(p, o) || !(K.w >= 13 || p.co > 1 || p.love) || K.k === 'stone' && !(p.co > 2) || eve && !K.eve) continue;
      if (!opens(p, o, from, Math.max(from, eve ? 21 * 60 : DUSK - 60))) continue;
      const d = at ? B.hop(at, p).m / 1.3 : 0; if (d > max) continue;
      L.push({ p, k: K.k, s: worth(p, o) + (p.town ? Math.min(20, p.town / 2) : 0) + (wide && !p.town ? -8 : 0) - d / (wide ? p.town ? 700 : 260 : R0.hubAt) });
    }
    // 예산을 정했으면 한 곳에 예산의 절반 넘게 드는 곳은 하루의 중심으로 삼지 않는다. 5만 원에 전망대 둘이 6만 원이던 것을 막는다. 그런 곳뿐이면 그대로 둔다.
    if (o.fit) { const dear = p => { const c = B.orders(p, 'date', o.people || 2, o, 0)[0]; return !!c && c.hi > o.budget * .5; }, I = L.filter(x => x.p.love || !dear(x.p)); if (I.length) L.splice(0, L.length, ...I); }
    // 비가 오면 실내부터 본다. 실내가 하나도 없을 때만 낮의 바깥을 남긴다.
    if (o.wet) { const I = L.filter(x => !kindOf(x.p).out || x.p.love); if (I.length || eve) L.splice(0, L.length, ...I); }
    const out = []; let R = L.sort((a, b) => b.s - a.s || String(a.p.id).localeCompare(String(b.p.id)));
    while (R.length && out.length < 6) {
      const last = out.map(x => x.k), top = R.reduce((a, b) => b.s - last.filter(k => k === b.k).length * 7 > a.s - last.filter(k => k === a.k).length * 7 ? b : a);
      if (out.length && top.s < 6) break;
      out.push(top); R = R.filter(x => x !== top && B.hop(x.p, top.p).m > 390 && !near(x.p, top.p));
    }
    // 걸어서 갈 만한 데에 중심이 될 곳이 없을 때만 조금 더 멀리 본다.
    if (!out.length && !o.loose && !wide && R0.hub < 2200) return hubs({ ...o, loose: true });
    // 차로 가도 첫 코스는 고른 동네에서 짠다. 북촌을 골랐는데 남산에서 만나던 것을 막는다. 멀리 있는 곳은 "다른 코스 보기"에 남는다.
    // 저장해 둔 곳이 앞섰거나, 멀리 가는 것을 둘 다 좋아하면 그대로 둔다.
    const P = out.map(x => x.p), N = o.way === 'car' && at && !wide && P.length && !P[0].love && !(o.lean && o.lean.far) ? hubs({ ...o, way: '' })[0] : null;
    return N ? [N, ...P.filter(p => p !== N && B.hop(p, N).m > 390 && !near(p, N))].slice(0, 6) : P;
  }
  // 경복궁과 경복궁 건청궁처럼 한 곳의 안팎이면 같은 곳으로 친다.
  function near(a, b) { const x = plain(a.name), y = plain(b.name); return x.startsWith(y) || y.startsWith(x) || x.slice(0, 3) === y.slice(0, 3) && x.length > 3 && y.length > 3 && B.hop(a, b).m < 400 || B.hop(a, b).m <= 78; }

  // ── 차례 ── 공개된 데이트 코스들은 넷에서 여섯 곳이고, 저녁으로 끝나지 않고 산책이나 야경이 하나 더 있었다.
  function order(start) {
    if (start < 10 * 60 + 30) return ['cafe', 'main', 'lunch', 'side'];
    if (start < 14 * 60) return ['lunch', 'main', 'cafe', 'side', 'side', 'dinner', 'night'];
    if (start < 15 * 60 + 30) return ['main', 'cafe', 'side', 'dinner', 'night'];
    if (start < EVE) return ['main', 'cafe', 'dinner', 'night'];
    return ['dinner', 'main', 'late'];
  }

  // 모아 둔 데이트에서 배운 버릇(date-track.js의 learn). 점심 뒤에 카페부터 가고, 저녁 뒤에 바로 헤어지는 사람에게는 그 차례로 짠다.
  const usual = (L, h) => { if (!h) return L; let R = L; const i = L.indexOf('main'); if (h.cafeFirst && L[i - 1] === 'lunch' && L[i + 1] === 'cafe') R = [...L.slice(0, i), 'cafe', 'main', ...L.slice(i + 2)]; return h.early ? R.filter(k => k !== 'night') : R; };
  const stays = (h, c, K) => { const v = h && h.stay && h.stay[c === 'date' ? K.k : c], [a, b] = c === 'food' ? [45, 100] : c === 'cafe' ? [40, 110] : [K && K.stay[0], K && K.stay[2]]; return v > 0 ? Math.max(a, Math.min(b, v)) : 0; };

  // 공연이 중심이면 시작 시각이 차례를 정한다. 공연이 들어갈 자리를 모두 짜 보고 나은 쪽을 고른다.
  const around = start => { const L = order(start).filter(k => k !== 'main'), i = L.indexOf('cafe'); if (L[0] === 'lunch' && i === 1) L.splice(0, 2, 'lunch', 'side', 'cafe'); return [...L, ''].map((_, i) => [...L.slice(0, i), 'main', ...L.slice(i)]); };

  // habit: usual과 stays가 쓰는 버릇. pick: 다른 자료에서 사람들이 추천한 집이라고 표시한 가게(앞으로 이어 붙일 자리). meet: {lat,lng} 만날 곳
  // sun: 해 지는 시각(분). 흐리거나 비가 오면 주지 않는다.
  // o: DateBudget.plan이 받는 것 + hub(중심), town(동네 이름), cold, taste, lean, pts:{id: 100점 점수}, skip(앞에서 보여 준 가게), wide
  // 중심에서 직선 1.2km 안에 볼 곳이 여덟 곳 넘게 있는 동네는 그 안에서 짠다. 북촌에서 동대문까지 나갔다 오던 것을 막는다(2026-12-30).
  // 저장해 둔 곳은 멀어도 남긴다. 가까운 곳만으로 하루가 덜 차면 넓혀서 다시 짠다.
  const TOWN = 1200, KEEN = 30;
  // 코스 고르는 방식의 번호. 방식을 바꾸면 올린다. 그래야 오늘 이미 고른 코스도 새 방식으로 다시 짠다.
  const RULE = '2026-12-30.6|';
  // 예산을 정했는데(fit) 이 동네에서 못 맞추면, 맞춘 척하지 않고 가장 적게 드는 코스를 준다. 모자란 돈은 total의 short에 남는다.
  function build(o) {
    const P = town(o); if (!o.fit || o.peek || P.ok && P.stops.length > 2) return P;
    let Q = null; for (const k of [1.25, 1.5, 2, 3, 5, 8]) { Q = town({ ...o, budget: o.budget * k }); if (Q.ok && Q.stops.length > 2) break; }
    // 두 곳이라도 예산 안이면 그것이 먼저다. tight: 예산 때문에 곳을 줄였다는 표시
    return Q && Q.ok && (!P.ok || Q.stops.length > P.stops.length) ? P.ok ? { ...P, tight: true } : B.total({ ...Q, budget: +o.budget }) : P;
  }
  function town(o) {
    const H = o.hub, D = (o.spots && o.spots.date) || [], in1 = H ? D.filter(p => p === H || p.love || B.hop(H, p).m / 1.3 <= TOWN) : [];
    if (in1.length < 9 || in1.length === D.length) return build0(o);
    const P = build0({ ...o, spots: { ...o.spots, date: in1 } }); if (Array.isArray(P)) return P;
    if (P.ok && P.stops.length > (B.hm(o.start) >= EVE ? 2 : 4)) return P;
    const Q = build0(o); return Q.ok && (!P.ok || Q.stops.length > P.stops.length) ? Q : P;
  }
  function build0(o) {
    const H = o.hub, budget = +o.budget, n = o.people || 2, start = B.hm(o.start); if (!H || !(budget > 0) || !Number.isFinite(start)) return { ok: false, why: 'hub' };
    const paid = H.stage ? (H.fee || 0) * n : 0, S = B.shape(Math.max(n, budget - paid), n), move = o.moved || B.ways(o, n), hb = o.habit || null, want = usual(order(start), hb), pts = o.pts || {}, T = o.taste || {}, far = o.way === 'car' ? 15000 : o.way === 'walk' ? 0 : 5000, meet = o.meet && Number.isFinite(o.meet.lat) ? o.meet : null;
    const purse0 = B.feeCap(S, want.filter((k, i) => want.indexOf(k) === i).map(k => k === 'main' || k === 'side' || k === 'night' ? 'play' : k), budget - paid, n, move);
    const fee = p => Array.isArray(p.free) && p.free.includes(o.day) ? 0 : p.fee || 0, L = o.lean || {}, gone = o.skip || new Set(), seats = p => (pts[p.id] > 0 ? (pts[p.id] - 62) * (L.eat ? .7 : .5) : -1) - (gone.has(p.id) ? 22 : 0);
    const okShop = p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && !p.no && p.group !== 'stay' && (p.love || !B.noCourse(p.name, p.cat) && !away(p) && !(p.sit < 0)) && (o.adult === true || !B.PUB.test((p.cat || '') + ' ' + (p.name || '')));
    const small = budget / n < 40000, R0 = reach(o), car = o.way === 'car';
    // 차로 갈 때는 버스와 지하철이 아니라 차로 걸리는 시간에 세우는 5분을 더해 셈한다. 1km 안은 걷는다.
    const hop = (a, b) => { const h = B.hop(a, b, o.leg); return !car || h.m <= 1000 || h.real ? h : { min: Math.ceil(10 + Math.min(h.m, 20000) / 400 + Math.max(0, h.m - 20000) / 1000), m: h.m, way: 'ride', real: false, fare: null }; };
    // 좋아하는 음식이나 찜한 곳이면 멀어도 덜 깎는다.
    const like = p => p.group === 'date' ? 0 : Math.min(1, Math.max(0, taste1(T, String(p.cat || '') + ' ' + p.name))), ease = p => p.love ? .5 : 1 - .45 * like(p);
    // 추운 날(예보가 없으면 12월~2월)에는 오래 걷는 길을 더 깎는다.
    const cost1 = (h, p, c, L0) => (h.way === 'walk' ? h.min * (L.walk || o.cold ? 1 : .7) + Math.max(0, h.min - (c === 'date' ? 12 : 10) + (o.cold ? 3 : 0)) * (c === 'date' ? 1.3 : 2) : car ? 6 + h.min * .5 + L0.filter(q => q.hop.way !== 'walk').length * 4 : 14 + h.min * .7) * ease(p);
    // 앉아서 먹는 것이 확인된 집부터. 모르는 집은 뒤로 미룬다. 글 세는 곳이 쉬어 하나도 모를 때는 깎지 않는다.
    const all = [...((o.spots || {}).food || []), ...((o.spots || {}).cafe || [])], heard = all.some(p => p.sit != null), sure = p => p.love || p.photo || p.seen ? 0 : p.sit === 1 ? 3 : p.sit === 0 ? -16 : heard ? -10 : 0;
    const eat = (p, k) => { const c = String(p.cat || ''), t = c + ' ' + p.name, last = c.split('>').pop();
      return 12 + seats(p) + sure(p) + (SNACK.test(last) || CHAIN.test(p.name) ? k === 'dinner' ? -34 : -16 : 0) + (QUICK.test(t) ? k === 'dinner' ? -9 : -3 : 0) + ((k === 'dinner' ? DINNER : LUNCH).test(t) ? 5 : 0) + taste1(T, t) * 14 + (p.photo ? 3 : 0) + (/호텔/.test(p.name) ? -14 : 0) + (p.love ? 45 : 0) + (p.pick ? 14 : 0) - (p.seen ? 10 : 0); };
    const sip = p => { const t = String(p.cat || '') + ' ' + p.name; return 11 + seats(p) + sure(p) - (CUPS.test(p.name) ? small ? 2 : 10 : 0) + (SWEET.test(t) ? 4 : 0) + (p.photo ? 3 : 0) - (/호텔/.test(p.name) ? 12 : 0) + (p.love ? 45 : 0) - (p.seen ? 8 : 0); };
    // fit: 정한 예산에 맞춘다. 가장 많이 나올 때의 값(교통비까지)이 예산의 8%를 넘게 넘는 차례는 버린다. ride: 한 번 타고 옮길 때 떼어 두는 돈
    const fit = o.fit === 1, top = fit ? B.lim(budget) - move.hi : Infinity, ride = car ? 500 : 1650 * n, menu = (p, c, at) => B.orders(p, c, n, o, at);
    // 점수만 보고 앞에서 자르면 예산에 맞는 값의 집이 하나도 없을 수 있어, 싼 집과 넉넉한 집을 몇 곳씩 더 남긴다.
    const best = (L, f, m, c) => { const A = L.map(p => ({ p, v: f(p), d: B.hop(H, p).m })).filter(x => x.v > -25 || x.p.love).sort((a, b) => (b.v - b.d / R0.at * ease(b.p)) - (a.v - a.d / R0.at * ease(a.p)) || String(a.p.id).localeCompare(String(b.p.id))), R = A.slice(0, m); if (!fit || !c) return R;
      const rest = A.slice(m).map(x => ({ x, L: menu(x.p, c, 720) })).filter(y => y.L.length), low = rest.filter(y => y.L[0].hi <= budget * (c === 'cafe' ? .12 : .22)).slice(0, 5), high = rest.filter(y => y.L[y.L.length - 1].hi >= budget * (c === 'cafe' ? .15 : .35) && !low.includes(y)).slice(0, 4); return [...R, ...low.map(y => y.x), ...high.map(y => y.x)]; };
    const sp = o.spots || {}, F = (sp.food || []).filter(p => okShop(p) && (p.love || !STREET.test(p.name))), D = (sp.date || []).filter(p => okDate(p, o) && p.id !== H.id && !near(p, H)), kept = D.filter((p, i) => !D.slice(0, i).some(q => q.name === p.name || near(q, p) && (q.co || 0) >= (p.co || 0)));
    const see = p => worth(p, { ...o, town: '' }) * .5 + 2, POOL = {
      lunch: best(F, p => eat(p, 'lunch'), 16, 'food'), dinner: best(F, p => eat(p, 'dinner'), 16, 'food'), cafe: best((sp.cafe || []).filter(p => okShop(p) && !NOCAFE.test(p.name + ' ' + (p.cat || ''))), sip, 12, 'cafe'),
      side: best(kept, see, 18), night: best(kept.filter(p => kindOf(p).eve), p => see(p) + (/view|water|street/.test(kindOf(p).k) ? 4 : 0), 14), main: [{ p: H, v: 20, d: 0 }] };
    POOL.late = POOL.cafe;
    // 점수를 물어볼 가게만 먼저 추린다. 둘레의 가게를 모두 묻지 않는다.
    if (o.peek) return [...new Set([...POOL.dinner.slice(0, 6), ...POOL.lunch.slice(0, 6), ...POOL.cafe.slice(0, 6)].map(x => x.p))];
    const cOf = k => k === 'lunch' || k === 'dinner' ? 'food' : k === 'cafe' || k === 'late' ? 'cafe' : 'date';

    // 지금까지 고른 곳의 값(가운데값)이 쓸 돈을 넘으면 넘는 만큼 깎는다. 쓸 돈이 적으면 한 끼를 덜 넣은 코스가 앞선다.
    const room0 = budget - paid - move.hi, pen = m => fit ? 0 : Math.max(0, m - room0) / 1000 * 1.5;
    // 예산을 거의 채우는 코스가 앞서게 한다. 반만 쓰는 코스는 20점 뒤진다. 마지막에 견줄 때는 예산에 못 미치는 만큼, 90%(B.NEAR)도 안 되면 더 많이 뒤지고, 낮은 값과 높은 값의 폭이 예산의 15%를 넘어도 뒤진다.
    const fill1 = hi => 40 * Math.min(1, hi / budget), full = (hi, lo) => fill1(hi) - 160 * Math.max(0, B.NEAR - hi / budget) - 90 * Math.max(0, 1 - hi / budget) - 90 * Math.max(0, (hi - lo) / budget - .15);
    // 큰 갈래가 같거나, 고른 음식 하나(일식의 돈까스와 초밥)에 함께 드는 두 집
    const kin = p => suits(T, String(p.cat || '') + ' ' + p.name), twin1 = (a, b) => fam(a.cat) && fam(a.cat) === fam(b.cat) || kin(a).some(f => T[f] >= .4 && kin(b).includes(f));
    // 예산을 채우느라 좋아하는 음식이 빠지지 않게, 직접 고른 음식(무게가 1보다 큼)이 처음 들어갈 때 더 쳐준다. 기록에서 배운 취향은 조금만.
    const keen = (L, p) => { const v = taste1(T, String(p.cat || '') + ' ' + p.name); return v < .4 || L.some(q => q.c === 'food' && taste1(T, String(q.x.cat || '') + ' ' + q.x.name) >= .4) ? 0 : v > 1 ? KEEN : 12; };
    // 저녁이 남았으면 가장 싼 저녁값은 떼어 둔다. 앞에서 다 써 버린 차례만 남는 것을 막는다.
    const eatLast = fit && want.includes('dinner') ? Math.min(...POOL.dinner.map(x => menu(x.p, 'food', 1080)[0]).filter(Boolean).map(c => c.hi), Infinity) : 0;
    function step(s, k) {
      const out = [], c = cOf(k), last = s.L[s.L.length - 1];
      if (k === 'cafe' && last && last.c === 'food' && last.k !== 'dinner' && !(hb && hb.cafeFirst)) return out;
      for (const { p, v } of POOL[k]) {
        if (s.used.includes(p.id)) continue;
        const h = s.at ? hop(s.at, p) : { min: 0, m: 0, way: 'walk', real: true, fare: 0 };
        if ((last || meet) && h.way !== 'walk' && h.m > far) continue;
        // 걷기만 고르면 밥집과 카페는 길 따라 1km, 좋아하는 음식이면 1.4km까지만 걷는다.
        if (o.way === 'walk' && last && c !== 'date' && h.m > (ease(p) < .8 ? 1400 : 1000)) continue;
        if (p.stage) {
          const come = five(s.now + h.min);
          for (const T of p.stage.t) {
            // 시작 10분 전에는 닿게 한다. 앞의 곳에서 더 머물러도 45분 넘게 비면 그 차례는 쓰지 않는다.
            const slack = T - 10 - come, idle = slack - Math.max(0, room(s.L, o) - s.L.reduce((a, q) => a + (q.k === 'dinner' ? q.slack : 0), 0)); if (slack < 0 || idle > 45) continue;
            out.push({ L: [...s.L, { k, c, x: p, at: T, end: T + p.stage.len, stay: p.stage.len, hop: h, cost: B.known(p, n, o.day), open: true, ask: false, slack }], used: [...s.used, p.id], now: T + p.stage.len, at: p, fed: s.fed, purse: s.purse, m: s.m, h: s.h + paid + (h.way === 'walk' ? 0 : ride), f: s.f,
              v: s.v + v + 30 - (h.way === 'walk' ? h.min * .7 : 14 + h.min * .7) - Math.max(0, idle) * .4 });
          }
          continue;
        }
        for (const lag of k === 'dinner' && H.stage && !s.L.some(q => q.x.stage) ? [0, 30] : [0]) {
        const K = c === 'date' ? kindOf(p) : null; let stay = (o.stay && o.stay[s.L.length]) || p.spend || stays(hb, c, K) || (k === 'dinner' ? H.stage ? 60 : 80 : c === 'food' ? 60 : c === 'cafe' ? k === 'late' ? 50 : 70 : k === 'night' ? Math.min(K.stay[1], K.k === 'play' || K.k === 'movie' ? K.stay[1] : 50) : o.cold && K.out ? K.stay[0] : K.stay[1]);
        if (K && !p.spend) stay = Math.min(stay, K.stay[2]);
        const come = five(s.now + h.min), sea = K && o.sun > 0 && wide(K); let t = come;
        // 해 지기 전에 닿으면 해가 질 때까지 머문다. 갈래마다 정한 가장 긴 시간은 넘기지 않는다.
        if (sea && !p.spend && t <= o.sun - 5 && t + stay < o.sun + 5 && t + K.stay[2] >= o.sun + 5) stay = five(o.sun + 5) - t;
        if (k === 'dinner') t = Math.max(t, start >= EVE ? 0 : DIN, five(s.fed + GAP)) + lag;
        if (k === 'side' && t + stay > DINL - 10 || k === 'dinner' && t > 20 * 60 + 30 && start < EVE) continue;
        const open = B.openAt(p, t, stay, o.day, o.holiday, o.month); if (open === false) continue;
        // 여는 시간을 모르는 곳은 늘 드나드는 바깥이나 저녁 장사를 하는 놀 곳만 해가 진 뒤에 넣고, 화면에서 확인하라고 적는다.
        // 이곳에 들르면 공연 시작에 늦는 차례는 일찍 버린다.
        if (H.stage && !s.L.some(q => q.x.stage) && five(t + stay + hop(p, H).min) > Math.max(...H.stage.t) - 10) continue;
        const end = t + stay, dark = c === 'date' && !has(p.open) && end > DUSK; let ask = false;
        if (dark && !(K.eve && end <= NIGHT + 30)) continue; if (dark && !K.out) ask = true;
        if (k === 'late' && open == null && end > NIGHT) continue;
        if (k === 'night' && (o.wet && K.out || o.cold && K.out && h.way !== 'walk' || t > (o.cold ? 21 : 21.5) * 60)) continue; // 늦은 밤에 한 곳을 더 돌리지 않고, 추운 밤에 바깥을 걸으러 멀리 가지 않는다
        if (c === 'date' && (fee(p) > Math.max(0, s.purse) || s.L.some(q => q.c === 'date' && near(q.x, p)))) continue;
        const cap = c === 'cafe' ? S.cup : c === 'food' ? S[k] : Infinity, sure = B.known(p, n, o.day), hotel = /호텔/.test(p.name);
        const od = fit ? hotel && !sure ? [] : menu(p, c, t) : null, cost = od ? od[0] || null : sure || (hotel ? null : B.rough(p, c, n));
        if (fit && !cost && !p.love && p !== H && (c === 'food' || K && /^(play|movie)$/.test(K.k))) continue; // 예산을 정했으면 돈이 드는데 값을 어림할 수 없는 집과 놀 곳은 넣지 않는다
        if (fit && c === 'date' && cost && !p.love && p !== H && cost.hi - cost.lo > budget * .2) continue; // 값의 폭이 예산의 2할을 넘는 체험은 모두 더한 값을 흐리므로 넣지 않는다
        const h1 = s.h + (cost ? cost.hi : 0) + (h.way === 'walk' ? 0 : ride); if (h1 > top || eatLast && eatLast < Infinity && k !== 'dinner' && k !== 'late' && !s.L.some(q => q.k === 'dinner') && h1 + eatLast > top) continue;
        const gain = od && od.length ? fill1(od[od.length - 1].hi) : 0, vague = !fit ? 0 : !cost ? 6 : Math.max(0, cost.hi - cost.lo - 5000) / 1200; // 값을 모르거나 폭이 넓은 곳은 조금 미룬다
        if (!fit && sure && sure.by === 'shop' && sure.lo > cap * n) continue;
        // 좋아하는 음식도 하루에 한 끼면 된다. 같은 갈래를 두 번 먹지 않게 두 번째에는 취향 몫을 빼고 깎는다.
        const cost0 = cost1(h, p, c, s.L), m = s.m + B.weigh(p, c, cost, cap, n), same = s.L.some(q => q.c === c && (c === 'date' ? kindOf(q.x).k === K.k || kindOf(q.x).tag === K.tag : c === 'food' ? twin1(q.x, p) : fam(q.x.cat) && fam(q.x.cat) === fam(p.cat)));
        const wait = k === 'dinner' ? Math.max(0, t - come - room(s.L, o)) : 0;
        out.push({ L: [...s.L, { k, c, x: p, at: t, end, stay, hop: h, cost, open, ask, slack: t - come, ...(od ? { od } : {}) }], used: [...s.used, p.id], now: end, at: p, m, h: h1, f: s.f + gain, fed: c === 'food' ? t : s.fed,
          purse: c === 'date' ? s.purse - fee(p) : cost && Number.isFinite(cap) ? s.purse + cap - B.mid(cost) / n : s.purse,
          v: s.v + gain + v - cost0 - vague - (same ? (c === 'food' ? 40 : 13) + (c === 'food' && !p.love ? taste1(T, String(p.cat || '') + ' ' + p.name) * 14 : 0) : 0) - (cost ? B.mid(cost) > cap * n ? 8 : c === 'food' && !fit && B.thin(cost, cap * n) ? 5 : 0 : k === 'dinner' && S.left ? 0 : c === 'date' ? 0 : small ? 9 : 4) + (open ? 4 : 0) + (fit && c === 'food' ? keen(s.L, p) : 0) - (fit && c === 'cafe' && s.L.some(q => q.c === 'cafe') ? 16 : 0) - wait * .35 - (pen(m) - pen(s.m)) - back(s.L, p) + (k === 'main' ? 30 : 0) + (sea && t <= o.sun - 5 && end >= o.sun ? 16 : 0) });
        }
      }
      return out;
    }
    // 만날 곳이 정해지면 그 자리에서 출발해 첫 장소까지 가는 시간부터 센다.
    const run = want => { let beam = [{ L: [], used: [], now: start, at: meet, fed: -1e9, purse: purse0, m: 0, h: 0, f: 0, v: 0 }];
    for (const k of want) {
      const next = beam.flatMap(s => step(s, k)), skip = k === 'main' ? [] : beam.map(s => ({ ...s, v: s.v - (k === 'dinner' ? 120 : k === 'lunch' ? 25 : k === 'cafe' ? 10 : 0) }));
      const A = [...next, ...skip].sort((a, b) => b.v - a.v); beam = A.slice(0, 60);
      // 점수만으로 자르면 예산을 채울 수 있는 차례가 중간에 사라진다. 채울 수 있는 만큼까지 쳐서 앞선 차례를 더 남긴다.
      if (fit) beam.push(...A.slice(60).map(s => [s, s.v + 160 * Math.min(B.NEAR, s.f / 40)]).sort((a, b) => b[1] - a[1]).slice(0, 40).map(x => x[0]));
      if (!beam.length) return [];
    }
    return beam; };
    const plans = H.stage ? around(start) : [want], alt = !H.stage && o.sun > 0 && wide(kindOf(H)) ? late(want, start, o.sun) : null, beam = [...plans.flatMap(run), ...(alt && String(alt) !== String(want) ? run(alt) : [])];
    // 차림까지 정해 예산에 가장 가까운 값으로 맞춘 다음 다시 줄 세운다.
    const rate = L => { for (const s of L) { const r = s.L.filter(q => q.hop.way !== 'walk').length * ride; s.S = B.serve(s.L.map(q => q.od || (q.cost ? [q.cost] : [])), budget - move.hi - r, top - r); s.all = s.S.hi + r + move.hi; s.v += full(s.all, s.all - s.S.costs.reduce((a, c) => a + (c ? c.hi - c.lo : 0), 0)) - s.f; } return L; };
    if (fit) rate(beam); beam.sort((a, b) => b.v - a.v);
    // 그래도 예산이 많이 남으면 비싼 집으로 바꾸기보다 한 곳을 더 넣어 본다. 저녁 전에 한 곳, 아니면 저녁 뒤에 놀 곳이나 카페다.
    if (fit && !H.stage && beam.length && beam[0].all < budget * B.NEAR) {
      const i = want.indexOf('dinner'), more = [[...want.filter(k => k !== 'late' && k !== 'night'), 'night', 'late'], ...(i > 0 ? [[...want.slice(0, i), 'side', ...want.slice(i)]] : [])].filter(L => i >= 0 && String(L) !== String(want));
      beam.push(...rate(more.flatMap(run))); beam.sort((a, b) => b.v - a.v);
    }
    if (!beam.length) return { ok: false, why: 'few' };
    const won1 = beam.find(s => s.L.length > 2 && s.L.some(q => q.c === 'food')) || beam.find(s => s.L.length > 1 && s.L.some(q => q.c === 'food'));
    if (!won1) return { ok: false, why: 'few', miss: ['food'] };
    const stops = won1.L.map((q, i) => ({ ...q, ...(fit ? { cost: won1.S.costs[i], od: undefined } : {}), ...(q.x === H ? { hub: true } : {}), ...(q.c === 'date' ? { tag: kindOf(q.x).tag } : {}), k: q.k === 'main' || q.k === 'side' ? 'play' : q.k }));
    spread(stops, o);
    const i = stops.findIndex(s => s.k === 'dinner'); if (i > 0 && stops[i].gap > 90) stops.length = i;
    for (const s of stops) { delete s.slack; delete s.od; if (!s.cost) s.cost = { lo: 0, hi: 0, by: s.k === 'dinner' && S.left && !fit ? 'left' : 'ask' }; }
    // 곳마다 왜 골랐는지. 실제로 셈에 쓴 것만 짧게 적고, 적을 것이 없으면 비운다.
    stops.forEach((s, i) => { const p = s.x, close = i > 0 && s.hop.way === 'walk' && s.hop.min <= 10, W = [];
      if (p.stage) W.push('시작 시각에 맞춤');
      else if (s.c === 'date') { if (o.sun > 0 && wide(kindOf(p)) && s.at <= o.sun - 5 && s.end >= o.sun - 5) W.push('해 질 무렵에 맞춤'); if (p.co > 0) W.push('관광공사 여행 코스 ' + p.co + '개에 나온 곳'); if (!W.length && close) W.push('앞 장소에서 가까운 곳'); }
      else { const f = suits(T, String(p.cat || '') + ' ' + p.name).find(f => T[f] >= .4); if (f) W.push('좋아하는 ' + f); if (pts[p.id] >= 70) W.push('점수가 높은 집'); if (fit && s.cost.by !== 'ask') W.push('예산에 맞음'); if (W.length < 2 && close) W.push('앞 장소에서 가까움'); }
      if (W.length) s.why = W.slice(0, 2).join(' · '); });
    const walk = stops.reduce((a, s) => a + (s.hop.way === 'walk' ? s.hop.min : 0), 0);
    const liked = [...new Set(stops.filter(s => s.c === 'food').flatMap(s => suits(T, String(s.x.cat || '') + ' ' + s.x.name)))].filter(f => T[f] >= .4);
    return B.total({ ok: true, fit, budget, people: n, start, stops, move, miss: [], hub: { id: H.id, name: bare(H.name), co: H.co || 0 }, habit: !!hb && (stops.some(s => !s.x.spend && stays(hb, s.c, s.c === 'date' ? kindOf(s.x) : null)) || String(want) !== String(order(start))), walk, ride: stops.some(s => s.hop.way !== 'walk'), way: o.way || '', liked, lack: likes(T).filter(f => T[f] > 1 && !liked.includes(f)) });
  }
  // 이어 온 길을 거의 그대로 되돌아가면 깎는다.
  function back(L, p) {
    if (L.length < 2) return 0; const a = L[L.length - 2].x, b = L[L.length - 1].x, k = Math.cos(b.lat * Math.PI / 180), v = [b.lat - a.lat, (b.lng - a.lng) * k], w = [p.lat - b.lat, (p.lng - b.lng) * k], x = Math.hypot(...v), y = Math.hypot(...w);
    // 멀리 갔다가 되돌아올수록 더 깎는다. 600m가 넘으면 1km마다 80점, 많아야 90점. 이름난 물가(30점), 해 지는 때(16점), 저녁 뒤 한 곳 더의 점수를 넘겨야 되돌아가지 않는다.
    return x > .0018 && y > .0018 && (v[0] * w[0] + v[1] * w[1]) / x / y < -.6 ? 5 + Math.min(90, Math.max(0, Math.min(x, y) * 111 - .6) * 80) : 0;
  }
  // 저녁까지 남는 시간을 카페와 둘러볼 곳에 나눈다. 갈래마다 정한 가장 긴 시간과 닫는 시각을 넘기지 않는다.
  const most = (s, o) => { if (s.x.stage) return 0; const top = s.x.spend ? s.stay : s.c === 'cafe' ? 100 : s.c === 'date' ? o.cold && kindOf(s.x).out ? kindOf(s.x).stay[1] : kindOf(s.x).stay[2] : 75, z = s.x.open, H = z && !z.always ? z.m ? z.m[(o.month || 0) - 1] && [z.m[o.month - 1]] : z.h : null; let more = Math.max(0, top - s.stay); if (H) more = Math.min(more, Math.max(0, ...H.filter(([a, b]) => s.at >= a && s.end <= b).map(h => h[1] - s.end))); return more; };
  // 공연은 시각이 정해져 있어 그 앞의 곳은 뒤의 빈 시간을 메우지 못한다.
  const room = (L, o) => L.slice(L.findIndex(s => s.x.stage) + 1).reduce((a, s) => a + most(s, o), 0);
  function spread(stops, o) {
    let lo = stops[0] && stops[0].x.stage ? 1 : 0;
    for (const i of stops.map((s, i) => s.x.stage || s.k === 'dinner' ? i : 0).filter(Boolean)) { fill(stops, o, lo, i); if (stops[i].x.stage) lo = i + 1; }
  }
  function fill(stops, o, lo, i) {
    let gap = stops[i].slack;
    const okAll = add => (_, q) => { const s = stops[q], z = s.x.open, H = z && !z.always ? z.m ? z.m[(o.month || 0) - 1] && [z.m[o.month - 1]] : z.h : null; return !H || H.some(([a, b]) => s.at + add >= a && s.end + add <= b); };
    for (let j = i - 1; j >= lo && gap >= 5; j--) {
      const s = stops[j], later = stops.map((_, q) => q).filter(q => q > j && q < i); let add = Math.floor(Math.min(gap, most(s, o)) / 5) * 5;
      while (add >= 5 && !later.every(q => okAll(add)(0, q))) add -= 5; if (add < 5) continue;
      s.stay += add; s.end += add; gap -= add; for (const q of later) { stops[q].at += add; stops[q].end += add; }
    }
    if (gap > 0) stops[i].gap = gap;
  }

  // 왜 이 코스인지 한 줄. 셈한 값과 받아 둔 사실만 적는다.
  const ro = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '을' : '를'; };
  const why = P => P && P.hub ? P.stops.some(s => s.x.stage) ? '공연 시작에 맞춘 코스 · 날마다 다를 수 있어 시작 시각과 남은 표는 예매처에서 확인' : P.hub.name + ro(P.hub.name) + ' 중심으로 ' + (P.ride ? P.way === 'car' ? '차로 이어요' : '이어요' : '걸어서 이어요') + (P.liked && P.liked.length ? ' · 좋아하는 ' + P.liked.join(', ') + ' 넣음' : '') + (P.lack && P.lack.length ? ' · ' + P.lack.join(', ') + ' 음식은 이번 코스에 못 넣었어요' : '') + (P.habit ? ' · 지난 데이트처럼 머무는 시간과 차례를 맞췄어요' : '') : '';

  // ── 둘에게 맞는 동네 ── 시간은 직선거리로 어림한 값이다. 화면에는 "약"을 붙인다.
  const mins = (a, b, way) => Math.max(5, Math.round(B.path({ lat: a[0], lng: a[1] }, { lat: b[0], lng: b[1] }, way === 'car' ? 'car' : 'transit').min / 5) * 5);
  // T: date-towns.json의 줄, a와 b: 출발 자리, mid: 이미 있는 가운데 동네의 자리(mwMid). 갈래마다 하나씩 고른다.
  // 타협: 더 먼 사람이 가운데보다 25분 넘게 더 가지 않고 둘의 차이도 30분 안인 곳 가운데 밥집과 볼 곳이 가장 많이 모인 동네.
  function meet(T, a, b, mid, way) {
    if (!a || !b || !mid) return null; const crow = (x, y) => B.hop({ lat: x[0], lng: x[1] }, { lat: y[0], lng: y[1] }).m / 1.3;
    const L = (T || []).map(r => { const ll = [r[2], r[3]]; return { n: r[0], sg: r[1], ll, pt: r[4], eat: r[5], see: r[6], ride: r[8], ta: mins(a, ll, way), tb: mins(b, ll, way) }; }), m = { ll: mid, ta: mins(a, mid, way), tb: mins(b, mid, way) }, M = Math.max(m.ta, m.tb);
    const apart = (x, y) => crow(x.ll, y.ll) > 2500, pick = (f, s, skip) => L.filter(x => f(x) && skip.every(y => !y || apart(x, y))).sort((x, y) => s(y) - s(x) || x.n.localeCompare(y.n))[0] || null;
    // 가운데 동네 가까이에 이름난 곳이 있으면 그 자리에서 짠다. 시군구 한가운데가 산일 때가 있다.
    const at = pick(x => crow(x.ll, mid) < 5000 && Math.max(x.ta, x.tb) <= M + 8, x => x.pt - crow(x.ll, mid) / 200, []) || null, c = at || m;
    const near1 = k => { const lim = Math.min(...L.map(x => x[k])); return pick(x => x[k] <= Math.max(25, lim + 8), x => x.pt - x[k] * .5, [c]); };
    const me = near1('ta'), peer = near1('tb'), deal = pick(x => Math.max(x.ta, x.tb) <= M + 25 && Math.abs(x.ta - x.tb) <= 30, x => x.pt - (Math.max(x.ta, x.tb) - M) * .4, [c, me, peer]);
    return { mid: { ...m, at }, deal: deal && deal.pt > (at ? at.pt * .8 : 0) ? { ...deal, more: deal.pt > (at ? at.pt : 0) + 3 } : null, me, peer: peer && me && !apart(peer, me) ? null : peer };
  }

  // 걸을 만한 도시공원(auto/media/green.py). 이미 아는 곳과 같은 공원은 부른 쪽에서 뺀다.
  const tile = new Map(), jsonOf = u => { if (!tile.has(u)) tile.set(u, get(u).then(v => { if (!v) tile.delete(u); return v; })); return tile.get(u); };
  const toPark = r => Array.isArray(r) && r[0] && Number.isFinite(r[1]) && Number.isFinite(r[2]) ? { id: 'g' + r[1] + ',' + r[2], name: r[0], lat: r[1], lng: r[2], group: 'date', cat: '공원 > ' + r[3], catShort: r[3], area: r[4], park: 1 } : null;
  // 공연예술통합전산망 자료를 쓰는 조건: 집계기간과 집계대상, 전체 관객 수와 다를 수 있다는 말을 함께 적는다.
  let till = '';
  const tally = () => '공연 차례에 쓴 예매 순위는 집계기간 ' + (till ? '최종집계 ' + till.replace(/-/g, '.') : '자료를 받은 전날까지') + ', 집계대상 모든 공연 데이터 전송기관. 연계기관의 티켓판매시스템에서 발권된 분량 기준이라 공연의 전체 관객 수와 차이가 있을 수 있음';
  async function near0(dir, ll, m, to) {
    const I = await jsonOf('facts/' + dir + '/index.json'); if (dir === 'show' && I) till = I.till || '';
    const has = new Set((I && I.cells) || []), dy = m / 111195, dx = dy / Math.cos(ll[0] * Math.PI / 180), C = new Set();
    for (const a of [-dy, 0, dy]) for (const b of [-dx, 0, dx]) C.add(Math.floor((ll[0] + a) * 10 + 1e-6) + '_' + Math.floor((ll[1] + b) * 10 + 1e-6));
    const T = await Promise.all([...C].filter(c => has.has(c)).map(c => jsonOf('facts/' + dir + '/' + c + '.json')));
    return T.flat().map(to).filter(Boolean).map(p => ({ ...p, dist: Math.round(B.hop({ lat: ll[0], lng: ll[1] }, p).m / 1.3) })).filter(p => p.dist <= m).sort((a, b) => a.dist - b.dist);
  }
  const parks = (ll, m) => near0('park', ll, m, toPark), shows = (ll, m) => near0('show', ll, m, r => Array.isArray(r) && Number.isFinite(r[11]) && Number.isFinite(r[12]) && Array.isArray(r[6]) ? { r, lat: r[11], lng: r[12] } : null);
  // 고른 날에 실제로 하고, 밥을 먹고 갈 틈이 있고, 표 값이 예산의 60% 안인 공연만. 값을 모르는 공연은 예산에 맞는지 알 수 없어 넣지 않는다.
  // L: shows가 준 줄, o: {iso, day, holiday, start, budget, people}. 공휴일에는 공휴일 시각이 적힌 것만 쓴다. 예매 순위가 높고 가까운 차례다.
  function stage(L, o) {
    const from = B.hm(o.start) + 70, n = o.people || 2, out = [];
    for (const { r, lat, lng, dist } of L || []) {
      if (!(r[4] <= o.iso && o.iso <= r[5]) || r[8] == null || r[8] * n > o.budget * .6) continue;
      const t = (r[6][o.holiday ? 7 : o.day] || []).filter(v => v >= from && v + r[7] <= 23 * 60); if (!t.length) continue;
      out.push({ s: (r[10] > 0 ? Math.max(0, 50 - r[10]) : 0) - dist / 250, p: { id: 's' + r[0], name: r[1], lat, lng, group: 'date', cat: '공연 > ' + r[2], catShort: r[2], fee: r[8], feeMax: r[9], show: true, stage: { t, len: r[7], hall: r[3] } } });
    }
    return out.sort((a, b) => b.s - a.s || (a.p.id < b.p.id ? -1 : 1)).map(x => x.p);
  }
  // 이름난 곳의 코스 사이에 공연 코스를 둘까지 끼운다. 첫 코스는 그대로 둔다.
  const mix = (H, S) => { const L = H.slice(), a = S[0], b = S.find(p => p !== a && p.catShort !== (a && a.catShort)) || S[1]; if (a) L.splice(1, 0, a); if (b) L.splice(4, 0, b); return L; };
  // 이름이 같거나 한쪽 이름으로 끝나고 1.2km 안이면 같은 공원으로 본다(분당 중앙공원 = 중앙공원).
  const fresh = (G, L) => G.filter(g => { const n = plain(g.name); return !L.some(x => { const y = plain(x.name); const m = B.hop(x, g).m; return m < 2600 && near(x, g) || (y.endsWith(n) || n.endsWith(y)) && m < 1560; }); });

  // 나라의 도시공원 자료에 있는 공원에는 입장료가 없다. 관광공사가 준 같은 공원에도 표시해 둔다(pub).
  const open1 = (L, G) => L.map(x => !x.park && /공원/.test(x.name) && (G || []).some(g => !fresh([g], [x]).length) ? { ...x, pub: 1 } : x);

  // 받아 둔 자료 두 가지: 여행 코스에 몇 번 나왔는지, 밥집과 볼 곳이 모인 동네.
  let kept = null;
  const get = u => root.fetch(u).then(r => r.ok ? r.json() : null).catch(() => null);
  const load = () => kept = kept || Promise.all([get('facts/course.json'), get('facts/date-towns.json')]).then(([c, t]) => { if (!c && !t) kept = null; return { co: count(c), towns: (t && t.list) || [] }; });
  const count = c => { const m = new Map(); for (const v of (c && c.list) || []) for (const s of v[2]) { const k = 't' + s[0], x = m.get(k) || { n: 0, name: plain(s[1]), lat: s[2], lng: s[3] }; x.n++; m.set(k, x); } return m; };
  const coOf = (co, p) => { const x = co.get(p.id); if (x) return x.n; if (/^t/.test(p.id || '')) return 0; const n = plain(p.name); for (const v of co.values()) if (v.name === n && B.hop(v, p).m < 520) return v.n; return 0; };

  // 실제 길로 다시 재어 공연에 늦을 때 줄일 수 있는 가장 짧은 머무는 분
  const low = s => s.x && s.x.stage ? s.stay : s.c === 'food' ? 45 : s.c === 'cafe' ? 40 : s.c === 'date' ? Math.min(s.stay, kindOf(s.x || {}).stay[0]) : s.stay;

  return { RULE, low, open1, tally, sunset, dusk, shows, stage, mix, parks, toPark, fresh, kindOf, away, seat, twins, worth, hubs, build, order, taste, likes, FOODS, reach, lean, fam, why, meet, mins, load, count, coOf, near };
});
