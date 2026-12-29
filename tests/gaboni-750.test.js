// v105.753 가보니: 작은 지도에서도 끌어 옮기고 키운다(데이트·부동산 콤팩트 지도, 코스 수정 지도)
// · 부동산 지도 아래 시트는 손가락을 따라 자유 높이(끝 근처만 자석처럼 붙는다) · 아래로 끌면 내려간다
// · 'function at() { [native code] }' 코드 문구 노출 수정 · '새로 신고된 실거래' 기본 지역을 지도 기준과 맞춘다
// · 데이트 '더 보기' 띠 좌우 여백
// 실행: node --test tests/gaboni-750.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const html = require('./_full.js')();
const sw = R('sw.js'), core = R('core.js'), pc = R('priv/core.js'), hidx = R('index.html');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); A.ok(i >= 0 && j > i, a); return s.slice(i, j); };

test('판 번호 v105.762 (index.html · sw.js · core.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.762\.[0-9a-f]{12}$/.test(v), v);
  A.ok(hidx.includes('<meta name="hc-release" content="' + v + '">'));
  A.ok(core.includes("const installed='" + v + "'"));
  A.ok(pc.includes("const BUILD='v105.762'"));
});

test('작은 지도: 데이트·부동산 콤팩트 지도와 코스 수정 지도가 끌기·휠·핀치·두 번 눌러 확대를 켠다', () => {
  const dm = cut(pc, 'function dMiniMount(){', 'window.X_dMini=');
  A.ok(dm.includes('level:4,draggable:true,scrollwheel:true,disableDoubleClickZoom:false'), '데이트 콤팩트 지도');
  A.ok(dm.includes('if(M.base!==base){M.base=base;M.hand=false}') && dm.includes('if(!M.hand){') && dm.includes("'dragstart',()=>{DMINI.hand=true}"), '동네가 바뀔 때만 다시 맞춘다(손으로 옮긴 자리는 그대로)');
  const hm = cut(pc, 'function hMiniMount(){', 'window.X_dMap=');
  A.ok(hm.includes('const map=new kk.Map(el,{center:new kk.LatLng(center[0],center[1]),level:5,draggable:true,scrollwheel:true,disableDoubleClickZoom:false});'), '부동산 콤팩트 지도');
  A.ok(hm.includes('let refit=sig!==(HMINI&&HMINI.sig);') && hm.includes('if(refit){') && hm.includes("kk.event?.addListener?.(map,'idle'"), '기준·핀이 바뀔 때만 자리를 맞추고, 손으로 옮기면 보이는 핀만 다시 그린다');
  const dmp = cut(pc, 'function dMapDraw(', 'function dSendCourse(){');
  A.ok(dmp.includes('level:4,draggable:true,scrollwheel:true,disableDoubleClickZoom:false'), '코스 수정 지도');
  A.ok(dmp.indexOf('DMAP.key=key;') < dmp.indexOf('DMAP.map.setBounds(b,84,44,44,44)'), '코스가 바뀔 때만 자리를 맞춘다');
  A.ok(!pc.includes('draggable:false,scrollwheel:false,disableDoubleClickZoom:true'), '잠가 둔 작은 지도가 남아 있지 않다');
  A.ok(pc.includes("const dZoomHTML=()=>'<span class=\"dZoom\"") && pc.includes("data-dzoom=\"1\"") && pc.includes("data-dzoom=\"-1\""), '확대·축소 단추');
  A.ok(pc.includes("const m=card.querySelector('#dMapMini')?DMINI:card.querySelector('#hMapMini')?HMINI:null;") && pc.includes('m.hand=true;m.map.setLevel(Math.max(1,Math.min(14,m.map.getLevel()-(+b.dataset.dzoom))),{animate:true})'), '단추를 누르면 그 카드의 작은 지도를 키우고 줄인다');
});

test('콤팩트 지도는 버튼이 아니라 칸(섹션) 안에 지도·확대 단추·크게 보기 단추를 둔다', () => {
  A.ok(pc.includes('<section class="dMapCard" aria-label="') && pc.includes('<button type="button" class="dMapCap" data-dmapmini aria-label="지도를 크게 열기">'), '데이트: 지도가 손가락을 받고, 크게 보기는 띠를 누른다');
  A.ok(pc.includes('<section class="dMapCard hMapCard" aria-label="') && pc.includes('<button type="button" class="dMapCap" data-avw="map"'), '부동산: 지도 칸과 크게 보기 띠를 나눈다');
  A.ok(!pc.includes('<button type="button" class="dMapCard" data-dmapmini') && !pc.includes('<button type="button" class="dMapCard hMapCard"'), '지도를 버튼 안에 넣지 않는다');
  const css = cut(html, '<style id="gaboni-750">', '</style>');
  A.ok(css.includes('html[data-design] body #p-apt .dMapCard .dMapEl{pointer-events:auto;touch-action:none;cursor:grab}'), '작은 지도가 손가락·마우스를 받고, 끌 때 화면이 같이 스크롤되지 않는다');
  A.ok(css.includes('html[data-design] body #p-apt .dZoom{position:absolute;right:10px;top:10px;'), '확대·축소 단추 자리');
  A.ok(css.includes('html[data-design] body #p-apt .hMapCard .dMapCap{width:100%;'), '띠 단추가 지도 폭을 채운다');
});

test('부동산 지도 아래 시트: 손가락·마우스를 따라 자유 높이, 끝 가까이만 자석처럼 붙는다', () => {
  const sheet = cut(pc, 'let sheetSwiped=false,sheetDrag=null;', "document.addEventListener('click',e=>{\n const b=e.target.closest?.('[data-msheet]')");
  A.ok(sheet.includes("document.addEventListener('pointerdown',e=>{") && sheet.includes("document.addEventListener('pointermove',e=>{"), '포인터(손가락·마우스)로 끈다');
  A.ok(sheet.includes('sheetDrag={top,sheet,id:e.pointerId,y0:e.clientY,x0:e.clientX,off:sheetOffNow(sheet),max:sheetMaxOff(sheet),moved:false,to:null}'), '지금 높이에서 이어서 끈다');
  A.ok(sheet.includes('const off=Math.max(0,Math.min(D.max,D.off+dy));') && sheet.includes("D.sheet.style.transform='translateY('+off+'px)'"), '손가락을 따라 실시간으로 움직인다');
  A.ok(sheet.includes('if(off<=SNAP)to=0;else if(off>=max-SNAP)to=max;'), '끝 가까이에서만 붙이고 중간 높이는 그대로 둔다');
  A.ok(sheet.includes("document.addEventListener('pointerup'") && sheet.includes("document.addEventListener('pointercancel'"), '손을 떼면 그 자리에 둔다');
  A.ok(pc.includes("if(sh){sh.style.transition='';sh.style.transform=''}"), '목록 ^/⌄ 단추는 접힘·펼침으로 깔끔하게 토글');
  A.ok(html.includes('@keyframes hcSheetUp{from{translate:0 28px;opacity:.55}to{translate:0 0;opacity:1}}'), '시트 등장 애니메이션이 접힘 위치(transform)를 덮지 않는다');
  A.ok(!html.includes('@keyframes hcSheetUp{from{transform:translateY(28px)}'), '예전 transform 덮어쓰기 없음(안 내려가던 원인)');
  A.ok(html.includes('h=el.clientHeight-sheetCover()'), '핀 자리도 실제로 가린 시트 높이를 뺀다');
  A.ok(!html.includes('!mapListBig?sheetPeek():0'), '62px 접힘 높이만 빼던 계산이 남아 있지 않다');
  A.ok(pc.includes('const sheetCover=()=>{') && pc.includes('c.bottom-r.top'), '지도 화면에서만 보이는 시트 높이');
});

test("내 위치 안내: 배열의 at 함수가 코드 문구('function at() { [native code] }')로 새지 않는다", () => {
  A.ok(pc.includes("myPlace=Object.assign(ll.slice(),{at:''});"), '내 위치 좌표는 글자 이름칸이 빈 배열로 둔다');
  A.ok(pc.includes("((typeof myPlace.at==='string'&&myPlace.at)?esc(myPlace.at):'내 위치')"), '글자일 때만 이름으로 쓴다');
  A.ok(!pc.includes('myPlace.at?esc(myPlace.at)'), '배열의 at 함수를 읽지 않는다');
  A.ok(pc.includes("dot.setAttribute('aria-label',myPlace.name||(typeof myPlace.at==='string'&&myPlace.at)||'내 위치')"), '지도 점 이름표도 같다');
  A.ok(!html.includes('[native code]') && !html.includes('\ufffd'), '앱 화면에 코드 문구·깨진 글자 없음');
});

test("부동산 '새로 신고된 실거래' 기본 지역이 지도 기준(내 위치 → 직장 가운데 → 사는 곳)과 같다", () => {
  const src = cut(pc, "let estPick='',estBase='';", 'window.X_estArea=estArea;');
  const run = o => new Function('pickedSd', 'store', 'dSpot', 'hMidInfo', 'window', src + ';return estArea()')(o.pickedSd || (() => ''), { get: () => o.kept || '' }, o.dSpot || (() => null), o.hMidInfo || (() => ({})), {});
  A.equal(run({ hMidInfo: () => ({ sd: '경기' }) }), '경기');
  A.equal(run({ hMidInfo: () => ({}) }), '');
  A.equal(run({ kept: '서울', hMidInfo: () => ({ sd: '경기' }) }), '서울', '골라 둔 지역이 있으면 그대로');
  A.ok(pc.includes("(typeof hMidInfo==='function'?(hMidInfo()?.sd||''):'')"), '지도와 같은 기준을 기본으로');
});

test("데이트 '더 보기 · 지금 뜨는 검색어 · 끼니 · 기록' 띠: 글자가 왼쪽 테두리에 붙지 않게 좌우 여백", () => {
  const css = cut(html, '<style id="gaboni-750">', '</style>');
  A.ok(css.includes('html[data-design] body #p-apt .dMore>summary{padding:8px 16px}'));
});
