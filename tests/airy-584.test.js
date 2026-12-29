// v105.584 「기록」·「내 절세·혜택」 시원하게: 3단 시트(접힘·반반·펼침) · 내 위치 버튼 · 실제 이동 시간 칩 · 다녀온 곳 ★ · 혜택 슬림화
// 실행: node --test tests/airy-584.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const RH = require('../app/record-hub.js');
const html = require('./_full.js')();
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');

test('다녀간 곳(visitedPlace): 장소 번호가 같거나 띄어쓰기를 무시한 이름이 같으면 가장 최근 기록을 찾는다', () => {
  const R = [
    { id: 'a', at: 100, place: '27419940', pn: '스시쿠모', vis: 'private' },
    { id: 'b', at: 300, place: '27419940', pn: '스시쿠모', vis: 'public' },
    { id: 'c', at: 200, place: '999999', alias: '스시 쿠모' },
    { id: 'd', at: 400, place: '1', alias: '다른 집' }
  ];
  A.equal(RH.visitedPlace(R, { id: '27419940', name: '아무개' }).id, 'b', '번호가 같으면 공개 범위와 상관없이 최신 기록');
  A.equal(RH.visitedPlace(R, { id: '', name: '스시 쿠모' }).id, 'b', '이름이 같으면(띄어쓰기 무시) 최신 기록');
  A.equal(RH.visitedPlace(R, { id: '123', name: '처음 보는 곳' }), null);
  A.equal(RH.visitedPlace(R, { id: '', name: '' }), null, '장소 정보가 없으면 null');
  A.equal(RH.visitedPlace(null, { id: '27419940' }), null);
});

test('3단 시트: 기본은 반반(mid) · 핀을 누르면 mid · 접힘(min)에는 한 줄만 · 끌어서 옮긴다', () => {
  A.ok(html.includes(".rhSheet{position:absolute;left:0;right:0;top:45%"), '기본 시트 top 45%');
  A.ok(html.includes('.rhSheet[data-stop=full]{top:74px}') && html.includes('.rhSheet[data-stop=min]{top:calc(100% - 92px)}'));
  A.ok(html.includes('.rhSheet[data-stop=min] .rhSheetIn{visibility:hidden}') && html.includes('.rhSheet[data-stop=min] .rhPeek{display:block}'), '접힘에서는 한 줄 요약만');
  A.ok(html.includes("let RHPIN='',RHSH='mid'"), '기본 상태 mid');
  A.ok(html.includes('function rhSheetSet(stop)') && html.includes('function rhSheetNext()') && html.includes('function rhSheetDragBind()'));
  A.ok(html.includes("'<section class=\"rhSheet\" data-stop=\"'+RHSH+'\" id=\"rhSheet\"") && html.includes('id=\"rhSheetPeek\"'));
  A.ok(html.includes("if(N.sel)rhSheetSet('mid')"), '핀을 누르면 반반(mid)으로 (전체 펼침 아님)');
  A.ok(html.includes('rhSheetNext()') && html.includes('RHSKIP'), '탭하면 다음 단계, 끌고 난 클릭은 무시');
  A.ok(html.includes("s.style.top=clamp(top0+dy)+'px'") && html.includes('pointerdown') && html.includes('pointerup'), '손가락·포인터로 끌기');
  A.ok(html.includes('.rhMapArea{position:absolute;inset:0;overflow:hidden;background:#F1ECE4}'), '지도는 시트 뒤까지 꽉 차게');
  A.ok(html.includes("if(t.hasAttribute('data-rhcomp2')){RHCOMP=true;RHPIN='';RHSC=0;") && html.includes("renderApt();rhSheetSet('full');"), '기록 쓰기는 펼침(full)');
  A.equal(html.includes('RHSHEET'), false, '옛 2단 RHSHEET 상태 제거');
});

test('지도 위 버튼: ◎ 내 위치로 다시 찾기 · + 기록 · 현 지도에서 검색은 시트 위에 떠 있다', () => {
  A.ok(html.includes('id=\"rhMyLoc\"') && html.includes('data-rhmyll') && html.includes('aria-label=\"내 위치로 찾기\"'));
  A.ok(html.includes('function rhNearMyLocation()') && html.includes('navigator.geolocation.getCurrentPosition'));
  A.ok(html.includes("N.ll=ll;N.src='geo'") && html.includes('rhNearSearchNow(true)') && html.includes("toast('내 위치로 다시 찾았어요')"));
  A.ok(html.includes('.rhMyLoc{position:absolute;right:12px;top:calc(var(--rhTop,45%) - 96px)') && html.includes('.rhNote[data-stop=min]{--rhTop:calc(100% - 92px)}'));
  A.ok(html.includes('.rhAddBtn{position:absolute;right:12px;top:calc(var(--rhTop,45%) - 52px)'));
  A.ok(html.includes('.rhMapSearch{position:absolute;left:50%;top:calc(var(--rhTop,45%) - 52px)'));
  A.ok(html.includes('.rhMapFail{position:absolute;left:0;right:0;top:0;height:45%'), '지도 실패 안내도 보이는 지도 안에');
});

test('정보 중복 0: 상세 카드로 연 장소는 바로 아래 목록에서 뺀다', () => {
  const list = html.slice(html.indexOf('function rhNearListHTML()'), html.indexOf('function rhNearSheet()'));
  A.ok(list.includes('if(sel)out+=rhNearDetail(sel);'));
  A.ok(list.includes('let rest=sel?[]:rec?recList(list,recLost()).filter(recHit):list.filter('));
  A.ok(list.includes("out+='<ol class=\"rhNearList\">'+rest.slice(0,rhNearFirst(rest,rec?recCard:rhNearCard)).map(rec?recCard:rhNearCard).join('')+'</ol>'"));
  A.equal(list.includes('list.map(rhNearCard)'), false, '고른 곳을 목록에 또 넣지 않는다');
});

test('실제 이동 시간: 도보·차량·대중교통 한 줄 칩 + 경로 좌표가 오면 미니지도에 파란 선 (없으면 숫자만)', () => {
  A.ok(html.includes('function rhTripLook(x)') && html.includes('function rhTripHTML(x)') && html.includes('function rhTripBox(x)') && html.includes('function rhTripPaint()'));
  A.ok(html.includes("data-rhtrip=\"'+esc(x.id)+'\"") && html.includes('rhTripRow') && html.includes('.rhTripC{') && html.includes('.rhTripNote{'));
  A.ok(html.includes("for(const mode of ['walk','car','transit'])") && html.includes("const WAY={walk:'walk',car:'road',transit:'transit'}"), '세 가지 이동 수단 · 차량은 지금 출발(road)');
  A.ok(html.includes('T.wide') && html.includes('T.ready') && html.includes('T.get(way,rec.o,rec.d)'), '기존 trip.js(카카오 길찾기·중계 서버) 재사용');
  A.ok(html.includes("note='경로 확인 중…'") && html.includes('일부는 길을 찾지 못했어요') && html.includes("if(!pend&&!any)return '<div data-rhtrip="), '못 구한 시간은 지어내지도, 빈 칸으로 늘어놓지도 않는다');
  A.ok(html.includes("if(!T||rec.dist<100)return rec;"), '100m 안쪽은 길찾기를 묻지 않는다');
  A.ok(html.includes('const wait=ic=>') && html.includes('확인 중'), '기다리는 동안 확인 중');
  A.ok(html.includes('function rhTripLineDraw(id)') && html.includes("new kk.Polyline({map:m.map,path:pts.map") && html.includes("strokeColor:'#2F6BFF'"), '받은 경로 좌표로만 파란 선');
  A.ok(html.includes('function rhTripLineClear()') && html.includes('rhTripLineClear()'), '고르기 풀거나 다시 찾으면 선을 지운다');
  A.ok(html.includes('rhTripBox(x)+'), '상세 카드에 이동 시간 칩');
  A.ok(html.includes("RHTP.get(RHNEAR.sel).path)rhTripLineDraw(RHNEAR.sel)"), '지도가 다시 그려져도 선을 다시 그린다');
  // 카카오 약관(PR #661): 받은 경로·시간은 메모리에만, 저장소에 남기지 않는다
  A.ok(html.includes('const RHTP=new Map();'));
  A.ok(!/RHTP[^\n]{0,80}(localStorage|sessionStorage|store\.set|firestore)/.test(html), 'RHTP는 메모리에만');
  A.equal(html.includes("RH.fmtDist(x.dist)+' · 반경 '+esc(RH.radiusLabel(RHNEAR.radius))"), false, '반경 안 거리 행은 직선거리로 바로잡음');
  A.ok(html.includes("(x.dist?' · '+RH.fmtDist(x.dist):'')"));
});

test('다녀간 곳: 주변 탐색 핀은 하트, 카드·상세에는 호감과 점수', () => {
  A.ok(html.includes('rhNearVisited=x=>{const h=rhSeenAt.get(x);if(h&&h.c===comments&&h.n===comments.length)return h.v;let v=null;try{v=RH.visitedPlace?RH.visitedPlace(comments,x):null}'));
  A.ok(html.includes("(vis?' visited'+(bad?' no':''):'')") && html.includes("(vis?HEARTPIN:num||'')"));
  A.ok(html.includes('.rhNPin.visited i svg,.recPin span svg{display:block;width:28px;height:28px;fill:#FF4F38'));
  A.equal(html.split('visTag(x)').length-1, 2); A.ok(html.includes('class="rhNVisited"'));
  A.ok(html.includes('.rhNVisited{') && html.includes('.rhNTopL{'));
  A.ok(html.includes('function pinPack(') && !html.includes('hide.has(i)'), '겹치면 숨기지 않고 번호나 점으로 남긴다');
});

test('지도·카드 시원하게: 반경 원·핀·상단 알약을 가볍게, 글자 위계와 행간·여백 확대', () => {
  A.ok(html.includes('strokeWeight:1.2') && html.includes('strokeOpacity:.35') && html.includes('fillOpacity:.04'));
  A.ok(html.includes('.rhNPin i{display:grid;place-items:center;width:14px;height:14px;margin:7px'));
  A.ok(html.includes('.rhTopSeg{position:absolute;left:12px;top:12px;z-index:40;display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:999px;background:rgba(255,255,255,.9)'));
  A.ok(html.includes('.rhSegB{height:24px') && html.includes('.rhVT button{height:24px'));
  A.ok(!/\.rhTopSeg\{[^}]*backdrop-filter/.test(html) && !/\.rhVT\{[^}]*backdrop-filter/.test(html), '지도 위 알약에는 blur를 쓰지 않는다');
  A.ok(html.includes('.rhNItem{border:1px solid #EFEDE8;border-radius:18px;background:#fff;padding:14px 16px'),
  );
  A.ok(html.includes('.rhNearList{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:12px}'));
  A.ok(html.includes('.rhNName{display:block;margin-top:5px;font-size:16.5px;font-weight:700') && html.includes('line-height:1.45'));
  A.ok(html.includes('.rhNAddr{display:block;margin-top:3px;font-size:12.5px;font-weight:400;color:#716B67;line-height:1.5'));
  A.ok(html.includes('.rhRRText{margin:6px 0 0;font-size:14px;font-weight:400;color:#334155;line-height:1.55'));
  A.ok(html.includes('.rhDMeta{margin:4px 0 0;font-size:13px;font-weight:400;color:#716B67;line-height:1.55}'));
  A.ok(html.includes('.rhInfoR{display:flex;align-items:flex-start;gap:8px;padding:10px 0;border-bottom:1px solid #EFEBE8;font-size:13.5px;line-height:1.5}'));
});

test('내 절세·혜택 슬림화: 접힌 내 조건 ▾ · 얇은 글자 탭(전체·절세·청약·주거) · 한 줄 요약 카드(눌러서 펼침)', () => {
  A.ok(html.includes('<details class="benCond" data-k="ben-cond"${window.BENCOND?'), '내 조건은 기본 접힘');
  A.ok(html.includes('>내 조건${nOn?` <em>${nOn}개 켜짐</em>`:\'\'}</summary>'));
  A.ok(html.includes("tg('sme','중소기업 재직 여부')") && html.includes("tg('rent','월세/전세 거주')") && html.includes("tg('married','혼인신고(2024~2026)')"), '토글 3개는 그대로, 접힌 안에');
  A.ok(html.includes("const TAB={'세액공제':'절세','자산·청약':'청약','주거·혼인':'주거'}"));
  A.ok(html.includes('<div class=\"benTabs\" role=\"tablist\" aria-label=\"혜택 분류\">') && html.includes('class=\"benTab${c===BENCAT?\' on\':\'\'}\"'));
  A.equal(html.includes('class="benChips"') || html.includes('class="benChip'), false, '둥근 분류 칩은 없앴다');
  A.ok(html.includes('.benTabs{display:flex;align-items:center;gap:24px') && html.includes('.benTab.on::after{'));
  A.ok(html.includes('<details class=\"benIt ${it.status}\" data-ben=\"${esc(it.id)}\"'), '혜택 카드는 펼치는 details');
  A.ok(html.includes('class=\"benItName\"') && html.includes('class=\"benItMax\"'));
  A.ok(html.includes('<div class=\"benMore\">') && html.includes('class=\"benWhy\"') && html.includes('<b>장점</b>') && html.includes('<b>주의</b>'), '장점·주의·계산 설명은 펼친 안에');
  A.ok(html.includes('const BENOPEN=new Set();') && html.includes('window.BENTOGLE'), '펼침 상태는 화면을 다시 그려도 유지');
  A.ok(html.includes('.benCond>summary{') && html.includes('.benIt>summary{display:grid') && html.includes('.benMore{') && html.includes('.benItName{font-size:16px;font-weight:700'));
  A.ok(html.includes('.benItMax{font-size:13px;font-weight:400;color:#716B67;line-height:1.5'));
  A.ok(html.includes('.benList{display:flex;flex-direction:column;gap:12px}') && html.includes('.benBody{display:flex;flex-direction:column;gap:12px'));
  A.ok(html.includes('해당 안 됨 ${no.length}건 보기') && html.includes('<p class=\"benDisc\">${esc(B.DISCLAIMER)}</p>'));
  A.ok(html.includes('연금저축 · IRP · ISA 나란히 비교'));
});

test('판 번호 v105.587 이후 (index.html · sw.js 일치)', () => {
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(/^v105\.\d+\.[0-9a-f]{12}$/.test(v) && html.includes("const installed='" + v + "'"));
  A.equal(html.match(/const BUILD='([^']+)'/)[1], v.split('.').slice(0,2).join('.'));
});
