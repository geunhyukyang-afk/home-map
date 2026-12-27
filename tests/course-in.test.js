const test = require('node:test'), A = require('node:assert/strict'), C = require('../app/course-in.js');
const names = t => C.read(t).map(x => x.name);
test('붙인 글에서 장소 이름을 차례대로 뽑는다', () => {
  A.deepEqual(names('성수 데이트 코스 추천!\n구독과 좋아요\n📍온량\n서울 성동구 서울숲길 1\n영업 11:00-21:00\n📍 서울숲 (산책)\n📍대림창고 - 카페\n음악: 어떤 노래\nhttps://a.b'), ['온량', '서울숲', '대림창고']);
  A.equal(C.read('📍온량\n서울 성동구 서울숲길 1\n📍대림창고')[0].addr, '서울 성동구 서울숲길 1');
  A.deepEqual(names('오늘의 코스: 온량 → 서울숲 → 대림창고'), ['온량', '서울숲', '대림창고']);
  A.deepEqual(names('1. 온량 | 파스타\n2. 서울숲\n3) 대림창고'), ['온량', '서울숲', '대림창고']);
  A.deepEqual(names('0:00 인트로\n0:35 온량\n03:10 서울숲\n1:02:03 대림창고'), ['온량', '서울숲', '대림창고']);
  A.deepEqual(names('온량\n서울숲'), ['온량', '서울숲']); A.deepEqual(names('온량, 서울숲'), ['온량', '서울숲']);
});
test('장소를 적은 글이 아니면 짐작하지 않는다', () => {
  for (const t of ['', null, '오늘은 남자친구와 성수동에 다녀왔는데 날씨가 정말 좋아서 하루 종일 걸었어요', 'https://youtu.be/abcdefghijk', '#성수 #데이트']) A.deepEqual(C.read(t), []);
});
test('지도에서 찾은 곳만 차례대로 넣고, 못 찾은 곳은 따로 알린다', async () => {
  const DB = { 온량: [{ name: '온량', lat: 37.546, lng: 127.044 }], 스타벅스: [{ name: '스타벅스 부산점', lat: 35.1, lng: 129 }, { name: '스타벅스 성수점', lat: 37.545, lng: 127.05 }], 없는집: [{ name: '전혀 다른 곳', lat: 37.5, lng: 127 }] };
  const s = async q => DB[q] || [], L = ['스타벅스', '온량', '없는집'].map(name => ({ name, addr: '' })), r = await C.locate(L, s);
  A.deepEqual(r.stops.map(x => x.name), ['스타벅스 성수점', '온량']); A.deepEqual(r.miss, ['없는집']);
  const q = await C.locate([L[0]], s); A.equal(q.stops.length, 0); A.equal(q.ask[0].list.length, 2);
  A.deepEqual((await C.locate([L[1]], s, [35.1, 129])).miss, ['온량']); A.deepEqual((await C.locate([L[1]], () => Promise.reject(Error()))).miss, ['온량']);
});
test('관광공사 코스는 가까운 것만', () => {
  const D = { list: [[1, '성수 한 바퀴', [[2, '서울숲', 37.544, 127.037, 'date'], [3, '온량', 37.546, 127.044, 'food']]], [4, '부산', [[5, '광안리', 35.15, 129.11, 'date'], [6, '민락', 35.15, 129.12, 'date']]]] };
  const r = C.near(D, [37.5444, 127.0374]); A.equal(r.length, 1); A.equal(r[0].stops[1].name, '온량'); A.deepEqual(C.near(null, [1, 2]), []); A.deepEqual(C.near(D, null), []);
});
