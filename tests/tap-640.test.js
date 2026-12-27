// 누르면 바로 바뀌는 화면(v105.640)
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');

test('누른 뒤 일부러 기다리거나 화면을 사진처럼 떠서 넘기지 않는다', () => {
  A.equal(html.includes('startViewTransition'), false);
  A.equal(html.includes('view-transition-name'), false);
  const m = html.slice(html.indexOf('<script id="pickle-motion">'), html.indexOf('<style id="renewal-58">'));
  A.equal(m.includes('stopImmediatePropagation'), false, '누름을 가로채 늦추지 않는다');
});

test('주변 목록은 앞쪽부터 그리고 나머지를 빠짐없이 한 번만 잇는다', () => {
  const src = html.slice(html.indexOf('const NEARFIRST='), html.indexOf('function rhNearListHTML(){'));
  const later = [], ol = { children: [], insertAdjacentHTML(_, h) { this.children.push(...h.split(',')); } };
  const c = { RHSC: 0, rhNearCard: x => x + ',', document: { querySelector: () => ol }, requestAnimationFrame: f => later.push(f), setTimeout: f => f() };
  ol.insertAdjacentHTML = (_, h) => ol.children.push(...h.split(',').filter(Boolean));
  vm.createContext(c); vm.runInContext(src, c);
  const L = Array.from({ length: 40 }, (_, i) => 'p' + i);
  const draw = () => { ol.children = L.slice(0, c.rhNearFirst(L)); };
  draw(); A.equal(ol.children.length, 8);
  draw(); later.splice(0).forEach(f => f());
  A.deepEqual(ol.children, L, '두 번 그려도 겹치지 않는다');
  c.RHSC = 300; A.equal(c.rhNearFirst(L), 40, '내려 보던 중이면 한 번에');
  c.RHSC = 0; A.equal(c.rhNearFirst(L.slice(0, 9)), 9);
});
