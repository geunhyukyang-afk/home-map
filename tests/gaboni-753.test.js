// v105.753 가보니: 실화면 점검 Top 5 — 첫 화면 기준·중복·여백 정리
// · 데이트: '내 주변' 두 번 → 한 번, 오늘의 코스를 지도 바로 아래(순위보다 앞)로
// · 오늘의 코스: 골프장 클럽하우스·장례식장처럼 어색한 시설은 뺀다(찜한 곳은 그대로)
// · 부동산: 새로 신고된 실거래 지역 칸을 '경기 전체'처럼 시·도 전체임을 밝힌다 · 찜 단추 44px
// · 내 기록(피드): 탭 이름과 화면 제목 통일 · 가보니 공통 머리 복구 · 빈 화면에서 + 와 기록하기 겹침 제거
// · 마이: 머리/프로필 로그인 겹침 제거 · 기록하기 두 탭 겹침 제거 · 바로 가기 여섯 곳에 한 줄 풀이
// · 캘린더: '우리 캘린더' 제목이 머리에 붙지 않게 위 여백
// 실행: node --test tests/gaboni-753.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const html = require('./_full.js')();
const sw = R('sw.js'), core = R('core.js'), pc = R('priv/core.js'), hidx = R('index.html');
const B = require('../app/date-budget.js');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); A.ok(i >= 0 && j > i, a); return s.slice(i, j); };

test('판 번호 v105.762 (index.html · sw.js · core.js · priv/core.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.762\.[0-9a-f]{12}$/.test(v), v);
  A.ok(hidx.includes('<meta name="hc-release" content="' + v + '">'));
  A.ok(core.includes("const installed='" + v + "'"));
  A.ok(pc.includes("const BUILD='v105.762'"));
});

test('데이트: 머리가 이미 내 주변을 말하면 옆의 내 주변 단추는 두지 않는다', () => {
  const home = cut(pc, 'function uriteoHome(){', 'function dMiniMount(){');
  A.ok(home.includes("(h.src==='geo'?'':'<button type=\"button\" class=\"uhNear\" data-dloc=\"'+(h.src==='start'?'card':'')+'\">'+LOCI+'내 주변</button>')"), '내 위치 기준일 때 한 번만');
});

test('데이트: 오늘의 코스는 지도 바로 아래, 맛집 순위보다 앞에 늘 한 번만 있다', () => {
  const home = cut(pc, 'function uriteoHome(){', 'function dMiniMount(){');
  const a = home.indexOf('<div id="dToday">'), b = home.indexOf('id="dRank"'), m = home.indexOf('dMapCard');
  A.ok(m > 0 && a > m && a < b, '지도 → 오늘의 코스 → 순위');
  A.equal(home.split('<div id="dToday">').length - 1, 1, '한 번만');
  A.ok(!home.includes("DCF?'<div id=\"dToday\">"), '누르기 전후 자리가 같다');
});

test('오늘의 코스: 골프장 클럽하우스·장례식장은 후보에서 빠지고 찜한 곳은 남는다', () => {
  A.equal(B.noCourse('화산CC 클럽하우스', '한식'), true);
  A.equal(B.noCourse('용인CC', '음식점 > 한식'), true);
  A.equal(B.noCourse('그린 컨트리클럽', '한식'), true);
  A.equal(B.noCourse('○○장례식장', '한식'), true);
  A.equal(B.noCourse('이동한식뷔페', '한식'), false);
  A.equal(B.noCourse('카페 커피리브레', '카페,디저트'), false);
  const at = i => ({ lat: 37.56 + i * .0018, lng: 126.97 });
  const P = (id, i, more = {}) => ({ id, name: '곳' + id, ...at(i), ...more });
  const spots = food => ({ food: [P('f1', 0, { cat: '한식' }), ...food], cafe: [P('c1', 2, { cat: '커피전문점' })], date: [P('d1', 1, { fee: 0, open: { always: true } })] });
  const golf = P('g1', 0.2, { name: '화산CC 클럽하우스', cat: '한식' });
  const p = B.plan({ budget: 100000, day: 6, spots: spots([golf]) });
  A.ok(p.ok && !p.stops.some(s => s.x.id === 'g1'), '클럽하우스는 코스에 안 들어간다');
  const loved = { ...golf, love: 1 };
  const q = B.plan({ budget: 100000, day: 6, spots: spots([loved]) });
  A.ok(q.ok && q.stops.some(s => s.x.id === 'g1'), '찜해 둔 곳이면 넣는다');
  // 자동 코스 쪽도 같은 규칙을 쓴다
  A.ok(pc.includes("const dcNope=x=>(typeof window!=='undefined'&&window.DateBudget?.noCourse?.(x.name,x.cat))===true;"));
  A.ok(pc.includes('dcTours(o.c).filter(x=>!used.has(x.id)&&!dcNope(x))'));
});

test("부동산: 실거래 지역 칸은 '경기 전체'처럼 시·도 전체임을 밝히고, 지도 기준은 그대로 출발점이다", () => {
  A.ok(pc.includes("const rankAreaName=n=>n==='전국'?'전국':n+' 전체';"));
  A.ok(pc.includes("const rankAreaOpts=()=>Object.keys(natRank.d).sort("));
  A.ok(pc.includes("'<option value=\"'+esc(n)+'\"'+(n===rankAt?' selected':'')+'>'+esc(rankAreaName(n))+'</option>'"), '값은 시·도 그대로, 보이는 글만 경기 전체');
  A.equal(pc.split("<select data-rank-at>'+rankAreaOpts()+'</select>").length - 1, 2, '첫 화면과 순위 화면 모두');
  const src = cut(pc, 'function homeSales(){', 'function feedSales(){');
  A.ok(src.includes("<small class=\"hsSrc\">'+esc(rankAreaName(rankAt))+' · '"), '목록 아래 출처 줄에도 지역');
  A.ok(src.includes("rankAt=natRank.d[home]?home:'전국'"), '기본값은 여전히 지도 기준');
  A.equal(pc.match(/e\.target\.value;X_estSet\(rankAt\)/g).length, 1, '고른 값(e.target.value)은 시·도 이름 그대로 저장');
});

test('부동산: 찜 단추도 손가락으로 누르기 좋게 44px 이상', () => {
  const css = cut(html, '<style id="gaboni-753">', '</style>');
  A.ok(css.includes('html[data-design] body main .estSeg>button:not(#_):not(#__):not(#___):not(#____){min-width:44px!important'));
  A.ok(css.includes('html[data-design] body main .estSeg>button:not(#_):not(#__):not(#___):not(#____)::before{inset:0}'), '넓어진 단추끼리 눌림 자리가 겹치지 않는다');
});

test("내 기록: 탭 이름과 화면 제목이 '내 기록' 하나로 통일", () => {
  A.ok(hidx.includes('<button class="tab" role="tab" id="tb-feed" aria-selected="false" data-rhntab="mine">'), '탭 단추 그대로');
  A.ok(hidx.includes('<span>내 기록</span></button><button class="tab" role="tab" id="tb-home"'), '탭 이름');
  A.ok(pc.includes("'<h1 class=\"rhH1\">'+(pairOn()?'우리':'내')+' 기록'"), '화면 제목과 같은 말');
});

test('내 기록: 가보니 공통 머리를 되살리고, 머리 높이만큼 아래에서 시작한다', () => {
  const css = cut(html, '<style id="gaboni-753">', '</style>');
  A.ok(css.includes('html[data-design] body.rhTalk>header{display:block}'));
  A.ok(css.includes('html[data-design] body.rhTalk #p-apt{inset:var(--hdh,69px) 0 var(--navh,64px) 0}'));
  A.ok(pc.includes("document.body.classList.toggle('rhTalk',tab==='apt'&&AVW==='talk');document.body.dataset.tab=tab;if(tab==='apt'&&AVW==='talk'){const hd=document.querySelector('body>header');if(hd)document.body.style.setProperty('--hdh',Math.round(hd.getBoundingClientRect().height)+'px')}"), '그릴 때 머리 높이를 잰다');
});

test("내 기록: 빈 화면에서는 큰 기록하기 하나만 — 머리의 + 와 겹치지 않는다 · 머리 메뉴는 ⋯", () => {
  const top = cut(pc, 'function rhRecTop(){', 'function rhRecShell(');
  A.ok(top.includes("(rhOf().length?'<button type=\"button\" class=\"fpIc\" data-rhcomp2 aria-label=\"기록하기\">'+FPI.plus+'</button>':'<span class=\"fpIc\" aria-hidden=\"true\"></span>')"), '기록이 있을 때만 +');
  A.ok(pc.includes("rhFirstHTML(){return '<div class=\"rhFirst\">"), '빈 화면의 큰 기록하기는 그대로');
  A.ok(top.includes("data-fpmenu aria-label=\"찾기와 보기\">'+FPI.more+'</button>"), '공통 머리의 ≡ 와 다른 아이콘');
});

test('마이: 머리 로그인과 프로필 로그인이 한 화면에 둘로 보이지 않는다', () => {
  const css = cut(html, '<style id="gaboni-753">', '</style>');
  A.ok(css.includes('html[data-design] body[data-tab="us"]>header #mnlogin{display:none}'));
  A.ok(pc.includes("document.body.dataset.tab=tab;"));
  const hub = cut(pc, 'function hub(){', '// 접속·돈 보이기');
  A.ok(hub.includes('class="guestGo" data-guest-login>로그인</button>'), '프로필의 로그인은 남는다');
});

test('마이: 기록하기는 기록 탭 빈 화면에 하나만 — 마이의 빈 화면에는 두지 않는다', () => {
  const mine = cut(pc, 'function myMine(){', "document.addEventListener('click',e=>{const b=e.target.closest?.('[data-mygo]')");
  A.ok(!mine.includes("'기록하기'"), '마이에서 겹치던 기록하기 단추 제거');
  A.ok(mine.includes("L.length?'<button type=\"button\" class=\"myAll\" data-uhrec>'+FPI.plus+'사진과 함께 기록</button>':''"), '기록이 있을 때만 사진과 함께 기록');
});

test('마이: 바로 가기 여섯 곳에 이름 아래 한 줄 풀이', () => {
  const L = new Function('return ' + /const shortcuts=(\[.*?\]);/.exec(html)[1])();
  A.deepEqual(L.map(x => x[2]), ['day', 'mid', 'calendar', 'route', 'guide', 'ben'], '차례 그대로');
  A.deepEqual(L.map(x => x[1]), ['하루 코스', '중간 동네', '달력', '방문 순서', '계약 준비', '혜택'], '이름 그대로');
  A.ok(L.every(x => typeof x[3] === 'string' && x[3].length >= 4 && x[3].length <= 9), '짧은 한 줄: ' + L.map(x => x[3]).join(' / '));
  A.ok(pc.includes("shortcuts.map(([ic,t,id,sub])=>'<button type=\"button\" data-hub=\"'+id+'\">'+hubIcon(ic)+'<span>'+t+'</span><small>'+sub+'</small></button>')"));
  const css = cut(html, '<style id="gaboni-753">', '</style>');
  A.ok(css.includes('html[data-design] body #p-us #usv .myQuick button small:not(#_):not(#__):not(#___):not(#____){display:block;font-size:13px!important'), '풀이 글자 13px');
  A.ok(css.includes('height:auto!important;min-height:76px!important'), '한 줄이 늘어도 잘리지 않게');
});

test('캘린더: 우리 캘린더 제목이 머리에 붙지 않게 위 여백', () => {
  const css = cut(html, '<style id="gaboni-753">', '</style>');
  A.ok(css.includes('html[data-design] body #p-cal .cHead:not(#_):not(#__){padding-top:14px}'));
  A.ok(pc.includes("el.innerHTML='<div class=\"cHead\"><h2>'+ourW()+' 캘린더</h2></div>'"), '둘이면 우리, 혼자면 내 캘린더');
});

test('회귀 금지: S~E 등급·작은 지도 드래그·시트 자유 높이 손대지 않는다', () => {
  A.ok(R('grade.js').includes('DEFAULT'), 'grade.js 그대로');
  A.ok(pc.includes('level:4,draggable:true,scrollwheel:true,disableDoubleClickZoom:false'), '작은 지도 드래그');
  A.ok(pc.includes("pointerdown"), '시트 자유 높이 핸들러');
  A.ok(hidx.includes('<script defer src="grade.js"></script>'));
});
