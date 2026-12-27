// 가게 사진: 이름과 동네가 모두 맞는 글의 작은 사진만, 출처와 원래 글로 가는 길을 함께.
const { test } = require('node:test'), A = require('node:assert/strict');
const S = require('../app/shop-photos.js');
const P = { name: '소문난 성수감자탕', addr: '서울 성동구 성수동2가 315-100' }, I = 'https://search1.kakaocdn.net/argon/130x130_85_c/x';
const D = (o = {}) => ({ title: '<b>소문난성수감자탕</b> 다녀옴', text: '성동구 맛집', url: 'https://blog.test/1', by: '어느 블로그', img: I, ...o });
test('동네 이름을 주소에서 꺼낸다', () => {
  A.deepEqual(S.areas(P.addr), ['성수', '성동구']); A.deepEqual(S.areas('부산 수영구 광안동 192-20'), ['광안', '수영구']); A.deepEqual(S.areas('서울 중구 을지로3가 1'), ['중구']);
  A.deepEqual(S.areas('경기 가평군 청평면 대성리 3'), ['청평', '대성', '가평군']); A.equal(S.query(P), '성수 소문난 성수감자탕');
  A.equal(S.query({ name: '가게', addr: '서울 성동구 연무장길 45', jb: '서울 성동구 성수동2가 315' }), '성수 가게');
});
test('이름만 같거나 동네만 같은 글은 쓰지 않는다', () => {
  A.equal(S.pick([D()], P).length, 1);
  A.equal(S.pick([D({ text: '부산에서 먹은 감자탕' })], P).length, 0, '가게 이름 속의 동네 이름은 근거로 치지 않는다');
  A.equal(S.pick([D({ title: '성수동 맛집 열 곳', text: '소문난 성수감자탕 성수동' })], P).length, 0);
  A.equal(S.pick([D()], { name: '소문난 성수감자탕', addr: '' }).length, 0);
});
test('작은 사진만 쓰고 같은 사진은 한 번만, 정한 장수까지', () => {
  A.equal(S.pick([D({ img: 'https://evil.test/a.jpg' }), D({ img: '' }), D({ url: 'javascript:alert(1)' })], P).length, 0);
  A.equal(S.pick([D(), D()], P).length, 1); A.equal(S.pick([D(), D({ img: I + '2' }), D({ img: I + '3' })], P, 2).length, 2);
});
test('블로그 이름과 원래 글 링크를 함께 보이고 글자를 그대로 심지 않는다', () => {
  const h = S.photosHTML(S.pick([D({ by: '<img onerror=x>&lt;b&gt;' })], P)); A.match(h, /href="https:\/\/blog\.test\/1"/); A.match(h, /<small>&#60;b&#62;<\/small>/);
});
test('중계 서버 주소가 없으면 자리도 물음도 없다', async () => { const was = S.RELAY; S.RELAY = ''; A.equal(S.slot(P), ''); A.deepEqual(await S.find(P), []); S.RELAY = was; });
