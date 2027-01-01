// 가게 사진과 글: 사진은 관광공사 것만, 블로그는 이름과 동네가 모두 맞는 글의 제목만 쓴다.
const { test } = require('node:test'), A = require('node:assert/strict');
const S = require('../app/shop-photos.js');
const P = { name: '소문난 성수감자탕', addr: '서울 성동구 성수동2가 315-100' }, I = 'https://search1.kakaocdn.net/argon/130x130_85_c/x';
const D = (o = {}) => ({ title: '<b>소문난성수감자탕</b> 다녀온 솔직 후기', text: '성동구 맛집', url: 'https://blog.test/1', by: '어느 블로그', img: I, ...o });
test('동네 이름을 주소에서 꺼낸다', () => {
  A.deepEqual(S.areas(P.addr), ['성수', '성동구']); A.deepEqual(S.areas('부산 수영구 광안동 192-20'), ['광안', '수영구']); A.deepEqual(S.areas('서울 중구 을지로3가 1'), ['중구']);
  A.deepEqual(S.areas('경기 가평군 청평면 대성리 3'), ['청평', '대성', '가평군']); A.equal(S.query(P), '성수 소문난 성수감자탕');
  A.equal(S.query({ name: '가게', addr: '서울 성동구 연무장길 45', jb: '서울 성동구 성수동2가 315' }), '성수 가게');
});
test('이름만 같거나 동네만 같은 글은 쓰지 않는다', () => {
  const pick = (L, p) => S.titles(L, p, 8);
  A.equal(pick([D()], P).length, 1);
  A.equal(pick([D({ text: '부산에서 먹은 감자탕' })], P).length, 0, '가게 이름 속의 동네 이름은 근거로 치지 않는다');
  A.equal(pick([D({ title: '성수동 맛집 열 곳', text: '소문난 성수감자탕 성수동' })], P).length, 0);
  A.equal(pick([D()], { name: '소문난 성수감자탕', addr: '' }).length, 0);
});
test('사진 출처에는 가게와 출처만 적고 글자를 그대로 심지 않는다', () => {
  A.equal(S.byHTML([S.KTO], '<b>가게'), '<p class="phBy" data-n="&#60;b&#62;가게">사진 출처: <span>한국관광공사</span></p>'); A.equal(S.byHTML([], '가게'), '');
});
test('음식 그림은 가게 갈래, 이름, 보고 있는 음식 차례로 고르고, 고른 그림은 모두 들어 있다', () => {
  const fs = require('node:fs'), path = require('node:path'), dir = path.join(__dirname, '../app/icons/food'), g = (cat, name, kind, group) => S.artOf({ cat: '음식점 > ' + cat, name, group }, kind);
  for (const [a, b] of [[['한식 > 국밥', '가게'], 'pot-of-food'], [['한식', '하늘국수', 'kor'], 'steaming-bowl'], [['한식', '가게', 'kor'], 'cooked-rice'], [['일식 > 초밥,롤', '가게'], 'sushi'], [['양식 > 피자', '가게'], 'pizza'], [['한식 > 육류,고기', '가게'], 'cut-of-meat'], [['분식 > 떡볶이', '가게'], 'tteok'], [['치킨', '가게'], 'poultry-leg'], [['한식 > 갈비', '가게'], 'meat-on-bone'], [['중식', '가게'], 'dumpling'], [['술집 > 호프,요리주점', '가게'], 'beer-mug'], [['카페 > 커피전문점', '가게'], 'hot-beverage'], [['제과,베이커리', '가게'], 'croissant'], [['', '가게', '', 'cafe'], 'hot-beverage'], [['', '가게', 'sea'], 'shrimp'], [['', '가게'], 'fork-and-knife']]) A.equal(g(...a), b, a.join());
  const src = fs.readFileSync(path.join(__dirname, '../app/shop-photos.js'), 'utf8'), used = new Set([...src.slice(src.indexOf('const ART ='), src.indexOf('const artHTML')).matchAll(/'([a-z]+(?:-[a-z]+)*)'/g)].map(m => m[1]).filter(n => n !== 'cafe'));
  A.ok(used.size >= 28); for (const n of used) A.ok(fs.existsSync(path.join(dir, n + '.svg')), n); A.match(fs.readFileSync(path.join(dir, 'LICENSE.txt'), 'utf8'), /MIT License/);
});
test('중계 서버 주소가 없으면 자리도 물음도 없다', async () => { const was = S.RELAY; S.RELAY = ''; A.equal(S.slot(P), ''); A.deepEqual((await S.evidence(P)).says, []); S.RELAY = was; });
test('구글 중계: 이상한 말은 묻지 않고, 필요한 것만 돌려주며, 열쇠를 답에 싣지 않는다', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'); let seen = [], code = 200;
  const c = vm.createContext({ console, PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'secret ' }) }, ContentService: { MimeType: { JSON: 'j' }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (u, o) => { seen.push([u, o.headers.Authorization]); return { getResponseCode: () => code, getContentText: () => JSON.stringify({ documents: [{ title: 't', contents: 'c', url: 'u', blogname: 'b', thumbnail: 'i', datetime: 'd' }] }) }; } } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../worker/photos-google/Code.gs'), 'utf8'), c);
  const get = p => JSON.parse(c.doGet({ parameter: p }).t);
  A.deepEqual(get({ way: 'web', q: '가게' }), { error: 404 }); A.deepEqual(get({ way: 'blog', q: '가' }), { error: 400 }); A.deepEqual(get({ way: 'blog', q: 'https://a.b' }), { error: 400 }); A.equal(seen.length, 0);
  A.deepEqual(get({ way: 'blog', q: '성수 가게&size=50' }), [{ title: 't', text: 'c', url: 'u', by: 'b' }]);
  A.deepEqual(seen[0], ['https://dapi.kakao.com/v2/search/blog?size=15&query=' + encodeURIComponent('성수 가게&size=50'), 'KakaoAK secret']);
  code = 429; A.deepEqual(get({ way: 'video', q: '성수 맛집' }), { error: 503 }); A.equal(JSON.stringify(get({ way: 'blog', q: '성수' })).includes('secret'), false);
});
test('두 중계 모두 알맞은 주소로 묻고, 횟수를 다 쓰면 멈춘다', () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), asked = []; let reply = [D()];
  const w = { fetch: async u => { asked.push(u); return { ok: true, json: async () => reply }; } }; w.window = w;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app/shop-photos.js'), 'utf8'), w); const X = w.ShopPhotos;
  return (async () => {
    X.RELAY = 'https://script.google.com/macros/s/x/exec'; A.equal((await X.evidence(P)).says.length, 1); A.match(asked[0], /\/exec\?way=blog&q=%/);
    X.RELAY = 'https://a.test/'; await X.evidence(P); A.match(asked[1], /^https:\/\/a\.test\/blog\?q=%/); await X.evidence(P); A.equal(asked.length, 2);
    reply = { error: 503 }; A.equal((await X.evidence({ ...P, name: '다른 가게' })).says.length, 0); await X.evidence({ ...P, name: '또 다른 가게' }); A.equal(asked.length, 3);
  })();
});
test('사진 자리에는 맞는 관광공사 사진만 넣고, 사진을 찾으러 블로그에 묻지 않는다', async () => {
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), src = f => fs.readFileSync(path.join(__dirname, '../app/' + f), 'utf8');
  const run = async (now, name) => {
    const asked = [], w = { fetch: async u => { asked.push(u); return { ok: true, json: async () => u.includes('relay') ? [D(), D({ img: I + '2' })] : u.endsWith('index.json') ? { cells: ['375_1270'] } : [[1, P.name, 37.5444, 127.0374, 'food', 3, 'https://tong.visitkorea.or.kr/a.jpg']] }; } };
    w.window = w; w.Date = class extends Date { static now() { return now; } }; vm.createContext(w); vm.runInContext(src('date-media.js'), w); vm.runInContext(src('shop-photos.js'), w); w.ShopPhotos.RELAY = 'https://relay.test';
    const h = w.ShopPhotos.slot({ ...P, name, lat: 37.5444, lng: 127.0374 }, 2), el = { dataset: Object.fromEntries([...h.matchAll(/data-(\w+)="([^"]*)"/g)].map(m => [m[1], m[2]])), classList: { add: c => el.c = c }, insertAdjacentHTML: (w, h) => { el.by = h; } };
    w.ShopPhotos.fill({ querySelectorAll: () => [el] }); for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
    return { h, el, relay: asked.filter(u => u.includes('relay')).length };
  };
  const end = Date.parse('2027-04-02T00:00:00+09:00'); let r = await run(end - 1, P.name);
  A.equal(r.relay, 0); A.match(r.el.innerHTML, /spTour/); A.match(r.el.by, /사진 출처: <span>한국관광공사<\/span><\/p>$/); A.equal(r.el.innerHTML.match(/<img/g).length, 1);
  r = await run(end, P.name); A.equal(r.relay, 0); A.match(r.el.innerHTML, /dmPic whole/); A.doesNotMatch(r.el.innerHTML, /spPic/); A.equal(r.el.c, 'on');
  r = await run(end, '사진 없는 가게'); A.equal(r.relay, 0); A.equal(r.el.innerHTML, ''); A.equal(r.el.by, undefined); A.equal(r.el.c, 'none');
});
test('다른 지역에 있는 같은 이름 가게의 글은 붙이지 않는다', () => {
  const S = require('../app/shop-photos.js'), p = { name: '장어촌', jb: '경기 용인시 처인구 이동읍 천리 1', addr: '경기 용인시 처인구 경기동로 1' };
  assertPick('홍성 맛집 장어촌 다녀온 후기', '차로 이동했다 용인시', 0); assertPick('장어촌 다녀온 솔직 후기', '차로 이동했다', 0); assertPick('장어촌 다녀온 솔직 후기', '처인구 천리', 1); assertPick('천리 장어촌, 수원 근처', '', 1);
  function assertPick(title, text, n) { require('node:assert/strict').equal(S.titles([{ title, text, url: 'https://blog.example/1' }], p, 3).length, n, title + ' / ' + text); }
});
test('맛집 첫 화면에도 지도가 보이고 순위와 같은 번호를 찍는다. 큰 칸에는 큰 사진만 둔다', () => {
  const fs = require('node:fs'), A = require('node:assert/strict'), at = f => fs.readFileSync(require('node:path').join(__dirname, '../app', f), 'utf8'), css = at('big.css'), js = at('priv/core.js');
  A.ok(/body\[data-fk="main"\] #uhome>:not\([^)]*\.dMapCard/.test(css)); A.ok(!js.includes("dataset.fk==='main')return;"));
  A.ok(js.includes("o.big?o.ph?' big':' top':''")); A.ok(js.slice(js.indexOf('function dMiniShow('), js.indexOf('function dMiniSel(')).includes('fkAll(h,v)'));
});
