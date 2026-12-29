// v105.579 「기록」 탭 전면개편: 발품 타임라인 · 우리 폴더(취향·우리 배지 Lv.1~7) · 기념일 · 동네 살기 검증 · 카카오/네이버 링크 · 지도 ★ 내 기록
// 실행: node --test tests/record-hub-579.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = require('./_full.js')();
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('기본 폴더 5개: 이름·색깔·종류 (v105.599 우리 추억 추가)', () => {
  A.deepEqual(RH.FOLDERS.map(f => [f.id, f.name, f.color, f.kind]), [
    ['apt', '임장 아파트', '#CF3419', 'home'],
    ['estate', '부동산', '#1D1B1A', 'home'],
    ['food', '맛집·데이트', '#E11D48', 'food'],
    ['must', '가고 싶은 곳', '#D97706', 'food'],
    ['mem', '우리 추억', '#7C3AED', 'food'],
  ]);
  A.equal(RH.folderInfo('apt').color, '#CF3419');
  A.equal(RH.folderInfo('없는폴더').id, 'etc');
  A.equal(RH.bucketOf({ fd: 'food' }), 'food');
  A.equal(RH.bucketOf({}), 'etc');
});

test('새 폴더: 이름 정리·중복 금지·기본 id 침범 금지·색·종류 검증', () => {
  const f = RH.newFolder('  카페   투어  ', '#059669', 'food', []);
  A.ok(f && /^[a-z0-9]+$/.test(f.id) && f.name === '카페 투어' && f.color === '#059669' && f.kind === 'food');
  A.equal(RH.newFolder('맛집·데이트', '#059669', 'food', []), null, '기본 폴더 이름과 같으면 안 만든다');
  A.equal(RH.newFolder('   ', '#059669', 'food', []), null);
  A.equal(RH.newFolder('카페 투어', '#059669', 'food', [f]), null, '같은 이름');
  const g = RH.newFolder('학군 메모', '#빨강', 'home', [f]);
  A.ok(g && RH.PALETTE.includes(g.color) && g.kind === 'home');
  const clean = RH.cleanFolders([f, g, { id: 'apt', name: '덮어쓰기', color: '#000000' }, { id: 'x', name: '' }, 'junk']);
  A.deepEqual(clean.map(x => x.id), [f.id, g.id]);
  A.deepEqual(RH.allFolders(clean).map(x => x.id).slice(0, 4), ['apt', 'estate', 'food', 'must']);
});

test('폴더별 개수·필터', () => {
  const recs = [{ id: 'a', fd: 'apt' }, { id: 'b', fd: 'food' }, { id: 'c', fd: 'food' }, { id: 'd' }];
  A.deepEqual(RH.countByFolder(recs), { apt: 1, food: 2, etc: 1 });
  A.deepEqual(RH.filterFolder(recs, 'food').map(x => x.id), ['b', 'c']);
  A.equal(RH.filterFolder(recs, '').length, 4);
  A.deepEqual(RH.filterFolder(recs, 'etc').map(x => x.id), ['d']);
  const sum = RH.summarizeFolders(recs, []);
  A.deepEqual(sum.map(x => [x.id, x.count]), [['apt', 1], ['estate', 0], ['food', 2], ['must', 0], ['mem', 0], ['etc', 1]]);
  A.equal(RH.summarizeFolders([{ id: 'a', fd: 'apt' }], []).some(x => x.id === 'etc'), false, '기타 기록이 없으면 기타 폴더는 안 보인다');
});

test('카카오맵·네이버지도 링크 파서: 장소 번호·이름·좌표', () => {
  let r = RH.parseLink('https://place.map.kakao.com/123456789');
  A.equal(r.ok, true); A.equal(r.source, 'kakao'); A.equal(r.placeId, '123456789');
  r = RH.parseLink('카페 https://map.kakao.com/link/map/' + encodeURIComponent('남양주 국밥집') + ',37.7212,127.2025 보기');
  A.equal(r.ok, true); A.equal(r.source, 'kakao'); A.equal(r.name, '남양주 국밥집'); A.deepEqual([r.lat, r.lng], [37.7212, 127.2025]);
  A.equal(r.url, 'https://map.kakao.com/link/map/' + encodeURIComponent('남양주 국밥집') + ',37.7212,127.2025');
  r = RH.parseLink('https://map.kakao.com/link/to/' + encodeURIComponent('집') + ',37.5905,127.2125');
  A.equal(r.ok, true); A.deepEqual([r.lat, r.lng], [37.5905, 127.2125]);
  r = RH.parseLink('https://map.naver.com/p/entry/place/1854789012');
  A.equal(r.ok, true); A.equal(r.source, 'naver'); A.equal(r.placeId, '1854789012');
  r = RH.parseLink('https://map.naver.com/p/search/' + encodeURIComponent('진접 카페') + '/@37.7215,127.2040,17z');
  A.equal(r.ok, true); A.equal(r.source, 'naver'); A.equal(r.name, '진접 카페'); A.deepEqual([r.lat, r.lng], [37.7215, 127.204]);
  r = RH.parseLink('https://m.place.naver.com/restaurant/1234567/home');
  A.equal(r.ok, true); A.equal(r.source, 'naver'); A.equal(r.placeId, '1234567');
  r = RH.parseLink('https://map.kakao.com/?q=' + encodeURIComponent('진접 맛집'));
  A.equal(r.ok, true); A.equal(r.name, '진접 맛집'); A.equal(r.lat, null);
  // 못 읽는 것은 지어내지 않는다
  A.equal(RH.parseLink('그냥 글씨').ok, false);
  A.equal(RH.parseLink('https://example.com/hello').ok, false);
  A.equal(RH.parseLink('https://naver.me/abc').ok, false);
  A.equal(RH.parseLink('https://map.naver.com/p/search/' + encodeURIComponent('X') + '/@0,0,17z').lat, null, '우리나라 밖 좌표는 쓰지 않는다');
});

test('카카오맵 링크 빌더: 좌표 → 장소 번호 → 원본 링크 순서', () => {
  A.equal(RH.kakaoMapUrl({ pn: '진접 순대국', lat: 37.721, lng: 127.203 }), 'https://map.kakao.com/link/map/' + encodeURIComponent('진접 순대국') + ',37.721,127.203');
  A.equal(RH.kakaoMapUrl({ place: '123456789' }), 'https://place.map.kakao.com/123456789');
  A.equal(RH.kakaoMapUrl({ ps: 'kakao', pu: 'https://map.kakao.com/link/map/A,37.5,127.0' }), 'https://map.kakao.com/link/map/A,37.5,127.0');
  A.equal(RH.kakaoMapUrl({ ps: 'naver', pu: 'https://map.naver.com/p/entry/place/1' }), '', '네이버 원본은 카카오맵 버튼에 쓰지 않는다');
  A.equal(RH.kakaoMapUrl({}), '');
  A.equal(RH.naverMapUrl({ np: '1234567' }), 'https://map.naver.com/p/entry/place/1234567');
  A.equal(RH.recordCoords({ lat: 37.5, lng: 127.0 })[0], 37.5);
  A.deepEqual(RH.recordCoords({}, [37.5905, 127.2125]), [37.5905, 127.2125], '집 기록은 단지 좌표를 쓴다');
  A.equal(RH.recordCoords({ lat: 0, lng: 0 }), null);
});

test('폴더별 4항목 평가: 집은 채광·주차·소음·관리비, 맛집은 맛·가격·친절·위생', () => {
  A.deepEqual(RH.criteriaFor('apt'), ['채광', '주차', '소음', '관리비']);
  A.deepEqual(RH.criteriaFor('estate'), ['채광', '주차', '소음', '관리비']);
  A.deepEqual(RH.criteriaFor('food'), ['맛', '가격', '친절', '위생']);
  A.deepEqual(RH.criteriaFor('must'), ['맛', '가격', '친절', '위생']);
  A.deepEqual(RH.criteriaFor('없음'), ['맛', '가격', '친절', '위생']);
  const custom = [{ id: 'memohome', name: '학군', color: '#059669', kind: 'home' }, { id: 'cafetour', name: '카페', color: '#2563EB', kind: 'food' }];
  A.deepEqual(RH.criteriaFor('cafetour', custom), ['맛', '가격', '친절', '위생']);
  A.ok(RH.criteriaFor('memohome', custom).includes('채광'));
  // 탭 한 번 순환: 없음 → 좋음 → 보통 → 아쉬움 → 없음
  A.equal(RH.cycleRv(undefined), 2); A.equal(RH.cycleRv(2), 1); A.equal(RH.cycleRv(1), 0); A.equal(RH.cycleRv(0), undefined);
  A.equal(RH.rvLabel(2), '좋음'); A.equal(RH.rvLabel(1), '보통'); A.equal(RH.rvLabel(0), '아쉬움');
  const rec = { fd: 'food', rv: { 맛: 2, 위생: 0, 주차: 2 } };
  A.equal(RH.criteriaLine(rec), '맛: 좋음 | 위생: 아쉬움', '그 폴더의 항목만 적는다');
  A.equal(RH.criteriaShort(rec), '맛 좋음 · 위생 아쉬움');
  A.deepEqual(RH.criteriaList({ fd: 'apt', rv: { 채광: 2 } }, null), [{ key: '채광', v: 2, label: '좋음' }]);
});

test('별점 1~5 (0.5 단위) 표기', () => {
  A.equal(RH.normRating(4.5), 4.5); A.equal(RH.normRating(7), 0); A.equal(RH.normRating('4'), 4); A.equal(RH.normRating(4.3), 4.5);
  A.equal(RH.ratingLabel(4.5), '90점'); A.equal(RH.ratingLabel(4), '80점'); A.equal(RH.feelOf(4), '호감'); A.equal(RH.feelOf(3.5), '비호감'); A.equal(RH.feelOf(0), ''); A.equal(RH.ratingLabel(0), '');
});

test('타임라인 날짜 묶음: 오늘 / 어제 / YYYY년 M월 D일 · 날짜 안 번호(1,2…)', () => {
  const ts = (y, m, d, h, mi) => Date.UTC(y, m - 1, d, h - 9, mi); // KST → UTC
  const recs = [
    { id: 'late', at: ts(2026, 12, 27, 18, 38) },
    { id: 'early', at: ts(2026, 12, 27, 9, 5) },
    { id: 'y1', at: ts(2026, 12, 26, 14, 27) },
    { id: 'old', at: ts(2026, 12, 1, 10, 0) },
  ];
  const g = RH.groupByDay(recs, '2026-12-27');
  A.deepEqual(g.map(x => [x.key, x.label]), [['2026-12-27', '오늘'], ['2026-12-26', '어제'], ['2026-12-01', '2026년 12월 1일']]);
  A.deepEqual(g[0].items.map(x => [x.rec.id, x.no]), [['early', 1], ['late', 2]], '같은 날은 이른 순, 번호는 1부터');
  A.equal(RH.kstDate(ts(2026, 12, 27, 0, 30)), '2026-12-27', '자정 직후도 한국 날짜');
  A.equal(RH.timeLabel(ts(2026, 12, 27, 18, 38)), '오후 6:38');
  A.equal(RH.timeLabel(ts(2026, 12, 27, 0, 5)), '오전 12:5'.replace(':5', ':05'));
});

test('N번째 방문: 같은 장소만 센다', () => {
  const recs = [
    { id: 'a', at: 1e12 + 1 * 864e5, pn: '진접 순대국' }, { id: 'b', at: 1e12 + 2 * 864e5, pn: '진접 카페' },
    { id: 'c', at: 1e12 + 3 * 864e5, pn: '진접 순대국' }, { id: 'd', at: 1e12 + 4 * 864e5, pn: '진접 순대국' },
    { id: 'e', at: 1e12 + 5 * 864e5, place: '123456789' }, { id: 'f', at: 1e12 + 6 * 864e5, place: '123456789' },
  ];
  const v = RH.visitNumbers(recs);
  A.deepEqual(['a', 'b', 'c', 'd', 'e', 'f'].map(id => v.get(id)), [1, 1, 2, 3, 1, 2]);
  A.equal(RH.placeTitle({ pn: '진접 순대국', alias: '별명' }), '별명', '직접 적은 이름이 먼저다');
  A.equal(RH.placeTitle({ place: '123456789' }), '지도에서 고른 곳');
  A.equal(RH.placeTitle({ alias: '별명' }), '별명');
  A.equal(RH.placeTitle({}, '덕소주공3단지'), '덕소주공3단지');
  A.equal(RH.placeTitle({}), '장소');
});

test('사진 콜라주 배치: 1장 전체 · 2장 좌우 · 3장 좌 크게+우 상하 · 4장 상단2+하단2 · 5장 이상 상단2+하단3(+N)', () => {
  A.deepEqual(RH.collageLayout(0), { cls: 'n0', cells: [], more: 0 });
  A.deepEqual(RH.collageLayout(1).cells.map(c => c.area), ['a']);
  A.equal(RH.collageLayout(1).cls, 'n1');
  A.deepEqual(RH.collageLayout(2).cells.map(c => c.area), ['a', 'b']);
  A.equal(RH.collageLayout(2).cls, 'n2');
  A.deepEqual(RH.collageLayout(3).cells.map(c => c.area), ['a', 'b', 'c']);
  A.equal(RH.collageLayout(3).cls, 'n3');
  A.deepEqual(RH.collageLayout(4).cells.map(c => c.area), ['a', 'b', 'c', 'd']);
  A.equal(RH.collageLayout(4).cls, 'n4');
  const five = RH.collageLayout(5);
  A.deepEqual(five.cells.map(c => c.area), ['a', 'b', 'c', 'd', 'e']); A.equal(five.more, 0); A.equal(five.cls, 'n5');
  const seven = RH.collageLayout(7);
  A.deepEqual(seven.cells.map(c => c.i), [0, 1, 2, 3, 4]); A.equal(seven.more, 2);
});

test('우리의 취향(카테고리) TOP 3 · 관심 지역 TOP 3: 실제 기록만 집계, 없으면 빈 배열', () => {
  A.deepEqual(RH.topTaste([], []), []);
  A.deepEqual(RH.topAreas([]), []);
  const recs = [
    { cat: '한식 > 국밥', fd: 'food', pa: '경기 남양주시 진접읍 금강로 100' },
    { cat: '한식', fd: 'food', area: '남양주시 진접읍' },
    { cat: '카페', fd: 'food', pa: '경기도 남양주시 진접읍 부평로 1' },
    { fd: 'apt', pa: '경기 남양주시 와부읍 덕소로 10' },
    { fd: 'estate', area: '서울 강남구' },
    { fd: 'must', cat: '양식' },
    { fd: 'food' },
  ];
  const t = RH.topTaste(recs, []);
  A.equal(t[0].name, '한식'); A.equal(t[0].count, 2); A.equal(t.length, 3);
  A.equal(t[0].pct, 100);
  A.equal(RH.categoryOf({ fd: 'apt' }, []), '아파트 임장');
  A.equal(RH.categoryOf({ fd: 'estate' }, []), '부동산');
  A.equal(RH.categoryOf({ fd: 'food' }, []), '');
  const a = RH.topAreas(recs);
  A.equal(a[0].name, '남양주시 진접읍'); A.equal(a[0].count, 3);
  A.ok(a.some(x => x.name === '남양주시 와부읍'));
  A.equal(RH.deriveArea('경기도 남양주시 진접읍 금강로 100번길 12'), '남양주시 진접읍');
  A.equal(RH.deriveArea('서울 강남구 테헤란로 152'), '강남구');
  A.equal(RH.deriveArea(''), '');
  // 좋았던 점 키워드: 좋음(2)으로 표시한 항목만, 개수와 함께
  const kw = RH.keywordCounts([{ rv: { 맛: 2, 위생: 2 } }, { rv: { 맛: 2, 가격: 1 } }, { kw: ['주차'] }]);
  A.deepEqual(kw, [{ name: '맛', count: 2 }, { name: '위생', count: 1 }, { name: '주차', count: 1 }]);
  A.equal(RH.hasKeyword({ rv: { 맛: 2 } }, '맛'), true);
  A.equal(RH.hasKeyword({ rv: { 맛: 2 } }, '가격'), false);
  A.equal(RH.hasKeyword({ rv: { 맛: 1 } }, '맛'), false, '보통은 키워드로 세지 않는다');
});

test('기념일: 처음 만난 날 N일째 · N00일 · N년 · 생일 · 계약/잔금/이사 D-day', () => {
  A.equal(RH.daysSince('2024-03-01', '2024-03-01'), 1, '첫날이 1일째');
  A.equal(RH.daysSince('2024-03-01', '2026-12-27'), Math.round((Date.UTC(2026, 11, 27) - Date.UTC(2024, 2, 1)) / 864e5) + 1);
  A.equal(RH.daysSince('2026-12-28', '2026-12-27'), null);
  A.deepEqual(RH.ddayOf('2026-12-31', '2026-12-27'), { n: 4, label: 'D-4' });
  A.deepEqual(RH.ddayOf('2026-12-27', '2026-12-27'), { n: 0, label: 'D-day' });
  A.deepEqual(RH.ddayOf('2026-12-25', '2026-12-27'), { n: -2, label: 'D+2' });
  A.equal(RH.nextBirthday('1994-12-30', '2026-12-27'), '2026-12-30');
  A.equal(RH.nextBirthday('1994-12-01', '2026-12-27'), '2027-12-01');
  A.equal(RH.nextBirthday('2000-02-29', '2026-03-01'), '2027-02-28', '2월 29일은 그해 마지막 날로');
  A.equal(RH.nextBirthday('bad', '2026-03-01'), null);
  const s = RH.anniversarySummary({
    love: '2025-01-01', wed: '2026-05-20', reg: '2026-05-25',
    births: [{ who: '나', date: '1994-11-04' }, { who: '짝꿍', date: '1995-03-15' }, { who: '빈칸', date: '' }],
    deals: [{ name: '잔금일', date: '2026-12-30' }, { name: '오래된 계약일', date: '2025-01-02' }],
  }, '2026-12-27');
  A.equal(s.started.headline, RH.fmtNum(RH.daysSince('2025-01-01', '2026-12-27')) + '일째');
  A.equal(s.started.title, '처음 만난 날');
  const titles = s.cards.map(x => x.title);
  A.ok(titles.includes('사귄 지 2년'), '다음 해맞이: ' + titles.join(', '));
  A.ok(titles.some(t => /^사귄 지 \d00일$/.test(t)), '100일 단위');
  A.ok(titles.includes('결혼 1년'));
  A.ok(titles.includes('나 생일') && titles.includes('짝꿍 생일'));
  A.equal(titles.includes('빈칸 생일'), false);
  const deal = s.cards.find(x => x.title === '잔금일');
  A.equal(deal.dday, 'D-3');
  A.equal(titles.includes('오래된 계약일'), false, '한참 지난 계약 날짜는 접는다');
  // 다가오는 순으로 정렬
  const ns = s.cards.map(x => x.n);
  A.deepEqual(ns, ns.slice().sort((a, b) => (a >= 0 ? a : 1e5 - a) - (b >= 0 ? b : 1e5 - b)));
  // 날짜가 비면 빈 결과
  A.deepEqual(RH.anniversarySummary({}, '2026-12-27'), { started: null, cards: [] });
  A.equal(/[가-영]영/.test(JSON.stringify(RH.anniversarySummary({ love: '2026-01-01' }, '2026-12-27'))), false, '특정인 실명·날짜 하드코딩 금지');
});

test('기록 배지 Lv.1~7: 기록 수 + 사진 있는 기록 수만, 경계값·최고 단계', () => {
  A.equal(RH.BADGES.length, 8);
  A.deepEqual(RH.BADGES.slice(1).map(b => [b.lv, b.name, b.color, b.rec, b.pic]), [
    [1, '첫 기록', '#716B67', 1, 0], [2, '동네 산책자', '#D97706', 5, 2], [3, '임장 기록가', '#059669', 15, 6],
    [4, '취향 확실한 사람', '#E11D48', 30, 12], [5, '믿고 묻는 사람', '#2563EB', 60, 25], [6, '동네 단골', '#7C3AED', 120, 50],
    [7, '안목 있는 사람', '#CF3419', 250, 100],
  ]);
  A.equal(RH.badgeAt(0, 0).lv, 0);
  A.equal(RH.badgeAt(1, 0).lv, 1);
  A.equal(RH.badgeAt(4, 99).lv, 1, '기록이 모자라면 다음 단계로 안 간다');
  A.equal(RH.badgeAt(5, 1).lv, 1, '기록 충족·사진 미달이면 그대로');
  A.equal(RH.badgeAt(5, 2).lv, 2);
  A.equal(RH.badgeAt(250, 100).lv, 7);
  A.equal(RH.badgeAt(9999, 9999).lv, 7, '최대 Lv.7');
  const recs = [1, 2, 3, 4, 5].map(i => ({ id: 'r' + i, pics: i <= 2 ? ['photo0000' + i] : [] }));
  const b = RH.badgeFor(recs);
  A.equal(b.lv, 2); A.equal(b.rec, 5); A.equal(b.pic, 2);
  A.deepEqual(b.next, { lv: 3, name: '임장 기록가', rec: 15, pic: 6 });
  A.deepEqual(b.toNext, { rec: 10, pic: 4 });
  A.equal(b.progress.rec, 5); A.equal(b.progress.recNeed, 15); A.equal(b.progress.pic, 2); A.equal(b.progress.picNeed, 6);
  const top = RH.badgeFor(Array.from({ length: 260 }, (_, i) => ({ id: 'x' + i, pics: i < 120 ? ['photo00001'] : [] })));
  A.equal(top.lv, 7); A.equal(top.next, null); A.equal(top.progress.pct, 100);
  const none = RH.badgeFor([]);
  A.equal(none.lv, 0); A.equal(none.next.lv, 1); A.deepEqual(none.toNext, { rec: 1, pic: 0 });
  A.equal(RH.badgeLevel(4).name, '취향 확실한 사람');
  A.equal(RH.badgeStats([{ pics: ['photo00001'] }, { pics: [] }, {}]).pic, 1);
});

test('화면 확인: 가짜 만화 창문 예시 카드 제거 · 하위 탭 4개 · 새 모듈 등록 · 판 번호', () => {
  A.equal(html.includes('usSample'), false, '가짜 예시 카드(usSample)는 없다');
  A.equal(html.includes('usDemo'), false);
  A.equal(html.includes('거실에 해가 잘 들어'), false);
  A.ok(html.includes('<script src="record-hub.js"></script>'));
  A.ok(sw.includes("'record-hub.js'"));
  A.ok(html.includes("[['story','스토리'],['folder','폴더'],['dates','기념일'],['fav','찜']]"));
  A.ok(html.includes('function rhStoryView()') && html.includes('function rhFolderView()') && html.includes('function rhDatesView()'));
  A.ok(html.includes("data-rhseg=\"'+k+'\""));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0, 2).join('.'), '두 파일의 판 번호가 같다');
});

test('화면 확인: 작성 시트(사진·장소·한 줄·별점·폴더·한눈 평가) · 링크 붙여넣기 · 지도 ★ 내 기록 · 기념일', () => {
  A.ok(html.includes('id="usf" class="usBox rhForm'));
  A.ok(html.includes('data-rhrt="') && html.includes('data-rhfd="') && html.includes('data-rhrv="'));
  A.ok(html.includes('항목별 평가'));
  A.ok(html.includes('카카오맵·네이버지도 링크 붙여넣기') && html.includes('id="usLink"') && html.includes('data-rhlink'));
  A.ok(html.includes("d.err=x?.message==='audience'") || html.includes("연결 상대가 바뀌었어요"));
  A.ok(html.includes('data-mrecs') && html.includes("className='recPin rcP'") && html.includes('.recPin{'));
  A.ok(html.includes('RH.kakaoMapUrl') && html.includes('RH.naverMapUrl'));
  A.ok(html.includes('data-rhmap') && html.includes('data-rhmappins') && html.includes('data-rhmapfold'));
  A.ok(html.includes('function rhDetailOpen(') && html.includes('에서 남긴 다른 곳'));
  A.ok(html.includes('처음 만난 날') && html.includes('오늘로 며칠째일까요?') && html.includes('data-dates'));
  A.ok(html.includes('RH.anniversarySummary') && html.includes('ourDates.values'));
  A.ok(!/자동\s?체크인(이|은)?\s?(되는|됩니다|가능)/.test(html), '자동 체크인이 되는 것처럼 적지 않는다');
  A.ok(html.includes('저절로 체크인하는 기능은 없어요'), '정직한 경계 1줄');
  A.ok(html.includes('data-rhcheckin') && html.includes('현장 체크인'));
  A.ok(html.includes('navigator.geolocation.getCurrentPosition'));
});

test('화면 확인: 폴더 탭 우리의 취향·관심 지역·우리 배지·새 폴더 · 타사 문구/색 없음', () => {
  A.ok(html.includes('우리 취향') && html.includes('우리의 관심 지역') && html.includes('자주 가는 종류와 동네가 여기에 모여요'));
  A.ok(html.includes('RH.topTaste') && html.includes('RH.topAreas'));
  A.ok(html.includes('전체 보기 ›') && html.includes('function rhBadgeSheet(') && html.includes('const rhLvBody='));
  A.ok(html.includes('우리 배지 안내') && html.includes('돈·포인트·조회수 보상은 없어요'));
  A.ok(html.includes('RH.badgeFor') && html.includes('rhLv'));
  A.ok(html.includes('＋ 새 폴더') && html.includes('id="rhNewF"') && html.includes('RH.newFolder'));
  A.ok(html.includes('data-rhbadge'));
  A.ok(html.includes('우리 폴더'));
  // 다이닝코드/비트윈 문구·민트색을 그대로 베끼지 않는다
  for (const banned of ['다코', '다이닝코드', '비트윈', '체크인 미션']) A.equal(html.includes(banned), false, banned + ' 문구 없음');
  A.equal(/#00C7AE|#00c7ae|#2AC1BC|#2ac1bc/.test(html), false, '민트색 없음');
  A.equal(html.includes('가영'), false, '특정인 실명·하드코딩 금지');
  const hubSrc = fs.readFileSync(path.join(__dirname, '../app/record-hub.js'), 'utf8');
  A.equal(/가영|근혁/.test(hubSrc), false, '새 모듈에 특정인 실명 없음');
});

test('화면 확인: 동네 살기 검증 — 집 기록과 동네 맛집이 같은 지역으로 이어진다', () => {
  A.ok(html.includes('const rhArea=c=>'));
  A.ok(html.includes('RH.areaOf(c)') && html.includes('RH.deriveArea(a.rg)'));
  A.ok(html.includes('data-rharea='));
  A.ok(html.includes('에서 남긴 다른 곳'));
  A.ok(html.includes('RH.kindOfFolder(RH.bucketOf(c,RHCUSTOM),RHCUSTOM)===\'home\'') && html.includes('tot.filter(rhIsHome)'));
  A.ok(html.includes("RH.kindOfFolder"));
  // 집 기록은 단지 좌표로 핀이 찍힌다
  A.ok(html.includes('RH.recordCoords(c,a&&a.ll?a.ll:null)'));
});

test('기록 창: 같은 곳은 한 번만, 지금 보는 곳은 빼고, 매기지 않은 평가는 안 보인다', () => {
  const a = html.indexOf('const rhIsHome='), b = html.indexOf('// 피드 위 동그라미 그림', a);
  const list = [
    { id: 'a1', at: 1, place: '11111', pn: '가게 하나', ar: '어느동' }, { id: 'a2', at: 5, place: '11111', pn: '가게 하나', ar: '어느동' },
    { id: 'b1', at: 2, place: '22222', pn: '가게 둘', ar: '어느동' }, { id: 'b2', at: 6, place: '22222', pn: '가게 둘', ar: '어느동' }];
  const box = new Function('RH', 'RHCUSTOM', 'comments', 'rhArea', 'esc', 'rhFolder', 'rhTitle', html.slice(a, b) + ';return rhAreaBox')(
    RH, [], list, x => x.ar, String, id => RH.folderInfo(id, []), x => x.pn);
  const out = box(list[1], '어느동');
  A.deepEqual([...out.matchAll(/data-rhopen="(\w+)"/g)].map(m => m[1]), ['b2']);
  A.equal(box({ ...list[0], id: 'x' }, ''), '');
  A.deepEqual(RH.criteriaList({ fd: 'food', rv: {} }, []), []);
  A.ok(!html.includes("RH.rvLabel(rv[k]):'–'"));
});
