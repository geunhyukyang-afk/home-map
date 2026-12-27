// 데이트 사진과 영상: 그 장소의 사진만, 3유형은 자르지 않고, 영상은 받은 차례와 30일을 지킨다.
const { test } = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const D = require('../app/date-media.js'), html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const R = (o = {}) => [o.id || 1, o.name || '가게 하나', o.lat || 37.5444, o.lng || 127.0374, 'food', o.t || 1, o.pic || 'https://tong.visitkorea.or.kr/cms/a.jpg'];

test('이름이 똑같고 150m 안인 가게에만 사진을 붙인다', () => {
  const L = [D.toPlace(R())], at = (name, lat) => D.match({ name, lat, lng: 127.0374 }, L);
  A.equal(at('가게하나', 37.5445).id, 't1'); A.equal(at('가게 하나 2호점', 37.5444), null); A.equal(at('가게 하나', 37.5464), null); A.equal(at('', 37.5444), null);
  A.equal(D.match({ name: '가게 하나', lat: 37.5444, lng: 127.0374 }, [D.toPlace(R()), D.toPlace(R({ id: 2 }))]), null);
});
test('쓸 수 있는 사진만 받고, 3유형은 자르지 않으며 출처를 적는다', () => {
  A.equal(D.toPlace(R({ t: 4 })), null); A.equal(D.toPlace(R({ pic: 'https://evil.test/a.jpg' })), null);
  const h = D.placesHTML('맛집', [D.toPlace(R({ t: 3, name: '<b>가' }))]);
  A.match(h, /dmPic whole/); A.match(h, /한국관광공사/); A.equal(h.includes('<b><b>'), false); A.match(D.CSS, /\.dmPic\.whole img\{object-fit:contain\}/); A.match(D.CSS, /\.dmPic\.whole\{border-radius:0\}/);
  A.equal(D.placesHTML('맛집', []), '');
});
test('둘레의 칸은 칸 경계에서도 빠지지 않는다', () => {
  A.ok(D.cellsNear([37.5444, 127.0374]).includes('375_1270')); A.ok(D.cellsNear([37.501, 127.001]).includes('374_1269')); A.ok(D.cellsNear([37.5444, 127.0374]).length <= 4);
});
test('영상은 받은 차례 그대로, 30일이 지나면 보이지 않는다', () => {
  const now = 2e12, v = [['b'.repeat(11), '둘', 'x'], ['짧음', '셋', ''], ['a'.repeat(11), '하나', 'y']];
  A.deepEqual(D.readClips({ k: { at: now / 1000 - 86400, n: '서울숲', v } }, 'k', now).list.map(x => x.title), ['둘', '하나']);
  A.equal(D.readClips({ k: { at: now / 1000 - 31 * 86400, n: '서울숲', v } }, 'k', now).list.length, 0);
  A.equal(D.readClips({}, 'constructor', now).list.length, 0);
});
test('영상이 없어도 유튜브로 가는 길은 있고, 재생 창은 200 이상', () => {
  A.match(D.clipsHTML('서울숲', []), /results\?search_query=/); A.equal(D.clipsHTML('', []), ''); A.match(D.clipsHTML('서울숲', [], '데이트 코스'), /서울숲 데이트 코스 영상/); A.match(D.CSS, /\.siFrame\{[^}]*width:280px;height:200px/);
  A.match(D.clipsHTML('서울숲', [{ id: 'a'.repeat(11), title: '가', by: '' }]), /class="siPlay" data-si="https:\/\/www\.youtube\.com\/watch\?v=a{11}"/);
});
test('영상을 모으는 이름난 곳이 첫 화면의 것과 같다', () => {
  const py = fs.readFileSync(path.join(__dirname, '../auto/media/clips.py'), 'utf8').match(/TOWNS=\[(.*?)\]/)[1].match(/'([^']+)'/g).map(s => s.slice(1, -1));
  A.deepEqual(py, [...html.match(/const DTOWNS=\[.*\]/)[0].matchAll(/\['([^']+)','[^']+','[^']+',\[/g)].map(m => m[1]));
});
