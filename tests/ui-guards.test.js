// 화면에 새 기능이 실제로 이어져 있는지 보는 확인 (지도 분리 · 지역 필터 · 마이정보 접힘 · 가점 계산기)
// 실행: node --test tests/ui-guards.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('마이정보: 돈과 직장은 접힌 한 줄, 빈칸을 재촉하지 않고 누가 보는지만 적는다', () => {
  A.ok(html.includes("class=\"miAll\" data-k=\"mi-all\"${OPEN.has('mi-all')?' open':''}"));
  const my = html.slice(html.indexOf("function setupHTML("), html.indexOf('// 줄 안에서 고치는 창을 열면'));
  A.ok(!/미기입|빈칸 '|miTag|miCount|miSkip/.test(my.replace(/\/\/.*/g, '')));
  for (const t of ['직장과 출근길', '소득과 모은 돈', '청약통장', '신용점수', '내 보험', '가계부 · 목표 · 대출', '찾는 집 조건', '내 기본 조건', '기념일과 함께 보기 설정']) A.ok(my.includes(t), t);
  A.ok(my.includes('상대는 두 사람 합계만 볼 수 있어요') && my.includes('나만 볼 수 있어요'));
  A.ok(html.indexOf("'</div>'+ourDates.mine()+myMine()+") > 0, '내 기록과 찜이 먼저');
});

test('청약 가점 계산기: 공식 문구와 84점 만점 안내', () => {
  A.ok(html.includes('<script src="sub-score.js"></script>'));
  A.ok(html.includes('예상 청약 가점은 ${r.total}점입니다 (84점 만점)'));
  A.ok(html.includes('민영주택 일반공급 1순위 가점제에서만 쓰는 점수'));
  A.ok(html.includes('당첨선 미확인'));
  A.ok(html.includes('국민주택(공공분양) 저축총액 기준으로 회차당 25만 원 한도이고, 민영주택은 예치금 기준이에요'));
  A.ok(html.includes('배우자 통장은 가입기간의 50% 기준으로 1년 미만 1점, 1년 이상 2년 미만 2점, 2년 이상 3점까지 더하고, 본인과 배우자의 통장 점수 합은 17점 한도예요'));
  A.ok(html.includes("subSel('nh','무주택 기간'") && html.includes("subSel('acct','청약통장 가입기간'"));
  A.ok(html.includes('data-bookf="bal"') && html.includes('data-bookf="mo"'));
});

test('마이정보 행: 접는 줄도 단추 줄과 같은 3칸 그리드 + 화살표 하나', () => {
  A.ok(html.includes('.miRows>button>i,html[data-design] body main #usv .myInfo .miRows>.miFold>summary>i{'));
  A.ok(html.includes('.miRows>button>b,html[data-design] body main #usv .myInfo .miRows>.miFold>summary>b{'));
  A.ok(html.includes('.miAll>summary::after{content:none!important;display:none!important}'));
  A.ok(html.includes('.miAll>summary::-webkit-details-marker{display:none}'));
  A.ok(html.includes('.miNext>.miSkip{flex:none;flex-shrink:0;'));
  A.ok(!html.includes('.miRows>:is(button,.miFold>summary)'));
  A.ok(html.includes('#p-us #usv details.more[data-k="my-compare"]>summary{display:block'));
});

test('청약통장 납입 횟수: 입력칸·예상 공공 인정액·1년 뒤 횟수·단순 참고 문구', () => {
  A.ok(html.includes('data-bookf="cnt"') && html.includes('납입 횟수 (회)'));
  A.ok(html.includes('예상 공공 인정액 약 '));
  A.ok(html.includes('단순 참고 · 실제 인정액은 청약홈 조회 기준'));
  A.ok(html.includes("'1년 뒤 약 '"));
  A.ok(html.includes('acctEstimate') && html.includes('acctEstHTML'));
  A.ok(html.includes('id="acctEst"'));
});

test('지도 ↔ 목록 스크롤 분리 + 풀스크린 지도·바텀시트', () => {
  A.ok(html.includes("document.body.classList.toggle('mapView',mv)"));
  A.ok(html.includes('body.mapView #p-apt{position:fixed'));
  A.ok(html.includes('overscroll-behavior:contain;touch-action:pan-y'));
  A.ok(html.includes('mapListBig'));
  A.ok(html.includes("'목록 ⌃'") && html.includes("'지도 ⌄'"));
  A.ok(html.includes('translateY(calc(100% - var(--mapPeek,62px)))'));
  A.ok(html.includes('transition:transform 280ms cubic-bezier(0.22,1,0.36,1)'));
  A.ok(html.includes('동네를 누르면 단지가 보여요') && html.includes('핀을 누르면 집 정보가 떠요'));
});

test('지도: 풀스크린 지도 · 두 개뿐인 도구(내 위치·더보기) · 핀 누르면 미리보기 · 작은 핀', () => {
  A.ok(html.includes('data-mtool') && html.includes('class="mapToolMenu"') && html.includes('id="mapToolMenu"'));
  A.ok(html.includes('class="mtMain" data-myplace') && html.includes('data-mtool aria-haspopup="true"'));
  A.ok(!html.includes('<button type="button" data-mzoom="-1" aria-label="지도 확대"><svg'), '확대·축소는 더보기 메뉴 안에만 있다');
  A.ok(html.includes("el.className='mapPreview'") && html.includes('data-mpmore') && html.includes('자세히 보기 ›'));
  A.ok(html.includes('function openPreview(one,btn)') && html.includes('function closePreview()'));
  A.ok(html.includes('html[data-design] body.mapView #p-apt .mapResults.mSheet>.mapBox{position:absolute;inset:0'));
  A.ok(html.includes('.mapSheet>.sheetTop') && html.includes("document.addEventListener('touchmove'"));
  A.ok(html.includes('goPin wide') || html.includes("(wide?' wide':'')"));
  A.ok(html.includes('function setListBig(open)'));
  A.ok(html.includes('class="areaRows"') && html.includes('class="areaRow"'));
});

test('지도: 지역은 지도 위 유리 알약 하나로 안고, 누르면 검색 한 줄·많이 찾는 지역 6곳·전체 목록', () => {
  A.ok(html.includes('data-poitog') && html.includes('class="poiToggle"'));
  A.ok(html.includes('data-areatog') && html.includes('data-areafind'));
  A.ok(html.includes('class="areaPill"') && html.includes('class="mapTopBar"'));
  A.ok(!/\.areaPill\{[^}]*backdrop-filter/.test(html) && !/\.mtMain\{[^}]*backdrop-filter/.test(html), '지도 위 유리 알약·도구에는 blur를 남기지 않는다(v105.485)');
  A.ok(html.includes('areaFilterHTML(picks,sd,sg)'));
  A.ok(html.includes('.areaFilter{'));
  A.ok(html.includes('areaTop') && html.includes('.slice(0,6)'));
  A.ok(!html.includes('class="mapUp"') && !html.includes('data-areamore'), '아래에 따로 붙던 지역 필터 띠와 위로 가기 단추는 알약 안으로 합쳤다');
  A.ok(!/<div class="areaFilter">/.test(html.slice(html.indexOf('workNote()+'))), '지도 아래 목록 영역에는 지역 칩 줄이 없다');
});

test('서비스 워커가 새 스크립트를 저장하고 판 번호가 맞는다', () => {
  A.ok(sw.includes("'insurance.js'") && sw.includes("'sub-score.js'"));
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(html.includes("const installed='" + v + "'"), 'installed 판 번호가 sw.js와 같아야 한다');
  const b = html.match(/const BUILD='([^']+)'/)[1];
  A.equal(v.split('.').slice(0, 2).join('.'), b);
});

test('청약통장 카드: 가입한 달(연·월)을 같은 카드에 두고, 기본 조건 s0(PRO.acct)와 동기화해 가입 기간·가점을 바로 센다', () => {
  A.ok(html.includes('data-bookjoin') && html.includes('가입한 달 (연·월)'));
  A.ok(html.includes('function acctJoinHTML(') && html.includes('function acctJoinMonths('));
  A.ok(html.includes("→ 청약통장 가점 '+pt+'/17점"));
  A.ok(html.includes('saveAcctJoin(j,iAm(),j.value)'));
  A.ok(html.includes("scope.doc('profile/couple').set({...next,at:Date.now(),by:uid},{editor:true})"));
  A.ok(!html.includes('data-myed="s0">가입한 달 넣기'), '별도 기본 조건 창으로 보내지 않고 카드 안에서 바로 넣는다');
});

test('청약 화면: 이달의 주요 일정 < > 단추가 같은 34×34 상자이고, 칸 사이 여백은 16px로 같다', () => {
  A.ok(html.includes(':is(#mustw,#mcPage) button.nav{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;min-width:34px!important;min-height:34px!important'));
  A.ok(html.includes('font-size:18px!important;line-height:1!important'));
  A.ok(html.includes(':is(#mustw,#mcPage) button.nav:disabled{opacity:1;background:#fff!important;border-color:#EEF0F3!important'));
  A.ok(html.includes('html[data-design] body #mustw .mcBox{margin:16px 0}'));
  A.ok(html.includes('#p-week .days{margin-block:8px 16px}'));
  A.ok(html.includes('html[data-design] body #p-week #agenda>.empty{padding:0;margin:0}'));
  A.ok(html.includes('html[data-design] body #p-week #rec :is(details.more,.allc){margin-top:16px!important}'));
  A.ok(html.includes("if(inLine){box.innerHTML='';return}"), '접은 안내 보기는 청약 화면에서 따로 한 줄을 차지하지 않는다');
  A.ok(html.includes('data-guide-fold="0">안내 보기</button>') && html.includes("document.body.classList.contains('coachFold')"));
});

test('전면개편 색: 옛 살구색은 남지 않고, 흰 글자 단추는 --btn을 쓴다', () => {
  A.ok(!/#(FF8F6B|A33A17|F04452|E03131)\b/i.test(html));
  A.ok(html.includes('--btn:#C9431F;--brand:#E8552F;--brand-ink:#A83A16;'));
});

test('홈 순서: 매매·전세·월세와 검색, 예산 한 줄, 지금 볼 집 한 장, 추천 집 · 찜 하트는 늘 단추로 있다', () => {
  A.ok(html.includes("</div>'+kindBar()}\n  ${slim?homeTop():''}\n  ${mate}\n  ${top?topCard(top):''}"));
  A.ok(html.includes("[...ids.filter(both),...ids.filter(id=>!both(id))]"), '둘 다 찜한 집이 앞에 온다');
  A.ok(html.includes('const heartBtn=id=>') && html.includes('class="duoFace"'));
});

test('첫 화면 지역은 여섯 곳만 보이고 나머지는 접어 둔다', () => {
  const src = html.slice(html.indexOf('function areaTiles(L,go){'), html.indexOf('function areaGrid(home,work){'));
  const L = [...Array(17)].map((_, i) => ({ name: '곳' + i, n: i }));
  const run = open => new Function('OPEN', 'AF', 'esc', 'kindNow', src + ';return areaTiles')(new Set(open), { rg: ['곳9'] }, String, () => 'apt');
  const seen = (h, go) => (h.match(new RegExp('<button type="button" ' + go + '[^>]*>', 'g')) || []).filter(x => !x.includes(' hidden')).length;
  const first = run([])(L, 'data-mgo');
  A.equal(seen(first, 'data-mgo'), 6);
  A.equal(first.split('data-mgo=').length - 1, 17);
  A.equal(first.split('전체 지역 <i').length, 2);
  A.equal(seen(run([])(L, 'data-setrg'), 'data-setrg'), 7);
  A.ok(!run(['area-all'])(L, 'data-mgo').includes(' hidden'));
});

test('방문 날짜: 이번 주 토요일이 기본이고, 이미 잡은 방문은 새로 만들지 않고 고친다', () => {
  const line = html.split('\n').find(x => x.startsWith('const visitSat='));
  const sat = day => new Function('P', 'K', 'add', 'planToday', line + ';return visitSat()')(
    s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) },
    d => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'),
    (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), () => day);
  A.equal(sat('2026-12-23'), '2026-12-26');
  A.equal(sat('2026-12-26'), '2026-12-26');
  A.equal(sat('2026-12-27'), '2027-01-02');
  A.ok(html.includes('if(r)openCalendar(null,r,r.mine);else openCalendar(a)'));
});

test('홈 찜 줄: 모두 보기와 출처는 한 번만, 거래 없는 찜도 센다', () => {
  const src = html.slice(html.indexOf('function homeFavs(){'), html.indexOf('// 홈에서 지금 할 일 한 줄.'));
  const run = (mine, peer) => {
    const marks = { a: mine, b: peer };
    const picked = (v = 'yes', who = 'a') => marks[who];
    return new Function('peerOf', 'pickedIds', 'mk', 'me', 'hearts', 'APT', 'priceSource', 'esc', 'lotName', 'kr', 'dots', 'pyT', 'basisName', 'day4', 'heartBtn', 'nm', src + ';return homeFavs()')(
      () => 'b', picked, () => ({}), 'a', id => ['a', 'b'].filter(w => marks[w].includes(id)), [{ id: '1', n: '가', ar: 59, tr: [] }],
      () => ({ rows: [] }), String, a => [a.n], String, L => L.join(' · '), () => '18평', () => '', String, () => '', () => '상대');
  };
  const h = run(['1', '2', '3'], ['2', '3']);
  A.equal(h.split('모두 보기').length - 1, 1);
  A.equal(h.split('국토교통부').length - 1, 1);
  A.match(h, /찜한 집 <span class="doorCount">3</);
  A.match(h, /거래 확인 전/);
  A.match(h, /class="who" data-both="false">내가 찜</);
  A.equal(run([], []), '');
});

test('여러 해 실거래: 새해에 올해 파일이 없으면 지난해부터 잇고, 중간이 빈 해에서 멈춘다', () => {
  const line = html.split('\n').find(l => l.startsWith('const histYears='));
  const at = (day, years) => new Function('Date', line + ';return histYears(' + JSON.stringify({ years }) + ",'1')")(
    class extends Date { constructor(...a) { super(...a); } static now() { return Date.parse(day); } });
  A.deepEqual(at('2026-12-31T14:59:59Z', { 2026: ['1'], 2025: ['1'] }), [2026, 2025]);
  A.deepEqual(at('2026-12-31T15:00:00Z', { 2026: ['1'], 2025: ['1'] }), [2026, 2025]);
  A.deepEqual(at('2027-01-20T00:00:00Z', { 2027: ['1'], 2026: ['1'], 2024: ['1'] }), [2027, 2026]);
  A.deepEqual(at('2027-01-20T00:00:00Z', { 2025: ['1'] }), []);
});

test('메인 맨 위 카드: 상대가 찜한 집이 먼저, 찜한 뒤에는 다음 집을 누를 때까지 그대로, 뺀 집은 나오지 않는다', () => {
  const src = html.slice(html.indexOf("let topId='',topAt='';"), html.indexOf("document.addEventListener('click',e=>{const b=e.target.closest?.('[data-topnext]')"));
  const A4 = ['1', '2', '3', '4'].map(id => ({ id, k: id === '4' ? 'villa' : 'apt' })), M = {}, S = { waits: ['4', '3'], at: 'x' };
  const f = new Function('APT', 'mk', 'me', 'peerWaits', 'kindOf', 'kindNow', 'doorCond', 'needIn', 'needAt', 'ansOf', src + ';return {topHome,next(){topSkip.add(topId);topId=""}}')(
    A4, (w, k) => M[k.slice(4)] || {}, 'a', () => S.waits.filter(id => !M[id]), a => a.k, () => 'apt', () => S.at, () => ({}), a => a, a => ({ st: S.ok ? (S.ok.includes(a.id) ? 'ok' : 'chk') : 'ok' }));
  const top = () => f.topHome(A4.slice(0, 2)).id;
  A.equal(top(), '3'); M['3'] = { i: 'yes' }; A.equal(top(), '3');
  f.next(); A.equal(top(), '1'); M['1'] = { i: 'no' }; A.equal(top(), '2');
  f.next(); A.equal(top(), '1'); S.at = 'y'; delete M['1']; A.equal(top(), '1');
  // 확인이 필요한 집보다 예산 내로 확인된 집이 먼저다. 그런 집이 없으면 첫 집
  S.at = 'z'; S.ok = ['2']; A.equal(top(), '2'); S.at = 'w'; S.ok = []; A.equal(top(), '1');
});

test('지난번 온 뒤 새로 신고된 거래만 세고, 견줄 기록이 없으면 세지 않는다', () => {
  const fs = require('fs'), A = require('assert'), h = fs.readFileSync(require('path').join(__dirname, '../app/index.html'), 'utf8');
  const cut = h.slice(h.indexOf('const newsMark='), h.indexOf('function newsHomes('));
  const { newsMark, newsFrom } = new Function(cut + ';return {newsMark,newsFrom}')();
  const old = { tr: [['26.11.02', 3, 100], ['26.12.01', 5, 110]] }, mark = newsMark(old);
  A.equal(mark[0], '26.11.02'); A.equal(newsFrom(old, mark), 0); A.equal(newsFrom(old, undefined), 0);
  A.equal(newsFrom({ tr: [...old.tr, ['26.12.01', 7, 112], ['26.12.20', 2, 115]] }, mark), 2);
  // 계약일이 이른 늦은 신고도 세고, 담는 기간이 늘어 다시 들어온 옛 거래와 등기 표시가 붙은 거래는 세지 않는다
  A.equal(newsFrom({ tr: [['26.10.01', 1, 90], ['26.11.02', 3, 100, 0, 1], ['26.11.20', 4, 105], ['26.12.01', 5, 110]] }, mark), 1);
});

// 청약 카드도 [data-pick]을 쓴다. 대출 고르기 단추가 같은 이름을 쓰면 청약 카드 안을 누를 때마다 창이 닫힌다(105.543).
test('대출 고르기 단추와 청약 카드는 서로 다른 이름을 쓴다',()=>{
  A.equal((html.match(/data-way-go data-myed/g)||[]).length,1);
  A.ok(html.includes("closest?.('[data-way-go]')?.closest('#sheet,#x-fd-dlg')"));
  A.ok(!html.includes("closest?.('[data-pick]')"));
});

// 달력은 표시한 청약만 보여 준다. 표시 단추가 접힌 칸에 있으면 달력이 비어 보인다.
test('달력에 표시하는 단추는 접지 않고 접수일 아래에 하나만 있다',()=>{
  A.equal((html.match(/id="alarm"/g)||[]).length,1);
  A.ok(/class="applyLinks">[^\n]*\n \$\{alarmBtn\(x\)\}/.test(html));
});

// 비교 결과가 늦게 와도 보이던 접수 단추가 밀리면 안 된다(기다리는 동안 한 화면을 잡고, 채울 때 자리를 맞춘다).
test('청약 비교 카드는 늦게 채워져도 접수 단추를 밀지 않는다',()=>{
  A.ok(html.includes(".pickBox.wait{box-sizing:border-box;min-height:100vh;min-height:100dvh}"));
  A.equal((html.match(/pickStill\(\(\)=>/g)||[]).length,2);
});

// 발표 시각이 지난 뒤에도 "발표해요"가 남거나, 확인하지 않고 "발표했어요"라고 하면 안 된다.
test('구리역 서류제출 대상자 문구는 발표 시각에 바뀐다',()=>{
  const say=eval(html.match(/const guriDocs=(.*);\n/)[1]);
  A.ok(say(new Date('2026-12-28T16:59:59+09:00')).includes('17시에 발표해요'));
  A.ok(say(new Date('2026-12-28T17:00:00+09:00')).includes('발표 여부는 공고에서 확인'));
});
