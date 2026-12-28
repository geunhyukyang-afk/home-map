// v105.587 우리터: 4탭 통합 · 새 홈 · ★ 내 기록(타임라인|피드) · 지도 하나 · 2초 기록 · 탈(脫)AI 디자인
// 실행: node --test tests/uriteo-587.test.js
const NAME=JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/manifest.json'),'utf8')).name;
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../app/manifest.json'), 'utf8'));
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw Error('코드를 찾지 못했어요: ' + a); return html.slice(i, j); };

test('앱 이름은 우리터: <title>·머리글·manifest · v66 로고와 저장 키·주소는 그대로', () => {
  A.ok(html.includes(`<title>${NAME}</title>`), '브라우저 탭 제목');
  A.ok(html.includes(`<h1 style="margin:0">${NAME}</h1>`), '머리글 브랜드');
  A.ok(html.includes('<meta name="apple-mobile-web-app-title" content="'+NAME+'">'));
  A.equal(manifest.name, NAME); A.equal(manifest.short_name, NAME);
  A.ok(/혼자서도 함께여도/.test(manifest.description), '슬로건');
  // v66 두 지붕 한 붓 로고·아이콘은 그대로
  A.ok(html.includes('icon-192-brand-v67.png') && html.includes('apple-180-brand-v67.png') && html.includes('icon-brand-v67.svg'));
  A.ok(sw.includes('icons/icon-192-brand-v67.png') && sw.includes('icons/maskable-512-brand-v67.png'));
  // 저장 키·서버 경로·자료 파일 이름표는 그대로 (기존 이용자 자료가 그대로 열린다)
  A.ok(html.includes("store.get('hc-tab'") && html.includes("store.get('hc-avw'"));
  A.ok(html.includes('couples/') && html.includes("app:'이집볼까'"), '자료 파일 형식 이름표는 유지');
  A.ok(html.includes("['이집볼까','커플부동산'].includes(doc?.app)"), '예전 파일도 그대로 받는다');
  // 화면에 보이는 옛 이름은 없다 (자료 형식 값과 옛 소식 한 줄만 남김)
  const shown = html.split('\n').filter(l => l.includes('이집볼까') && !l.includes("app:'이집볼까'") && !l.includes("['이집볼까','커플부동산']") && !l.includes('const NOTI=') && !l.includes('// '));
  A.equal(shown.length, 0, '보이는 글에 옛 이름이 남으면 안 된다: ' + shown.map(x => x.slice(0, 60)).join(' | '));
});

test('하단은 5탭: 데이트·캘린더·피드·부동산·마이 · 청약은 부동산 안', () => {
  const nav = cut('<nav class="bnav', '</nav>');
  A.equal((nav.match(/class="tab"/g) || []).length, 5, '5탭');
  const names = [...nav.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
  A.deepEqual(names, ['데이트', '캘린더', '피드', '부동산', '마이'], 'v105.746: 하단 탭 순서 — 캘린더가 피드 왼쪽');
  A.ok(nav.includes('id="tb-apt"') && nav.includes('id="tb-feed"') && nav.includes('id="tb-cal"') && nav.includes('id="tb-home"') && nav.includes('id="tb-us"'));
  A.ok(!nav.includes('id="tb-map"'), '지도 탭 단추는 없다(맛집 지도는 데이트 안에서 크게 연다)');
  A.ok(!nav.includes('data-hub="talk"') && !nav.includes('id="tb-fav"'), '기록 탭은 없다');
  A.ok(html.includes('html[data-design] body .bnav{grid-template-columns:repeat(5,1fr)}'), '하단 칸도 5개');
  // 청약·마이정보는 그대로
  A.ok(html.includes('<section id="p-week" role="tabpanel" aria-labelledby="tb-home">') && html.includes('<section id="p-us" role="tabpanel" aria-labelledby="tb-us" hidden>'));
  // 지도 위 ★ 내 기록 → 기록 화면, 기록 화면 ← 지도 → 지도
  A.ok(html.includes('class="mapRec" data-rhntab="near">맛집·카페<'));
  A.ok(html.includes('data-rhopenrec') && html.includes("const estSeg=on=>"), '맛집 지도의 내 기록 · 부동산의 집 찾기와 청약');
});

test('지도는 하나: 기록 화면에는 미니 지도가 없고, 주변 탐색도 지도 탭 안에서 같은 지도를 쓴다', () => {
  // 기록 화면(★ 내 기록)은 지도·미니 지도를 그리지 않는다
  const recShell = cut('function rhRecTop(){', 'function rhNoteView()');
  A.ok(!recShell.includes('rhMapArea') && !recShell.includes('rhMiniCanvas'));
  A.ok(html.includes("function rhRecTop(){") && html.includes("function rhRecShell(inner){"));
  // 주변 탐색은 지도 탭(AVW==='map' && MAPNEAR) 안에서만 산다
  A.ok(html.includes("const rhNearOn=()=>tab==='apt'&&AVW==='map'&&MAPNEAR;"));
  A.ok(html.includes('function rhNearMapView(){'));
  A.ok(html.includes('function amap(L){\n if(MAPNEAR)return rhNearMapView();'));
  A.ok(html.includes('class="rhNCat" data-mapnear="0" data-mapkind="') && html.includes('class="mapRec" data-rhntab="near"'), '지도 탭 안에서 집 지도 ↔ 주변 탐색');
  A.ok(html.includes('.mapResults>.mapSheet,.mapResults.rhNearMap'), '주변 탐색도 같은 지도 화면(mapView)');
  // 주변 탐색의 옛 가드(기록 화면 안 주변)는 사라졌다
  A.equal(/tab==='apt'&&AVW==='talk'&&RHVIEW==='note'&&RHSEG==='story'&&rhMode\(\)==='near'/.test(html), false);
  // 홈의 '오늘 데이트·맛집'은 지도 탭 주변 탐색으로
  A.ok(html.includes("RHNEAR.cat=DPK.cat;") && html.includes("setMapNear(true);if(x)"));
});

test('공개 안내는 정직하다: 공개 단추·공개 표시는 접혀 있고( RHPUB=false ), 남은 공개 값도 비공개로 다룬다', () => {
  A.ok(html.includes('const RHPUB=false;'));
  A.ok(html.includes("const rhVisTogHTML=d=>{if(!RHPUB)return '';"));
  A.ok(/function rhRealRevHTML\(place\)\{\s*if\(!RHPUB\)return '';/.test(html));
  A.ok(html.includes("(RHPUB&&d.vis==='public'?'전체 공개 ·") && !html.includes('const visB=(me&&c.uid===me)'));
  // 공개 안내는 RHPUB 뒤에만 있어 화면에 나오지 않는다
  A.ok(html.includes("(RHPUB&&d.vis==='public'?'전체 공개 · 이 장소를 찾는 누구나 볼 수 있어요'"), '공개 안내는 RHPUB 뒤에만');
  A.equal(/\?\s*'우리터 공개로 남겨요/.test(html.replace("(RHPUB&&d.vis==='public'?'전체 공개 · 남겨요 · 이 장소를 찾는 사람에게 공개 후기로 보여요'", '')), false);
  A.equal(html.includes('실후기'), false, '검증 전에는 인증 주장 문구를 쓰지 않는다');
  A.ok(html.includes('RH.publicReviews(comments,place)'), '진짜 공개가 열릴 때 쓸 함수는 남겨 둔다');
});

test('★ 내 기록을 닫으면 지도 중심·확대·필터가 그대로 돌아온다', () => {
  const open = cut('function openRhRec(){', 'function closeRhRec(){');
  A.ok(open.includes('mapKeep={c:[c.getLat(),c.getLng()],lv:m.getLevel()}'), '열기 전 중심·확대를 기억');
  A.ok(open.includes("AVW='talk'"));
  const close = cut('function closeRhRec(){', 'function rhMiniMount(){');
  A.ok(close.includes("AVW='map'") && close.includes('render()'));
  // 지도는 다시 만들지 않고 보던 지도를 그대로 쓴다(중심·확대 복원)
  A.ok(html.includes("const kv=data.key!=null?mapKeep:null;mapKeep=null;"));
  A.ok(html.includes("if(kv&&mapNow?.map&&mapNow.el!==el&&!mapNow.el.isConnected)"));
  A.ok(html.includes("if(map.getLevel()!==kv.lv)map.setLevel(kv.lv);map.setCenter(at(kv.c))"));
  // 고른 필터(집 범위·지역·조건)는 전역 상태 그대로라 되돌아와도 유지된다
  A.ok(html.includes('houseMode') && html.includes('mapSpot') && html.includes('mapListBig'));
  // 주변 탐색 ↔ 집 지도도 중심을 지킨다
  A.ok(html.includes('function setMapNear(on){') && html.includes('mapKeep={c:[c.getLat(),c.getLng()],lv:m.getLevel()}'));
});

test('데이트 첫 화면: 오늘의 한 곳 · D+N은 사귄 날 있을 때만 · 예산은 부동산으로', () => {
  const home = cut('function uriteoHome(){', 'function hcHome(){');
  // 사귄 날이 있을 때만 D+N, 없으면 '우리터' (지어낸 날짜 없음)
  A.ok(html.includes("const dDays=()=>{const l=rhLoveDate(),n=l&&RH.parseDate(l)?RH.daysSince(l,planToday()):0;return n>0?"));
  // 예산은 부동산에 있고 데이트 첫 화면에는 돈 이야기가 없다
  A.ok(!home.includes('예산') && html.includes('estSeg(0)+hcHome()'));
  A.ok(home.includes('id="dToday"') && home.includes('dRows()'));
  A.ok(home.includes('data-uhrec="food"'));
  A.ok(home.includes('class="dFind" data-dfind'), '맨 위는 큰 찾기 칸');
  A.ok(home.includes('data-darea') && home.includes('uhWhere'), 'v105.601: 헤더에 동네 고르기');
  // 옛 홈(추천 단지·계산)은 '우리 집 찾기' 안에 그대로 있다
  A.ok(html.includes("if(b.hasAttribute('data-uhou')){if(mine.open)mine.close();UHOU=true;"));
  A.ok(html.includes("if(UHOU){s.innerHTML=navHtml+estSeg(0)+hcHome();bindDoors(s);hHomeTidy(s);queueMicrotask(hMiniMount);return}"));
  A.ok(html.includes("if(vw==='list'&&(!hcIntake||PRO&&!NATWANT.size)&&ASEG!=='fav'&&(!PRO||DIRECTION===7)){if(UHOU){"));
  A.ok(html.includes("s.innerHTML=uriteoHome();return}"));
});

test('기록 남기기: 한 개의 작성 화면 — 사진 큰 자리·한 줄·유형 칩(기본 추억)·날짜 → 남기기', () => {
  // 홈의 '+ 기록 남기기' → 같은 한 개의 작성 화면 (v105.601: 2초 폼·전체 폼 이원화를 합치고 + 올리기·피드 이름을 없앴다)
  A.ok(html.includes("if(b.hasAttribute('data-uhrec')){\n  UHOU=false;RHQUICK=false;RHCOMP=true;"));
  A.equal(html.includes('if(RHQUICK&&!RHEDIT){'), false, '2초 폼(따로 돌던 작성 화면)은 없앴다');
  A.equal(html.includes('<span>올리기</span>'), false, '+ 올리기 폐지');
  A.ok(html.includes('class="fpIc" data-rhcomp2 aria-label="기록하기"') && html.includes("back('data-rhcomp','새 기록')"), '머리 단추와 쓰는 화면 이름');
  const form = cut("function usForm(){", "const usDraw=focus=>");
  A.ok(form.includes('class="usPhotoBig"') && form.includes('id="usFile" type="file" accept="image/*" multiple'), '사진 큰 자리(누르면 카메라·사진첩)');
  A.ok(form.includes("placeholder=\"'+ph+'\"") && form.includes("mem?'문구 입력'"), '한 줄 기본 예시문');
  A.ok(html.includes("const RHTYPECHIPS=[['mem','추억'],['food','맛집·데이트'],['home','임장·부동산']];"), '유형 칩 3개');
  A.ok(form.includes('data-rhtype="') && form.includes('aria-label="주제"'));
  A.ok(form.includes("type==='home'?'한 줄 후기 · 예: 채광 좋고 주차 편함'"), '임장 예시문');
  A.ok(form.includes("(mem?'':'<div class=\"usRow usStarR\">'+usIc('star')") && form.includes('rhQuickKwHTML(d)'), '추억이면 별점·평가를 숨긴다');
  A.ok(form.includes('usDateRow') && form.includes('data-us-date'), '다른 날짜에 올리기');
  A.ok(form.includes('rhFoldChoices().filter(f=>f.id!==\'mem\'&&f.id!==\'food\'&&rhKindOf(f.id)===type)'), '유형에 맞는 폴더만');
  // 저장: 시각은 저절로 (at: usWhen), 저장 뒤 폼은 닫힌다
  A.ok(html.includes('const note={item:d.home?\'apt:\'+d.home.id:\'us\',uid,text,at:orig?.at&&(!d.date0||(d.date||planToday())===d.date0)?orig.at:usWhen(d),'));
  A.ok(html.includes("if(USD===d)USD=null;RHEDIT='';RHCOMP=false;RHQUICK=false;"));
  A.ok(html.includes("note.lat!=null?toast('저장했어요',['지도에서 보기','data-rhback']):toast('저장했어요')"), '자리가 없는 기록에는 지도 단추를 띄우지 않는다');
  // 팝업·강요 문구 없음
  for (const bad of ['남겨 볼까요', '지금 남기세요', '오늘 한 줄', '사진 1칸']) A.equal(html.includes(bad), false, '인위적인 유도 문구: ' + bad);
});

test('★ 내 기록 화면: 큰 사진으로 보기와 모아 보기', () => {
  // 머리에는 제목, 찾기와 보기, 남기기만. 나머지는 한 창에 모은다.
  const top = cut('function rhRecTop(){', 'function rhRecShell(inner){'), menu = cut('function rhMenu(){', 'function rhPostMenu(id){');
  A.equal(['달력', '검색', '더 보기'].some(w => top.includes(w)), false);
  for (const w of ['검색', '날짜로 찾기', '저장한 기록', '폴더', '기념일', '크게 보기', '모아 보기']) A.ok(menu.includes(w), w);
  // 글 하나: 언제, 큰 사진(옆으로 넘기기), 직접 쓴 글. 뜻 없는 번호와 '오늘의 한 줄' 제목은 없다.
  const post = cut('function rhPostHTML(c){', '// 누른 사진부터');
  A.ok(cut('function rhTimelineBody(){', '// v105.583').includes('.map(rhPostHTML)'));
  A.ok(post.includes('fpPics(c)') && post.includes('class="fpT') && post.includes('rhActBar(c)'));
  A.equal(html.includes('오늘의 한 줄'), false);
  A.ok(html.includes('scroll-snap-type:x mandatory') && html.includes('aspect-ratio:4/5'));
  // 피드: 동그라미 폴더 링 + 3열 사진 타일 + 큰 사진 4:5 창
  A.ok(html.includes("function rhRingRow(D){") && html.includes('class="rhRings"') && html.includes('class="rhRing'));
  A.ok(html.includes('class="rhPGrid3"') && html.includes("shown.map(rhFeedTile).join('')"));
  A.ok(html.includes('function rhFeedTile(c){') && html.includes('data-rhfeedopen="'));
  A.ok(html.includes('function rhFeedOpen(id){') && html.includes('L.slice(at,n).map(rhPostHTML)'));
  // 순백 · 박스 테두리 없음 · 12px 미만 없음
  A.ok(html.includes('.rhRec{background:#fff!important;color:#243048}'));
  A.ok(html.includes('html[data-design] body.rhTalk #p-apt{background:#fff;color:#243048}'));
  A.ok(html.includes('.rhPGrid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;'));
  A.ok(html.includes('.rhRingC{display:grid;place-items:center;width:60px;height:60px;border-radius:50%;'));
  A.ok(html.includes('.rhRings{display:flex;gap:12px;'));
  A.ok(html.includes('.rhFdImg{width:100%;aspect-ratio:1/1;'));
  // 빈 화면·배지 줄·팝업 없음: 기록이 없으면 담백한 한 줄만
  A.ok(html.includes("if(!all.length)out+=rhFirstHTML();") && html.includes('<b>첫 기록을 기다리는 중</b>'));
  A.equal(html.includes('rhEmptyCard'), false, '인위적인 빈 안내 카드 없음');
  A.equal(html.includes('class="rhBadgeStrip"'), false, '내 기록 배지 Lv 줄은 접었다');
  A.equal(html.includes('rhEmptyGuide'), false, '빈 안내 카드 없음');
});

test('탈(脫)AI 디자인: 새 화면에 이모지·AI식 권유 문구·그라데이션 없음 · 회색 #667085', () => {
  const cssRaw = html.slice(html.indexOf('<style id="uriteo585">'), html.indexOf('</style>', html.indexOf('<style id="uriteo585">')));
  const css = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
  A.ok(css.length > 500);
  A.equal(/gradient/i.test(css), false, '그라데이션 없음');
  A.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(css), false, '이모지 없음');
  const home = cut('function uriteoHome(){', 'function hcHome(){');
  A.equal(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(home), false, '홈에 이모지 없음');
  for (const bad of ['할 수 있어요', '확인해 보세요', '해 드려요', '보세요.']) {
    A.equal(home.includes(bad), false, 'AI식 문구: ' + bad);
    A.equal(cut('function rhRecTop(){', 'function rhNoteView()').includes(bad), false, '기록 머리 AI식 문구: ' + bad);
  }
  for (const c of ['#243048', '#667085', '#C9431F', '#E8552F']) A.ok(css.includes(c), c);
  A.ok(css.includes('font-size:32px') && css.includes('font-size:18px') && css.includes('font-size:15px') && css.includes('font-size:13px'), '글자 32/18/15/13');
});

test('기존 흐름 유지: 청약·마이정보 그대로 · 586의 3단 시트·내 위치·이동 시간 칩·다녀온 곳 ★ 그대로', () => {
  A.ok(html.includes("function tkView(){return RHSEG==='folder'?rhFolderView():RHSEG==='dates'?rhDatesView():rhStoryView()}"));
  A.ok(html.includes('${estSeg(\'fav\')}') && html.includes("[['story','스토리'],['folder','폴더'],['dates','기념일'],['fav','찜']]"));
  A.ok(html.includes('data-rhseg="folder"') && html.includes('function rhFolderBody()') && html.includes('function rhDatesBody()'));
  // 586(3단 시트 · 내 위치 · 다녀온 곳 ★ · 이동 시간 칩)
  A.ok(html.includes("let RHPIN='',RHSH='mid'"));
  A.ok(html.includes('function rhSheetSet(stop)') && html.includes('function rhSheetDragBind()') && html.includes('class="rhPeek" id="rhSheetPeek"'));
  A.ok(html.includes('id="rhMyLoc"') && html.includes('data-rhmyll') && html.includes('function rhNearMyLocation()'));
  A.ok(html.includes('rhNearVisited=x=>{const h=rhSeenAt.get(x);if(h&&h.c===comments&&h.n===comments.length)return h.v;let v=null;try{v=RH.visitedPlace?RH.visitedPlace(comments,x):null}'));
  A.ok(html.includes('function rhTripHTML(x)') && html.includes('function rhTripLineDraw(id)'));
  A.ok(html.includes("if(t.hasAttribute('data-rhcomp2')){RHCOMP=true;RHPIN='';RHSC=0;") && html.includes("renderApt();rhSheetSet('full');"));
  // 582·583 혜택·거리 필터도 남아 있다
  A.ok(html.includes('benEntryHTML()') && html.includes('rhRadDrawerHTML()'));
});

test('판 번호 v105.587: sw.js · index.html 일치 · 기존 시험 전부 그대로', () => {
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0, 2).join('.'), '두 파일의 판 번호가 같다');
  A.ok(+v.split('.')[1] >= 587, '이번 판은 v105.587 이후 (585·586·587은 이미 머지됨)');
  A.ok(sw.includes("'record-hub.js'") && sw.includes("'benefits.js'"));
});
