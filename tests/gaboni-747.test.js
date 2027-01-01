require('./_page');
// v105.747 가보니 부동산: 두 직장의 가운데 동네를 기준으로 지도·추천을 잡고, 지도 이름 띠를 지도 밖에 두며, 카드마다 한 줄 이유·가까운 순서·다른 동네로 이어지는 흐름을 붙인다
// 실행: node --test tests/gaboni-747.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = require('./_full.js')();
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); A.ok(i >= 0 && j > i, a); return html.slice(i, j); };

test('판 번호 v105.978 (index.html · sw.js 일치)', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.978\.[0-9a-f]{12}$/.test(v), v);
  A.ok(html.includes("const installed='" + v + "'"));
  A.ok(html.includes("const BUILD='v105.978'"));
});

test('두 직장 가운데 동네: 직장 위치를 아는 둘이면 그 사이의 가운데 시군구, 아니면 사는 곳', () => {
  const mid = cut('function hMidInfo(){', 'const hKmTxt=');
  A.ok(mid.includes('seenPoint(w)'), '직장 위치는 보여도 되는 사람 것만 쓴다');
  A.ok(mid.includes('Math.max(crowKm(A.ll,ll),crowKm(B.ll,ll))'), '두 직장에서 가장 먼 거리가 가장 짧은 시군구를 가운데 동네로 고른다');
  A.ok(mid.includes("kind:'mid'") && mid.includes("kind:'home'"), '둘이면 가운데, 아니면 사는 곳');
  A.ok(mid.includes('crowKm(ll,x.ll)'), '가운데 동네에서 각 직장까지의 거리를 적는다');
  const home = cut('function hHomeLL(){', 'function hMidInfo(){');
  A.ok(home.includes('PLACES') && home.includes('homeTowns'), '사는 곳은 동네 중심 좌표(이동읍) → 없으면 시군구');
  const line = cut('function hMidLine(){', 'function hMidNoteHTML(){');
  A.ok(line.includes("esc(M.name||'동네')+'</span> · 직장까지 직선 약 ") && line.includes('hKmTxt(a.km)'), '첫 화면에 내 직장 ↔ 상대 직장 가운데와 거리를 한 줄로');
  A.ok(line.includes('직선 약'), '직선거리라고 밝힌다');
});

test('첫 화면에서 둘의 중간으로 바로 가고, 혼자 쓰면 사는 곳 기준을 밝힌다', () => {
  const note = cut('function hMidNoteHTML(){', 'function hRecOrder(){');
  A.ok(note.includes('if(!soloOn())') && note.includes('data-twopen') && note.includes('둘의 중간에서 집 찾기'), '둘의 중간으로 가는 한 줄');
  A.ok(note.includes("if(M.kind!=='home')return ''") && note.includes('기준으로 찾아요'), '혼자면 사는 곳 기준일 때만 안내 줄이 있다');
  A.ok(html.includes("else if(at&&!soloOn())at.insertAdjacentHTML('afterend',hMidNoteHTML())"), '전세와 월세 첫 화면에도 같은 줄');
  A.ok(html.includes('data-myed="s1">직장 주소로 넣기'), '직장을 넣는 길은 고르는 창에 있다');
  const h = cut('function hHomeTidy(s){', 'function renderApt(){');
  A.ok(h.includes("mc.insertAdjacentHTML('afterend',hMidNoteHTML())"), '지도 바로 아래에 안내 줄을 둔다');
});

test('내 동네 기준: 자동 지역은 두 직장 가운데, 예전에 사는 곳 근처를 골라 둔 기기는 한 번 옮긴다', () => {
  const near = cut('function areaNear(k){', 'const PRIO=');
  A.ok(near.includes("if(k==='mid')") && near.includes('hMidInfo()'), "areaNear('mid')");
  const an = cut('function areaName(){', 'const condCount=');
  A.ok(an.includes("same(areaNear('mid'))?'두 직장 가운데'"), '고르는 줄에 두 직장 가운데가 보인다');
  const first = cut('function areaFirst(){', 'function oneLot(rows){');
  A.ok(first.includes('const L=GL.length?GL:(mid.length?mid:home);'), '처음에는 내 위치 근처, 위치를 못 얻으면 두 직장 가운데 → 사는 곳');
  A.ok(first.includes('geoArea()') && first.includes("store.set('hc-nat-geo',1)"), '내 위치 동네를 먼저 쓰고 내 위치로 옮겼다고 표시한다');
  A.ok(first.includes("store.set('hc-nat-mid',1)"), '사용자가 직접 바꾼 지역은 다시 옮기지 않는다');
  const grid = cut('function areaGrid(home,work){', 'document.addEventListener(\'click\'');
  A.ok(grid.includes('data-twopen') && grid.includes('둘의 중간'), '동네 창 맨 위에서 둘의 중간을 고를 수 있다');
});

test('지도: 이름 띠는 지도 밖에 따로 두고, 두 직장 가운데가 보이게 맞추며, 핀 번호가 겹치지 않는다', () => {
  const card = cut('function hMapCardHTML(title){', 'let HMINI=null;');
  A.ok(card.includes('class="dMapCap"') && card.includes('class="hMapSub"') && card.includes('class="hMapOut"'), '지도 아래 띠에 이름·기준·지도 밖 안내');
  A.ok(card.includes('크게 보기'), '크게 보기 안내 유지');
  A.ok(html.includes('</button></section><span class="hMapSub"'), '설명은 지도 위에 겹치지 않고 지도 밖 아래에 둔다');
  A.ok(html.includes('html[data-design] body #p-apt .hMapCard .dMapMini{position:relative'), '지도는 띠 위 칸을 차지한다');
  const mount = cut('function hMiniMount(){', 'window.X_hMini=');
  A.ok(mount.includes('M=hSortRef()') && mount.includes('m.setBounds(cl') === false, '기준 동네 중심을 쓴다');
  A.ok(mount.includes('const all=new kk.LatLngBounds();all.extend(cl);pins.forEach'), '기준 동네와 핀 전체를 함께 맞춘다');
  A.ok(mount.includes('if(lv<7)m.setLevel(7)') && mount.includes('else if(lv>9)'), '너무 좁거나 너무 넓지 않게 정도를 묶는다');
  A.ok(mount.includes('hMiniPack()'), '이름표가 서로 가리지 않게 자리를 잡는다');
  A.ok(cut('function hMiniPack(){', 'function hMiniMount(){').includes('miniPack(') && html.split("miniPack(M,M.pins").length===3, '두 지도가 같은 방법으로 핀을 놓는다');
  A.ok(mount.includes('class="dMiniHere"'), '기준 동네 자리를 작은 점으로 보여 준다');
  A.ok(cut('function hMiniOut(){','window.X_hMini=').includes('outEl.textContent=n?'), '멀어서 지도 밖에 있는 추천은 몇 곳인지 적는다');
});

test('바로 볼 집: 가운데 동네에서 가까운 순으로 줄세우고, 카드마다 한 줄 이유를 붙인다', () => {
  const sort = cut('function hSortTrack(fh){', 'function hMapCardHTML(title){');
  A.ok(sort.includes('const R=hSortRef()') && sort.includes('refKm(a.ll,R)') && sort.includes('tr.append(el)'), '기준 동네에서 가까운 순으로 카드 자리를 옮긴다');
  A.ok(sort.includes("el.setAttribute('aria-label'"), '번호 순서를 다시 맞춘다');
  const why = cut('function hWhy(a){', '// 바로 볼 집:');
  A.ok(why.includes('aCm(a,w)') && why.includes('hRefLabel(R)') && why.includes('stnOf(a)'), '통근 시간·기준 동네 거리·역 거리 같은 확인된 사실만 이유로 쓴다');
  A.ok(why.includes('직선 약'), '직선거리라고 밝힌다');
  A.ok(cut('function rowLine(a,v=needIn(a)){','let rowName=').includes('hRide(a)'), '두 직장까지 걸리는 시간은 카드에 짧게 남긴다');
  const ri = html.indexOf('<h2 class="recHead">예산에 맞는 집</h2>');
  A.ok(ri > 0 && html.slice(ri, ri + 120).includes('hRecOrder()'), '바로 볼 집 옆에 정렬 기준을 적는다');
  const order = cut('function hRecOrder(){', '// 카드마다 한 줄 이유');
  A.ok(order.includes('data-hhow') && order.includes('에서 직선으로 가까운 순') && order.includes('국토교통부') && order.includes('세금, 복비'), '정렬과 값의 기준은 물음표를 누르면 보인다');
  A.ok(html.includes('hSortTrack(fh);'), '그린 뒤 순서를 맞춘다');
});

test('이어지는 흐름과 탭 모양: 다음 동네 추천과 매매·전세·월세·청약·찜 밑줄', () => {
  const h = cut('function hHomeTidy(s){', 'function renderApt(){');
  A.ok(h.includes("el.className='hNext'") && h.includes('다른 동네에서도 추천받기') && h.includes("el.dataset.hd='area'"), '추천 목록 끝에서 다른 동네 추천으로 이어진다');
  A.ok(h.includes("if(all)all.after(el)"), '추천 모두 보기 아래에 둔다');
  A.ok(html.includes('html[data-design] body main .estSeg button[aria-pressed=true]::after{display:block!important'), '고른 탭에 밑줄을 그어 탭처럼 보이게 한다');
  A.ok(html.includes('html[data-design] body #p-apt #firstHome .doorTrack .doorPanel .rowName b{display:flex'), '번호 원과 이름이 긴 이름에서도 떨어지지 않는다');
});
