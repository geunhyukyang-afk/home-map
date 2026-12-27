// v105.588 방문 카운트: 00번째 방문 · 상세 창 큰 문장(첫 방문 / 두 번째 방문 / N번째 방문)
// · 첫 방문 + 그날 날씨 한 문장(날짜별 rhWeather, 가짜 날씨 0건) · 사귄 지 D일째 · 동네 N번째 기록
// 실행: node --test tests/visit-count-588.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const t = s => Date.parse(s + 'T12:00:00+09:00');

test('같은 장소를 시간순으로 세어 순번(no)과 총 방문 수(total)를 낸다 — 추가·삭제·날짜 수정 뒤 다시 계산', () => {
  const recs = [
    { id: 'a', at: t('2026-01-01'), pn: '진접 순대국' },
    { id: 'b', at: t('2026-01-05'), pn: '진접 카페' },
    { id: 'c', at: t('2026-02-01'), pn: '진접 순대국' },
    { id: 'd', at: t('2026-03-01'), pn: '진접 순대국' },
  ];
  const m = RH.visitOrdMap(recs);
  A.equal(m.get('a').no, 1); A.equal(m.get('a').total, 3); A.equal(m.get('a').gap, 0);
  A.equal(m.get('b').no, 1); A.equal(m.get('b').total, 1);
  A.equal(m.get('c').no, 2); A.equal(m.get('c').total, 3); A.equal(m.get('c').gap, 31, '1월 1일 → 2월 1일 = 31일');
  A.equal(m.get('d').no, 3); A.equal(m.get('d').total, 3); A.equal(m.get('d').gap, 28);
  A.equal(m.get('a').firstAt, t('2026-01-01'));
  // 지우면 그 자리부터 다시 센다
  const m2 = RH.visitOrdMap(recs.filter(r => r.id !== 'c'));
  A.equal(m2.has('c'), false);
  A.equal(m2.get('d').no, 2); A.equal(m2.get('d').total, 2); A.equal(m2.get('d').gap, 59);
  // 날짜를 고치면 순서도 바뀐다
  const m3 = RH.visitOrdMap(recs.map(r => r.id === 'd' ? { ...r, at: t('2025-12-01') } : r));
  A.equal(m3.get('d').no, 1); A.equal(m3.get('a').no, 2); A.equal(m3.get('c').no, 3);
  // 목록 순서가 달라도 같다
  const m4 = RH.visitOrdMap(recs.slice().reverse());
  A.equal(m4.get('a').no, 1); A.equal(m4.get('d').no, 3);
  // 같은 시각이면 id 순으로 안정 정렬
  const tie = [{ id: 'b2', at: t('2026-05-01'), pn: '같은 곳' }, { id: 'a1', at: t('2026-05-01'), pn: '같은곳' }];
  const tm = RH.visitOrdMap(tie);
  A.equal(tm.get('a1').no, 1); A.equal(tm.get('b2').no, 2); A.equal(tm.get('a1').gap, 0, '같은 날 재방문은 날짜 차이 0');
  // 기존 visitNumbers 계약은 그대로 숫자
  A.deepEqual(['a', 'b', 'c', 'd'].map(id => RH.visitNumbers(recs).get(id)), [1, 1, 2, 3]);
  A.equal(RH.visitNumbers(recs) instanceof Map, true);
});

test('같은 장소 판별: 카카오 번호 · 네이버 번호 · 좌표+이름 정규화 · 이름 공백·대소문자 무시, 다른 곳은 나뉜다', () => {
  const recs = [
    { id: 'k1', at: 1, place: '27419940' },
    { id: 'k2', at: 2, place: '27419940' },
    { id: 'k3', at: 3, place: '1054798059' },
    { id: 'n1', at: 4, np: '1234567890' },
    { id: 'n2', at: 5, np: '1234567890' },
    { id: 'c1', at: 6, pn: 'Sushi Kumo', lat: 37.7212, lng: 127.2025 },
    { id: 'c2', at: 7, pn: 'sushi  kumo', lat: 37.7213, lng: 127.2025 },
    { id: 'c3', at: 8, pn: 'Sushi Kumo', lat: 37.5001, lng: 127.0301 },
    { id: 't1', at: 9, alias: '진접 순대국' },
    { id: 't2', at: 10, alias: '진접순대국 ' },
    { id: 'x1', at: 11, alias: '다른 집' },
  ];
  const m = RH.visitOrdMap(recs);
  A.equal(m.get('k2').no, 2); A.equal(m.get('k2').total, 2);
  A.equal(m.get('k3').total, 1, '다른 카카오 번호는 다른 곳');
  A.equal(m.get('n2').no, 2); A.equal(m.get('n2').total, 2);
  A.equal(m.get('c2').no, 2); A.equal(m.get('c2').total, 2, '같은 좌표+이름(공백·대소문자 무시)');
  A.equal(m.get('c3').total, 1, '이름이 같아도 좌표가 다르면 다른 곳');
  A.equal(m.get('t2').no, 2); A.equal(m.get('t2').total, 2);
  A.equal(m.get('x1').total, 1);
});

test('상세 창 큰 문장: 1회 첫 방문 · 2회 두 번째 방문 · 3회 이상 N번째 방문', () => {
  A.equal(RH.visitHero(1), '첫 방문');
  A.equal(RH.visitHero(2), '두 번째 방문');
  A.equal(RH.visitHero(3), '세 번째 방문');
  A.equal(RH.visitHero(4), '네 번째 방문');
  A.equal(RH.visitHero(10), '열 번째 방문');
  A.equal(RH.visitHero(11), '열한 번째 방문');
  A.equal(RH.visitHero(20), '스무 번째 방문');
  A.equal(RH.visitHero(23), '스물세 번째 방문');
  A.equal(RH.visitHero(0), '');
  const one = [{ id: 'a', at: t('2026-01-01'), pn: '한 번 간 곳' }];
  const two = one.concat([{ id: 'b', at: t('2026-01-03'), pn: '한 번 간 곳' }]);
  const three = two.concat([{ id: 'c', at: t('2026-01-05'), pn: '한 번 간 곳' }]);
  const o = { today: '2026-12-27' };
  A.equal(RH.visitMeta(one[0], one, o).hero, '첫 방문');
  A.equal(RH.visitMeta(two[1], two, o).hero, '두 번째 방문');
  A.equal(RH.visitMeta(three[2], three, o).hero, '세 번째 방문');
  A.equal(RH.visitMeta(three[2], three, o).listLabel, '3번째 방문');
  A.equal(RH.visitMeta(three[0], three, o).listLabel, '', '목록은 2번째 방문부터');
});

test('첫 방문 문장: 날짜+날씨 / 날짜만 / 없음 — 가짜 날씨 0건', () => {
  const first = t('2026-04-12');
  const w = { '2026-04-12': { c: 'clear', t: 18 } };
  A.equal(RH.firstVisitLine(first, w), '4월 12일 첫 방문 · 맑음 18°');
  A.equal(RH.firstVisitLine(first, { '2026-04-12': { c: 'cloudy', t: 9 } }), '4월 12일 첫 방문 · 흐림 9°');
  A.equal(RH.firstVisitLine(first, { '2026-04-12': { c: 'rain', t: null } }), '4월 12일 첫 방문 · 비');
  A.equal(RH.firstVisitLine(first, { '2026-04-12': { c: 'snow', t: -2 } }), '4월 12일 첫 방문 · 눈 -2°');
  A.equal(RH.firstVisitLine(first, {}), '4월 12일 첫 방문', '날씨가 없으면 날짜만');
  A.equal(RH.firstVisitLine(first, null), '4월 12일 첫 방문');
  A.equal(RH.firstVisitLine(0, w), '', '날짜가 없으면 생략');
  A.equal(RH.firstVisitLine(null, w), '');
  A.equal(RH.firstVisitLine(first, { '2026-04-11': { c: 'clear', t: 9 } }), '4월 12일 첫 방문', '다른 날 날씨는 쓰지 않는다');
  A.equal(RH.firstVisitLine(first, { '2026-04-12': { c: 'unknown', t: 18 } }), '4월 12일 첫 방문', '모르는 값이면 날씨를 지어내지 않는다');
  // WMO 번호 → 맑음·흐림·비·눈, 모르는 번호는 빈 값
  A.equal(RH.weatherKind(0), 'clear'); A.equal(RH.weatherKind(1), 'clear');
  A.equal(RH.weatherKind(3), 'cloudy'); A.equal(RH.weatherKind(48), 'cloudy');
  A.equal(RH.weatherKind(63), 'rain'); A.equal(RH.weatherKind(81), 'rain'); A.equal(RH.weatherKind(95), 'rain');
  A.equal(RH.weatherKind(73), 'snow'); A.equal(RH.weatherKind(85), 'snow');
  A.equal(RH.weatherKind(999), ''); A.equal(RH.weatherKind(null), ''); A.equal(RH.weatherKind(''), ''); A.equal(RH.weatherKind(undefined), '');
  // Open-Meteo daily 응답에서 그날만 꺼낸다
  A.deepEqual(RH.weatherFromDaily({ time: ['2026-04-12'], weather_code: [1], temperature_2m_mean: [12.6], temperature_2m_max: [20], temperature_2m_min: [5] }, '2026-04-12'), { c: 'clear', t: 13 });
  A.deepEqual(RH.weatherFromDaily({ time: ['2026-04-12'], weather_code: [3], temperature_2m_mean: [null], temperature_2m_max: [10], temperature_2m_min: [0] }, '2026-04-12'), { c: 'cloudy', t: 5 }, '평균이 없으면 최고·최저 평균');
  A.equal(RH.weatherFromDaily({ time: ['2026-04-12'], weather_code: [null] }, '2026-04-12'), null);
  A.equal(RH.weatherFromDaily({ time: ['2026-04-11'], weather_code: [1] }, '2026-04-12'), null);
  A.equal(RH.weatherFromDaily(null, '2026-04-12'), null);
});

test('보조 줄: 사귄 지 D일째(사귄 날이 실제 입력돼 있을 때만) · 진접읍 N번째 기록(동네 이름 있을 때만)', () => {
  // 사귄 날 미입력 → 없음 (지어낸 날짜 금지)
  A.equal(RH.loveDayLabel(t('2026-05-01'), ''), '');
  A.equal(RH.loveDayLabel(t('2026-05-01'), null), '');
  A.equal(RH.loveDayLabel(t('2026-05-01'), undefined), '');
  A.equal(RH.loveDayLabel(t('2026-05-01'), '2024-02-30'), '', '없는 날짜는 무시');
  A.equal(RH.loveDayLabel(t('2024-02-28'), '2024-03-01'), '', '사귄 날 이전 기록은 숨김');
  A.equal(RH.loveDayLabel(t('2024-03-01'), '2024-03-01'), '사귄 지 1일째', '사귄 날 당일 = 1일째');
  A.equal(RH.loveDayLabel(t('2025-06-09'), '2024-03-01'), '사귄 지 ' + RH.fmtNum(466) + '일째');
  // 동네 파싱: 동·읍·면 우선, 없으면 시·군·구, 없으면 숨김
  A.equal(RH.areaNameOf({ pa: '경기도 남양주시 진접읍 금강로 123' }), '진접읍');
  A.equal(RH.areaNameOf({ area: '남양주시 진접읍' }), '진접읍');
  A.equal(RH.areaNameOf({ pa: '서울특별시 강남구 역삼동 123' }), '역삼동');
  A.equal(RH.areaNameOf({ pa: '경기도 남양주시 다산동' }), '다산동');
  A.equal(RH.areaNameOf({ pa: '서울특별시 강남구' }), '강남구', '동이 없으면 구');
  A.equal(RH.areaNameOf({ pa: '경기도 남양주시' }), '남양주시', '동이 없으면 시·군');
  A.equal(RH.areaNameOf({ pa: '진접 카페 거리' }), '', '동·읍·면·구 이름이 없으면 숨김');
  A.equal(RH.areaNameOf({}), '');
  const recs = [
    { id: 'r1', at: t('2026-01-01'), pa: '경기도 남양주시 진접읍 금강로 1', pn: '곳1' },
    { id: 'r2', at: t('2026-01-02'), pa: '경기도 남양주시 진접읍 금강로 2', pn: '곳2' },
    { id: 'r3', at: t('2026-01-03'), pa: '경기도 남양주시 호평동 1', pn: '곳3' },
  ];
  const am = RH.areaOrdMap(recs);
  A.equal(am.get('r2').no, 2); A.equal(am.get('r2').area, '진접읍'); A.equal(am.get('r2').total, 2);
  A.equal(am.get('r3').no, 1); A.equal(am.get('r3').area, '호평동');
  A.equal(RH.areaOrdMap(recs.filter(r => r.id !== 'r1')).get('r2').no, 1, '삭제 후 재계산');
  // 2번째부터만 보조 줄에 노출, 1번째는 숨김
  const res = RH.areaOrdMap(recs);
  A.equal(res.get('r1').no, 1);
  const meta1 = RH.visitMeta(recs[0], recs, { today: '2026-12-27', love: '' });
  A.equal(meta1.aux, '', '동네 첫 기록은 숨김');
  const meta2 = RH.visitMeta(recs[1], recs, { today: '2026-12-27', love: '2024-03-01' });
  A.ok(meta2.aux.includes('진접읍 2번째 기록'));
  A.ok(meta2.aux.includes('사귄 지 '));
  const meta3 = RH.visitMeta(recs[1], recs, { today: '2026-12-27' });
  A.equal(meta3.aux, '진접읍 2번째 기록', '사귄 날 미입력이면 동네 순번만');
});

test('visitMeta: 같은 곳 3회 기록이면 hero · 첫 방문 문장 · 목록 라벨이 함께 맞는다', () => {
  const recs = [
    { id: 'v1', at: t('2026-04-12'), alias: '소담촌', pa: '경기도 남양주시 진접읍 1' },
    { id: 'v2', at: t('2026-06-01'), alias: '소담촌', pa: '경기도 남양주시 진접읍 1' },
    { id: 'v3', at: t('2026-12-20'), alias: '소담촌', pa: '경기도 남양주시 진접읍 1' },
    { id: 'w1', at: t('2026-12-21'), alias: '다른 곳', pa: '경기도 남양주시 진접읍 1' },
  ];
  const weather = { '2026-04-12': { c: 'clear', t: 18 } };
  const opts = { today: '2026-12-27', love: '2024-03-01', weather };
  const m3 = RH.visitMeta(recs[2], recs, opts);
  A.equal(m3.hero, '세 번째 방문');
  A.equal(m3.firstLine, '4월 12일 첫 방문 · 맑음 18°');
  A.equal(m3.listLabel, '3번째 방문');
  A.equal(m3.total, 3);
  A.ok(m3.aux.includes('진접읍 3번째 기록'));
  A.ok(m3.aux.includes('사귄 지 '));
  const m1 = RH.visitMeta(recs[0], recs, opts);
  A.equal(m1.hero, '세 번째 방문', '문장은 이 기록이 아니라 그 장소 전체 방문 수 기준');
  A.equal(m1.listLabel, '');
  A.equal(m1.visitLabel, '첫 방문');
  A.equal(RH.visitMeta(recs[3], recs, opts).hero, '첫 방문');
  A.ok(RH.visitMeta(recs[3], recs, opts).aux.includes('진접읍 4번째 기록'));
  const m3b = RH.visitMeta(recs[2], recs, { today: '2026-12-27', love: '', weather: {} });
  A.equal(m3b.firstLine, '4월 12일 첫 방문', '날씨 없으면 날짜만');
  A.equal(m3b.aux, '진접읍 3번째 기록', '사귄 날 없으면 숨김');
  // 날짜·날씨 둘 다 없음(첫 방문 시각이 없으면 생략)
  A.equal(RH.visitMeta({ id: 'z', at: 0, alias: '시간 없는 곳' }, [], opts).firstLine, '');
});

test('장소 상세: 장소 번호·이름이 같은 기록을 시간순으로 모아 방문 수를 센다', () => {
  const recs = [
    { id: 'a', at: 20, place: '27419940', vis: 'public' },
    { id: 'b', at: 10, place: '27419940', vis: 'private' },
    { id: 'c', at: 30, alias: '스시 쿠모', vis: 'private' },
    { id: 'd', at: 40, alias: '다른 곳' },
  ];
  const pv = RH.placeVisits(recs, { id: '27419940', name: '아무개' });
  A.deepEqual(pv.map(x => x.id), ['b', 'a'], '장소 번호가 같으면 시간순');
  const pv2 = RH.placeVisits(recs, { id: '', name: '스시쿠모' });
  A.deepEqual(pv2.map(x => x.id), ['c'], '띄어쓰기 무시한 이름');
  A.equal(RH.placeVisits(recs, { id: '', name: '' }).length, 0);
  A.equal(RH.visitedPlace(recs, { id: '27419940' }).id, 'a', '기존 visitedPlace는 그대로 가장 최근 것');
  A.equal(RH.publicReviews(recs, { id: '27419940' }).length, 1, '기존 publicReviews도 그대로');
});

test('화면 연결: 타임라인 메타 한 조각 · 상세 카드/모달/피드/장소 상세의 방문 문장 · rhWeather · 무료 Open-Meteo', () => {
  // 타임라인 목록: 시간 · 폴더 · N번째 방문 (2회 이상만)
  A.ok(html.includes("const v=(vn&&vn.get(c.id))||1,meta=[pairOn()?nm(c.uid):'',RH.timeLabel(c.at),v>1?v+'번째 방문':''].filter(Boolean).join(' · ');"));
  A.ok(html.includes("const _v=(vn&&vn.get(c.id))||1,meta=[RH.timeLabel(c.at),f.name,_v>1?_v+'번째 방문':''].filter(Boolean).join(' · ');"));
  // 상세 카드(recCard) · 상세 대화상자 · 피드 상세 모달 · 타임라인 detail 모두 같은 머리글
  A.ok((html.match(/rhVisitHead\(c\)/g) || []).length >= 4, 'rhVisitHead를 상세 카드·모달·피드에 붙인다');
  A.ok(html.includes('data-rhvhead="'));
  A.ok(html.includes('function rhVisitHead(c){'));
  A.ok(html.includes('rhPlaceVisitHead(pv)+'), '장소 상세 시트 상단');
  A.ok(html.includes("function rhVisitHeadPaint(root,c){"));
  // 날씨: 저장 키 rhWeather, 날짜→날씨, 무료 Open-Meteo 하나로 통일 (키 없음)
  A.ok(html.includes("const RHW_KEY='rhWeather';"));
  // 105.590: 무료 이용이 광고 없는 앱에만 되고 방문 날짜와 좌표가 밖으로 나가므로 새로 받지 않는다. 받아 둔 날씨는 그대로 보인다.
  A.ok(html.includes('const RHWASK=false;')&&html.includes('if(!RHWASK)return Promise.resolve(0);'));
  A.ok(html.includes('https://api.open-meteo.com/v1/forecast?') && html.includes('https://archive-api.open-meteo.com/v1/archive?'));
  A.equal(/open-meteo[^\s'"]*key=/i.test(html), false, 'API 키 없이 쓰는 무료 주소');
  A.ok(html.includes("rhWeatherEnsure([RH.kstDate(note.at)]"), '기록 저장 때 그날 날씨를 받는다');
  A.ok(html.includes('rhWeatherBackfill()'), '앱을 열면 예전 기록 날씨를 채운다');
  A.ok(html.includes("const days=[...new Set(comments.map(c=>RH.kstDate(c.at)))].sort().reverse().filter(d=>!have[d]).slice(0,4);"), '한 번에 날짜 3~5건 이내(4건)');
  A.ok(html.includes('.slice(0,4)') && html.includes('!have[d]'), '성공한 날은 다시 받지 않는다');
  A.ok(html.includes("if(typeof navigator!=='undefined'&&navigator.onLine===false)return Promise.resolve(0);"), '오프라인은 조용히 생략');
  // 가짜 날씨 0건: index.html은 날씨 문장을 RH에서만 받고 기본 날씨를 적어 두지 않는다
  for (const fake of ['맑았어', '흐렸어', '비가 왔어', '눈이 왔어']) A.equal(html.includes(fake), false, '지어낸 날씨 문구: ' + fake);
  // 스타일: 큰 문장 + 회색 보조 줄, 이모지·그라데이션 없음
  A.ok(html.includes('.rhVHero{margin:0;font-size:18px;font-weight:800;line-height:1.45;color:#243048;word-break:keep-all}'));
  A.ok(html.includes('.rhVFirst,.rhVAux{margin:4px 0 0;font-size:12px;line-height:17px;color:#667085;word-break:keep-all}'));
  A.ok(html.includes('html[data-design] body :is(main,dialog) .rhVHead .rhVHero:not(#_):not(#__):not(#___){font-size:18px!important;'), '상세 창 안에서도 큰 문장이 묻히지 않는다');
});

test('판 번호: sw.js · index.html 일치', () => {
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v\d+\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], sw.match(/const V='(v\d+\.\d+)\./)[1], '두 파일의 판 번호가 같다');
});

test('장소 번호가 다르면 이름이 같아도 다른 곳으로 센다', () => {
  const R = require('../app/record-hub.js'), eq = require('node:assert/strict').equal;
  const a = { id: 'a', at: 1, place: '1111111', alias: '같은 이름' }, b = { id: 'b', at: 2, place: '2222222', alias: '같은 이름', vis: 'public' }, c = { id: 'c', at: 3, alias: '같은 이름' };
  eq(R.placeVisits([a, b], { id: '1111111', name: '같은 이름' }).length, 1);
  eq(R.publicReviews([a, b], { id: '1111111', name: '같은 이름' }).length, 0);
  eq(R.placeVisits([a, c], { id: '1111111', name: '같은 이름' }).length, 2);
});
