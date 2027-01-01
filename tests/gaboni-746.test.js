require('./_page');
// v105.746 가보니: 하단 탭 순서(데이트·캘린더·피드·부동산·마이) · 대출 방 공제 줄 정렬 · 부동산 첫 화면 3덩어리(동네·검색 / 콤팩트 지도 / 바로 볼 집)와 '조건 · 계산' 접기
// 실행: node --test tests/gaboni-746.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = require('./_full.js')();
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); A.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test('하단 탭 순서: 데이트 · 캘린더 · 피드 · 부동산 · 마이', () => {
  const nav = cut('<nav class="bnav', '</nav>');
  const names = [...nav.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
  A.deepEqual(names, ['데이트', '캘린더', '피드', '부동산', '마이']);
  A.ok(nav.indexOf('id="tb-cal"') < nav.indexOf('id="tb-feed"'), '캘린더가 피드 왼쪽');
  A.ok(nav.indexOf('id="tb-apt"') < nav.indexOf('id="tb-cal"') && nav.indexOf('id="tb-feed"') < nav.indexOf('id="tb-home"') && nav.indexOf('id="tb-home"') < nav.indexOf('id="tb-us"'));
  A.equal((nav.match(/class="tab"/g) || []).length, 5);
});

test('대출 시트 ② − 방 공제 줄: 금액이 줄어들지 않고 다른 줄과 오른쪽 벽에 맞춘다', () => {
  A.ok(html.includes('.mixSteps p b{flex:0 0 auto;white-space:nowrap;font-variant-numeric:tabular-nums}'), '금액 칸이 줄어들어 오른쪽으로 넘치지 않게 한다');
});

test('부동산 첫 화면: 동네·검색 한 줄 → 콤팩트 지도 → 바로 볼 집 목록, 예산·대출·조건은 조건 · 계산으로 접는다', () => {
  const tidy = cut('function hHomeTidy(s){', 'function renderApt(){');
  A.ok(tidy.includes("row.className='hFindRow'") && tidy.includes('data-avw="find"') && cut('const mapHead=','const dHeadName').includes('class="uhWhere"'), '검색은 한 줄, 동네 이름은 지도 바로 위');
  A.ok(tidy.includes("insertAdjacentHTML('afterend',hMapCardHTML(hMapTitle()))"), '지도는 그 다음');
  A.ok(tidy.includes("fd.className='hCalcFold'") && tidy.includes('조건 · 계산') && tidy.includes('body.append(ht)') && tidy.includes('body.append(tc)') && tidy.includes('ca.append(ht)'), '예산·대출·조건과 지금 볼 집 자세히를 접는다');
  A.ok(tidy.includes("all.after(fd)"), '목록 아래 접는 줄');
  const card = cut('function hMapCardHTML(title){', 'let HMINI=null;');
  A.ok(card.includes('class="dMapCard hMapCard"') && card.includes('data-avw="map"') && card.includes('id="hMapMini"') && card.includes('크게 보기'), '데이트 탭과 같은 콤팩트 지도 카드');
  const mini = cut('function hMiniMount(){', 'function hHomeTidy(s){');
  A.ok(mini.includes('window.kakao&&window.kakao.maps') && mini.includes('new kk.Map(el,{center:new kk.LatLng') && mini.includes("'rhNPin mini'+(p.no?' num':'')") && mini.includes('setBounds'), '같은 카카오 지도와 번호 핀');
  A.ok(cut('function hMiniHomes(){', 'function hMiniMount(){').includes("#p-apt #firstHome .doorTrack [data-fdeal], #p-apt .favCard [data-fdeal]"), '핀은 목록의 집 순서와 같다');
  A.ok(html.includes('if(UHOU){s.innerHTML=navHtml+estSeg(0)+hcHome();bindDoors(s);hHomeTidy(s);queueMicrotask(hMiniMount);return}'), '부동산 홈을 그린 뒤 정리하고 지도를 붙인다');
  A.ok(html.includes("${saved.length?hMapCardHTML('찜한 집'):''}"), '찜 목록에도 같은 콤팩트 지도');
  A.ok(html.includes("`);queueMicrotask(hMiniMount);return"), '찜 목록 지도도 붙인다');
  A.ok(html.includes('top?.id===a.id&&!slim?'), '지금 볼 집도 목록 카드로 한 번만 보인다');
  A.ok(html.includes('<h2 class="recHead">예산에 맞는 집</h2>'));
});

test('부동산 목록 카드: 이름·동네/면적·실거래·예산 가능 여부를 한눈에', () => {
  const row = cut('function rowLine(a,v=needIn(a)){', 'let rowName=');
  A.ok(row.includes("o.st==='no'||o.st==='chk'||o.st==='ok'||o.st==='own'"), '예산 내도 표시');
  A.ok(html.includes('.rowSt.ok'), '예산 내 표시 색');
  A.ok(html.includes('html[data-design] body #p-apt #firstHome .hFindRow{') && html.includes('details.hCalcFold{'), '새 줄과 접는 줄 모양');
});

test('판 번호 v105.975 (index.html · sw.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.975\.[0-9a-f]{12}$/.test(v), v);
  A.ok(html.includes("const installed='" + v + "'"));
  A.ok(html.includes("const BUILD='v105.975'"));
});
