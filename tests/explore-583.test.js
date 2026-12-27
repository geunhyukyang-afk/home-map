// v105.583 「기록」 탭 주변 탐색: 접이식 거리 필터(거리 1km ▾) · 현 지도에서 검색 · 비공개↔우리터 공개 토글 · 우리터 실후기 분리 · 한눈 키워드 칩
// 실행: node --test tests/explore-583.test.js
const NAME=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/manifest.json'),'utf8')).name;
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('한눈 키워드 칩: 맛집·카페 6개 / 임장·부동산 6개, 카테고리(폴더 종류)에 맞는 것만', () => {
  A.deepEqual(RH.quickKwFor('food'), ['맛있어요', '가성비 좋아요', '친절해요', '매장이 청결해요', '주차 편해요', '분위기가 편안해요']);
  A.deepEqual(RH.quickKwFor('must'), RH.QUICK_KW.food);
  A.deepEqual(RH.quickKwFor('apt'), ['채광 좋아요', '주차 편해요', '조용해요', '관리비 적당해요', '역 가까워요', '학군·주변 좋아요']);
  A.deepEqual(RH.quickKwFor('estate'), RH.QUICK_KW.home);
  A.deepEqual(RH.quickKwFor(), RH.QUICK_KW.food, '폴더를 안 골랐으면 맛집 칩');
  const custom = [{ id: 'cafetour', name: '카페 투어', color: '#059669', kind: 'food' }, { id: 'homechk', name: '임장 체크', color: '#243048', kind: 'home' }];
  A.deepEqual(RH.quickKwFor('cafetour', custom), RH.QUICK_KW.food);
  A.deepEqual(RH.quickKwFor('homechk', custom), RH.QUICK_KW.home);
  // 고르기·빼기. 수와 길이에는 제한이 없다(근혁 님 2026-12-27 18:43)
  let cur = [];
  cur = RH.toggleKw(cur, '맛있어요'); A.deepEqual(cur, ['맛있어요']);
  cur = RH.toggleKw(cur, '친절해요'); A.deepEqual(cur, ['맛있어요', '친절해요']);
  cur = RH.toggleKw(cur, '맛있어요'); A.deepEqual(cur, ['친절해요'], '다시 누르면 빠진다');
  cur = RH.toggleKw(['a', 'b', 'c', 'd', 'e'], 'f'); A.deepEqual(cur, ['a', 'b', 'c', 'd', 'e', 'f']);
  cur = RH.toggleKw(['a', 'b', 'c', 'd', 'e'], 'c'); A.deepEqual(cur, ['a', 'b', 'd', 'e'], '빼기');
  A.deepEqual(RH.toggleKw(null, '맛있어요'), ['맛있어요']);
  A.deepEqual(RH.kwList({ kw: [' 맛있어요 ', '맛있어요', '', 3, '친절해요'] }), ['맛있어요', '친절해요'], '겹침·빈 값·숫자는 버린다');
  A.equal(RH.kwList({ kw: ['1', '2', '3', '4', '5', '6'] }).length, 6);
  A.deepEqual(RH.kwList({}), []);
});

test('공개 범위: 기본은 비공개, vis==="public"일 때만 우리터 공개', () => {
  A.equal(RH.visOf({}), 'private');
  A.equal(RH.visOf({ vis: 'public' }), 'public');
  A.equal(RH.visOf({ vis: 'private' }), 'private');
  A.equal(RH.visOf({ vis: 'PUBLIC' }), 'private', '정해진 값만 공개로 본다');
  A.equal(RH.visLabel({}), '비공개');
  A.equal(RH.visLabel({ vis: 'public' }), '공개');
  A.equal(RH.visIcon({}), '🔒');
  A.equal(RH.visIcon({ vis: 'public' }), '🌐');
});

test('우리터 실후기: 공개(vis public)로 남긴 실제 기록만, 장소 번호가 같거나, 번호가 없으면 이름이 같을 때', () => {
  const R = [
    { id: 'a', at: 100, vis: 'public', place: '27419940', text: '공개 1', uid: 'u' },
    { id: 'b', at: 300, vis: 'public', place: '27419940', text: '공개 2', uid: 'u' },
    { id: 'c', at: 200, vis: 'private', place: '27419940', text: '비공개', uid: 'u' },
    { id: 'd', at: 400, vis: 'public', place: '999999', pn: '스시쿠모', text: '이름 같은 공개', uid: 'u' },
    { id: 'e', at: 500, vis: 'public', alias: '다른 집', text: '다른 곳', uid: 'u' },
    { id: 'f', at: 600, place: '27419940', text: '공개 표시 없는 옛 기록', uid: 'u' }
  ];
  const got = RH.publicReviews(R, { id: '27419940', name: '스시쿠모' });
  A.deepEqual(got.map(x => x.id), ['b', 'a'], '공개만 · 최신순 · 번호가 다르면 이름이 같아도 다른 곳');
  A.ok(!got.some(x => x.id === 'c' || x.id === 'f'), '비공개·공개 표시 없는 기록은 실후기에 넣지 않는다');
  A.deepEqual(RH.publicReviews(R, { id: '27419940', name: '' }).map(x => x.id), ['b', 'a']);
  A.deepEqual(RH.publicReviews(R, { id: '', name: ' 스시 쿠모 ' }).map(x => x.id), ['d'], '띄어쓰기를 무시한 이름 일치');
  A.deepEqual(RH.publicReviews(R, { id: '', name: '' }), [], '장소 정보가 없으면 빈 목록');
  A.deepEqual(RH.publicReviews(null, { id: '27419940' }), []);
});

test('PR #661 유지: 카카오 검색 결과 이름·주소·분류·링크·좌표는 저장하지 않는다', () => {
  const stored = RH.placeToStore({ id: '27419940', n: '스시쿠모', a: '경기 남양주시 진접읍 해밀예당1로 13-15', ll: [37.7185, 127.2014], cat: '음식점 > 일식', url: 'https://place.map.kakao.com/27419940', phone: '031-575-0517', ps: 'kakao' }, '');
  A.deepEqual(stored, { place: '27419940', ps: 'kakao' });
  A.ok(!JSON.stringify(stored).includes('스시쿠모') && !JSON.stringify(stored).includes('127.2014') && !JSON.stringify(stored).includes('일식'));
});

test('화면 확인: 거리 필터는 기본 접힌 알약(거리 1km ▾), 누르면 슬라이더가 열린다', () => {
  A.ok(html.includes("radOpen:false"), '기본은 접힌 상태');
  A.ok(html.includes('function rhRadDrawerHTML(){ return RHNEAR.radOpen?rhRadiusHTML():\'\'; }'), '접혀 있으면 슬라이더 상자를 그리지 않는다');
  A.equal(html.includes('out+=rhRadiusHTML()+rhNearCatsHTML();'), false, '항상 열려 있던 반경 상자를 없앴다');
  A.ok(html.includes('data-rhradopen') && html.includes('id="rhRadPillLab"') && html.includes('<span>거리</span>'));
  A.ok(html.includes('rhRadDrawerHTML()') && html.includes('id="rhRadWrap"'));
  A.ok(html.includes('id="rhRad"') && html.includes('type="range"') && html.includes('rhRadLab'), 'v105.580 슬라이더 유지');
  A.ok(html.includes('rhRadPillLab') && html.includes('rhNCatsRow'), '카테고리 칩 줄 안에 알약');
  A.ok(html.includes('.rhRadPill{') && html.includes('.rhRadPill.open{'));
});

test('화면 확인: 지도를 옮기면 "현 지도에서 검색" 알약 → 중심·동네 이름·카카오 검색 다시', () => {
  A.ok(html.includes('id="rhMapSearch"') && html.includes('data-rhmapsearch') && html.includes('현 지도에서 검색'));
  A.ok(html.includes('function rhMapMoved()') && html.includes('function rhMapSearchCheck()') && html.includes('function rhMapSearchNow()'));
  A.ok(html.includes("RHNEAR.src='map'") && html.includes('coord2RegionCode'));
  A.ok(html.includes("N.src==='map'?'지도에서 고른 곳'"));
  A.ok(html.includes('rhNearGeocode();') && html.includes('rhNearSearchNow(true);'));
  A.ok(html.includes('.rhMapSearch{') && html.includes('.rhMapSearch[hidden]{display:none}'));
  A.ok(html.includes("kk.event.addListener(map,'dragend',rhMapSearchCheck)"));
  A.equal((html.match(/addListener\(map,'idle'/g) || []).length, 1, 'idle 리스너는 지도 그리기 하나만 (v105.485)');
});

test('화면 확인: 작성 폼에 작은 비공개|공개 토글(기본 비공개)·접힌 한눈 키워드 칩·별점+키워드만으로 저장', () => {
  A.ok(html.includes('rhVisTogHTML') && html.includes('data-rhvis="private"') && html.includes('data-rhvis="public"'));
  A.ok(html.includes('</span>비공개</button>') && html.includes('</span>공개</button>'), '작은 1줄 세그먼트 비공개 | 공개');
  A.ok(html.includes('rhQuickKwHTML') && html.includes('data-rhqkw="') && html.includes('키워드 추가'));
  A.ok(!html.includes('RH.quickKwFor('), '키워드는 정해 주지 않고 직접 적는다');
  A.ok(html.includes("vis:'private'") && html.includes("vis:c.vis==='public'?'public':'private'"), '기본 비공개 유지');
  A.ok(html.includes("vis:d.vis==='public'?'public':'private'") && html.includes('...(kw.length?{kw}:{})'), '기록에 vis·kw 저장');
  A.ok(html.includes('rhQuickKwHTML') && html.includes('data-rhqkw="') && html.includes('키워드 추가'));
  A.ok(html.includes('RH.toggleKw'));
  A.ok(html.includes('!kw.length&&!RH.normRating(d.rt)'), '별점·키워드만 있어도 저장 막지 않는다');
  A.ok(html.includes('c.text||c.place||c.pics?.length||c.kw?.length||c.rt'), '글 없이 키워드·별점만 남긴 기록도 목록에 보인다');
  A.ok(html.includes('.rhVisTog{') && html.includes('.rhQKwC[') && html.includes('.rhKwPill{'));
  A.ok(html.includes("t.dataset.rhqkw") && html.includes("t.dataset.rhvis"));
});

test('화면 확인: 내 기록 카드에 🔒 비공개 / 🌐 공개 배지, 키워드 알약 · 상세에 우리터 실후기 분리', () => {
  A.ok(html.includes('rhVisB') && html.includes('RH.visIcon') && html.includes('RH.visLabel'));
  // v105.601: 검증 전엔 '직접 방문'·'실후기' 같은 인증 주장을 쓰지 않는다. 카드 위 한 줄 신뢰 메타로 바꾼다.
  A.ok(html.includes('rhRealRevHTML') && html.includes(NAME+' 공개 후기') && html.includes('RH.reviewMetaLine'));
  A.equal(html.includes('직접 방문 실후기') || html.includes('실후기'), false, '인증 주장 문구 없음');
  A.ok(html.includes('아직 후기가 없어요'), '0건이면 지어내지 않는다');
  A.ok(html.includes('RH.publicReviews(comments,place)'));
  // 주변 장소 상세: 평점 → 가게 정보 → 우리터 후기 순서 (105.660)
  const nearDet = html.slice(html.indexOf('function rhNearDetail(x)'), html.indexOf('function rhNearListHTML()'));
  A.ok(nearDet.includes('rhRealRevHTML({id:x.id,name:x.name})'));
  A.ok(nearDet.indexOf("srSlot(x,'head')") < nearDet.indexOf('rhRealRevHTML'), '평점은 이름 바로 아래(커플 평점이 앞, 없으면 블로그 참고 점수)');
  A.ok(nearDet.includes("srSlot(x,'info')"));
  const det = html.slice(html.indexOf('function rhDetailCard(c,ctx)'), html.indexOf('function rhFeedCard(c)'));
  A.ok(det.includes('rhRealRevHTML({id:revId,name:revName})') && det.includes('rhKwRow'));
  A.ok(html.includes('.rhRealRev{') && html.includes('.rhRRBadge{') && html.includes('.rhExtLab{'));
  A.ok(html.includes('kws.map(k=>\'<span class="rhKwPill">\'+esc(k)+\'</span>\')'), '기록 카드·실후기 카드에 키워드 알약');
});

test('화면 확인: v105.580·v105.582·로고 유지 및 판 번호', () => {
  A.ok(html.includes('rhNearCatsHTML') && html.includes('rhNearDetail') && html.includes('rhNearPinsHTML'));
  A.ok(html.includes('benEntryHTML()') && sw.includes("'benefits.js'"));
  A.ok(html.includes('icon-192-brand-v67.png') && sw.includes('icon-192-brand-v67.png'));
  A.ok(sw.includes("'record-hub.js'"));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0, 2).join('.'), '두 파일의 판 번호가 같다');
});

test('다른 커플이 읽을 자리가 생기기 전에는 공개 단추, 공개 표시, 실후기 칸을 보이지 않는다', () => {
  A.ok(html.includes('const RHPUB=false;'));
  A.ok(html.includes("const rhVisTogHTML=d=>{if(!RHPUB)return '';"));
  A.ok(/function rhRealRevHTML\(place\)\{\s*if\(!RHPUB\)return '';/.test(html));
  A.ok(html.includes("(RHPUB&&d.vis==='public'?'전체 공개 ·") && !html.includes('const visB=(me&&c.uid===me)'));
});
