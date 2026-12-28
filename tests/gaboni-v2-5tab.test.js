// 가보니 2차 개편: 5탭(데이트·피드·캘린더·부동산·마이) · 캘린더 요약 시트 · 콤팩트 지도 · 로고 통일 · 따옴표 수정
// 실행: node --test tests/gaboni-v2-5tab.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); A.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test('하단 5탭은 데이트·피드·캘린더·부동산·마이이고 지도 탭은 없다', () => {
  const nav = cut('<nav class="bnav', '</nav>');
  A.equal((nav.match(/class="tab"/g) || []).length, 5);
  const names = [...nav.matchAll(/<span>([^<]+)<\/span>/g)].map(m => m[1]);
  A.deepEqual(names, ['데이트', '피드', '캘린더', '부동산', '마이']);
  A.ok(nav.includes('id="tb-cal" aria-selected="false" data-tab="cal"'));
  A.ok(!nav.includes('id="tb-map"'));
  A.ok(html.includes('<section id="p-cal" role="tabpanel" aria-labelledby="tb-cal" hidden></section>'));
  A.ok(html.includes("for(const t of ['week','all','us','calc','plan','apt','ben','cal'])$('p-'+t).hidden=tab!==t;"));
  A.ok(html.includes("cal:[renderCal]") && html.includes('renderApt,renderBen,renderCal]'));
  // 맛집 지도는 데이트, 집 지도는 부동산이 켜진다
  A.ok(html.includes("onMap?(MAPNEAR?'apt':'home')"));
});

test('로고는 화면과 상관없이 가보니 하트핀 하나로 통일한다', () => {
  A.ok(html.includes("function logoTurn(){$('hlogo')?.classList.toggle('turn',false)}"));
  A.ok(!html.includes("$('hlogo')?.classList.toggle('turn',!brOf().img&&date)"));
});

test('데이트: 맨 위 콤팩트 지도 한 장(누르면 확대) + 단일 목록, 나머지는 접는다', () => {
  const home = cut('function uriteoHome(){', "document.addEventListener('click',e=>{\n if(!e.target.closest?.('[data-dfind]'))return;");
  A.ok(home.includes('class="dMapCard" data-dmapmini'));
  A.ok(home.includes('id="dMapMini"'));
  const mi = home.indexOf('data-dmapmini'), rk = home.indexOf('id="dRank"'), more = home.indexOf('class="dMore"'), tr = home.indexOf('id="dTrend"');
  A.ok(mi > 0 && mi < rk && rk < more && more < tr, '지도 → 목록 → 접힌 더 보기 순서');
  A.ok(home.includes('<details class="dMore"') && home.includes('id="dRails"') && home.includes('dRows()'), '기존 구좌는 지우지 않고 접는다');
  A.ok(html.includes('function dMiniMount(){') && html.includes('kkReady().then(draw'));
  A.ok(html.includes("const c=e.target.closest?.('[data-dmapmini]');if(!c)return;") && html.includes('setMapNear(true);'));
  A.ok(html.includes('dPaint(){') && html.includes('dMapDraw();dMiniMount();'));
  // 가게당 1회 노출
  A.ok(html.includes('(S.L||[]).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i)'));
});

test('인용문 이중 따옴표를 없앤다(q가 스스로 따옴표를 붙인다)', () => {
  A.ok(!html.includes('&ldquo;') && !html.includes('&rdquo;'));
  A.ok(html.includes("<q>'+esc(ln.t)+'</q><small>"));
});

test('캘린더 탭: 4개 토글 칩 · 칸 안엔 점만(최대 3개) · 분류별 필터', () => {
  const cal = cut('function renderCal(){', "document.addEventListener('click',e=>{\n const ch=e.target.closest?.('[data-calcat]')");
  A.ok(cal.includes("[['all','전체'],['date','데이트'],['house','부동산'],['ben','혜택']]"));
  A.ok(html.includes('class="cChip" data-calcat="'));
  A.ok(cal.includes('[...new Set(items.map(i=>i.type))].slice(0,3)'));
  A.ok(!/cDay[^`]*\$\{it\.title\}/.test(cal), '칸 안에 제목 글자를 넣지 않는다');
  A.ok(html.includes("if(it.kind==='ben')") || html.includes("kind:'ben'"));
  A.ok(html.includes('function calBenefits(){') && html.includes('deadlineTag'));
});

test('캘린더: 항목을 누르면 먼저 제자리 요약 시트, 원본 보기 › 를 눌렀을 때만 이동한다', () => {
  const det = cut('function calDetOpen(it){', 'function calGo(it){');
  A.equal(/tab=|openCalendar\(|openNoticeSheet\(|location/.test(det), false, '요약 시트는 화면을 옮기지 않는다');
  A.ok(det.includes('원본 보기 ›') && det.includes('data-calgo') && det.includes('data-calclose'));
  A.ok(det.includes("d.showModal()"));
  const go = cut('function calGo(it){', 'function renderCal(){');
  A.ok(go.includes("if(it.kind==='plan'&&it.row){openCalendar(null,it.row,!!it.mine);return}"));
  A.ok(go.includes("if(it.kind==='notice'){openNoticeSheet(it.id);return}"));
  A.ok(go.includes("if(it.kind==='rec')") && go.includes('rhDetailOpen(it.id)'));
  A.ok(go.includes("if(it.kind==='ann'){ourDates.open();return}"));
  A.ok(go.includes("if(it.kind==='deal')") && go.includes("AVW='guide'"));
  A.ok(go.includes("if(it.kind==='ben')") && go.includes("tab='us'") && go.includes("OPEN.add('my-ben')"));
  const click = cut("document.addEventListener('click',e=>{\n const ch=e.target.closest?.('[data-calcat]')", 'function navMark(){');
  A.ok(click.includes("const it=e.target.closest?.('[data-calit]');if(it&&it.closest('#p-cal')){const x=CALLIST[+it.dataset.calit];if(x)calDetOpen(x);return}"));
  A.ok(click.includes("if(e.target.closest?.('[data-calgo]')){const d=$('calDetDlg'),x=CALOPEN;if(d)d.close();calGo(x);return}"));
});
