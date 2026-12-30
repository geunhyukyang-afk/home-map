require('./_page');
// v105.748 가보니: 첫 로딩 속도(묶음 코드 분리·defer), 지도 기본 자리=내 위치, 부동산 지도 '내 위치' 튕김 수정,
// 데이트 카드 글자 정렬·블로그 한 문장(주소 문장 거르기), 화면 전환 부드럽게.
// 실행: node --test tests/gaboni-748.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const html = R('index.html'), sw = R('sw.js'), core = R('core.js'), pc = R('priv/core.js'), sp = R('shop-photos.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); A.ok(i >= 0 && j > i, a); return s.slice(i, j); };

test('판 번호 v105.915 (index.html · sw.js · core.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.915\.[0-9a-f]{12}$/.test(v), v);
  A.ok(html.includes('<meta name="hc-release" content="' + v + '">'));
  A.ok(core.includes("const installed='" + v + "'"));
  A.ok(pc.includes("const BUILD='v105.915'"));
});

test('첫 로딩: 큰 묶음 코드를 index.html 밖 파일로 나누고, 모든 스크립트를 defer로 나란히 받는다', () => {
  A.ok(!html.includes('application/x-hc-private">'), 'index.html 안에 묶음 본문이 없다');
  for (const n of ['core', 'budget', 'finder', 'watch', 'home', 'notice', 'kmap', 'boot']) {
    A.ok(fs.existsSync(path.join(__dirname, '../app/priv', n + '.js')), 'priv/' + n + '.js');
    A.ok(html.includes('<script type="application/x-hc-private" data-src="priv/' + n + '.js"></script>'), n);
  }
  A.ok(html.includes('<script defer src="core.js"></script>') && fs.existsSync(path.join(__dirname, '../app/core.js')));
  // 로그인 도구(boot-login)만 따로 적는다: 로그인해 쓰던 사람은 먼저, 처음 온 사람은 defer로.
  A.ok(html.includes("window.hcLogin('defer')"));
  const srcs = [...html.replace(/<script id="boot-login">[\s\S]*?<\/script>\n<script id/, '<script id').matchAll(/<script([^>]*)\bsrc="([^"]+)"/g)].filter(m => !/data-src=/.test(m[0]));
  A.ok(srcs.length >= 40 && srcs.every(m => /defer/.test(m[1])), '모든 외부 스크립트가 defer');
  A.ok(/index\.html'[^\n]*\n/.test(sw) && sw.includes("'core.js'") && sw.includes("'priv/core.js'"), '일꾼(서비스워커) 저장 목록에 새 파일');
  A.ok(html.includes('window.__HCPRIV={}') && html.includes("'priv/core.js','priv/budget.js'"), '묶음 파일을 일찍 나란히 받기 시작한다');
  A.ok(core.includes('privRun().then(') && core.includes('live.async=false') && core.includes("node.dataset.src"), '나눈 묶음 파일을 차례로 실행한다');
  A.ok(core.includes(`html.includes('<meta name="hc-release" content="'+v+'">')`), '새 판 확인은 index.html의 판 표시를 본다');
  A.ok(html.trimEnd().endsWith('</html>'), 'index.html 닫는 태그');
});

test('지도 기본 자리 = 내 위치(최근 좌표 먼저, 비동기 갱신), 위치를 못 얻을 때만 두 직장 가운데 → 사는 곳', () => {
  const g = cut(pc, "const GEO_KEY='hc-geoll'", 'function rhCenterSync(){');
  A.ok(g.includes("localStorage.getItem(GEO_KEY)") && g.includes('navigator.geolocation.getCurrentPosition') && g.includes('maximumAge:300000'), '최근 좌표를 먼저 쓰고 뒤에 갱신');
  const rc = cut(pc, 'function rhCenterSync(){', 'function rhCenterLabel(){');
  A.ok(rc.includes('GEOL.ll') && rc.includes("name:'내 위치'"), '기본 자리는 내 위치');
  A.ok(rc.indexOf('GEOL.ll') < rc.indexOf('hMidInfo'), '내 위치 → 두 직장 가운데 → 사는 곳 순');
  const af = cut(pc, 'function areaFirst(){', 'function oneLot(rows){');
  A.ok(af.includes('geoArea()') && af.includes('GL.length?GL:(mid.length?mid:home)'), '부동산 자동 지역도 내 위치 먼저, 못 얻으면 두 직장 가운데 → 사는 곳');
  A.ok(af.includes("store.set('hc-nat-geo',1)") && af.includes('same(home)||same(mid)'), '자동으로 골라 둔 기기만 내 위치로 한 번 옮긴다');
  const mid = cut(pc, 'function hMidInfo(){', 'const hKmTxt=');
  A.ok(mid.includes("kind:'geo'") && mid.includes('geoArea()'), '부동산 지도 기준도 내 위치');
  A.ok(cut(pc, 'function hMidLine(){', 'function hMidNoteHTML(){').includes('내 위치'));
  A.ok(pc.includes('function geoArrived(){') && pc.includes("geoAsk().then("), '첫 화면을 막지 않고 비동기로 확인해 적용');
  A.ok(pc.includes("if(tab==='apt'&&!UHOU){") && pc.includes('dLoad();dPaint()'), '데이트도 내 위치로 먼저 그린다');
});

test("부동산 지도 '내 위치': 부동산 지도 안에서만 움직이고 데이트 지도·다른 화면으로 튕기지 않는다", () => {
  const u = cut(pc, 'async function useMyPlace(){', 'function openArea(key){');
  A.ok(u.includes('MAPNEAR=0;RHMODE=\'\';tab=\'apt\';AVW=\'map\';UHOU=true;'), '내 위치는 언제나 부동산 지도에서 연다');
  A.ok(u.includes("store.set('hc-avw','map')") && u.includes("store.set('hc-mapnear',0)"), '저장값도 부동산 지도로 고정');
  A.ok(!u.includes('placeBusy=true;renderApt();'), '누르는 순간 화면 전체를 다시 그려 지도가 튀지 않는다');
  A.ok(u.includes("textContent='찾는 중'"), '단추 모양만 찾는 중으로 바꾼다');
  A.ok(u.includes('geoSet(ll)'), '받은 좌표를 최근 좌표로 남긴다');
});

test('데이트 카드: 왼쪽 기준선·줄간격을 가지런히, ∨ 화살표는 글 블록 가운데', () => {
  const css = cut(html, '<style id="gaboni-748">', '</style>');
  A.ok(css.includes('#dRank .rkI>button{align-items:center!important}'), '화살표를 글 블록 가운데에');
  A.ok(css.includes('#dRank .rkI .rkT strong{') && css.includes('#dRank .rkI .rkT small{') && css.includes('#dRank .rkI .rkT .srL{'), '제목·종류·점수 줄을 같은 기준선·줄간격으로');
  A.ok(html.includes('const hcGo=window.hcGo=') && !/animation:hcViewIn/.test(html), '탭 전환은 새 화면이 처음 그려질 때 한 번만');
  A.ok(!/animation:(hcMapIn|hcSheetUp)/.test(html) && html.includes("s.animate([{translate:'0 24px'},{translate:'0 0'}]"), '전체 지도는 다시 그려도 등장 움직임을 되풀이하지 않는다');
  A.ok(css.includes('#houseCanvas,#hMapMini,#dMapMini,.rhMapArea{transition:none!important}'), '지도 크기를 늘리는 애니메이션은 두지 않는다');
});

test('블로그 한 문장: 주소·영업 안내 문장보다 실제 감상 문장을 먼저 고른다(원문 그대로)', () => {
  A.ok(sp.includes('const ADDR =') && sp.includes('pickLine(S.filter(s => !ADDR.test(s)))'), '주소 문장은 고르지 않는다');
  const P = require('../app/shop-photos.js');
  const D = (title, text, i) => ({ title, text, url: 'https://b.example.com/' + i, by: '블로그' });
  const p = { name: '잔칫날', jb: '경기 성남시 분당구 야탑동 1' };
  const L = P.lines([D('분당 잔칫날', '잔칫날 경기도 성남시 분당구 판교로 430 건영개나리상가 1층 113호 맛집이에요 아쉬운 점은 있어요. 분당 잔칫날 집밥 느낌이라 정말 맛있었어요.', 1)], p, 1);
  A.equal(L.length, 1);
  A.ok(!/판교로|113호/.test(L[0].t), '주소가 앞에 있는 문장을 고르지 않는다: ' + L[0].t);
  A.equal(L[0].t, '분당 잔칫날 집밥 느낌이라 정말 맛있었어요.');
});
