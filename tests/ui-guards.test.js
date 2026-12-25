// 화면에 새 기능이 실제로 이어져 있는지 보는 확인 (지도 분리 · 지역 필터 · 마이정보 접힘 · 가점 계산기)
// 실행: node --test tests/ui-guards.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('마이정보: 기본 접힌 한 줄 요약 + 완료는 실제 값이 있을 때만', () => {
  A.ok(html.includes("class=\"miAll\" data-k=\"mi-all\"${OPEN.has('mi-all')?' open':''}"));
  A.ok(html.includes('내 정보</span><b>${miss.length?\'미기입 \'+miss.length+\'개\':\'모두 채웠어요\'}</b>'));
  A.ok(html.includes('const ah=acctBookOf(w),acctDone=ah.bal!=null&&ah.mo!=null;'));
  A.ok(html.includes('[acctDone,\'청약통장\''));
  A.ok(html.includes('[myIns.length>0,\'내 보험\''));
  A.ok(html.includes('`<p class="miGrp"><b>필수</b>') && html.includes('<b>선택</b>'));
  A.ok(html.includes('집 준비도 ${n}/${total} 채우기'));
});

test('청약 가점 계산기: 공식 문구와 84점 만점 안내', () => {
  A.ok(html.includes('<script src="sub-score.js"></script>'));
  A.ok(html.includes('최종 예상 청약 가점은 ${r.total}점입니다 (84점 만점)'));
  A.ok(html.includes('당첨선 미확인'));
  A.ok(html.includes('공공 인정액은 회차당 25만 원 한도예요'));
  A.ok(html.includes('배우자 통장 가입기간은 점수의 50%(최대 3점)까지 더하고, 통장 점수 합은 17점 한도예요'));
  A.ok(html.includes("subSel('nh','무주택 기간'") && html.includes("subSel('acct','청약통장 가입기간'"));
  A.ok(html.includes('data-bookf="bal"') && html.includes('data-bookf="mo"'));
});

test('지도 ↔ 목록 스크롤 분리 + 지도 넓게/목록 넓게', () => {
  A.ok(html.includes("document.body.classList.toggle('mapView',mv)"));
  A.ok(html.includes('body.mapView #p-apt{position:fixed'));
  A.ok(html.includes('overscroll-behavior:contain;touch-action:pan-y'));
  A.ok(html.includes('mapListBig'));
  A.ok(html.includes('목록 넓게 ▾') && html.includes('지도 넓게 ▴'));
});

test('지도: 주변 시설 1개 단추로 접기 + 지역 필터(상위 6개 칩·전체 지역 보기·이름 찾기)', () => {
  A.ok(html.includes('data-poitog') && html.includes('class="poiToggle"'));
  A.ok(html.includes('data-areatog') && html.includes('data-areamore') && html.includes('data-areafind'));
  A.ok(html.includes('전체 지역 보기 ▾'));
  A.ok(html.includes('areaFilterHTML(areas,sd)'));
  A.ok(html.includes('.areaFilter{'));
});

test('서비스 워커가 새 스크립트를 저장하고 판 번호가 맞는다', () => {
  A.ok(sw.includes("'insurance.js'") && sw.includes("'sub-score.js'"));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(html.includes("const installed='" + v + "'"), 'installed 판 번호가 sw.js와 같아야 한다');
  const b = html.match(/const BUILD='([^']+)'/)[1];
  A.equal(v.split('.').slice(0, 2).join('.'), b);
});
