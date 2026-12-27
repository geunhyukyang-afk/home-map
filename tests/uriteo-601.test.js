// v105.601 4차 공방 P0 일괄: 위치 분리 · 지도 이름표 · 이름 하나(기록/기록 남기기) · ＋키워드 · 카드 하단 1줄 · 공유 확인·위치 · 공개 후기 한 줄 메타 · 데이트 홈 3덩어리
// 실행: node --test tests/uriteo-601.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw Error('코드를 찾지 못했어요: ' + a); return html.slice(i, j); };

test('1. 위치 분리: 부동산 지도 저장값(hc-spot/mapSpot)을 쓰지 않고, 없으면 지어내지 않는다', () => {
  const center = cut('function rhCenterSync(){', 'function rhCenterLabel(){');
  A.equal(center.includes('mapSpot'), false, 'hc-spot(mapSpot) 의존 제거');
  A.equal(center.includes('pickedSpot'), false, '부동산에서 고른 지역 의존 제거');
  A.equal(center.includes('서울 강남'), false, '기본 좌표를 지어내지 않는다');
  A.ok(center.includes("return {ll:null,src:'none',name:''};"));
  A.ok(center.includes("typeof dSpot==='function'?dSpot():null"), '데이트에서 직접 고른 동네가 ①');
  A.ok(center.indexOf("src:'area'") < center.indexOf("src:'geo'") && center.indexOf("src:'geo'") < center.indexOf("src:'work'") && center.indexOf("src:'work'") < center.indexOf("src:'home'") && center.indexOf("src:'home'") < center.indexOf("src:'record'"), '순서: 고른 동네 → 내 위치(누를 때만) → 직장 → 사는 곳 → 최근 기록');
  A.ok(html.includes("const DATE_SPOT_KEY='uriteo-date-spot';"), '데이트 홈 전용 저장값');
  A.ok(html.includes('const dSpot=()=>') && html.includes('function dCenter()') && html.includes('function dAreaDialog()'), '동네 고르기');
  // 도 이름 단독 금지: 시군구가 없을 때 도 이름을 동네 이름처럼 쓰지 않는다
  A.equal(center.includes("name:mapSpot.sg?g[0]:mapSpot.sd"), false);
  A.equal(center.includes("name:p.sg?g[0]:p.sd"), false);
  // 없으면 '어디서 만날까요? [내 위치] [동네 고르기]'
  const dlg = cut('function dAreaDialog(){', 'let DAREA_SD=');
  A.ok(html.includes('function dCard(){') && html.includes("return '<div class=\"dNeed\"><b>어디서 만날까요?</b>"));
  A.ok(html.includes('data-dloc>내 위치</button><button type="button" class="dNo" data-darea>동네 고르기</button>'));
  // 주변 탐색도 중심이 없으면 같은 안내
  A.ok(html.includes('class="rhNearNeed"><b>어디서 만날까요?</b>'));
  // 내 위치는 누를 때만 묻는다
  A.ok(html.includes("if(b.hasAttribute('data-dloc')){"));
  A.equal(dlg.includes('getCurrentPosition'), false, '동네 고르기는 위치를 묻지 않는다');
});

test('2. 지도 카드: 핀 옆 가게 이름표 + 카카오 로고를 지우지 않고 작은 썸네일로', () => {
  const draw = cut('function dMapDraw(){', '// 동네 고르기:');
  A.ok(draw.includes("new kk.StaticMap(el,{center:p,level:5})"), '기본 핀 대신 이름표 핀(211에 표시) · 작은 레벨로 타일 글자 줄임');
  A.equal(draw.includes('marker'), false, '기본 파란 핀 없음');
  A.ok(draw.includes('dPinLab') && draw.includes('lab.textContent=x.name'), '핀 옆 가게 이름표');
  A.ok(html.includes('id="dPin"') && html.includes('id="dPinLab"') && html.includes('class="dPin"'));
  // 카카오 로고는 지우거나 가리지 않는다
  A.equal(/dMap[^}]*display\s*:\s*none[^}]*kakao/i.test(html), false);
  A.equal(html.includes('kakao logo'), false);
  A.ok(html.includes('.dMap{height:120px;'), '지도 높이를 줄여 카드 안 썸네일로');
  A.ok(html.includes('.dPin b{position:absolute;left:50%;top:8px;transform:translateX(-50%);max-width:calc(100% - 16px);'), '이름표는 지도 안에서 잘리지 않게 가운데 · 넓게');
  // 카드 순서: 사진(있으면) → 이름·거리 → 링크 → 작은 지도 → 단추들
  const dcard = cut('function dCard(){', 'function dElse(){');
  const cardHTML = dcard.slice(dcard.indexOf("return cats+'<article"));
  A.ok(cardHTML.indexOf('<h2>') < cardHTML.indexOf('art+') && cardHTML.indexOf('art+') < cardHTML.indexOf('class="dBtns"'), '이름·거리 → 작은 지도 → 단추');
  A.ok(html.includes('function dNearPhoto(h)') && html.includes('RH.crowMeters(co,h.ll)>3000'), '그 동네 우리 사진이 있을 때만 사진');
  A.ok(dcard.includes("const hero=pic?'<button type=\"button\" class=\"dHero\""), '사진이 없으면 사진을 지어내지 않는다');
});

test('3. 이름·진입 하나로: 하단 탭 기록 · + 기록 남기기 하나 · 올리기/2초 폼 폐지', () => {
  const nav = cut('<nav class="bnav', '</nav>');
  A.ok(nav.includes('<span>피드</span>'), '아래 메뉴 이름은 근혁 님이 정한 피드');
  A.ok(html.includes('<span>남기기</span>'));
  A.equal(html.includes('<span>올리기</span>'), false);
  A.equal(html.includes('첫 기록 올리기'), false);
  A.ok(html.includes('첫 기록 남기기'));
  A.equal(html.includes('if(RHQUICK&&!RHEDIT){'), false, '2초 폼·전체 폼 이원화 폐지');
  A.ok(html.includes('function usForm(){') && (html.match(/<form id="usf"/g) || []).length === 1, '작성 화면 하나');
  // 기본 유형 추억
  A.ok(html.includes("if(!d.fd&&!d.place&&!d.home&&!d.lk)d.fd='mem'"));
});

test('4. ＋키워드: 최대 10자·30개 · 빈값/중복 차단(기존 칩 선택) · 기기+계정 저장 · 길게 눌러/×로 빼기', () => {
  // 순수 함수
  A.equal(RH.MY_KW_LEN, 10); A.equal(RH.MY_KW_MAX, 30);
  A.equal(RH.cleanMyKw('  주차   편해요 아주 길게 '), '주차 편해요 아주', '공백 정리·10자 자름');
  let r = RH.addMyKw(['조용해요'], '  ', ['맛있어요']);
  A.equal(r.kw, ''); A.deepEqual(r.list, ['조용해요'], '빈 값 거부');
  r = RH.addMyKw(['조용해요'], '맛 있어요', ['맛있어요']);
  A.equal(r.dup, true); A.equal(r.kw, '맛있어요'); A.equal(r.add, false); A.deepEqual(r.list, ['조용해요'], '기본 키워드와 같은 말은 기존 칩 선택');
  r = RH.addMyKw(['조용해요'], '조용 해요', ['맛있어요']);
  A.equal(r.dup, true); A.equal(r.kw, '조용해요'); A.equal(r.add, false, '내 키워드와 같은 말도 새로 만들지 않는다');
  r = RH.addMyKw(['조용해요'], '분위기 좋아요', ['맛있어요']);
  A.equal(r.add, true); A.equal(r.kw, '분위기 좋아요'); A.deepEqual(r.list, ['분위기 좋아요', '조용해요'], '새 말은 맨 앞(최근 쓴 순)');
  const many = Array.from({ length: 35 }, (_, i) => '말' + i);
  r = RH.addMyKw(many, '새말', []);
  A.equal(r.list.length, 30, '보관 30개 상한'); A.equal(r.list[0], '새말'); A.equal(r.list.includes('말34'), false, '오래된 것부터 뺀다');
  A.deepEqual(RH.removeMyKw(['조용해요', '분위기 좋아요'], '조용 해요'), ['분위기 좋아요']);
  // 화면 연결
  A.ok(html.includes("store.get('hc-rh-kw'") && html.includes("store.set('hc-rh-kw',RHMYKW)") && html.includes("db?.doc('reckw/main').set"), '기기 저장 + 계정 동기화');
  A.ok(html.includes("db.doc('reckw/main').onSnapshot"));
  A.ok(html.includes('data-rhkwopen') && html.includes('＋ 직접 쓰기') && html.includes('data-rhkwadd') && html.includes('id="usKw"'));
  A.ok(html.includes('maxlength="10"') && html.includes('data-rhkwdel') && html.includes("[data-rhminekw]") && html.includes('RHKWTIMER'), '10자 입력 · ×·길게 눌러 빼기');
  A.ok(html.includes('if(r.dup)toast(\'이미 있어요\')'), '중복이면 기존 칩 선택 + 토스트');
  A.ok(html.includes('const mine=RHMYKW.filter') && html.includes('mine.map(myChip).join(\'\')+L.map(baseChip).join(\'\')'), '내 키워드가 먼저 1탭');
  // 폴더 줄 4번째 잘림 0: 자연 줄바꿈
  A.ok(html.includes('.rhFolds.rhModeChips{flex-wrap:wrap!important;overflow:visible!important;padding-bottom:0}'));
  A.ok(html.includes(".rhFolds.rhModeChips") && html.includes('data-rhaddfold>＋ 폴더'));
});

test('5. 카드 하단 1줄 좋아요 · 공유하기 · 저장하기 — 목록·상세 · 44px · flex:1 · 저장/해제', () => {
  const bar = cut('function rhActBar(c){', '// ── v105.601 공유');
  for (const w of ['좋아요', '보내기']) A.ok(bar.includes(w), w);
  A.ok(bar.includes('data-us-like=') && bar.includes('data-rhshare='));
  const more = cut('function rhPostMenu(', 'function rhWhoMenu(');
  A.ok(more.includes("row('data-rhsave',rhPicked(c)?'저장한 기록에서 빼기':'저장한 기록에 넣기')"), '저장은 점 세 개 안으로 옮겼다');
  A.ok(bar.includes("if(mine){") && bar.includes("도 좋아해요"), '내 기록에는 상대가 누른 것만 ○○도 좋아해요');
  A.ok(html.includes('rhActBar(c)') && (html.match(/rhActBar\(c\)/g) || []).length >= 4, '타임라인·피드·상세카드·상세창');
  A.ok(html.includes('.rhActBar{display:flex;align-items:stretch;gap:6px;'));
  A.ok(html.includes('.rhAct{flex:1 1 0;min-width:0;min-height:44px;'));
  A.ok(html.includes('@media(max-width:359px){.rhAct{font-size:11px;'), '320px에서도 한 줄(글자 11px·패딩 축소)');
  A.ok(html.includes("if(t.dataset.rhsave!=null){"), '저장하기 토글');
  A.ok(html.includes("toast(on?'저장했어요':'저장을 풀었어요')"));
  A.ok(html.includes("scope.doc('picks/'+uid).set({ids:RHPICKS})"), '저장 표시는 내 문서에(계정 따라옴)');
  A.ok(html.includes("...(orig&&orig.sv&&typeof orig.sv==='object'?{sv:orig.sv}:{})"), '고칠 때 저장 표시 유지');
  // 상세의 체크인은 별도 보조 행으로 내렸다
  const det = cut('function rhDetailCard(c,ctx){', 'function rhRingRow(D){');
  A.ok(det.includes('rhActBar(c)+') && det.includes('data-rhcheckin'));
  A.equal(det.includes("data-rhsavepin"), false, '흩어진 저장 알약 제거');
});

test('6. 공유 확인·내용: 비공개는 1단계 확인, 장소명 · 한 줄 코멘트 · 대략 위치 · 카카오맵 링크만', () => {
  const s = RH.shareText({ name: '소문난대구왕뽈찜', comment: '여기 진짜 괜찮다', area: '경기 수원시 장안구', url: 'https://place.map.kakao.com/123' });
  A.equal(s.head, '소문난대구왕뽈찜 — "여기 진짜 괜찮다"');
  A.deepEqual(s.lines, ['소문난대구왕뽈찜 — "여기 진짜 괜찮다"', '경기 수원시 장안구 · 대략 위치']);
  A.equal(s.url, 'https://place.map.kakao.com/123');
  A.ok(s.text.endsWith('https://place.map.kakao.com/123'));
  A.equal(RH.shareText({ name: '가게', area: '', url: '' }).lines.length, 1, '없는 줄은 생략');
  // 대략 위치: 도로명·번호는 빼고 시·구·동까지. 도 이름만 남으면 쓰지 않는다
  A.equal(RH.approxArea('경기 수원시 장안구 만석로 161'), '경기 수원시 장안구');
  A.equal(RH.approxArea('경기 성남시 수정구 신흥동 1-2'), '경기 성남시 수정구 신흥동');
  A.equal(RH.approxArea('경기'), '');
  A.equal(RH.approxArea('수정구 신흥동'), '수정구 신흥동');
  // 비공개 기록은 확인 안내 1단계 (rhShareRecord → rhShareDialog)
  const dlg = cut('function rhShareDialog(o){', 'function rhShareRecord(c){');
  A.ok(dlg.includes("priv?'이대로 보낼까요?':'공유하기'"));
  A.ok(dlg.includes('적어 둔 글과 사진은 보내지 않아요'));
  A.ok(dlg.includes('data-shcm') && dlg.includes('placeholder="예: 여기 진짜 괜찮다"'));
  A.ok(dlg.includes('data-shgo>보내기') && dlg.includes('data-shcancel>취소'));
  // 내 기록은 고른 것만 보낸다. 사진과 적은 글은 처음에 꺼져 있다.
  const send = cut('function rhShareRecord(c){', 'function rhCopyText(');
  A.ok(send.includes('on=new Set()') && send.includes('text:false') && send.includes('고른 것만 보내요'));
  A.ok(send.includes("(any?'':' disabled')"), '고른 것이 없으면 보내지 못한다');
  A.equal(send.includes('nm(c.uid)'), false); A.equal(send.includes('rhCoords'), false);
  // 보안 경계: 일기 본문·사진·집 주소·실시간 GPS·상대 실명·집 좌표 링크 금지
  const url = cut('function rhShareUrlOf(c){', 'function rhShareTitleOf(c)');
  A.ok(url.includes("if(/^\\d{3,15}$/.test(String(c.place||'')))return 'https://place.map.kakao.com/'+c.place;"));
  A.equal(url.includes('kakaoMapUrl'), false, '좌표(현재 위치·집)로 링크를 만들지 않는다');
  A.equal(dlg.includes('c.text'), false); A.equal(dlg.includes('c.pics'), false); A.equal(dlg.includes('nm(c.uid)'), false);
  const all = cut('function rhShareAreaOf(c){', 'function rhShareRecord(c){');
  A.equal(all.includes('rhCoords'), false, '정확한 GPS 좌표 제외');
  A.equal(html.includes('const dArea='), false, '카카오 검색 주소에서 딴 동네 이름은 기록에 저장하지 않는다');
  // 장소 공유(데이트 카드·주변 상세)도 같은 창
  A.ok(html.includes("rhShareDialog({name:x.name,area:RH.approxArea?RH.approxArea(x.addr):'',url:RH.nearKakaoUrl(x),private:false})"));
  A.ok(html.includes('.rhSharePrev') && html.includes('dialog.rhShareDlg'));
});

test('7. 공개 후기 한 줄 메타 + 데이트 홈 3덩어리 · 거짓 인증 문구 0', () => {
  const m = RH.reviewMetaLine({ id: 'a', at: Date.parse('2026-12-27T03:00:00Z'), ck: true, ad: false }, [{ id: 'a' }]);
  A.equal(m, '첫 방문 · 최근 방문 2026.12.27 · 현장 체크인 ✓ · 광고·협찬 없음');
  A.equal(RH.reviewMetaLine({ id: 'b', at: Date.parse('2026-12-27T03:00:00Z') }, [{ id: 'b' }]).includes('현장 체크인 ✓'), false, '체크인 값이 없으면 ✓ 금지');
  A.ok(RH.reviewMetaLine({ id: 'b', at: 1, ck: false, ad: true }, []).includes('광고·협찬 받음'));
  const recs = [{ id: 'a', at: 1, place: '111', uid: 'u' }, { id: 'b', at: 2, place: '111', uid: 'u' }, { id: 'c', at: 3, place: '111', uid: 'u' }];
  A.ok(RH.reviewMetaLine(recs[0], recs).startsWith('첫 방문'));
  A.ok(RH.reviewMetaLine(recs[2], recs).startsWith('3번째 방문'));
  // 공개가 꺼진 동안(rhpUB=false) 공개 후기·인증 문구는 화면에 나오지 않는다
  A.ok(html.includes('const RHPUB=false;'));
  A.ok(/function rhRealRevHTML\(place\)\{\s*if\(!RHPUB\)return '';/.test(html));
  A.equal(html.includes('실후기'), false); A.equal(html.includes('직접 방문'), false);
  A.ok(html.includes("if(!RHPUB)return '';") && html.includes('RH.reviewMetaLine(c,comments)'), '켜는 날 한 줄 메타가 함께 붙는다');
  A.ok(html.includes("d.ck?{ck:true}:{}") && html.includes("d.vis==='public'?{ad:!!d.ad}:{}"), '현장 체크인 값·광고·협찬 필드 저장');
  A.ok(html.includes('data-rhad="0"') && html.includes('광고·협찬 없음') && html.includes('광고·협찬 받음'), '작성 화면 광고·협찬 선택(공개일 때만)');
  A.ok(html.includes('function rhCheckin()') && html.includes('d.ck=true'), '체크인은 누를 때만 위치를 묻고 기록에 남긴다');
  // 데이트 홈 3덩어리: 우리 D+ · 동네 ▾ → 오늘 가 볼 곳 카드 1장 → + 기록 남기기
  const home = cut('function uriteoHome(){', 'function hcHome(){');
  const a = home.indexOf('class="uhHead"'), b = home.indexOf('class="uhD"'), c = home.indexOf('id="dToday"'), d = home.indexOf('data-uhrec');
  A.ok(a >= 0 && a < b && b < c && c < d, '헤더 → 오늘 가 볼 곳 → 카드 → 기록 남기기 순서');
  A.ok(home.includes('data-darea') && home.includes('uhWhere'), '헤더의 동네 ▾');
  A.ok(home.includes("esc(h.name||'어디서 만날까요?')"));
});

test('판 번호: 두 파일이 같다', () => {
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(html.includes("const installed='" + v + "'") && html.includes("const BUILD='" + v.split('.').slice(0, 2).join('.') + "'"));
});
