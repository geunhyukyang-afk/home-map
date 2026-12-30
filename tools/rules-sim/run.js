// 가보니 Firestore 규칙 시뮬레이션 (에뮬레이터 REST + 가짜 로그인 토큰)
// 실행: java -jar cloud-firestore-emulator-v1.19.4.jar --host 127.0.0.1 --port 8080 --project_id geunhyuk-4271a --rules app/firestore.rules
//       node tools/rules-sim/run.js
// 준비·확인 항목은 같은 폴더 README.md 참고. 에뮬레이터가 127.0.0.1:8080 에서 돌고 있어야 한다.
'use strict';
const http = require('http');
const P = 'geunhyuk-4271a';
const HOST = process.env.FS_EMU_HOST || '127.0.0.1', PORT = +(process.env.FS_EMU_PORT || 8080);
const BASE = '/v1/projects/' + P + '/databases/(default)/documents';
const DOC = 'projects/' + P + '/databases/(default)/documents/';

function token(uid) {
  const h = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const p = Buffer.from(JSON.stringify({
    iss: 'https://securetoken.google.com/' + P, aud: P, auth_time: now, user_id: uid, sub: uid, iat: now,
    exp: now + 3600, firebase: { identities: {}, sign_in_provider: 'password' }
  })).toString('base64url');
  return h + '.' + p + '.';
}
function req(method, url, body, auth) {
  return new Promise((ok, no) => {
    const r = http.request({
      host: HOST, port: PORT, method, path: url,
      headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth } : {}) }
    }, res => {
      let d = ''; res.on('data', c => d += c); res.on('end', () => {
        let j = null; try { j = JSON.parse(d); } catch {}
        ok({ status: res.statusCode, body: d, json: j });
      });
    });
    r.on('error', no);
    if (body !== undefined) r.write(JSON.stringify(body));
    r.end();
  });
}
const enc = v => {
  if (v === null) return { nullValue: null };
  if (typeof v === 'string') return { stringValue: v };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  if (v && v.__ts !== undefined) return { timestampValue: new Date(v.__ts).toISOString() };
  if (v && v.__unix !== undefined) return { timestampValue: new Date(v.__unix * 1000).toISOString() };
  if (typeof v === 'object') return { mapValue: { fields: encMap(v) } };
  throw new Error('enc ' + typeof v);
};
const encMap = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, enc(v)]));
const admin = 'owner';
const as = who => (who === 'owner' ? 'owner' : who ? token(who) : undefined);
const docPath = p => BASE + '/' + p;
const fullName = p => DOC + p;

async function setDoc(p, fields, who) { // overwrite (create or replace)
  const r = await req('PATCH', docPath(p), { fields: encMap(fields) }, as(who));
  return r.status;
}
async function delDoc(p, who) {
  const r = await req('DELETE', docPath(p), undefined, as(who));
  return r.status;
}
async function getDoc(p, who) {
  const r = await req('GET', docPath(p), undefined, as(who));
  return r.status;
}
async function commit(writes, who) { // writes: [{update:{path, fields, mask?}, transforms?} | {delete:path}]
  const w = writes.map(x => {
    if (x.delete) return { delete: fullName(x.delete) };
    const o = { update: { name: fullName(x.update.path), fields: encMap(x.update.fields || {}) } };
    if (x.update.mask) o.updateMask = { fieldPaths: x.update.mask };
    if (x.transforms) o.updateTransforms = x.transforms;
    return o;
  });
  const r = await req('POST', BASE + ':commit', { writes: w }, as(who));
  return r.status;
}
async function query(parentPath, sq, who) { // parentPath ''이면 데이터베이스 뿌리(컬렉션 쿼리), 'couples/c1'이면 그 문서 아래 하위 컬렉션
  const url = parentPath ? docPath(parentPath) + ':runQuery' : BASE + ':runQuery';
  const r = await req('POST', url, { structuredQuery: sq }, as(who));
  return r.status;
}

const results = [];
function check(name, cond, extra) {
  results.push({ name, ok: !!cond, extra });
  console.log((cond ? '  ok  ' : '  FAIL') + '  ' + name + (cond || !extra ? '' : '   -> ' + extra));
}

async function main() {
  const now = Date.now();
  const nowS = Math.floor(now / 1000);
  // ── 준비(관리자) ──
  await setDoc('users/alice', { cid: 'c1' }, admin);
  await setDoc('users/bob', { cid: 'c1' }, admin);
  await setDoc('users/carol', { cid: 'c2' }, admin);
  await setDoc('couples/c1', { members: ['alice', 'bob'], names: { alice: '앨리스', bob: '밥' } }, admin);
  await setDoc('couples/c2', { members: ['carol'], names: { carol: '캐롤' } }, admin);
  const srcNote = {
    uid: 'alice', item: 'us', text: '맛집이에요', pics: ['abcdef123456'], rt: 4.5, place: '123456', alias: '가게',
    ps: 'kakao', ok: { alice: true, bob: true }, at: { __ts: now }
  };
  await setDoc('couples/c1/comments/p1', srcNote, admin);
  await setDoc('couples/c1/pics/abcdef123456', { uid: 'alice', note: 'p1', d: 'data:image/jpeg;base64,AAAA' }, admin);
  await setDoc('private/bob/d/spend', { ms: { a: 1 } }, admin);
  await setDoc('pub/notice', { t: '공지', on: 1 }, admin);
  await setDoc('people/alice', { nick: '앨리스', at: { __ts: now } }, admin);
  await setDoc('config/admins', { uids: ['admin1'] }, admin);
  await setDoc('config/roles', { who: { staff1: { g: '운영', p: ['reports'] } } }, admin);
  await setDoc('posts/keep', { uid: 'alice', on: now - 1000, uo: 'alice_' + (now - 1000), pk: '', at: { __ts: now }, text: 't', place: '', pics: ['abcdef123456'], rt: 4 }, admin);

  // ── 1. 비로그인 차단 ──
  check('비로그인 pub/notice 읽기 차단', await getDoc('pub/notice', null) === 403);
  check('비로그인 posts 읽기 차단', await getDoc('posts/keep', null) === 403);
  check('비로그인 게시글 목록 쿼리 차단', await query('', { from: [{ collectionId: 'posts' }], where: { fieldFilter: { field: { fieldPath: 'on' }, op: 'GREATER_THAN', value: enc(0) } }, limit: 30 }, null) === 403);
  check('비로그인 reports 만들기 차단', await setDoc('reports/anon1', { text: 'x', at: now }, null) === 403);
  check('비로그인 couples 읽기 차단', await getDoc('couples/c1', null) === 403);

  // ── 2. 남의 개인 자료 차단 ──
  check('남의 private 읽기 차단', await getDoc('private/bob/d/spend', 'alice') === 403);
  check('내 private 읽기 허용', await getDoc('private/bob/d/spend', 'bob') === 200);
  check('남의 users 문서 차단', await getDoc('users/bob', 'alice') === 403);
  check('내 users 문서 허용', await getDoc('users/bob', 'bob') === 200);
  check('남의 커플 공간 차단(carol→c1)', await getDoc('couples/c1', 'carol') === 403);
  check('커플 구성원 허용(alice→c1)', await getDoc('couples/c1', 'alice') === 200);
  check('남의 커플 기록 목록 차단(carol→c1/comments)', await query('couples/c1', { from: [{ collectionId: 'comments' }] }, 'carol') === 403);
  // 위 쿼리는 경로가 달라 실패할 수 있으니 부모 경로에서 다시 확인
  check('남의 커플 기록 읽기 차단(carol→p1)', await getDoc('couples/c1/comments/p1', 'carol') === 403);
  check('구성원 기록 읽기 허용(alice→p1)', await getDoc('couples/c1/comments/p1', 'alice') === 200);
  check('남의 stats 차단', await setDoc('stats/bob', { x: 1 }, admin) === 200 && await getDoc('stats/bob', 'alice') === 403);
  check('내 stats 허용', await setDoc('stats/alice', { x: 1 }, 'alice') === 200);
  check('남의 stats 쓰기 차단', await setDoc('stats/bob', { x: 2 }, 'alice') === 403);
  check('남의 band 쓰기 차단(carol→c1)', await setDoc('band/c1', { x: 1 }, 'carol') === 403);
  check('남의 blocked 만들기 차단', await setDoc('blocked/bob', { at: now }, 'alice') === 403);
  check('config/admins 비관리자 읽기 차단', await getDoc('config/admins', 'alice') === 403);
  check('config/admins 비관리자 쓰기 차단', await setDoc('config/admins', { uids: ['alice'] }, 'alice') === 403);
  check('config/roles 비관리자 읽기 차단', await getDoc('config/roles', 'alice') === 403);
  check('audit 비관리자 쓰기 차단', await setDoc('audit/a1', { by: 'alice', at: now, k: 'x', f: 'y' }, 'alice') === 403);
  check('정지 권한 없는 사용자 blocked 만들기 차단', await setDoc('blocked/carol', { at: now }, 'alice') === 403);

  // ── 3. 커플 기록 쓰기 규칙 ──
  check('내 이름으로 기록 만들기 허용', await setDoc('couples/c1/comments/p2', { uid: 'alice', item: 'us', text: '둘째', pics: [], rt: 4, at: { __ts: now }, ok: { alice: true } }, 'alice') === 200);
  check('남의 이름으로 기록 만들기 차단', await setDoc('couples/c1/comments/p3', { uid: 'bob', item: 'us', text: '사칭', pics: [], rt: 4, at: { __ts: now }, ok: { bob: true } }, 'alice') === 403);
  check('남의 커플에 기록 만들기 차단', await setDoc('couples/c1/comments/p4', { uid: 'carol', item: 'us', text: '침입', pics: [], rt: 4, at: { __ts: now }, ok: { carol: true } }, 'carol') === 403);
  check('상대 동의(ok) 바꾸기 허용', await commit([{ update: { path: 'couples/c1/comments/p1', fields: { ok: { alice: true, bob: false } }, mask: ['ok'] } }], 'bob') === 200);
  check('상대가 글 내용 바꾸기 차단', await commit([{ update: { path: 'couples/c1/comments/p1', fields: { text: '바꿈' }, mask: ['text'] } }], 'bob') === 403);
  await setDoc('couples/c1/comments/p1', srcNote, admin); // 되돌리기

  // ── 4. 공개 글(피드) ──
  const on = now - 5000;
  const post = { uid: 'alice', text: '맛집이에요', place: '가게', pics: ['abcdef123456'], rt: 4.5, pid: '123456', pk: '123456_' + on, on, uo: 'alice_' + on, cat: '', stops: [] };
  {
    const r = await commit([{ update: { path: 'posts/p1', fields: post }, transforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }], 'alice');
    check('내 기록을 공개 글로 올리기 허용', r === 200, r);
  }
  check('남의 이름으로 공개 글 올리기 차단', await commit([{ update: { path: 'posts/p2', fields: { ...post, uid: 'bob' } }, transforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }], 'alice') === 403);
  await setDoc('postpics/abcdef123456', { uid: 'alice', post: 'p1', d: 'data:image/jpeg;base64,AAAA' }, admin);
  check('기록에 없는 장소 번호 붙이기 차단', await commit([{ update: { path: 'posts/p3', fields: { ...post, pid: '999999', pk: '999999_' + on } }, transforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }], 'alice') === 403);
  check('로그인한 사용자 공개 글 읽기 허용', await getDoc('posts/p1', 'carol') === 200);
  check('공개 글 목록(추천) 쿼리 허용', await query('', {
    from: [{ collectionId: 'posts' }], where: { fieldFilter: { field: { fieldPath: 'on' }, op: 'GREATER_THAN', value: enc(0) } },
    orderBy: [{ field: { fieldPath: 'on' }, direction: 'DESCENDING' }], limit: 30
  }, 'carol') === 200);
  check('사람별 글 목록(uo) 쿼리 허용', await query('', {
    from: [{ collectionId: 'posts' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'uo' }, op: 'GREATER_THAN_OR_EQUAL', value: enc('alice_') } },
      { fieldFilter: { field: { fieldPath: 'uo' }, op: 'LESS_THAN', value: enc('alice_~') } }
    ] } }, orderBy: [{ field: { fieldPath: 'uo' }, direction: 'DESCENDING' }], limit: 10
  }, 'carol') === 200);
  check('내 글 목록(uid) 쿼리 허용', await query('', {
    from: [{ collectionId: 'posts' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: enc('alice') } }, limit: 30
  }, 'alice') === 200);
  check('남의 글 목록(uid) 쿼리 차단', await query('', {
    from: [{ collectionId: 'posts' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: enc('bob') } }, limit: 30
  }, 'alice') === 403);
  check('장소별 글 목록(pk) 쿼리 허용', await query('', {
    from: [{ collectionId: 'posts' }], where: { compositeFilter: { op: 'AND', filters: [
      { fieldFilter: { field: { fieldPath: 'pk' }, op: 'GREATER_THAN_OR_EQUAL', value: enc('123456_') } },
      { fieldFilter: { field: { fieldPath: 'pk' }, op: 'LESS_THAN', value: enc('123456_~') } }
    ] } }, orderBy: [{ field: { fieldPath: 'pk' }, direction: 'DESCENDING' }], limit: 30
  }, 'carol') === 200);
  check('공개 사진 읽기 허용', await getDoc('postpics/abcdef123456', 'carol') === 200);
  check('공개 사진 남의 이름으로 붙이기 차단', await setDoc('postpics/zzzzzz999999', { uid: 'carol', post: 'p1', d: 'data:image/jpeg;base64,AAAA' }, 'carol') === 403);
  check('신고 이유/글 작성자가 아니면 신고 글만으로 내리기 차단', await commit([{ update: { path: 'posts/p1', fields: { on: 0, uo: '', pk: '' }, mask: ['on', 'uo', 'pk'] } }], 'carol') === 403);
  // 신고(now) → 바로 가림
  {
    const r = await commit([
      { update: { path: 'flags/p1_carol', fields: { by: 'carol', post: 'p1', k: 'now', why: '내 사진이나 얼굴을 허락 없이 사용', at: { __ts: now } } } },
      { update: { path: 'posts/p1', fields: { on: 0, uo: '', pk: '' }, mask: ['on', 'uo', 'pk'] } }
    ], 'carol');
    check('신고(now)와 즉시 가림 한 묶음 허용', r === 200, r);
  }
  check('가려진 글 남에게 안 보임', await getDoc('posts/p1', 'carol') === 403);
  check('가려진 글 작성자는 봄', await getDoc('posts/p1', 'alice') === 200);
  check('가려진 글 목록에서 빠짐(쿼리 허용)', await query('', {
    from: [{ collectionId: 'posts' }], where: { fieldFilter: { field: { fieldPath: 'on' }, op: 'GREATER_THAN', value: enc(0) } }, limit: 30
  }, 'carol') === 200);
  check('신고 문서 id 형식 틀리면 차단', await setDoc('flags/whatever', { by: 'carol', post: 'p1', k: 'etc', why: '광고', at: { __ts: now } }, 'carol') === 403);
  check('남 이름으로 신고 차단', await setDoc('flags/keep_bob', { by: 'bob', post: 'keep', k: 'etc', why: '광고', at: { __ts: now } }, 'carol') === 403);
  check('없는 글에 신고 만들기 차단', await setDoc('flags/nope_carol', { by: 'carol', post: 'nope', k: 'etc', why: '광고', at: { __ts: now } }, 'carol') === 403);
  check('신고 목록(by) 쿼리 허용', await query('', { from: [{ collectionId: 'flags' }], where: { fieldFilter: { field: { fieldPath: 'by' }, op: 'EQUAL', value: enc('carol') } } }, 'carol') === 200);
  check('운영진(reports 권한) 가려진 글 읽기 허용', await getDoc('posts/p1', 'staff1') === 200);
  check('운영진 가린 글 다시 보이기 허용', await commit([{ update: { path: 'posts/p1', fields: { on, uo: 'alice_' + on, pk: '123456_' + on }, mask: ['on', 'uo', 'pk'] } }], 'staff1') === 200);
  check('일반 사용자 가려진 글 되돌리기 차단', await commit([{ update: { path: 'posts/p1', fields: { on: 0, uo: '', pk: '' }, mask: ['on', 'uo', 'pk'] } }], 'bob') === 403);
  check('일반 사용자 다른 사람 글 지우기 차단', await delDoc('posts/p1', 'carol') === 403);

  // ── 5. 팔로우/막기/별명/문의 ──
  check('팔로우 만들기 허용', await setDoc('follows/carol_alice', { by: 'carol', to: 'alice', at: { __ts: now } }, 'carol') === 200);
  check('팔로우 목록(by) 쿼리 허용', await query('', { from: [{ collectionId: 'follows' }], where: { fieldFilter: { field: { fieldPath: 'by' }, op: 'EQUAL', value: enc('carol') } } }, 'carol') === 200);
  check('팔로우 목록(to) 쿼리 허용', await query('', { from: [{ collectionId: 'follows' }], where: { fieldFilter: { field: { fieldPath: 'to' }, op: 'EQUAL', value: enc('alice') } } }, 'alice') === 200);
  check('남을 팔로우한 사람들 세어 보기 차단', await query('', { from: [{ collectionId: 'follows' }], where: { fieldFilter: { field: { fieldPath: 'to' }, op: 'EQUAL', value: enc('alice') } } }, 'bob') === 403);
  check('남의 팔로우 엿보기(남의 것 문서 id) 차단', await getDoc('follows/carol_alice', 'bob') === 403);
  check('막기 만들기 허용', await setDoc('walls/carol_bob', { by: 'carol', to: 'bob', at: { __ts: now } }, 'carol') === 200);
  check('별명 읽기 허용(로그인)', await getDoc('people/alice', 'carol') === 200);
  check('별명 목록 차단', await query('', { from: [{ collectionId: 'people' }] }, 'carol') === 403);
  check('별명 1자 만들기 차단', await setDoc('people/carol', { nick: '캐', at: { __ts: now } }, 'carol') === 403);
  check('별명 만들기 허용', await setDoc('people/carol', { nick: '캐롤', at: { __ts: now } }, 'carol') === 200);
  check('문의(내 uid) 만들기 허용', await setDoc('reports/r_carol', { text: '문의', uid: 'carol', at: now, st: 'wait' }, 'carol') === 200);
  check('문의 내가 보기 허용', await getDoc('reports/r_carol', 'carol') === 200);
  check('문의 남이 보기 차단', await getDoc('reports/r_carol', 'alice') === 403);
  check('남의 uid 사칭 문의 만들기 차단', await setDoc('reports/r_spoof', { text: '사칭', uid: 'alice', at: now, st: 'wait' }, 'carol') === 403);
  check('uid 없는 문의(앱 기록형) 만들기 허용', await setDoc('reports/ad_1', { ad: 'x', day: 'd', v: 1, c: 0, at: now }, 'carol') === 200);
  check('이미 처리된 상태로 문의 만들기 차단', await setDoc('reports/r_done', { text: 'x', uid: 'carol', at: now, st: 'done' }, 'carol') === 403);
  check('초대 코드 만들기 허용', await commit([{ update: { path: 'codes/inv1', fields: { owner: 'carol', cid: 'c2' } }, transforms: [{ fieldPath: 'issuedAt', setToServerValue: 'REQUEST_TIME' }] }], 'carol') === 200);

  // ── 6. 연결(초대번호)과 나가기 ──
  await setDoc('users/dave', { cid: 'c3' }, admin);
  await setDoc('couples/c3', { members: ['dave'], names: { dave: '데이브' } }, admin);
  await setDoc('users/erin', { cid: 'c4' }, admin);
  await setDoc('couples/c4', { members: ['erin'], names: { erin: '에린' } }, admin);
  check('구성원이 남을 끼워 넣기 차단', await commit([{ update: { path: 'couples/c1', fields: { members: ['alice', 'bob', 'carol'] }, mask: ['members'] } }], 'alice') === 403);
  check('초대번호 없이 남의 공간에 들어가기 차단', await commit([{ update: { path: 'couples/c3', fields: { members: ['dave', 'erin'] }, mask: ['members'] } }], 'erin') === 403);
  {
    const r0 = await commit([{ update: { path: 'codes/inv3', fields: { owner: 'dave', cid: 'c3' } }, transforms: [{ fieldPath: 'issuedAt', setToServerValue: 'REQUEST_TIME' }] }], 'dave');
    const r1 = await commit([
      { update: { path: 'couples/c3', fields: { members: ['dave', 'erin'], names: { dave: '데이브', erin: '에린' }, via: 'inv3' }, mask: ['members', 'names', 'via'] } },
      { delete: 'codes/inv3' }
    ], 'erin');
    check('초대번호로 한 사람만 들어오기 허용', r0 === 200 && r1 === 200, r0 + '/' + r1);
  }
  check('한 번 쓴 초대번호 다시 쓰기 차단', await commit([{ update: { path: 'couples/c4', fields: { members: ['erin', 'carol'], via: 'inv3' }, mask: ['members', 'via'] } }, { delete: 'codes/inv3' }], 'carol') === 403);
  check('구성원이 스스로 나가기 허용', await commit([{ update: { path: 'couples/c1', fields: { members: ['bob'], names: { bob: '밥' } }, mask: ['members', 'names'] } }], 'alice') === 200);

  // ── 취향 게임(taste): 둘 다 끝낸 판만 서로 읽는다 ──
  await setDoc('couples/t1', { members: ['ann', 'ben'], names: {} }, admin);
  {
    const A = 'couples/t1/taste/home/a/ann', B = 'couples/t1/taste/home/a/ben', v = p => ({ p, at: now });
    check('취향: 내 답 쓰기 허용', await setDoc(A, v([0, 0, 1, 1, 0]), 'ann') === 200);
    check('취향: 안 고른 상대는 내 답 읽기 차단', await getDoc(A, 'ben') === 403);
    check('취향: 답 목록 한꺼번에 읽기 차단', await query('couples/t1/taste/home', { from: [{ collectionId: 'a' }] }, 'ben') === 403);
    check('취향: 기다리는 동안 내 답 고치기 허용', await setDoc(A, v([1, 0, 1, 1, 0]), 'ann') === 200);
    check('취향: 상대 답 대신 쓰기 차단', await setDoc(B, v([0, 0, 0, 0, 0]), 'ann') === 403);
    check('취향: 다섯 개가 아닌 답 차단', await setDoc(B, v([0]), 'ben') === 403);
    check('취향: 상대도 답 쓰기 허용', await setDoc(B, v([0, 1, 1, 1, 0]), 'ben') === 200);
    check('취향: 둘 다 끝나면 서로 읽기 허용', await getDoc(A, 'ben') === 200 && await getDoc(B, 'ann') === 200);
    check('취향: 열린 뒤 답 바꾸기 차단', await setDoc(A, v([0, 1, 1, 1, 0]), 'ann') === 403);
    check('취향: 다른 판은 아직 안 보임', await setDoc('couples/t1/taste/date/a/ann', v([0, 0, 0, 0, 0]), 'ann') === 200 && await getDoc('couples/t1/taste/date/a/ann', 'ben') === 403);
    check('취향: 남의 커플 읽기 차단', await getDoc(A, 'carol') === 403);
    check('취향: 끝냈다는 표시는 둘이 읽기 허용', await setDoc('couples/t1/tasteon/ann', { on: { home: now }, to: { home: 'ben' } }, 'ann') === 200 && await getDoc('couples/t1/tasteon/ann', 'ben') === 200);
    check('취향: 내 답 지우기 허용, 상대 답 지우기 차단', await delDoc(B, 'ann') === 403 && await delDoc(A, 'ann') === 200);
  }

  check('남이 내 팔로워 빼기 차단', await delDoc('follows/carol_alice', 'bob') === 403);
  check('내 팔로워 빼기 허용', await delDoc('follows/carol_alice', 'alice') === 200);
  // ── 추천 맛집(picks) ──
  {
  const P1 = { uid: 'alice', k: '서울특별시성동구|초록국수', n: '초록 국수', ar: '서울특별시 성동구', c: 'food', t: '국수', s: '면이 쫄깃해요', r: 1, on: 1 }, pid = 'picks/alice_' + encodeURIComponent(P1.k);
  const pc = 'picks/alice_' + P1.k, nope = async o => { const v = { ...P1, ...o }; return await setDoc('picks/' + v.uid + '_' + encodeURIComponent(v.k), v, 'alice') === 403; };
  const eq = (c, f, v) => ({ from: [{ collectionId: c }], where: { fieldFilter: { field: { fieldPath: f }, op: 'EQUAL', value: enc(v) } } });
  const both = (f, v) => ({ from: [{ collectionId: 'picks' }], where: { compositeFilter: { op: 'AND', filters: [[f, v], ['on', 1]].map(([k, x]) => ({ fieldFilter: { field: { fieldPath: k }, op: 'EQUAL', value: enc(x) } })) } } });
  const stampDay = (u, n, k, ago) => ago ? [{ update: { path: 'pickday/' + u, fields: { n, k, at: { __ts: new Date(Date.now() - ago).toISOString() } } } }] : [{ update: { path: 'pickday/' + u, fields: { n, k } }, transforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }];
  const rec = (n, name) => { const k = '서울특별시성동구|' + name; return commit([...stampDay('alice', n, k), { update: { path: 'picks/alice_' + k, fields: { ...P1, n: name, k } } }], 'alice'); };
  check('센 수 없이 새 추천 올리기 차단', await setDoc(pid, P1, 'alice') === 403);
  check('추천 올리기 허용', await commit([...stampDay('alice', 1, P1.k), { update: { path: pc, fields: P1 } }], 'alice') === 200);
  check('이미 추천한 곳 한마디 고치기는 세지 않음', await setDoc(pid, { ...P1, s: '국물도 좋아요' }, 'alice') === 200 && await setDoc(pid, P1, 'alice') === 200);
  check('센 수를 건너뛰거나 되돌리기 차단', await rec(1, '둘') === 403 && await rec(3, '둘') === 403);
  check('한 번 세고 두 곳 올리기 차단', await commit([...stampDay('alice', 2, '서울특별시성동구|둘'), ...['둘', '셋'].map(n => ({ update: { path: 'picks/alice_서울특별시성동구|' + n, fields: { ...P1, n, k: '서울특별시성동구|' + n } } }))], 'alice') === 403);
  { let good = 0; for (let i = 2; i <= 10; i++) good += await rec(i, '곳' + i) === 200; check('하루 열 곳까지 허용, 열한 곳째 차단', good === 9 && await rec(11, '곳11') === 403); }
  check('같은 날 센 수 지우기 차단, 남이 읽기 차단', await delDoc('pickday/alice', 'alice') === 403 && await getDoc('pickday/alice', 'bob') === 403 && await getDoc('pickday/alice', 'alice') === 200);
  await commit(stampDay('alice', 10, 'x', 26 * 36e5), admin);
  check('날이 바뀌면 다시 한 곳부터', await rec(11, '곳11') === 403 && await rec(1, '곳11') === 200);
  check('별명 없는 사람 추천 차단', await commit([...stampDay('bob', 1, P1.k), { update: { path: 'picks/bob_' + P1.k, fields: { ...P1, uid: 'bob' } } }], 'bob') === 403 && await setDoc('picks/bob_' + encodeURIComponent(P1.k), { ...P1, uid: 'bob', r: 0, s: '' }, 'bob') === 403);
  check('남의 이름으로 추천 차단', await nope({ uid: 'carol' }));
  check('간 날·좌표·사진 같은 다른 칸 차단', await nope({ at: 1 }) && await nope({ lat: 37.5 }) && await nope({ pics: ['a'] }));
  check('가게 이름과 다른 번호로 두 번 올리기 차단', await nope({ k: P1.k + '2', r: 0, s: '' }));
  check('한마디에 링크·전화 차단', await nope({ s: 'https://x.kr' }) && await nope({ s: '010-1234-5678 전화' }) && await nope({ s: '가'.repeat(41) }));
  check('추천이 아닌 곳에 한마디 차단', await nope({ r: 0 }));
  check('음식점·카페 아닌 종류와 이상한 동네 차단', await nope({ c: 'home' }) && await nope({ ar: '서울' , k: '서울|초록국수', r: 0, s: '' }));
  check('비로그인 추천 읽기 차단', await getDoc(pid, null) === 403);
  check('동네별·사람별 추천 쿼리 허용', await query('', both('ar', P1.ar), 'carol') === 200 && await query('', both('uid', 'alice'), 'carol') === 200);
  check('가려진 것까지 달라는 쿼리 차단', await query('', eq('picks', 'ar', P1.ar), 'carol') === 403);
  check('내 추천 모두 보기 허용', await query('', eq('picks', 'uid', 'alice'), 'alice') === 200);
  check('남의 추천 지우기·고치기 차단', await delDoc(pid, 'carol') === 403 && await commit([{ update: { path: pc, fields: { s: 'x' }, mask: ['s'] } }], 'carol') === 403);
  const flag = (k, extra) => commit([{ update: { path: 'pickflags/alice_' + P1.k + '_carol', fields: { by: 'carol', pick: 'alice_' + P1.k, k, why: 'x', at: { __ts: now } } } }, ...extra], 'carol');
  const hide = [{ update: { path: 'pickhold/alice_' + P1.k, fields: { uid: 'alice' } } }, { update: { path: pc, fields: { on: 0 }, mask: ['on'] } }];
  check('신고 없이 가리기 차단', await commit(hide, 'carol') === 403);
  check('광고 신고로 모두에게 가리기 차단', await flag('etc', hide) === 403);
  {
    const n = '곳2', k = '서울특별시성동구|' + n, id = 'alice_' + k, by = [];
    const ad = (u, over, hid) => commit([{ update: { path: 'pickflags/' + id + '_' + u, fields: { by: u, pick: id, k: 'ad', why: '광고', at: { __ts: now } } } }, { update: { path: 'pickads/' + id, fields: { by: over || [...by, u] } } },
      ...(hid ? [{ update: { path: 'pickhold/' + id, fields: { uid: over === 0 ? u : 'alice' } } }, { update: { path: 'picks/' + id, fields: { on: 0 }, mask: ['on'] } }] : [])], u);
    check('광고 첫 신고로 가리기 차단, 신고만은 허용', await ad('bob', null, 1) === 403 && await ad('bob') === 200); by.push('bob');
    check('광고 신고에 남의 번호 끼워 넣기 차단', await ad('carol', ['bob', 'carol', 'dave'], 1) === 403 && await ad('carol', ['bob', 'dave'], 0) === 403);
    check('신고 없이 신고한 사람 수만 늘리기 차단', await commit([{ update: { path: 'pickads/' + id, fields: { by: ['bob', 'carol'] } } }], 'carol') === 403);
    check('같은 사람이 광고로 두 번 신고 차단', await ad('bob', ['bob', 'bob']) === 403);
    check('광고 두 번째 신고', await ad('carol', null, 1) === 403 && await ad('carol') === 200); by.push('carol');
    check('광고 세 번째 신고로 모두에게 가리기 허용', await ad('dave', null, 1) === 200 && await getDoc('picks/' + encodeURIComponent(id), 'bob') === 403);
    check('광고 신고한 사람 목록은 관리자만', await getDoc('pickads/' + encodeURIComponent(id), 'dave') === 403 && await getDoc('pickads/' + encodeURIComponent(id), admin) === 200);
  }
  check('개인 정보 신고와 가리기 한 묶음 허용', await flag('now', hide) === 200);
  check('가려진 추천 남이 읽기 차단, 본인 허용', await getDoc(pid, 'bob') === 403 && await getDoc(pid, 'alice') === 200);
  check('가려진 추천 본인이 되살리기 차단', await setDoc(pid, P1, 'alice') === 403);
  check('본인이 내리기 허용, 지웠다 다시 올리기 차단', await delDoc(pid, 'alice') === 200 && await setDoc(pid, { ...P1, r: 0, s: '' }, 'alice') === 403);
  check('없는 추천 신고 차단', await setDoc('pickflags/' + encodeURIComponent('alice_없음_carol'), { by: 'carol', pick: 'alice_없음', k: 'etc', why: '', at: { __ts: now } }, 'carol') === 403);
  check('추천 열다섯 곳 한 묶음 허용', await commit(Array.from({ length: 15 }, (_, i) => { const n = '가게' + i, k = '서울특별시성동구|' + n; return { update: { path: 'picks/alice_' + k, fields: { ...P1, n, k, s: '', r: 0 } } }; }), 'alice') === 200);
  {
    const h = 'pickhold/alice_' + P1.k, H = 'pickhold/' + encodeURIComponent('alice_' + P1.k), mineH = { from: [{ collectionId: 'pickhold' }], where: { fieldFilter: { field: { fieldPath: 'uid' }, op: 'EQUAL', value: enc('alice') } } };
    check('가려진 표시: 본인은 보기만, 남은 못 봄', await query('', mineH, 'alice') === 200 && await query('', mineH, 'carol') === 403);
    check('가려진 표시를 본인이 그냥 지우기 차단', await delDoc(H, 'alice') === 403);
    await setDoc('users/alice2', { a: 1 }, admin);
    await setDoc('picks/alice2_x', { ...P1, uid: 'alice2' }, admin); await setDoc('pickhold/alice2_x', { uid: 'alice2' }, admin);
    check('계정을 지울 때는 가려진 표시도 함께 지움', await commit([{ delete: 'pickhold/alice2_x' }, { delete: 'users/alice2' }], 'alice2') === 200);
  }
  }

  // ── 6-1. 나만의 맛집(app/my-spot.js): 문의함에 넣고, 관리자가 pub/myspots에 올린 것만 모두에게 보인다 ──
  {
    const S = { kind: 'spot', uid: 'alice', at: now, st: 'wait', spot: { n: '시험 식당', k: '한식', s: '', ll: [37.5, 127.1] } }, mineQ = u => ({ from: [{ collectionId: 'reports' }], where: { compositeFilter: { op: 'AND', filters: [['uid', u], ['kind', 'spot']].map(([k, v]) => ({ fieldFilter: { field: { fieldPath: k }, op: 'EQUAL', value: enc(v) } })) } } }), allQ = { from: [{ collectionId: 'reports' }], where: { fieldFilter: { field: { fieldPath: 'kind' }, op: 'EQUAL', value: enc('spot') } } };
    check('나만의 맛집 올리기 허용(기다림)', await setDoc('reports/spot1', S, 'alice') === 200);
    check('올릴 때 스스로 승인 상태로 넣기 차단', await setDoc('reports/spot2', { ...S, st: 'done' }, 'alice') === 403);
    check('올린 뒤 스스로 승인 상태로 바꾸기 차단', await commit([{ update: { path: 'reports/spot1', fields: { st: 'done' }, mask: ['st'] } }], 'alice') === 403);
    check('승인 전: 본인과 관리자는 보고, 남과 연결한 상대와 비로그인은 못 봄', await getDoc('reports/spot1', 'alice') === 200 && await getDoc('reports/spot1', 'admin1') === 200 && await getDoc('reports/spot1', 'carol') === 403 && await getDoc('reports/spot1', 'bob') === 403 && await getDoc('reports/spot1', null) === 403);
    check('승인 전 목록: 내 것만 묻기 허용, 남의 것과 모두 묻기 차단', await query('', mineQ('alice'), 'alice') === 200 && await query('', mineQ('alice'), 'carol') === 403 && await query('', allQ, 'carol') === 403 && await query('', allQ, 'admin1') === 200);
    check('회원과 운영진이 모두에게 보이는 자리에 직접 쓰기 차단', await setDoc('pub/myspots', { L: {} }, 'alice') === 403 && await setDoc('pub/myspots', { L: {} }, 'staff1') === 403 && await setDoc('pub/myspots', { L: {} }, null) === 403);
    check('관리자 승인 허용', await commit([{ update: { path: 'pub/myspots', fields: { L: { spot1: S.spot } } } }, { update: { path: 'reports/spot1', fields: { st: 'done' }, mask: ['st'] } }], 'admin1') === 200);
    check('승인 뒤: 로그인한 사람은 보고, 비로그인은 못 봄. 고치거나 지우기 차단', await getDoc('pub/myspots', 'carol') === 200 && await getDoc('pub/myspots', null) === 403 && await setDoc('pub/myspots', { L: {} }, 'alice') === 403 && await delDoc('pub/myspots', 'alice') === 403);
    check('남이 올린 것 지우기 차단, 본인 허용', await delDoc('reports/spot1', 'carol') === 403 && await delDoc('reports/spot1', 'alice') === 200);
  }

  // ── 7. 운영진 정지 권한(blocked) ──
  await setDoc('config/roles', { who: { staff1: { g: '운영', p: ['reports'] }, stoper: { g: '운영', p: ['stop'] } } }, admin);
  check('정지 권한자 일반 회원 멈춤 허용', await setDoc('blocked/carol', { at: { __ts: now }, by: 'stoper' }, 'stoper') === 200);
  check('정지 권한자 권한 받은 운영진 멈춤 차단', await setDoc('blocked/staff1', { at: { __ts: now } }, 'stoper') === 403);
  check('정지 권한자 관리자 멈춤 차단', await setDoc('blocked/admin1', { at: { __ts: now } }, 'stoper') === 403);
  check('멈춘 회원 새 문의 차단', await setDoc('reports/r_blocked', { text: 'x', uid: 'carol', at: now, st: 'wait' }, 'carol') === 403);
  check('멈춘 회원도 탈퇴 기록은 남김', await setDoc('reports/r_quit', { ev: 'quit', at: now }, 'carol') === 200);

  // ── 결과 ──
  const bad = results.filter(r => !r.ok);
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' 통과');
  if (bad.length) { console.log('실패:'); bad.forEach(b => console.log(' - ' + b.name + (b.extra ? ' (' + b.extra + ')' : ''))); process.exit(1); }
}
main().catch(e => { console.error(e); process.exit(2); });
