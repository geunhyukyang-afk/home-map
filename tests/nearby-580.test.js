// v105.580 「기록」 탭 주변 탐색: 실제 카카오 지도 · 반경 슬라이더(200m~5km) · 카카오 로컬 카테고리 검색(FD6·CE7·AG2) · 핀/상세 · 빈 글쓰기 폼 접기
// 실행: node --test tests/nearby-580.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = require('./_full.js')();
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('반경 5단계(200m·500m·1km·2km·5km)와 거리 표기', () => {
  A.deepEqual(RH.NEAR_RADII, [200, 500, 1000, 2000, 5000]);
  A.deepEqual(RH.NEAR_RADII.map(RH.radiusLabel), ['200m', '500m', '1km', '2km', '5km']);
  A.equal(RH.radiusIndex(1000), 2);
  A.equal(RH.radiusIndex(5000), 4);
  A.equal(RH.radiusIndex(99999), 4, '가까운 단계로 붙는다');
  A.equal(RH.radiusStep(200, 1), 500);
  A.equal(RH.radiusStep(5000, 1), 5000, '끝을 넘지 않는다');
  A.equal(RH.radiusStep(200, -1), 200);
  A.equal(RH.radiusStep(1000, -1), 500);
  A.equal(RH.fmtDist(54), '54m');
  A.equal(RH.fmtDist(309), '309m');
  A.equal(RH.fmtDist(999), '999m');
  A.equal(RH.fmtDist(1000), '1km');
  A.equal(RH.fmtDist(1200), '1.2km');
  A.equal(RH.fmtDist(2500), '2.5km');
  A.equal(RH.fmtDist(5000), '5km');
  A.equal(RH.fmtDist('bad'), '');
  A.equal(RH.fmtDist(-1), '');
});

test('주변 탐색 기본 모드: 내 기록이 0곳이면 주변 탐색을 먼저, 있으면 내 기록', () => {
  A.equal(RH.nearDefaultMode(0), 'near');
  A.equal(RH.nearDefaultMode(6), 'mine');
  A.equal(RH.nearDefaultMode(), 'near');
  A.equal(RH.nearDefaultMode(null), 'near');
});

test('카테고리 칩: 전체가 먼저이고 맛집은 거르기 하나 · 데이트는 문화시설(CT1)과 명소(AT4) · 집과 중개사는 부동산 지도에만', () => {
  A.deepEqual(RH.NEAR_CATS.map(c => c.name), ['전체', '맛집', '카페', '가볼 곳', '숙소']);
  A.deepEqual(RH.nearSearchCodes('all'), ['FD6', 'CE7', 'CT1', 'AT4', 'AD5']);
  A.deepEqual(RH.nearSearchCodes('food'), ['FD6']);
  A.deepEqual(RH.nearSearchCodes('cafe'), ['CE7']);
  A.deepEqual(RH.nearSearchCodes('estate'), ['AG2']);
  A.deepEqual(RH.nearSearchCodes('nope'), []);
  A.ok(!RH.nearSearchCodes('all').includes('AG2'), '전체에도 중개사는 없다');
  A.equal(RH.catColor('food'), '#CF3419');
  A.equal(RH.catColor('cafe'), '#B45309');
  A.equal(RH.catColor('estate'), '#1D1B1A');
  A.equal(RH.groupName('estate'), '중개사');
});

test('카카오 categorySearch 결과 정리: 있는 값만 쓰고, 거리·전화·링크를 그대로 옮긴다', () => {
  const raw = {
    id: '27419940', place_name: '스시쿠모', category_name: '음식점 > 일식 > 초밥,롤', category_group_code: 'FD6',
    phone: '031-575-0517', address_name: '경기 남양주시 진접읍 금곡리 1037-16',
    road_address_name: '경기 남양주시 진접읍 해밀예당1로200번길 13-15',
    x: '127.201408395836', y: '37.7185474323905', place_url: 'http://place.map.kakao.com/27419940', distance: '309'
  };
  const x = RH.nearFromKakao(raw, [37.7212, 127.2025], 'FD6');
  A.equal(x.id, '27419940');
  A.equal(x.name, '스시쿠모');
  A.equal(x.cat, '음식점 > 일식 > 초밥,롤');
  A.equal(x.catShort, '초밥,롤');
  A.equal(x.addr, '경기 남양주시 진접읍 해밀예당1로200번길 13-15');
  A.equal(x.phone, '031-575-0517');
  A.equal(x.lat, 37.7185474323905);
  A.equal(x.lng, 127.201408395836);
  A.equal(x.dist, 309);
  A.equal(x.group, 'food');
  A.equal(x.url, 'https://place.map.kakao.com/27419940');
  // 전화번호가 없으면 빈 값(지어내지 않는다)
  const y = RH.nearFromKakao({ ...raw, id: '17079390', phone: '', category_group_code: 'AG2', category_name: '부동산 > 부동산중개업' }, [37.7212, 127.2025], 'AG2');
  A.equal(y.phone, '');
  A.equal(y.group, 'estate');
  A.equal(y.catShort, '부동산중개업');
  // 거리 값이 없으면 중심에서 계산한다
  const z = RH.nearFromKakao({ ...raw, distance: '' }, [37.7212, 127.2025], 'CE7');
  A.ok(z.dist > 200 && z.dist < 500, 'distance=' + z.dist);
  A.equal(z.group, 'cafe');
  // 우리나라 밖이거나 결과 번호가 없으면 버린다
  A.equal(RH.nearFromKakao({ ...raw, x: '10', y: '10' }, [37.7212, 127.2025], 'FD6'), null);
  A.equal(RH.nearFromKakao({ ...raw, id: 'abc' }, [37.7212, 127.2025], 'FD6'), null);
  A.equal(RH.nearFromKakao(null), null);
  // 링크: place_url 우선, 없으면 이름+좌표로 카카오맵 링크
  A.equal(RH.nearKakaoUrl(x), 'https://place.map.kakao.com/27419940');
  A.equal(RH.nearKakaoUrl({ ...x, url: '' }), 'https://map.kakao.com/link/map/' + encodeURIComponent('스시쿠모') + ',37.7185474323905,127.201408395836');
});

test('주변 결과 합치기·정렬: 전체는 세 종류를 합치고 같은 번호는 한 번만, 가까운 순', () => {
  const a = { id: '1', name: '가', dist: 300, group: 'food' };
  const b = { id: '2', name: '나', dist: 80, group: 'cafe' };
  const c = { id: '1', name: '가(중복)', dist: 10, group: 'food' };
  const d = { id: '3', name: '다', dist: 1200, group: 'estate' };
  A.deepEqual(RH.nearMerge([[a, c], [b], [d]]).map(x => x.id), ['2', '1', '3']);
  A.deepEqual(RH.nearSort([d, b, a]).map(x => x.id), ['2', '1', '3']);
  A.deepEqual(RH.nearMerge(null), []);
});

test('화면 확인: 실제 카카오 지도 중심·주변 탐색 탭·반경 슬라이더·주변 카드·핀 상세·지도 실패 안내', () => {
  A.ok(html.includes('data-rhntab="near"') && html.includes('data-rhntab="mine"'));
  A.ok(html.includes('주변 탐색') && html.includes('내 기록'));
  A.ok(html.includes('id="rhRad"') && html.includes('type="range"') && html.includes('rhRadLab'));
  A.ok(html.includes('rhRadiusHTML') && html.includes('RH.NEAR_RADII'));
  A.ok(html.includes('data-rhncat="') && html.includes('rhNearCatsHTML'));
  A.ok(html.includes('categorySearch('), '카카오 로컬 categorySearch 호출');
  A.ok(html.includes('RH.nearSearchCodes') && html.includes('RH.nearFromKakao') && html.includes('RH.nearMerge'));
  A.ok(html.includes('rhNearCard') && html.includes('rhNName') && html.includes('rhNDist'));
  A.ok(html.includes('카카오맵') && html.includes('rhNActs') && html.includes('data-rhnrec'));
  A.ok(html.includes('data-rhcomp2 aria-label="기록 추가"'));
  A.ok(html.includes('data-rhnp="') && html.includes('rhNearPinsHTML') && html.includes('rhNPin'));
  A.ok(html.includes('rhNearDetail') && html.includes('data-rhcopy') && html.includes('tel:'));
  A.ok(html.includes('rhNDet') && html.includes('주변 장소'));
  A.ok(html.includes('rhMapFail') && html.includes('카카오맵으로 열기'));
  // 가짜 SVG 격자 지도는 더 이상 덮지 않는다
  A.equal(html.includes('class="rhMapBg"'), false, '가짜 SVG 배경을 쓰지 않는다');
  A.equal(html.includes('function rhMapSVG()'), false, '가짜 약도 함수 제거');
  // 지도 중심: 고른 지역 → 보여도 되는 직장 → 최근 기록 → 사는 곳 → 기본(서울 강남). 내 위치는 단추를 누른 때만.
  A.ok(html.includes('function rhCenterSync()') && html.includes('function rhCenterResolve()'));
  A.ok(html.includes("src:'area'") && html.includes("src:'geo'"));
  A.ok(html.includes("return {ll:null,src:'none',name:''};"), '기준 위치가 없으면 지어내지 않는다');
  A.ok(html.includes('navigator.geolocation.getCurrentPosition'));
  // 지도 핀 클릭 → 상세 카드가 목록 맨 위로
  A.ok(html.includes('function rhNearSelect(') && html.includes("box.scrollTop=0"));
  // 빈 글쓰기 폼은 + 기록을 눌러야만 열린다
  A.equal((html.match(/if\(RHCOMP\|\|RHEDIT\)return usForm\(\);/g) || []).length, 2, '쓸 때는 쓰는 화면만, 아니면 폼을 그리지 않는다');
  A.equal(html.includes('RHCOMP||RHEDIT||!all.length'), false);
  A.ok(html.includes('function rhNearToRecord(') && html.includes('RHCOMP=true'));
});

test('화면 확인: v105.579 기능(노트|피드·폴더·배지·기념일·상세·지도 핀) 보존 및 판 번호', () => {
  A.ok(html.includes('function rhStoryView()') && html.includes('rhFolderView') && html.includes('rhDatesView'));
  A.ok(html.includes("seg('note','크게 보기')+seg('feed','모아 보기')") && html.includes('data-rhview="'));
  A.ok(html.includes('data-rhbadge') && html.includes('rhBadgeSheet') && html.includes('rhDetailCard'));
  A.ok(html.includes('data-rhmappins') && html.includes('data-rhmapfold'));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0, 2).join('.'), '두 파일의 판 번호가 같다');
  A.ok(sw.includes("'record-hub.js'"));
});

test('주변 탐색을 열 때 위치를 묻지 않고, 상대가 숨긴 직장은 지도 중심에도 쓰지 않는다', () => {
  const cut = (a, b) => { const i = html.indexOf(a); return html.slice(i, html.indexOf(b, i)); };
  const code = cut('function rhCenterSync(){', 'function rhCenterLabel(){') + cut('function rhCenterResolve(){', 'function rhNearCountText(){');
  const run = o => {
    let asks = 0;
    const N = { ll: o.geoLl || null, src: o.geoSrc || '', name: '', centerName: o.geoName || '', asked: false };
    const f = new Function('RHNEAR', 'RH', 'PRO', 'WHO', 'nm', 'me', 'seenPoint', 'NAT', 'pickedSpot', 'mapSpot', 'rhOf', 'rhCoords', 'PLACES', 'rhAfterCenter', 'navigator', 'dSpot', 'dTown',
      code + ';rhCenterResolve();return RHNEAR');
    const pro = { wll: { 가: o.mine || null, 나: [37.4, 127.1] }, work: { 가: '회사 가', 나: '회사 나' }, home: {} };
    const r = f(N, { inKorea: (a, b) => a > 33 && b > 124 }, pro, ['가', '나'], x => x, '가', w => w === '나' && o.hidden ? null : pro.wll[w],
      { d: { 서울: { sg: { 11110: ['종로구', 0, 37.57, 126.98] } } } }, () => null, o.spot || { sd: '', sg: '' }, () => [], () => null, {}, () => {},
      { geolocation: { getCurrentPosition() { asks++; } } }, o.dateSpot || (() => null), () => null);
    return { ...r, asks };
  };
  // v105.601: 기준 위치 ① 데이트에서 직접 고른 동네 ② 누를 때만 허용한 내 위치 까지만. 부동산 지도 저장값(hc-spot)·부동산 고른 지역은 쓰지 않는다.
  const hidden = run({ hidden: true });
  A.equal(hidden.src, 'none'); A.equal(hidden.ll, null, '없으면 좌표를 지어내지 않는다'); A.equal(JSON.stringify(hidden).includes('회사 나'), false); A.equal(hidden.asks, 0);
  A.equal(run({}).src, 'none', '보여 준 직장이라도 자리를 짐작하는 데 쓰지 않는다'); A.equal(run({ mine: [37.5, 127] }).ll, null);
  const spot = run({ hidden: true, spot: { sd: '서울', sg: '11110' } });
  A.equal(spot.src, 'none', '부동산 지도 저장값(hc-spot)은 데이트·주변 탐색 기준 위치로 쓰지 않는다');
  const area = run({ dateSpot: () => ({ sd: '서울', sg: '11110' }) });
  A.equal(area.src, 'area', '데이트에서 직접 고른 동네가 먼저'); A.equal(area.name, '종로구');
  const geo = run({ geoSource: 1, geoSrc: 'geo', geoLl: [37.44, 127.14], geoName: '성남시 수정구 신흥동' });
  A.equal(geo.src, 'geo', '누를 때만 허용한 내 위치는 고른 동네 다음'); A.equal(geo.name, '성남시 수정구 신흥동');
  A.equal(run({ hidden: true, geoSrc: 'geo', geoLl: [37.44, 127.14], geoName: '' }).src, 'geo');
  A.equal(run({}).asks, 0, '위치는 묻지 않는다');
});
