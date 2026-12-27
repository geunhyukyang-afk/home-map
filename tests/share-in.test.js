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
