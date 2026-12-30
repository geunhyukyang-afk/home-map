// v105.749 가보니: 블로그 한 문장 — 주소·영업 정보만 늘어놓은 문장은 고르지 않고, 감상 문장만 고른다(원문 그대로).
// 실행: node --test tests/gaboni-749.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const P = require('../app/shop-photos.js');
const sp = fs.readFileSync(path.join(__dirname, '../app/shop-photos.js'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const D = (title, text, i) => ({ title, text, url: 'https://b.example.com/' + i, by: '블로그' });

test('판 번호 v105.901', () => {
  const v = (sw.match(/const V='([^']+)'/) || [])[1];
  A.ok(/^v105\.901\.[0-9a-f]{12}$/.test(v), v);
});

test('주소가 앞에 붙은 문장은 리뷰 근거로 고르지 않는다', () => {
  const p = { name: '잔칫날', jb: '경기 성남시 분당구 야탑동 1' };
  const L = P.lines([D('분당 잔칫날', '잔칫날 경기도 성남시 분당구 판교로 430 건영개나리상가 1층 주차장편 113호 잔칫날 집밥느낌의 아늑한 동네맛집추천', 1)], p, 1);
  A.equal(L.length, 0, '주소뿐인 문장은 내보내지 않는다');
  const L2 = P.lines([D('분당 잔칫날', '잔칫날 경기도 성남시 분당구 판교로 430 건영개나리상가 1층 주차장편 113호 잔칫날 집밥느낌의 아늑한 동네맛집추천. 반찬이 정말 맛있었어요.', 2)], p, 1);
  A.equal(L2.length, 1);
  A.equal(L2[0].t, '반찬이 정말 맛있었어요.', '실제 감상 문장을 고른다');
});

test('메뉴·분위기처럼 보통 말이 든 감상 문장은 주소로 보지 않는다', () => {
  const p = { name: '울프스덴', jb: '경기 성남시 분당구 삼평동 1' };
  const s = '평소와는 조금 다른 메뉴를 즐기며 여유롭게 식사하고 싶은 날, 음식의 풍미와 공간의 분위기를 함께 고려해 볼 만한 레스토랑입니다.';
  const L = P.lines([D('성남시 분당 울프스덴', '성남시 분당 울프스덴 ' + s, 3)], p, 1);
  A.equal(L.length, 1);
  A.equal(L[0].t, '성남시 분당 울프스덴 ' + s, '주소로 보지 않고 그대로 고른다');
});

test('고른 문장은 고치지 않는다(원문 그대로)', () => {
  const p = { name: '온도', jb: '서울 성동구 성수동1가 1' };
  const L = P.lines([D('성수 온도', '성수에서 점심. 고기가 부드럽고 맛있었어요. 끝', 1)], p, 1);
  A.equal(L[0].t, '고기가 부드럽고 맛있었어요.');
  A.ok(sp.includes('pickLine(S.filter(s => !ADDR.test(s)))'));
});
