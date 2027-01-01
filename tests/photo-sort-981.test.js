// 여러 장 고른 사진을 곳마다 나누고 닮은 사진을 겹친다.
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), path = require('path');
const P = require('../app/photo-sort.js'), R = f => fs.readFileSync(path.join(__dirname, '../app', f), 'utf8');
const T = s => Date.parse(s + ':00+09:00'), look = (k = 0, c = 100) => ({ h: Array.from({ length: 64 }, (_, i) => +(i < k)), C: Array(48).fill(c) });
const ph = (t, o = {}) => ({ t: t && T(t), sharp: 1, ...look(), ...o });

// 찍은 때만 든 작은 사진 머리말을 만든다.
function jpeg(when, { le = true, zone = '', gps = false } = {}) {
  const b = Buffer.alloc(400), u2 = (o, v) => le ? b.writeUInt16LE(v, o) : b.writeUInt16BE(v, o), u4 = (o, v) => le ? b.writeUInt32LE(v, o) : b.writeUInt32BE(v, o), T0 = 12;
  b.writeUInt16BE(0xFFD8, 0); b.writeUInt16BE(0xFFE1, 2); b.writeUInt16BE(390, 4); b.write('Exif', 6); b.write(le ? 'II' : 'MM', T0); u2(T0 + 2, 42); u4(T0 + 4, 8);
  const tag = (o, id, ty, n, v) => { u2(o, id); u2(o + 2, ty); u4(o + 4, n); u4(o + 8, v); };
  u2(T0 + 8, gps ? 2 : 1); tag(T0 + 10, 0x8769, 4, 1, 60); if (gps) tag(T0 + 22, 0x8825, 4, 1, 300);
  u2(T0 + 60, zone ? 2 : 1); tag(T0 + 62, 0x9003, 2, 20, 120); b.write(when + '\0', T0 + 120);
  if (zone) { tag(T0 + 74, 0x9011, 2, 7, 150); b.write(zone + '\0', T0 + 150); }
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}
test('찍은 때를 읽고, 없거나 깨진 사진은 모른다고 한다', () => {
  for (const le of [true, false]) A.equal(P.taken(jpeg('2026:10:03 15:28:00', { le })), T('2026-10-03T15:28'));
  A.equal(P.taken(jpeg('2026:10:03 15:28:00', { zone: '+01:00' })), T('2026-10-03T23:28'));
  A.equal(P.taken(jpeg('0000:00:00 00:00:00')), null);
  A.equal(P.taken(new ArrayBuffer(3)), null); A.equal(P.taken(new Uint8Array([0xFF, 0xD8, 0xFF, 0xE1, 0, 9, 0x45, 0x78, 0x69, 0x66, 0, 0, 1, 2]).buffer), null);
});
test('사진 속 위치는 읽지 않는다', () => {
  const s = R('photo-sort.js'); A.ok(!/0x8825|latitude|GPS/i.test(s)); A.equal(typeof P.taken(jpeg('2026:10:03 15:28:00', { gps: true })), 'number');
});
test('45분 넘게 벌어지면 다른 곳, 날짜 모르는 사진은 맨 끝 한 묶음', () => {
  const S = P.stops([ph('2026-10-03T16:30', look(40)), ph(null), ph('2026-10-03T15:00'), ph('2026-10-03T15:45', look(40)), ph('2026-10-04T10:00'), ph(null)]);
  A.deepEqual(S.map(s => s.P.flat().length), [3, 1, 2]); A.equal(S[2].t, null); A.equal(S[0].t, T('2026-10-03T15:00'));
  const two = P.stops([ph('2026-10-03T15:00'), ph('2026-10-03T15:46')]); A.equal(two.length, 2);
});
test('이어 찍은 닮은 사진만 겹치고 또렷한 것이 앞에 온다. 버리는 사진은 없다', () => {
  const L = [ph('2026-10-03T15:00', { sharp: 3 }), ph('2026-10-03T15:01', { sharp: 9 }), ph('2026-10-03T15:02', look(40)), ph('2026-10-03T15:20')], [s] = P.stops(L);
  A.deepEqual(s.P.map(x => x.length), [2, 1, 1]); A.equal(s.P[0][0].sharp, 9); A.equal(s.P.flat().length, 4);
  A.equal(P.stops([ph(null), ph(null)])[0].P.length, 2, '날짜를 모르면 겹치지 않는다');
});
test('나누기, 합치기, 날짜 바꾸기', () => {
  const [s] = P.stops([ph('2026-10-03T16:59'), ph('2026-10-03T17:18', look(40)), ph('2026-10-03T17:20', look(20, 10))]), [a, b] = P.split(s, 1);
  A.deepEqual([a.P.length, b.P.length, b.t], [1, 2, T('2026-10-03T17:18')]); A.equal(P.split(s, 0).length, 1); A.equal(P.split(s, 3).length, 1);
  const j = P.join({ ...a, name: '공원' }, b); A.equal(j.P.length, 3); A.equal(j.name, '공원');
  A.equal(P.move(j, '2026-09-01').t, T('2026-09-01T16:59')); A.equal(P.move(P.stops([ph(null)])[0], '2026-09-01').t, T('2026-09-01T12:00'));
  A.equal(P.order([{ t: null }, { t: 5 }, { t: 2 }]).map(x => x.t).join(), '2,5,');
});
test('화면 말', () => {
  A.equal(P.hour(T('2026-10-03T00:05')), '오전 12:05'); A.equal(P.hour(T('2026-10-03T15:28')), '오후 3:28');
  A.equal(P.date(T('2026-10-03T15:28'), T('2026-12-01T00:00')), '10월 3일 토요일'); A.equal(P.date(T('2025-08-16T15:28'), T('2026-12-01T00:00')), '2025년 8월 16일 토요일');
  A.equal(P.said(2, 6), '이틀, 여섯 곳을 남겼어요'); A.equal(P.said(1, 1), '한 곳을 남겼어요'); A.equal(P.said(7, 12), '7일, 12곳을 남겼어요');
});
test('새 기록에 단추가 있고, 있던 사진 올리기도 그대로다', () => {
  const c = R('priv/core.js'); A.ok(c.includes('한 번에 정리해서 넣기')); A.ok(c.includes('<b>사진 올리기</b></label>')); A.ok(R('index.html').includes('src="photo-sort.js"')); A.ok(R('sw.js').includes("'photo-sort.js'"));
});
