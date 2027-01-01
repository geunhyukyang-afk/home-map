require('./_clock')('2026-12-30T12:00:00+09:00');
// v105.485 회귀 확인: 지도 렉(blur 0 · idle 하나) · 직장 핀 맨 앞(가린 직장은 v105.486부터 안 보임) · 1탭 보이기 안내
// · 지도 시트 기본 추천 매물(잔여금 3줄) · 지역 목록 접기 · 하단 탭 일치 · 시트 하단 여백
// 실행: node --test tests/map-485.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = require('./_full.js')();

const lineOf = (needle) => {
  const i = html.indexOf(needle);
  A.ok(i >= 0, '찾음: ' + needle.slice(0, 60));
  return i;
};
const blockFrom = (start, end) => {
  const a = html.indexOf(start), b = html.indexOf(end, a);
  A.ok(a >= 0 && b > a, '구간: ' + start.slice(0, 40));
  return html.slice(a, b);
};

test('지도 렉 1: 지도 위 플로팅 UI에 backdrop-filter blur가 한 곳도 없다 · 지도 뷰(body.mapView)에서 blur 전부 none', () => {
  for (const sel of ['.mapTop button{', '.areaPill{', '.areaBox{', '.poiToggle{', '.poiBar{', '.mtMain{', '.mapToolMenu button{', '.mapLayer{']) {
    const i = html.indexOf(sel);
    A.ok(i >= 0, sel);
    const rule = html.slice(i, html.indexOf('}', i));
    A.ok(!/backdrop-filter/.test(rule), sel + ' 규칙에 blur가 남아 있다');
  }
  // .mapTop button은 풀스크린 지도 규칙(>.mapTop button{)에도 blur가 없어야 한다
  A.ok(!/\.mapResults:has\(>\.mapSheet\)>\.mapTop button\{[^}]*backdrop-filter/.test(html));
  // 남은 blur는 헤더·하단 탭과 그 mapView 해제 규칙뿐
  const blurLines = html.split('\n').filter(l => /backdrop-filter\s*:\s*[^;]*blur\(/.test(l) && !/backdrop-filter\s*:\s*none/.test(l));
  A.ok(blurLines.length <= 3, 'blur가 남은 줄: ' + blurLines.length);
  A.ok(blurLines.every(l => /^header\{|\.bnav\{/.test(l)), 'blur는 헤더와 하단 탭에만 있다');
  // mapView 해제 규칙이 .mapTop·.mapTopBar·.pickBar·.mapTools 전체를 덮는다
  const ov = lineOf('body.mapView :is(.mapTop,.mapTop *,.mapTopBar,.mapTopBar *');
  A.ok(html.slice(ov, ov + 400).includes('backdrop-filter:none!important'));
});

test('지도 렉 2: idle 리스너는 하나(합쳐진 핸들러)만 달고, 잠깐 멈췄을 때 같은 자리·같은 줌이면 다시 그리지 않는다', () => {
  A.equal((html.match(/addListener\(map,'idle'/g) || []).length, 1);
  A.ok(html.includes("k.event.addListener(map,'idle',idleOn)"));
  A.ok(!html.includes("addListener(map,'idle',draw)") && !html.includes("addListener(map,'idle',auto)") && !html.includes("addListener(map,'idle',poiDraw)"));
  A.ok(html.includes('const idleRun=()=>{idleT=0;'));
  A.ok(html.includes('if(s===idleSig)return;idleSig=s;auto();'));
  A.ok(html.includes('const idleOn=()=>{clearTimeout(idleT);idleT=setTimeout(idleRun,40)}'));
  A.ok(html.includes("k.event.removeListener(map,'idle',idleOn)"));
});

test('직장 자리: 상대가 돈·직장 보이기를 끄면 핀·출근길·길찾기 어디에도 내보내지 않는다(v105.486, 운영자 결정)', () => {
  const p = blockFrom('function placesToShow(){', 'async function displayAreas');
  A.ok(p.includes("for(const w of crew()){const o=seenPoint(w);if(o)L.push({w,ll:o,t:name(w)+' 직장',peer:w!==mine})}"));
  A.ok(html.includes("const seeW=w=>w===iAm()||!(window.hcLinked?.()||window.hcHeartPeer?.()||whoTaken(w))||shOf(w,'inc');"));
  // 가려졌을 때와 켰을 때, 그리고 내 직장: 실제 식을 돌려 본다
  const line = (s) => { const i = html.indexOf(s); A.ok(i > 0, s); return html.slice(i, html.indexOf('\n', i)); };
  const run = (share, me = '가') => new Function('share', 'me', `
    const window={hcLinked:()=>true},WHO=['가','나'],PRO={work:{가:'가회사',나:'나회사'},wt:{가:{in:'09:00'},나:{in:'08:00'}}},P={가:[37.1,127.1],나:[37.5,127]};
    const iAm=()=>me,whoTaken=()=>false,shOf=w=>share[w],officePoint=w=>P[w],noJob=()=>false,crew=()=>WHO,commuters=()=>WHO,limOf=()=>60;
    const tripName=w=>w,tripClock=()=>'08:00',ridePoint=Array.isArray,CM={wloc:P},crowKm=()=>100,trustedRoute=()=>({car:30,real:true}),tripCm=()=>null;
    ${line('const seeW=')}
    ${line('const seenPoint=')}
    ${line('const officeFor=')}
    ${line('const tripJobs=')}
    ${line('const tripHid=')}
    ${line('const farJobs=')}
    ${line('const autoWork=')}
    ${line('const aCm=')}
    return {jobs:tripJobs().map(j=>j.w),hid:tripHid(),far:!!farJobs(),auto:autoWork().length,car:WHO.map(w=>!!aCm({id:1},w)),
      ride:WHO.map(w=>[officeFor(w),officeName(w),officeTime(w)?.in,officeLim(w)])}`)(share, me);
  const off = run({ 가: true, 나: false }), on = run({ 가: false, 나: true });
  A.deepEqual(off.jobs, ['가']); A.deepEqual(off.hid, ['나']); A.equal(off.far, false); A.equal(off.auto, 1);
  A.deepEqual(off.car, [true, false]); A.deepEqual(off.ride[1], [null, null, undefined, 0]);
  A.equal(off.ride[0][1], '가회사');
  A.deepEqual(on.jobs, ['가', '나']); A.deepEqual(on.car, [true, true]); A.equal(on.far, true); A.equal(on.ride[1][1], '나회사');
  // 나머지 그리는 곳
  const unit = blockFrom('function unitTrip(x,u){', 'async function drawUnitMap');
  A.ok(unit.indexOf('!seeW(w)') > 0 && unit.indexOf('!seeW(w)') < unit.indexOf('PRO?.work?.[w]'), '이름을 읽기 전에 막는다');
  A.ok(html.includes("const pts=WHO.map((w,i)=>[String(i+1)+' '+w,seenPoint(w)])"));
  A.ok(html.includes('ov+=WHO.map((w,i)=>seeW(w)&&CM.wloc?.[w]?pin('));
  A.ok(html.includes('commuters().map(seenPoint).filter(Boolean).map(o=>nearSg(o))'));
  A.ok(html.includes('if(!NX.seeW(w))return'));
  A.ok(html.includes('points=autoWork();'));
  // 가린 직장이 지도에 보인다고 말하지 않는다
  A.ok(!html.includes('직장 위치는 지도에 보이고'));
  // 핀 겹침 순서는 그대로
  A.ok(html.includes('xAnchor:.5,yAnchor:out?.5:low?0:1,zIndex:9}'));
  A.ok(html.includes('body #p-apt .mapResults .goPin{position:relative;z-index:7}'));
});

test('공개 안내 띠: 마이에 1탭 [상대에게 보이기] · 상대가 안 켰으면 정직하게 한 줄', () => {
  const f = blockFrom('function shareNote(){', '// 지도 시트 기본 카드');
  A.ok(f.includes('내 직장과 소득을 상대에게 보여 줄까요?'));
  A.ok(f.includes('data-shk="inc" data-on="1" data-shareone="1"'));
  A.ok(f.includes('>모두 보이기</button>') && f.includes('data-shk="wk" data-on="1">직장 위치만 보이기<'));
  A.ok(f.includes("를 켜지 않았어요"));
  A.ok(f.includes("shOf(me,'inc')") && f.includes("shOf(p,'inc')"));
  // 마이에 붙었다
  // 지도에서는 되풀이해 보이지 않는다. 마이에서 한 번만 알린다(105.700).
  A.equal(html.split('shareNote()').length-1,2);
  A.ok(html.includes('return `${hub()}${shareNote()}${setupHTML(det,!cl.length)}${tasteHTML()}'));
  // 1탭 누르면 저장 후 안내·다시 그린다
  A.ok(html.includes("b.dataset.shareone?'상대에게 보여요."));
  A.ok(html.includes('if(b.dataset.shareone)rq()'));
});

test('지도 시트: 중복 지역 버튼을 접고 추천 매물 카드를 기본 노출 · 핀을 누르면 열리고 지역 목록은 [지역 목록 ▾] 안으로', () => {
  A.ok(html.includes('function areaSheetBody(L,sd,areas){'));
  A.ok(html.includes('function mapRecRows(L,sd){'));
  A.ok(html.includes("try{r=mapChoices(L,'rec')}"));
  A.ok(html.includes('const codes=sd?Object.keys(NAT?.d[sd]?.sg||{}):null'));
  A.ok(html.includes("h+='<div class=\"mapRecHead\"><b>'+ourW()+' 조건 추천</b>"));
  A.ok(html.includes('<details class="areaFold" data-k="map-areas"><summary><span>지역 목록</span>'));
  A.ok(html.includes("if(houseMode==='all')return areaMap(L);"));
  A.ok(html.includes('function areaMap(L){'));
  // 기본 시트 문구: 실거래 있는 단지
  A.ok(html.includes("'실거래 있는 단지'"));
  // 카드가 눌리면 단지 정보를 연다
  A.ok(html.includes('class="mapRecCard" data-fdeal="\'+esc(a.id)+\'" data-fsize="\'+a.ar+\'"'));
});

test('추천 매물 카드의 필요한 내 돈: 집값 근거와 뺀 대출을 적고, 세금·복비는 따로', () => {
  const src = 'const myM=()=>"내 돈",addEventListener=()=>{},sessionStorage={getItem:()=>null},now=new Date(2026,11,26),HALFAGO="26.06.26",askOf=()=>({st:"ok"}),aq=()=>0,aCash=()=>60000,usableCash=x=>x,buyCost=()=>({sum:700}),MO=()=>({}),isOf=()=>false,kbEst=()=>0,oldBasis=()=>"",AAP={},priceSlot=()=>"",parseEok=()=>0;' + blockFrom('function needCash(', 'function areaMap(L){'), kr = n => Math.round(n).toLocaleString('en-US') + '만';
  const run = (way, top, o = {}) => new Function('PRO', 'knowsCash', 'wayPick', 'typedP', 'priceSource', 'noIncome', 'kr', 'myWay', 'WAYS', 'esc', 'document', 'kbIn', src + ';return recNeedHTML({},{P:50000,q:{top:' + JSON.stringify(top) + '}})+needPick()')({}, () => true, () => way, () => o.typed || 0, () => ({ hi: o.hi ?? 50000 }), () => !!o.noInc, kr, () => o.old || null, { '': '한도까지' }, String, { addEventListener() {} }, () => 45000).replace(/<[^>]+>/g, '|');
  let h = run('amt', { amt: 10000, law: 20000 });
  const flat = x => x.replace(/\|/g, ''); A.ok(flat(h).startsWith('이 값이면 예산 내필요한 내 돈 40,700만'));
  A.ok(run('', { amt: 20000, law: 20000 }, { typed: 50000 }).replace(/\|/g, '').includes('내 돈 30,700만'));
  A.ok(run('none', null).replace(/\|/g, '').includes('내 돈 50,700만'));
  h = run('', null); A.ok(h.includes('대출 한도를 아직 몰라요')); A.ok(!h.includes('필요'));
  h = run('', null, { noInc: true }); A.ok(h.includes('연봉 입력하기')); A.ok(!/만/.test(h));
  h = run(null, null, { old: { way: 'amt', top: 10000 } }); A.ok(h.includes('그대로 쓸까요?|10,000만')); A.ok(h.includes('그대로 쓰기') && h.includes('다시 선택'));
  h = run(null, { amt: 20000, law: 20000 }); A.ok(h.includes('대출 금액 선택')); A.ok(!/만/.test(h));
});

test('하단 탭 일치: 맛집 지도는 데이트, 집 지도는 부동산이 켜진다 · 지도로 들어가는 경로는 모두 tab=apt', () => {
  A.ok(html.includes("const onMap=document.body.classList.contains('mapView')||tab==='apt'&&AVW==='map';"));
  A.ok(html.includes("const v=tab==='cal'?'cal':tab!=='apt'?{week:'home',all:'home'}[tab]||'us':AVW==='talk'?'feed':onMap?(MAPNEAR?'apt':'home')"));
  A.ok(html.includes("if(b.dataset.mgo!=null){if(myPlace?.name)myPlace=null;houseMode='all';mapSpot={sd:b.dataset.mgo,sg:''};housePage=20;tab='apt';AVW='map';store.set('hc-tab',tab);store.set('hc-avw',AVW);render();scrollTo(0,0);return}"));
  A.ok(html.includes("else if(b.dataset.avw){const was=tab;AVW=b.dataset.avw;if(AVW==='list')ASEG='';if(tab!=='apt'){tab='apt';store.set('hc-tab',tab)}store.set('hc-avw',AVW);if(was!=='apt')render();else renderApt()}"));
  A.ok(html.includes("if(!(tab==='apt'&&AVW==='map'))document.body.classList.remove('mapView','mapListBig');navMark();"), '숨긴 화면 클래스를 먼저 정리한 뒤 탭 표시');
});

test('시트 하단 잘림: 하단 탭 실제 높이(--navh)를 재서 지도·시트를 그만큼 띄우고 시트 아래 여백을 늘린다', () => {
  A.ok(html.includes('function navSize(){const n=document.querySelector(\'body>.bnav\');'));
  A.ok(html.includes("document.documentElement.style.setProperty('--navh',h+'px')"));
  A.ok(html.includes('render();navSize();'));
  A.ok(html.includes('bottom:var(--navh,calc(64px + env(safe-area-inset-bottom)))'));
  A.ok(html.includes('padding:0 14px calc(26px + env(safe-area-inset-bottom));scroll-padding-bottom:16px'));
});

test('내려받는 파일: 가린 상대의 돈·직장은 빼고, 되돌릴 때 상대 칸은 지금 것으로 지킨다(v105.487)', () => {
  const code = blockFrom("const FILEOPEN=", '// 내려받는 파일의 내용');
  const { fileHide, fileFill } = new Function('window', code + ';return {fileHide,fileFill}')({});
  const pro = { inc: { 가: 1, 나: 2 }, work: { 가: '가회사', 나: '나회사' }, wll: { 나: [37, 127] }, home: { 나: '어느 동' }, share: { 나: { all: false } },
    money: { save: 9, assets: { 가: { 합계: 4 }, 나: { 합계: 5 } } }, list: [1] };
  const out = fileHide(pro, ['나']), text = JSON.stringify(out);
  A.ok(!text.includes('나회사') && !text.includes('127') && !out.money.assets.나 && out.inc.나 === undefined);
  A.equal(out.home.나, '어느 동'); A.deepEqual(out.share, pro.share); A.deepEqual(out.list, [1]);
  A.deepEqual(fileHide(pro, []), pro);
  // 되돌리기: 내 칸은 파일의 것, 가린 상대 칸은 지금 것
  const now = { ...pro, inc: { 가: 7, 나: 8 } }, back = fileFill(out, now, ['나']);
  A.deepEqual(back.inc, { 가: 1, 나: 8 }); A.equal(back.work.나, '나회사'); A.deepEqual(back.money, pro.money); A.deepEqual(back.wll, pro.wll);
  A.deepEqual(fileFill(out, null, ['나']), out);
  A.ok(html.includes('profile:fileHide(PRO,hid)') && html.includes('PRO=hid.length?fileFill(j.profile,PRO,hid):j.profile'));
});

test('두 사람 정보 불러오기: 파일에 없는 사람의 값은 어느 것도 사라지지 않는다(v105.488)', () => {
  const code = blockFrom('const plainObj=', 'const splitCells=') + blockFrom('const samePair=', 'async function pairRestore') +
    blockFrom('const FILEOPEN=', '// 내려받는 파일의 내용');
  const { fileHide, mergePair, pairBackup } = new Function('window', code + ';function stable(v){return JSON.stringify(v)};return {fileHide,mergePair,pairBackup}')({});
  const two = (a, b) => ({ 가: a, 나: b });
  const now = { who: ['가', '나'], inc: two(4000, 5000), net: two(280, 330), work: two('가회사', '나회사'), wll: two([37, 127], [37.5, 127.5]), wlu: two(1, 2),
    birth: two('1990-01-01', '1991-01-01'), home: two('어느 동', '다른 동'), join: two('2020-01-01', '2021-01-01'), acct: two('2015-01', '2016-01'), acctPaid: two('2026-11', '2026-12'),
    career: two([{ from: '2020-01', to: '' }], [{ from: '2021-01', to: '' }]), lim: two(60, 90), survey: two({ a: 1 }, { a: 2 }), cond: two({ rg: [] }, { rg: ['x'] }),
    wt: two({ in: '09:00' }, { in: '08:00' }), noJob: two(false, false), live: two('전세', '월세'), spend: two({ x: 1 }, { x: 2 }), share: two({ all: true }, { all: false }),
    money: { save: 1000, joint: 100, extra: 0, assets: two({ 합계: 400 }, { 합계: 500 }), sme: two(false, true), life: { food: 30 }, bud: { p0: 1, p1: 2 } } };
  const file = (o, hid) => pairBackup(JSON.stringify({ app: '이집볼까', who: o.who, ...(hid.length ? { hid } : {}), profile: fileHide(o, hid) }));
  // 그대로 되돌리면 아무것도 바뀌지 않는다: 가린 파일도, 가리지 않은 파일도
  A.deepEqual(mergePair(now, file(now, [])), now);
  A.deepEqual(mergePair(now, file(now, ['나'])), now);
  // 내 값만 바뀐 파일: 상대 것은 지금 값, 모은 돈 합계는 다시 더한 값
  const mine = JSON.parse(JSON.stringify(now)); mine.money.assets.가.합계 = 700; mine.money.save = 1300; mine.inc.나 = 1; mine.money.assets.나.합계 = 1; mine.money.sme.나 = false;
  const back = mergePair(now, file(mine, ['나']));
  A.equal(back.inc.나, 5000); A.deepEqual(back.money.assets, two({ 합계: 700 }, { 합계: 500 })); A.equal(back.money.sme.나, true); A.equal(back.money.save, 1300);
  // 가리지 않은 파일은 파일의 것이 그대로 들어간다
  A.deepEqual(mergePair(now, file(mine, [])).money, mine.money);
});

test('불러오기 요청 승인: 자산·중소기업 여부가 빠진 요청은 반영하지 않고 지금 값과 요청을 그대로 둔다(v105.489)', async () => {
  const code = blockFrom('const restoreGap=', '// 홈 화면에 추가: 설치 파일 없이');
  // 앱의 승인 함수를 지어낸 저장소에서 그대로 돌린다
  const approve = async (now, next, restore = true) => {
    const store = { ref: now, pending: { author: 'u2', base: now._rev, next: { ...next, _rev: now._rev + 1 }, ...(restore ? { restoreMembers: ['u1', 'u2'] } : {}) }, group: { members: ['u1', 'u2'] } };
    const doc = (k) => ({ k, get: async () => snap(k) }), snap = (k) => ({ exists: store[k] != null, data: () => store[k] }), el = {}, said = [];
    const fdb = { doc: () => doc('group'), runTransaction: async (fn) => { const W = []; await fn({ get: async (d) => snap(d.k), set: (d, v) => W.push([d.k, v]), delete: (d) => W.push([d.k, null]) }); for (const [k, v] of W) store[k] = v; } };
    const window = { X_ask: async () => true, X_tell: (t) => said.push(t), hcOwnsDevice: () => true };
    const run = new Function('window', 'fdb', 'profileRef', 'changeRef', '$i', `const ME={uid:'u1'},CID='c',timed=p=>p,stable=JSON.stringify,clean=String,gate=()=>{},head=()=>'',act=()=>{},markSeen=()=>{},
      changeRows=()=>({rows:[],skipped:0}),changeCards=()=>({n:0,groups:[]}),samePair=(a,b)=>a?.length===2&&b?.length===2&&a.every(x=>b.includes(x));${code};return reviewChanges`);
    await run(window, fdb, () => doc('ref'), () => doc('pending'), (id) => (el[id] = el[id] || {}))();
    await el.acceptChange.onclick();
    return { store, said };
  };
  const money = (assets, sme) => ({ save: 9, assets, sme });
  const now = { _rev: 3, who: ['가', '나'], money: money({ 가: { 합계: 4 }, 나: { 합계: 5 } }, { 가: false, 나: true }) };
  for (const bad of [money({ 가: { 합계: 4 } }, { 가: false, 나: true }), money({ 가: { 합계: 4 }, 나: { 합계: 5 } }, { 가: false }), undefined]) {
    const r = await approve(now, { who: now.who, money: bad });
    A.equal(r.store.ref, now); A.ok(r.store.pending); A.match(r.said[0], /빠진 요청/);
  }
  // 0과 '아니요'는 빠진 것이 아니다. 온전한 요청은 반영되고 요청이 사라진다
  const full = await approve(now, { who: now.who, money: money({ 가: { 합계: 0 }, 나: { 합계: 0 } }, { 가: false, 나: false }) });
  A.equal(full.store.ref._rev, 4); A.equal(full.store.ref.money.assets.나.합계, 0); A.equal(full.store.pending, null); A.deepEqual(full.said, []);
  // 보통 요청은 전과 같다
  const plain = await approve(now, { who: now.who, money: money({ 가: { 합계: 4 } }, {}) }, false);
  A.equal(plain.store.ref._rev, 4); A.equal(plain.store.pending, null);
});

test('한도를 모르는 집만 있으면 목록 위에 한 번만 적고, 확인할 자격이 있을 때만 단추를 둔다', () => {
  const src = 'const oldBasis=()=>"",needKB=(a,k,P)=>k||P,ansSay=(a,v,x)=>"내 돈 "+x.n;' + html.slice(html.indexOf('function needCash('), html.indexOf("document.addEventListener('click',e=>{if(!e.target.closest?.('[data-waykeep]')"));
  const run = (tops, first, work) => new Function('PRO', 'knowsCash', 'wayPick', 'myWay', 'noIncome', 'firstSt', 'workAsk', 'typedP', 'priceSource', 'kr', 'esc', 'WAYS', 'kbIn',
    src + ';const L=' + JSON.stringify(tops.map(t => ({ a: {}, c: { P: 50000, q: { top: t } } }))) + ';return [needPick(L),...L.map(x=>recNeedHTML(x.a,x.c))]')(
    {}, () => true, () => '', () => null, () => false, () => first, () => work, () => false, () => ({ hi: 50000 }), String, String, {}, () => 0);
  let r = run([null, null], '', ''); A.ok(r[0].includes('data-firstchip')); A.ok(r[0].includes('대출 자격 확인하기')); A.deepEqual(r.slice(1), ['', '']); A.ok(!r[0].includes('연봉'));
  r = run([null, null], 'y', ''); A.ok(!r[0].includes('<button')); A.ok(r[0].includes('대출 한도를 아직 몰라요'));
  r = run([null, { amt: 20000, law: 20000 }], 'y', ''); A.equal(r[0], ''); A.ok(r[1].includes('아직 몰라요')); A.ok(r[2].includes('30000'));
});

test('입사한 지 한 달이 되는 날: 달 끝과 해를 넘기는 때도 맞다', () => {
  const src = html.slice(html.indexOf('const jobOpen='), html.indexOf('function newJobHTML('));
  const f = new Function(src + ';return j=>{const d=jobOpen(j);return d&&[d.getFullYear(),d.getMonth()+1,d.getDate()].join("-")}')();
  A.equal(f('2026-12-12'), '2027-1-12'); A.equal(f('2026-01-31'), '2026-2-28'); A.equal(f('2026-11-30'), '2026-12-30'); A.equal(f('2026-12'), null);
});

test('지도 단지 표시: 연봉이나 자격을 몰라 어림한 대출로는 가능, 조금 비쌈, 모자람을 말하지 않는다', () => {
  const src = blockFrom('const openLoan=', ',pinKr=');
  const at = (o, others = [], knows = true) => new Function('PRO', 'knowsCash', 'o', 'others', src + ';return mapCan({P:30000,q:{best:o,others}})')({}, () => knows, o, others);
  A.equal(at({ ok: true, guess: true }), -1); A.equal(at({ ok: false, gap: -9000, guess: true }), -1); A.equal(at({ ok: true, check: '확인' }), -1);
  A.equal(at({ ok: false, gap: -9000 }, [{ ok: true, check: '확인' }]), -1);
  A.equal(at({ ok: true, free: true }), 1); A.equal(at({ ok: true, amt: 1 }), 1);
  // 조금 비쌈과 모자람은 그 단지의 부족액이 집값의 10% 이하인지로 나눈다
  A.equal(at({ ok: false, gap: -3000 }), 2); A.equal(at({ ok: false, gap: -3001 }), 0);
  // 계산이나 값, 모은 돈을 모르면 말하지 않는다
  A.equal(at(undefined), -1); A.equal(at({ ok: false, gap: null }), -1); A.equal(at({ ok: false, gap: -3000 }, [], false), -1);
  const pay = new Function('payName', 'won', src + ';' + blockFrom('const mapPay=', '\n') + ';return o=>mapPay({q:{best:o}})')(() => '월 상환액', x => x + '만');
  A.match(pay({ ok: true, amt: 1, pay: 50, check: '확인' }), /참고용/); A.doesNotMatch(pay({ ok: true, amt: 1, pay: 50 }), /참고용/);
});

test('예비자금에 0을 넣으면 빈칸이 아니라 0으로 보인다', () => {
  const show = R => new Function('rsvOf', 'extraReserve', 'esc', 'kr', blockFrom('function rsvPick(){', "document.addEventListener('click',async e=>{") + ';return rsvPick()')(() => R, () => 0, x => x, x => x);
  const row = { k: 'wed', t: '결혼식', on: true };
  A.match(show([{ ...row, has: true, amt: 0 }]), /value="0"/); A.match(show([{ ...row, has: false, amt: 0 }]), /value=""/); A.match(show([{ ...row, has: true, amt: 500 }]), /value="500"/);
});

test('구 지도는 선언하지 않은 값을 쓰지 않는다', () => {
  // 105.500에서 cap을 지우고 설명 줄에 남겨 두어 구 지도가 멈췄다. 설명 줄까지 실제로 만들어 본다.
  const at = html.indexOf('function areaMap(L){'), body = html.slice(at, html.indexOf('\n}\n', at));
  const line = body.split('\n').find(x => x.includes('if(map)mapInfo='));
  A.ok(line);
  const run = guess => new Function('map', 'infoSec', 'one', 'total', 'myPlace', 'natLive', 'pinTell', 'let mapInfo;' + line + ';return mapInfo')(3, (...x) => x.join('|'), ['강서구'], 5, null, () => '', () => !guess);
  A.match(run(false), /부족한 돈이 집값의 10% 이하/);
  A.match(run(false), /회색은 아직 알 수 없는 집/);
  A.doesNotMatch(run(true), /핀 색/);
});

test('살 수 있는지 모르는 집은 살 수 있는 집과 다른 핀으로 그린다', () => {
  const src = html.split('\n').find(x => x.includes("'homePin'+(one.can===0")), cls = src.slice(src.indexOf("'homePin'+"), src.indexOf("+(tripSel?.id", src.indexOf("'homePin'+")));
  const pin = (can, tell) => new Function('one', 'pinTell', 'return ' + cls)({ can }, () => tell);
  A.deepEqual([1, 2, 0, -1].map(c => pin(c, true)), ['homePin', 'homePin near', 'homePin no', 'homePin ask']);
  A.equal(pin(-1, false), 'homePin');
  A.match(html, /\.homePin\.ask\{background:#EFEBE8/);
});

test('구 지도의 핀은 단지 화면과 같은 계산으로 색을 정한다', () => {
  // 지도 목록의 c에는 값(P)만 있어 mapCan(c)는 늘 "모름"이 된다. aClass로 셈한 답(classOf가 적어 둔 것)을 써야 한다.
  A.match(html, /canOf=one&&(?:!RK&&)?pinTell\(\)\?batch\(\(\)=>\{acmDay\(\);return new Map\(rows\.filter\([^\n]*c=classOf\(a\);return \[a,\{can:mapCan\(c\),pay:mapPay\(c\)\}\]/);
  A.match(html, /can:-1,pay:'',\.\.\.canOf\?\.get\(a\)/);
});

test('월 부담만 바뀌어도 구 지도를 다시 그린다', () => {
  A.match(html, /points=JSON\.stringify\(\[[^\n]*data\.list\.map\(x=>x\.can\+x\.pay\b/);
});

test('추천 카드: 호가와 KB시세가 이럴 때 얼마가 필요한지, 참고용으로 적는다', () => {
  const src = 'const oldBasis=()=>"";' + blockFrom('function minusHTML(', 'function recNeedHTML(') + blockFrom('const maxGuess=', '// 다른 화면에 다녀오거나');
  const run = (o = {}) => new Function('PRO', 'knowsCash', 'guessOn', 'aq', 'aCash', 'needCash', 'wayPick', 'wayOf', 'repay', 'usableCash', 'buyCost', 'MO', 'isOf', 'typedP', 'kbIn', 'priceSource', 'parseEok', 'AAP', 'priceSlot', 'kbEst', 'kr', 'batch', 'PM', 'won', 'esc', 'HALFAGO', 'dots',
    'const homeAge=()=>38,myM=()=>"' + (o.two ? '우리' : '내') + ' 돈",pyN=()=>24,askOf=()=>({st:"' + (o.st || 'ok') + '"}),ownAsk=()=>' + !!o.own + ',document={addEventListener(){}};' + src + ';const a={id:1,ar:59};return {line:needLine(a),more:needMore(a),at:needAt(a,48000,45000)}')(
    {}, () => true, () => !!o.guess, (P, K) => ({ best: { amt: 0 }, every: [], top: o.top === null ? null : { amt: Math.min(P, K) * .7, law: Math.min(P, K) * .7 } }), () => 15000,
    (P, way, top) => top ? { n: P - top.amt, loan: top.amt } : { ask: 'lim' }, () => o.way === undefined ? null : o.way, () => o.way || '', () => 0, x => x - (o.rsv || 0), () => ({ sum: 700 }), () => ({}), () => false, () => o.p || 0, () => o.k || 0, () => ({ hi: o.none ? 0 : 46000, day: o.day ?? '26.11.25', rows: [['26.11.25', 3, 45000], ['26.11.25', 6, 46000]] }), () => 0, {}, () => 'k', () => o.none ? 0 : 46000, n => Math.round(n) + '만', f => f(), () => '매달', String, String, '26.06.26', L => L.filter(Boolean).join(' · '));
  const txt = r => r.line.replace(/<[^>]+>/g, '');
  let r = run({ p: 48000, k: 45000 });
  A.equal(Math.round(r.at.n), 16500); A.equal(Math.round(r.at.lack), 2200);
  // 카드는 답부터: 집값과 언제 값인지, 살 수 있는지, 세금·복비를 넣은 필요한 내 돈. 모은 돈(15,000)과 견준 답이 꼭 맞는다
  A.equal(txt(r), '전용 24평 · 38년차 · 입력한 호가48000만2200만 부족필요한 내 돈 17200만');
  A.equal(txt(run({})), '전용 24평 · 38년차 · 6층이 11월에 팔린 값46000만KB시세 확인 필요KB시세가 43500만이면 1250만 부족해요필요한 내 돈 14500만');
  A.ok(txt(run({ k: 46000 })).includes('예산 내필요한 내 돈')); A.ok(run({}).more.replace(/<[^>]+>/g, '').includes('구매 후 여유 500만'));
  // 집이 있는지 모르면 대출이 드는 집을 예산 내라고 단정하지 않는다
  A.ok(/class="ansNeed">집이 없을 때 계산</.test(run({ k: 46000, own: 1 }).line)); A.ok(!/예산 내/.test(run({ k: 46000, own: 1 }).line));
  A.ok(!/한도|가정|일 때|KB/.test(txt(r) + txt(run({ k: 45000 }))));
  // 먼저 뺄 돈이 있으면 뺀 뒤의 돈으로 답한다. 모은 돈만 보면 되는 집도 모자란 만큼 적는다
  A.ok(txt(run({ rsv: 1000 })).endsWith('500만 부족필요한 내 돈 14500만'));
  // 둘이 쓰면 우리 돈. 두 말이 한 카드에 섞이지 않는다
  const two = run({ two: 1, p: 48000, k: 45000 }); A.ok(txt(two).includes('2200만 부족필요한 우리 돈')); A.ok(!/(^|[^가-힣])내 돈/.test(txt(two) + two.more.replace(/<[^>]+>/g, '')));
  // 확인 안 된 대출로는 산다고 하지 않는다
  A.ok(txt(run({ st: 'check' })).endsWith('46000만대출 조건 확인 필요대출이 되는지 은행에 확인해 주세요')); A.ok(!txt(run({ st: 'no' })).includes('예산 내')); A.ok(!/class="ansSay ok/.test(run({ st: 'check' }).line + run({ st: 'no' }).line)); A.ok(!txt(run({ st: 'check' })).includes('매달'));
  // 모르는 조건이 있으면 펼친 안쪽은 금액 없이 그 칸으로 가는 단추만, 아는 집은 은행 심사 말이 맨 앞
  A.ok(/^<button[^>]+data-myed="s0">/.test(run({ st: 'check' }).more)); A.ok(!/\d만/.test(run({ st: 'check' }).more)); A.ok(/내 돈 17200만 참고용가진 돈보다 2200만 부족은행 심사에 따라 대출이 달라질 수 있어요/.test(r.more.replace(/<[^>]+>/g, '')));
  A.ok(r.more.includes('집값')); A.ok(r.more.replace(/<[^>]+>/g, '').includes('세금·복비 + 700만 대출 − 31500만 필요한 내 돈 17200만'));
  // 안 적은 값을 실거래로 대신한 것은 펼친 안쪽에
  const more = o => run(o).more.replace(/<[^>]+>/g, '').split('달라질 수 있어요')[1];
  for (const o of [{}, { p: 48000 }, { k: 45000 }]) A.ok(more(o).startsWith('비워 둔 칸은 실거래로 계산해요')); A.ok(!more({ p: 48000, k: 45000 }).includes('비워 둔 칸'));
  // 실거래도 KB시세도 없는 집에 호가만 넣으면 0이라고 적지 않는다
  r = run({ p: 48000, none: 1 }); A.ok(txt(r).startsWith('전용 24평 · 38년차 · 입력한 호가48000만')); A.ok(!r.more.includes('비워 둔 칸')); A.ok(!/ 0만/.test(txt(r) + r.more)); A.ok(r.more.includes('45500만'));
  r = run({ p: 48000 }); A.ok(r.more.includes('<table'));
  // 연봉이 없으면 아무것도, 한도를 모르면 금액을 적지 않는다
  A.equal(run({ guess: true }).line, ''); A.ok(!/\d만/.test(run({ top: null }).line));
});

test('홈의 큰 숫자: 참고용이라고 적고, 가진 돈에서 뺄 것을 빼고 대출을 더한 셈을 보인다', () => {
  const src = blockFrom(' const homeTop=()=>{', ' const slimCard=');
  for (const t of ['살 수 있는 집값', '참고용', '가진 돈', '먼저 뺄 돈', '세금·복비', '남겨 둔 여유', "'집값에 낼 '+myM()", '+ 대출 ', 'mine=Math.round(P0)-(loan?Math.round(o.amt):0)', '-cost-mine', 'bidTop(low)', 'loanPct(o.amt,P0)']) A.ok(src.includes(t), t);
  // 대출 비율은 올려 적지 않고, 대출이 없으면 대출 없이로 적는다
  const pct = new Function(blockFrom('const loanPct=', 'const maxGuess=') + ';return loanPct')();
  A.equal(pct(27840, 40000), '집값 69% 대출 기준'); A.equal(pct(28000, 40000), '집값 70% 대출 기준'); A.equal(pct(0, 40000), '대출 없이');
});

test('켜 둔 앱도 돌아오면 바로 새 판을 확인하되, 쓰다 만 글이 있으면 바꾸지 않는다', () => {
  A.match(html, /Date\.now\(\)-away>30000\)\{back=true/); A.match(html, /!\(back\?typing\(\):dirty\)/); A.match(html, /finally\{back=false\}/);
});

test('핀을 소리로 읽을 때 대출이 필요한 집과 대출 없이 되는 집을 나눈다', () => {
  const l = html.split('\n').find(x => x.includes('대출 받으면 가능')); A.ok(l && !l.includes('내 돈으로 가능'));
  const i = l.indexOf("(one.can===1?"), e = l.slice(i, l.indexOf("+' · 상세'", i)), f = (can, pay) => new Function('one', 'pinTell', 'myM', 'return ' + e)({ can, pay }, () => true, () => '내 돈');
  A.equal(f(1, '월 상환액 약 175만'), ' · 대출 받으면 가능 · 월 상환액 약 175만'); A.equal(f(1, '대출 없이 가능'), ' · 대출 없이 가능'); A.match(f(0, ''), /부족해요/);
});

test('추천 카드의 호가와 KB시세는 칸마다 따로 저장한다: 다른 칸이 틀려 있어도 맞는 칸은 바로 남는다', () => {
  const src = 'const needKeep=new Map();' + blockFrom('const needBad=', 'function areaMap(L){');
  const on = {}, ls = {}, asks = [];
  const mk = (n, value = '') => ({ dataset: { need: n }, value, attr: {}, setAttribute(k, v) { this.attr[k] = v }, closest(q) { return q === '[data-need]' ? this : q === '[data-needbox]' ? box : null } });
  const p = mk('p'), k = mk('k'), err = { textContent: '' }, more = {}, cls = new Set();
  const box = { dataset: { needbox: '1' }, classList: { toggle: (c, v) => v ? cls.add(c) : cls.delete(c) }, closest: () => null, querySelector: q => q.includes('need=p') ? p : q.includes('need=k') ? k : q === '.needErr' ? err : more };
  const readEok = v => !v ? 0 : /^[\d.]+$/.test(v) ? +v * 10000 : /^[\d,]+만$/.test(v) ? +v.replace(/\D/g, '') : null;
  new Function('document', 'window', 'localStorage', 'APT', 'readEok', 'priceSlot', 'needIn', 'needLine', 'needMore', 'needKB', 'needRows', 'priceSource', 'parseEok', 'AAP', 'AKB', 'askCur', 'askPut', 'fairStamp', 'TOPIDS', 'kr', 'aClass', 'lackAmt', 'trustNote', 'esc', src)(
    { addEventListener: (t, f) => on[t] = f, querySelectorAll: () => [box] }, { hcOwnsDevice: () => true }, { getItem: n => ls[n], setItem: (n, v) => ls[n] = v }, [{ id: '1' }], readEok, () => 's', () => ({}), () => '', () => '', () => 0, new Map(), () => ({ hi: 46000 }), v => +v || 0, {}, {},
    () => asks.length ? { v: asks.at(-1) } : null, (key, o) => asks.push(o.v), () => {}, [], n => n + '만', () => ({}), () => 0, () => '', String);
  const put = (i, v) => { i.value = v; on.change({ target: i }) };
  put(k, '틀림'); A.ok(cls.has('bad')); A.ok(err.textContent); A.equal(ls['hc-akb'], undefined); A.equal(k.attr['aria-invalid'], 'true');
  put(p, '5'); A.deepEqual(asks, [50000]); A.ok(cls.has('bad'));
  put(k, '4.5'); A.equal(JSON.parse(ls['hc-akb']).s, '4.5'); A.ok(!cls.has('bad')); A.equal(err.textContent, '');
  // 뒤집은 순서: 틀린 호가는 저장된 값을 지우지 않고, KB시세는 바로 남는다. 같은 호가는 두 번 적지 않는다.
  put(p, '틀림'); A.deepEqual(asks, [50000]); put(k, '4.4'); A.equal(JSON.parse(ls['hc-akb']).s, '4.4'); put(p, '5'); A.deepEqual(asks, [50000]);
  put(k, ''); A.equal(JSON.parse(ls['hc-akb']).s, undefined); put(p, ''); A.deepEqual(asks, [50000, 0]);
});

test('화면 글: 파일 이름, 로그인, 대출 비율을 쉬운 한글로 적고 앱 정보에는 지금 판을 적는다', () => {
  for (const x of ['JSON 파일', 'TXT·CSV', 'LTV 70%', 'YYYY-MM-DD 형식', 'Google로 ', 'Google 계정', '목록 XLSX', '공고 HWPX', '이집볼까 · v105']) A.ok(!html.includes(x), x);
  A.ok(html.includes("window.hcBuild=BUILD.slice(1)"));
});

test('홈: 단추는 조건 바꾸기와 호가 확인 하나씩', () => {
  const top = blockFrom(' const homeTop=()=>{', ' const slimCard=');
  A.equal(top.split('data-hd="cond"').length, 2); A.equal(top.split('data-hd="ask"').length, 2); A.ok(top.includes('homeSet')); A.ok(!top.includes('data-hd="calc"')); A.ok(!top.includes('data-firstchip'));
  // 모은 두 가지는 조건 창 맨 위에 지금 고른 상태와 함께 있다
  const cond = blockFrom('function condHTML(){', '// 홈의 생애최초 칩'); A.ok(cond.includes("'data-hdgo=\"calc\"','대출 조절'")); A.ok(cond.includes('data-firstopen'));
});

test('홈에서 보던 자리는 남긴 사람에게만 되살린다', () => {
  const src = blockFrom('let homeY=0,homeBack=false', "document.addEventListener('click',e=>{if(e.target.closest?.('[data-tab]");
  const box = {}, ss = { getItem: k => box[k] ?? null, setItem: (k, v) => box[k] = v, removeItem: k => delete box[k] };
  // 창을 하나 열어 그 사람의 자리를 남기거나 되살린다
  const page = who => { const st = { who }, OPEN = new Set(['other']), needKeep = new Map();
    const needBad = new Map(); const f = new Function('needKeep', 'needBad', 'OPEN', 'sessionStorage', 'localStorage', 'window', 'document', 'tab', 'AVW', 'scrollY', 'innerHeight', 'scrollTo', 'setTimeout', 'addEventListener', "let ASK={p:'5억',kb:''};" + src + ';return {homeMine,homeSpot,y:()=>homeY,ask:()=>ASK.p}')(
      needKeep, needBad, OPEN, ss, { getItem: k => st.who?.[k === 'hc-account' ? 0 : 1] ?? null }, { hcOwnsDevice: () => !!st.who }, { querySelector: () => ({}), documentElement: { scrollHeight: 0 } }, 'apt', 'list', 300, 800, () => {}, () => {}, () => {});
    return { ...f, st, OPEN, needKeep, needBad }; };
  const a = page(['가', '1']); a.homeMine(); a.OPEN.add('sm-7'); a.needKeep.set('7', 0); a.homeSpot(); A.ok(box['izip-home']);
  let p = page(['가', '1']); p.homeMine(); A.ok(p.OPEN.has('sm-7')); A.equal(p.needKeep.size, 1); A.equal(p.y(), 300);
  // 로그아웃하는 중에는 새로 남기지 않고, 누구인지 모르는 동안에는 되살리지 않는다
  const old = box['izip-home']; a.st.who = null; a.OPEN.add('sm-8'); a.homeSpot(); A.equal(box['izip-home'], old);
  p = page(null); A.equal(p.homeMine(), false); A.ok(!p.OPEN.has('sm-7')); p.st.who = ['가', '1']; p.homeMine(); A.ok(p.OPEN.has('sm-7'));
  for (const who of [['나', '2'], ['guest', null], ['가', '9']]) { box['izip-home'] = old; p = page(who); p.homeMine(); A.ok(!p.OPEN.has('sm-7')); A.equal(p.needKeep.size, 0); A.equal(p.y(), 0); A.equal(box['izip-home'], undefined); }
  // 켜 둔 채 주인이 바뀌어도 앞사람 것은 비운다. 다른 접기는 그대로 둔다.
  box['izip-home'] = old; p = page(['가', '1']); p.homeMine(); p.needBad.set('s', { p: '엉터리' }); p.homeMine(); A.equal(p.needBad.size, 1); A.equal(p.ask(), '5억');
  p.st.who = ['나', '2']; p.homeMine(); A.deepEqual([...p.OPEN], ['other']); A.equal(p.needKeep.size, 0); A.equal(p.needBad.size, 0); A.equal(p.ask(), '');
});
