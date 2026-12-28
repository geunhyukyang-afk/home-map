// 실행: node --test tests/share-in.test.js
const test = require('node:test'), A = require('node:assert/strict');
const S = require('../app/share-in.js');

test('유튜브: 여러 모양의 주소에서 영상 번호를 읽는다', () => {
  const id = 'sLF070-1b1Q';
  for (const u of ['https://www.youtube.com/watch?v=' + id + '&t=3', 'https://youtu.be/' + id + '?si=abc', 'https://m.youtube.com/watch?app=x&v=' + id, 'https://youtube.com/live/' + id]) {
    const r = S.readLink(u); A.equal(r.kind, 'video', u); A.equal(r.id, id); A.equal(r.url, 'https://www.youtube.com/watch?v=' + id);
  }
  const s = S.readLink('https://youtube.com/shorts/' + id + '?feature=share');
  A.equal(s.id, id); A.equal(s.tall, true); A.equal(s.url, 'https://www.youtube.com/shorts/' + id);
  A.equal(S.readLink('https://www.youtube.com/@somebody').kind, 'link');
});

test('틱톡: 긴 주소만 앱 안에서 재생, 짧은 주소는 링크로 연다', () => {
  const r = S.readLink('https://www.tiktok.com/@scout2015/video/6718335390845095173?is_from_webapp=1');
  A.equal(r.id, '6718335390845095173'); A.match(S.playerUrl(r), /^https:\/\/www\.tiktok\.com\/player\/v1\/6718335390845095173\?/);
  const v = S.readLink('https://vt.tiktok.com/ZSabc123/'); A.equal(v.kind, 'link'); A.equal(S.playerUrl(v), '');
});

test('인스타: 주소의 추적 꼬리를 떼고 링크로만 다룬다', () => {
  const r = S.readLink('https://www.instagram.com/reel/C1abcDEF_-9/?igsh=xyz');
  A.deepEqual([r.site, r.kind, r.url], ['instagram', 'link', 'https://www.instagram.com/reel/C1abcDEF_-9/']);
  A.equal(S.readLink('https://www.instagram.com/some.one/reels/C1abcDEF/').url, 'https://www.instagram.com/reel/C1abcDEF/');
});

test('지도 주소는 장소로 읽는다', () => {
  A.deepEqual(['https://naver.me/xAbC', 'https://m.place.naver.com/restaurant/1/home', 'https://kko.to/abc', 'https://place.map.kakao.com/123', 'https://maps.app.goo.gl/abc', 'https://www.google.com/maps/place/x'].map(u => { const r = S.readLink(u); return r.site + ':' + r.kind; }),
    ['naver:place', 'naver:place', 'kakao:place', 'kakao:place', 'google:place', 'google:place']);
});

test('닮은 주소에 속지 않고, 위험한 주소는 받지 않는다', () => {
  A.equal(S.readLink('https://youtube.com.evil.kr/watch?v=sLF070-1b1Q').site, 'web');
  A.equal(S.readLink('https://notinstagram.com/p/abcdef/').site, 'web');
  A.equal(S.readLink('javascript:alert(1)'), null);
  A.equal(S.readLink('https://a:b@youtube.com/watch?v=sLF070-1b1Q'), null);
  A.equal(S.readLink(''), null);
  A.equal(S.playerUrl({ kind: 'video', site: 'youtube', id: '"><script>' }), '');
});

test('안드로이드 공유: 링크가 글 칸에 와도 읽고, 링크를 뺀 글만 남긴다', () => {
  const r = S.readShare({ title: '', text: '[네이버 지도] 진접 국밥 https://naver.me/xAbC', url: '' });
  A.equal(r.site, 'naver'); A.equal(r.memo, '[네이버 지도] 진접 국밥');
  A.equal(S.readShare({ text: '링크 없음' }), null);
});

function fakeWindow(href) {
  const m = new Map(), w = { location: { href }, history: { state: { a: 1 }, replaceState(s, t, u) { w.moved = u; } }, sessionStorage: { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } };
  const src = require('node:fs').readFileSync(require.resolve('../app/share-in.js'), 'utf8');
  new Function('window', 'module', src)(w, undefined);
  return w;
}
test('받은 공유는 주소에서 지우고 한 번만 꺼낸다. 다른 주소 값은 그대로 둔다', () => {
  const w = fakeWindow('https://x.test/home-map/app/?rent=7&share_text=' + encodeURIComponent('봐 https://youtu.be/sLF070-1b1Q') + '#invite=abcd1234');
  A.equal(w.moved, '/home-map/app/?rent=7#invite=abcd1234');
  A.equal(w.ShareIn.take().id, 'sLF070-1b1Q'); A.equal(w.ShareIn.take(), null);
  const n = fakeWindow('https://x.test/home-map/app/?code=1&state=2'); A.equal(n.moved, undefined); A.equal(n.ShareIn.take(), null);
  A.deepEqual(fakeWindow('https://x.test/?share_text=hi').ShareIn.take(), { empty: true });
});

// v105.592 화면에 잇기
const fs = require('node:fs'), path = require('node:path'), read = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const RH = require('../app/record-hub.js'), html = require('./_full.js')();
test('링크만 담은 곳은 방문, 배지, 추억, 후기로 세지 않는다. 사진이나 별점이 붙으면 센다', () => {
  const at = Date.parse('2025-12-27T12:00:00+09:00'), link = { id: 'a', at, alias: '국밥집', lk: 'https://naver.me/x' };
  A.equal(RH.savedOnly(link), true); A.equal(RH.visitNumbers([link]).size, 0); A.equal(RH.badgeFor([link]).rec, 0);
  A.equal(RH.onThisDay([link], '2026-12-27'), null); A.equal(RH.placeVisits([link], { name: '국밥집' }).length, 0);
  A.equal(RH.badgeFor([{ ...link, rt: 4 }]).rec, 1); A.equal(RH.savedOnly({ id: 'b', text: '글' }), false);
});
test('공유 받기 설정과 받는 화면이 같은 판에 있고, 기록에는 링크만 남긴다', () => {
  for (const f of ['manifest.json', 'manifest.webmanifest']) A.deepEqual(JSON.parse(read(f)).share_target, { action: './', method: 'GET', params: { title: 'share_title', text: 'share_text', url: 'share_url' } });
  A.ok(html.includes('<script src="share-in.js"></script>') && read('sw.js').includes("'share-in.js'"));
  A.ok(html.includes('usDraftBack().catch(()=>{}).then(rhShareOpen)}else rhShareOpen()}'), '자료를 받은 뒤에 연다');
  A.ok(html.includes('...(rhLink(d)?{lk:rhLink(d).url}:{})'));
});
test('영상 단추: 누르기 전에는 재생 창이 없고, 주소는 안전하게 적는다', () => {
  const y = S.html(S.readLink('https://youtu.be/sLF070-1b1Q'));
  A.ok(y.includes('class="siPlay"') && !y.includes('<iframe'));
  A.ok(!S.html(S.readLink('https://www.instagram.com/p/abcdef/')).includes('siPlay'));
  A.ok(!S.html({ site: 'web', name: '링크', kind: 'link', url: 'https://a.kr/"><img src=x>' }).includes('<img'));
});
test('개인정보 안내에 영상을 불러오는 곳을 두 글 모두 똑같이 적는다', () => {
  const m = /기록에 담은 영상은 재생을 누를 때만[^<]*/; A.equal(html.match(m)[0], read('privacy.html').match(m)[0]);
});

test('저장할 링크에서 로그인 열쇠와 추적 값을 뗀다', () => {
  const S = require('../app/share-in.js');
  assertUrl('https://example.com/a?access_token=abc&x=1#k', 'https://example.com/a?x=1#k');
  assertUrl('https://example.com/a?id=3#access_token=abc', 'https://example.com/a?id=3');
  assertUrl('https://map.naver.com/p/entry/place/1?utm_source=x&c=15', 'https://map.naver.com/p/entry/place/1?c=15');
  function assertUrl(from, to) { require('node:assert/strict').equal(S.readShare({ text: from }).url, to); }
});
