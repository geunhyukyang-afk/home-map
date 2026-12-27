// 지도에서 바로 고르는 아파트, 빌라, 오피스텔과 왼쪽 위 메뉴(v105.643)
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const RH = require('../app/record-hub.js');
const cut = (a, b) => { const i = html.indexOf(a); A.ok(i >= 0, a); return html.slice(i, html.indexOf(b, i)); };

test('장소 지도와 집 지도 모두에서 집 종류 셋이 창을 열지 않고 보인다', () => {
  const c = { KIND: { apt: '아파트', villa: '빌라', offi: '오피스텔' }, RHNEAR: { cat: 'all' }, RH, esc: String, kindNow: () => 'villa' };
  vm.createContext(c);
  vm.runInContext(cut('function rhNearCatsHTML(){', 'function rhRadPillHTML(') + cut('const kindSeg=', 'const mapPick=') + ';this.seg=kindSeg', c);
  const near = c.rhNearCatsHTML(), seg = c.seg();
  for (const [k, t] of Object.entries(c.KIND)) {
    A.ok(near.includes('data-mapkind="' + k + '">' + t + '</button>'));
    A.ok(seg.includes('data-rec-kind="' + k + '" aria-pressed="' + (k === 'villa') + '">' + t));
  }
  A.ok(cut('const mapPick=', '};').includes('kindSeg()'));
});

test('집 종류를 누르면 고른 종류 하나로, 직접 고른 자리에서는 그 둘레부터 연다', () => {
  const run = (src, NAT) => {
    const log = [], c = { NAT, RHNEAR: { ll: [37.5, 127], src }, MAPNEAR: 1, RHMODE: 'near', houseMode: 'rec', kindNow: () => 'apt',
      setHomeKind: k => log.push(k), homesAround: ll => log.push(ll), rhCenterLabel: () => '', setMapNear: on => log.push(on) };
    vm.createContext(c); vm.runInContext(cut('function openKindMap(k){', 'function setMapNear(') + 'openKindMap("villa")', c);
    A.equal(c.houseMode, 'all'); return log;
  };
  A.deepEqual(run('pick', {}), ['villa', [37.5, 127]]);
  A.deepEqual(run('start', {}), ['villa', false], '처음 자리는 고른 자리로 치지 않는다');
  A.deepEqual(run('pick', null), ['villa', false]);
});

test('지도 메뉴는 다시 누르면 닫히고, 사진과 이름 창도 지도 위에 보인다', () => {
  A.ok(html.includes("closest('#mnu,#mnb,[data-mapmenu]')"));
  A.ok(html.includes('>header .hd>*:not(#mnu,#brp),'));
});

test('넓은 화면에서도 장소 지도의 높이가 있다', () => {
  A.match(html, /@media\(min-width:1100px\)\{html\[data-design\] body\.mapView:has\(\.rhNearMap\)\{overflow:hidden\}html\[data-design\] body\.mapView:has\(\.rhNearMap\) #p-apt\{position:fixed;[^}]*bottom:var\(--navh/);
});
