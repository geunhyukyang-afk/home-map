// v105.590 다섯 칸 메뉴 · 오늘의 한 곳 · 맛집, 지도, 기록, 집이 이어지는 길
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = require('./_full.js')();
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw Error('코드를 찾지 못했어요: ' + a); return html.slice(i, j); };
const at = d => Date.parse(d + 'T12:00:00+09:00');

test('오늘의 추천: 같은 날은 같은 순서, 날이 바뀌면 순서도 바뀌고, 가 본 곳은 빠진다', () => {
  const L = Array.from({ length: 12 }, (_, i) => ({ id: String(1000 + i) })), ids = x => x.map(y => y.id).join();
  A.equal(ids(RH.dayPicks(L, '2026-12-27')), ids(RH.dayPicks(L.slice().reverse(), '2026-12-27')), '받은 순서와 상관없이 둘이 같은 곳을 본다');
  A.notEqual(ids(RH.dayPicks(L, '2026-12-27')), ids(RH.dayPicks(L, '2026-12-28')));
  A.equal(RH.dayPicks(L, '2026-12-27', x => x.id === '1003').some(x => x.id === '1003'), false);
  const first = new Set(Array.from({ length: 30 }, (_, d) => RH.dayPicks(L, '2026-11-' + String(d + 1).padStart(2, '0'))[0].id));
  A.ok(first.size >= 6, '한 달 동안 여러 곳이 첫 자리에 온다: ' + first.size);
  A.deepEqual(RH.dayPicks(null, 'x'), []);
});
test('추억: 몇 해 전 오늘이 먼저, 없으면 100일이나 30일 전, 그것도 없으면 아무것도 보이지 않는다', () => {
  A.equal(RH.onThisDay([{ id: 'a', at: at('2025-12-27') }, { id: 'b', at: at('2026-11-27') }], '2026-12-27').label, '작년 오늘');
  A.equal(RH.onThisDay([{ id: 'a', at: at('2023-12-27') }], '2026-12-27').label, '3년 전 오늘');
  A.equal(RH.onThisDay([{ id: 'b', at: at('2026-11-27') }], '2026-12-27').label, '30일 전');
  A.equal(RH.onThisDay([{ id: 'c', at: at('2026-12-27') }, { id: 'd', at: at('2026-12-20') }], '2026-12-27'), null);
});
test('추천은 카카오 결과를 저장하지 않고, 위치는 단추를 눌렀을 때만 묻는다', () => {
  const d = cut('const DPK=', "closest?.('[data-uhou],[data-uhrec]");
  // v105.601: 저장은 ① 피드를 본 시각 ② 대표가 직접 고른 데이트 동네(uriteo-date-spot) 둘뿐. 추천 결과·내 위치는 저장하지 않는다.
  A.equal((d.match(/store\.set\(/g) || []).length, 40, '상대의 답을 넣어 둘이 정한 코스(가게 번호와 찾는 말)와 그 코스를 펴 보인 것, 앱을 떠난 시각(새로 연 것인지 알려고, 위치는 아님), 열 때 맛집부터 보이게 되돌리는 것과 밥, 카페, 산책 세 곳을 코스로 담는 것, 고른 시군구의 가운데 자리와 이름을 함께 두는 것(늦게 열려도 다른 동네로 안 바뀌게), 내 위치를 고르면 예전 동네를 잊는 것, 다시 묻지 않기로 한 지난 약속의 번호, 다시 열 때 먼저 보일 것 넷(지난 자리의 갈래, 시군구 이름, 오늘 코스의 가게 번호, 화면 제목과 관광공사 사진 주소), 중간 동네 찾기에서 이름으로 고른 역과 실제 시간 켜기, 큰 지도에서 오늘 데이트로 건너간 것, 저장은 본 시각, 직접 고른 동네, 본 추억, 고른 음식 이름, 오늘의 한 곳, 위치를 권한 날, 고른 예산, 인원(상대의 동네를 골라 보면 두 명), 약속 시각과 그에 맞춘 내 코스, 만날 곳(직접 찾아 고른 장소), 약속 날짜, 가는 방법, 좋아하는 음식(고른 갈래 이름만), 내 주변과 오늘 데이트 가운데 고른 것, 출발 동네(시군구, 상대 대신 골라 본 것은 이 기기에만)와 만나는 방법뿐');
  A.ok(d.includes("store.set('hc-mem-seen',dMemKey(M))") && d.includes("store.set('hc-meal',v)"));
  A.ok(d.includes("const k='hc-feed-seen-'+me") && d.includes("store.set(DATE_SPOT_KEY,{sd,sg:g.dataset.dasg})"));
  // v105.624: 둘이 직접 고른 출발 동네에서 정한 동네(시군구)도 같은 자리에 둔다. 좌표는 넣지 않는다.
  A.ok(d.includes('store.set(DATE_SPOT_KEY,{...s,by})') && d.includes("store.set('hc-dfrom',{sd,...at})"));
  // v105.889: 역은 이름을 쳐서 고른 것만 이 휴대전화에 둔다. 그 자리는 앱에 든 역 목록의 것이고, 내 위치나 카카오에서 받은 시간이 아니다.
  A.ok(d.includes("const x=L[+b.dataset.mwstn]") && d.includes("ll:[x[2],x[3]]}"));
  A.equal(d.includes('geolocation.getCurrentPosition(p=>') && !/store\.set\([^)]*(ll|lat|lng)/.test(d), true, '내 위치 좌표는 저장하지 않는다');
  A.ok(d.indexOf('getCurrentPosition') > d.indexOf("b.hasAttribute('data-dloc')"));
  A.equal(cut('function dLoad(){', 'function dCourse(){').includes('geolocation'), false);
  A.ok(!d.includes('PRO.wll') && !d.includes('PRO.work'), '숨긴 직장은 rhCenterSync만 거친다');
});
test('메뉴가 이어진다: 맛집에서 상대에게 보내기와 주변 집, 집에서 주변 맛집', () => {
  const d = cut('function plActs(x,ph){', 'function rhNearListHTML(){');
  A.ok(d.includes('data-dshare="') && d.includes('data-dhomes="') && d.includes('data-rhnrec="'));
  A.ok(html.includes("${window.X_vsNotice(a)}\n  ${eatNear(a)}"));
  A.ok(html.includes("homesAround([x.lat,x.lng],x.name)"));
});
test('혼자 쓰는 사람의 화면에는 상대가 없다는 말이 없다', () => {
  const d = cut('const DPK=', "closest?.('[data-uhou],[data-uhrec]");
  for (const w of ['커플', '연인', '솔로', '혼자']) A.equal(d.includes(w), false, w);
  A.ok(html.includes("pairOn()?'둘만 보기':'나만 보기'"));
});

test('오늘의 추천은 모두 한 번씩 나온 뒤에야 같은 곳이 다시 첫 번째로 온다', () => {
  for (const n of [2, 3, 6, 7, 14, 20, 45]) {
    const L = Array.from({ length: n }, (_, i) => ({ id: String(1000 + i) }));
    const first = Array.from({ length: n }, (_, d) => RH.dayPicks(L, new Date(Date.UTC(2026, 11, 20 + d)).toISOString().slice(0, 10))[0].id);
    A.equal(new Set(first).size, n, n + '곳이면 ' + n + '일 동안 겹치지 않는다');
  }
});
