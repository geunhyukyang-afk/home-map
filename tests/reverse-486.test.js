// v105.486: 역산 안전표(예비비 차감·실제 대출 조건) · 청약 미성년 가입기간(2년+5년) · 저장 구멍 3건(sharedDoc.set 실제 실행) · 이직 초기 안내
// 실행: node --test tests/reverse-486.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../app/sw.js'), 'utf8');
const R = require('../app/reverse.js');
const S = require('../app/sub-score.js');
const L = require('../app/loan.js');

// ── 실제 loan.js offers()에 넣는 사용자 조건 ──
const ctxBase = (over = {}) => Object.assign({
  area: 59, zone: 'cap', sg: '41360', villa: false, office: false, years: 30, first: false, hold: '',
  couple: false, wed: false, deduct: false, people: [{ w: '나', inc: 8000, age: 32, net: 0 }],
  debt: 0, debts: [], bankRate: 5.44, bankNote: '시험', day: '2026-12-26', kids: 0, baby: false
}, over);

// ── 1. 역산 안전표 ──
test('예비비: 총 보유 현금에서 생활비·결혼/가전·이사/인테리어·초도 이자·세금/복비를 먼저 빼고 C를 만든다', () => {
  const c = R.cashForHome({ cash: 23000, life: 1500, wedding: 2500, furniture: 300, move: 1000, firstInterest: 200, taxFee: 700 });
  A.equal(c.cut, 6200);
  A.equal(c.usable, 16800);
  A.deepEqual(c.items.map(i => i.k), ['life', 'wedding', 'furniture', 'move', 'firstInterest', 'taxFee']);
  // 예비비가 현금보다 크면 0 (음수 금액은 0으로 본다)
  A.equal(R.cashForHome({ cash: 1000, life: 5000, wedding: -300 }).usable, 0);
  A.equal(R.cashForHome({ cash: 0, life: 100 }).usable, 0);
});

test('① KB시세별 최대 호가: 고정 70%가 아니라 연봉·지역으로 offers()가 돌린 상품 LTV·한도·방공제를 쓴다', () => {
  // 비규제·연봉 8,000만: 은행 주담대 LTV 70%, %, 첫 5억 구간 방공제 안 뺌(모기지보험 가정) → C=4억, KB 5억 → 4억 + 3.5억 = 7.5억
  const high = ctxBase({ people: [{ w: '나', inc: 8000, age: 32, net: 0 }] });
  const rH = R.maxAskForK(high, 50000, 40000);
  A.equal(rH.o.ltv, 0.7);
  A.ok(rH.o && rH.P >= 50000, '호가가 KB시세보다 높은 보통 구간은 한 번에 C + KB×LTV (P≥K)');
  A.equal(rH.P, 40000 + rH.capK);
  A.equal(rH.capK, rH.o.amt);
  A.equal(rH.loan, rH.capK);
  // KB 5억 × 70% = 3.5억을 넘지 않는다
  A.ok(rH.capK <= 35000);

  // 규제지역(서울) · 연봉 1억(서민·실수요 9천만 초과) → 은행 LTV 40% → 같은 C라도 최대 호가가 훨씬 낮다
  const reg = ctxBase({ zone: 'reg', sg: '11680', people: [{ w: '나', inc: 10000, age: 32, net: 0 }] });
  const rR = R.maxAskForK(reg, 50000, 40000);
  A.equal(rR.o.ltv, 0.4);
  A.ok(rR.P < rH.P, '규제지역 40%는 비규제 70%보다 최대 호가가 낮아야 한다');
  A.ok(rR.capK <= 20000, '5억 × 40% = 2억을 넘지 않는다');
  A.notEqual(rR.P, 40000 + 50000 * 0.7, '고정 70%를 쓰지 않는다');

  // 소득이 낮으면 소득 한도(DSR/DTI)가 LTV보다 먼저 걸려 대출 한도가 줄어든다
  const low = ctxBase({ people: [{ w: '나', inc: 3000, age: 32, net: 0 }] });
  const rL = R.maxAskForK(low, 50000, 40000);
  A.ok(rL.capK < rH.capK, '소득이 낮은 경우가 높은 경우보다 대출 한도가 작다');
  A.ok(rL.P <= rH.P);
  // 대출 한도가 소득 기준으로 정해졌다면 by에 '소득 기준'이 찍힌다
  A.ok(/소득 기준/.test(rL.o.by) || rL.o.by === '상품 최대');

  // 소득이 아예 비어 있으면(0) 대출 없음 — 짐작하지 않는다
  const none = ctxBase({ people: [{ w: '나', inc: 0, age: 32, net: 0 }] });
  const r0 = R.maxAskForK(none, 50000, 40000);
  A.equal(r0.loan, 0);
  A.equal(r0.P, 40000, '연봉이 없으면 대출 0 → 최대 호가 = 내 돈 C');
  A.ok(r0.noLoan || !r0.o);
});

test('② 호가별 최소 필요한 KB시세: 필요 대출 = 호가 − C, 한도 부족이면 현금 +OO 더 필요', () => {
  const ctx = ctxBase(); // 비규제, 연봉 8,000, LTV 70%
  // C=2.5억, 호가 5억 → 필요 대출 2.5억. K×0.7 ≥ 2.5억 → K ≥ 35,715만 → 최소 KB시세 ≈ 3.58억
  const m = R.minKbForP(ctx, 50000, 25000);
  A.equal(m.ok, true);
  A.equal(m.need, 25000);
  A.ok(m.loan >= m.need, '찾은 KB시세에서 대출이 필요 대출 이상이어야 한다');
  const below = R.bestLoan(R.offersAt(ctx, 50000, m.K - 100));
  A.ok(!below || below.amt < m.need, '한 칸(100만) 낮은 KB시세에서는 대출이 필요 대출에 못 미친다');
  A.ok(m.K >= 35700 && m.K <= 36000, '최소 필요 KB시세가 공식(필요 대출 ÷ LTV)과 맞는다: ' + m.K);
  A.equal(m.o.ltv, 0.7);

  // 현금이 충분하면 KB시세가 필요 없다
  const enough = R.minKbForP(ctx, 30000, 35000);
  A.equal(enough.cashEnough, true);
  A.equal(enough.K, 0);

  // 한도 부족: 호가 5억, C 1억 → 필요 대출 4억. 호가 5억을 담보로 인정받아도 최대 대출 3.48억 → 5,200만 부족
  const short = R.minKbForP(ctx, 50000, 10000);
  A.equal(short.ok, false);
  A.equal(short.shortage, short.need - short.cap);
  A.ok(short.shortage > 0);
  A.equal(short.need, 40000);

  // 직접 입력한 호가·KB시세 한 쌍의 계산
  const h = R.houseAt(ctx, 50000, 45000, 25000);
  A.equal(h.ok, true);
  A.equal(h.loan, h.o.amt);
  A.equal(h.gap, 25000 + h.loan - 50000);
  A.equal(h.short, 0);
  const h2 = R.houseAt(ctx, 60000, 40000, 10000);
  A.equal(h2.ok, false);
  A.equal(h2.short, 60000 - 10000 - h2.loan);
});

test('역산 표 구간과 예시 한 줄, 화면 문구', () => {
  A.deepEqual(R.kbRows(0), [35000, 40000, 45000, 50000, 55000, 60000, 65000, 70000]);
  const around = R.kbRows(55000);
  A.equal(around.length, 8);
  A.ok(around.includes(45000) && around.includes(80000), '기준 ±1억 안쪽을 5,000만 간격으로 보여 준다');
  A.ok(R.EXAMPLE.includes('호가 6억 / KB 5억 / LTV 70% → 대출 3.5억 → 집값 현금 2.5억'));
  // 화면에 실제로 붙었는지: 계산기·내 예산 보기·단지/추천 카드
  A.ok(html.includes('<script src="reverse.js"></script>'));
  A.ok(sw.includes("'reverse.js'"));
  A.ok(html.includes('역산 안전표 · 예비비 빼고 계산'));
  A.ok((html.match(/reverseCard\(/g) || []).length >= 3, '계산기·내 예산 보기·단지 상세에 카드가 붙어 있다');
  A.ok(html.includes("data-revopen=\"'+Math.round(c.P||0)+'\"") && html.includes('revMini'), '추천/지도 카드에서 바로 연다');
  A.ok(html.includes('data-revopen'), '추천 카드 단추 처리');
  A.ok(html.includes('연봉·조건을 넣으면 내 실제 대출 한도·LTV 기준으로 역산돼요'), '연봉이 비면 짐작하지 않고 안내한다');
  A.ok(html.includes('대출 한도 부족') && html.includes('현금 '), '한도 부족 안내');
  A.ok(html.includes('최소 필요 KB시세'));
  A.ok(html.includes('생활비 비상금') && html.includes('결혼·가전비') && html.includes('이사·인테리어비') && html.includes('초도 이자'));
  A.ok(html.includes('세금·복비 추정 자동으로 빼기') && html.includes('data-revfill') && html.includes('추천값 넣기'));
  A.ok(html.includes("localStorage.setItem(REVKEY") && html.includes('hc-rev'), '예비비·현금 입력은 기기에 저장');
  A.ok(html.includes('data-rev="tp"') && html.includes('data-rev="tk"'), '호가·KB시세 직접 입력 칸');
  A.ok(html.includes('고정 LTV를 쓰지 않고'));
});

// ── 2. 청약 미성년 가입기간 (주택공급에 관한 규칙 제10조 제6항) ──
test('청약 미성년 가입기간: 2000년생·2015년 가입·2026-12-26 → 11점 (기존 13점 아님)', () => {
  const r = S.acctFor({ join: '2015-01', birth: '2000-01-01', asOf: '2026-12-26' });
  A.ok(r);
  A.equal(r.minorBefore, 24, '2023년까지 미성년 기간은 2년(24개월)만 인정');
  A.equal(r.minor, 24);
  A.equal(r.adult, 95, '성인 기간(2019-01 ~ 2026-12)은 그대로 인정');
  A.equal(r.months, 119);
  A.equal(r.pts, 11);
  // 기존 점수표(가입기간 그대로)로는 13점 — 이게 바뀐 것이다
  A.equal(S.acctPts(143 / 12), 13);
  // 생일이 11월이어도 같은 결과(성인 2019-11 ~ 2026-12 = 85개월)
  const r2 = S.acctFor({ join: '2015-05', birth: '2000-11-04', asOf: '2026-12-26' });
  A.equal(r2.minor, 24);
  A.equal(r2.pts, 11);
});

test('청약 미성년 가입기간: 2024년 이후 미성년 기간은 합산해 5년(60개월)까지만 인정', () => {
  // 2008-06-01생, 2020-01 가입 → 미성년 2020-01~2026-12: 2023년까지 48개월 중 24 + 2024년 이후 35개월 = 59개월
  const a = S.acctFor({ join: '2020-01', birth: '2008-06-01', asOf: '2026-12-26' });
  A.equal(a.minorBefore, 24);
  A.equal(a.minorAfter2024, 35);
  A.equal(a.minor, 59);
  A.equal(a.pts, 6);
  // 2010-01-01생, 2011-01 가입 → 미성년 기간이 길어 60개월에서 잘린다 (기준일 2027-06)
  const b = S.acctFor({ join: '2011-01', birth: '2010-01-01', asOf: '2027-06-01' });
  A.equal(b.minorBefore, 24);
  A.equal(b.minorAfter2024, 41);
  A.equal(b.minor, 60);
  A.equal(b.capped, true);
  // 성인만 있으면 한도와 상관없이 그대로 (1999-05-10생, 2022-03 가입)
  const c = S.acctFor({ join: '2022-03', birth: '1999-05-10', asOf: '2026-12-26' });
  A.equal(c.minor, 0);
  A.equal(c.adult, 57);
  A.equal(c.pts, 6);
  // 기존 점수표 함수는 그대로
  A.equal(S.acctPts(11.9), 13);
  A.equal(S.acctPtsMonths(119), 11);
});

test('청약: 생년월일이 없으면 점수를 확정하지 않고 안내 1줄만 보여 준다', () => {
  A.equal(S.acctFor({ join: '2015-01', asOf: '2026-12-26' }), null);
  A.equal(S.acctFor({ join: '2015-01', birth: '', asOf: '2026-12-26' }), null);
  A.ok(html.includes('생년월일 입력 시 미성년 한도 정확 반영'));
  // 생년월일 없는 경우의 계산기 화면 문구에는 점수 확정 문구가 없다
  const i = html.indexOf('function acctJoinHTML(ym){');
  const block = html.slice(i, html.indexOf('\n}', i) + 2);
  const noBirth = block.slice(block.indexOf('if(!birth)'), block.indexOf('const r=window.HCSubScore'));
  A.ok(!noBirth.includes('청약통장 가점'), '생년월일이 없을 때는 점수를 보여 주지 않는다');
  A.ok(noBirth.includes('생년월일 입력 시 미성년 한도 정확 반영'));
  A.ok(block.includes("→ 청약통장 가점 '+pt+'/17점"), '생년월일이 있으면 인정 가입기간으로 점수를 보여 준다');
  A.ok(html.includes('주택공급에 관한 규칙 제10조 제6항'));
});

// ── 3. 저장 구멍 3건: sharedDoc.set 실제 실행 ──
function makeDb(init) {
  const store = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const refs = new Map();
  const doc = p => { if (!refs.has(p)) refs.set(p, { path: p }); return refs.get(p); };
  async function runTransaction(fn) {
    const backup = new Map([...store].map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
    const tx = {
      async get(ref) { return { exists: store.has(ref.path), data: () => store.has(ref.path) ? JSON.parse(JSON.stringify(store.get(ref.path))) : undefined }; },
      set(ref, data) { store.set(ref.path, JSON.parse(JSON.stringify(data))); },
      delete(ref) { store.delete(ref.path); }
    };
    try { return await fn(tx); }
    catch (e) { store.clear(); backup.forEach((v, k) => store.set(k, v)); throw e; }
  }
  return { store, doc, runTransaction };
}
function loadShared() {
  const a = html.indexOf("  const changeRef=()=>fdb.doc('couples/'+CID+'/changes/current');");
  const b = html.indexOf('  // A file alone is never an account identifier.', a);
  A.ok(a > 0 && b > a, 'sharedDoc 코드 구간을 찾는다');
  const core = html.slice(a, b);
  const s0 = html.indexOf('  function stable(v){');
  const s1 = html.indexOf('  window.hcSaveBlockedSay=k=>saveSay({blocked:k});', s0);
  A.ok(s0 > 0 && s1 > s0);
  const helpers = html.slice(s0, s1) + '\n window.hcSaveBlockedSay=k=>saveSay({blocked:k});';
  const p0 = html.indexOf('  const samePair=(a,b)=>');
  const p1 = html.indexOf('  function pairBackup', p0);
  const same = html.slice(p0, p1);
  return new Function('env', `
    const {fdb,CID,ME,auth,window,FV,act,changed,$i}=env;
    ${same}
    ${helpers}
    ${core}
    return {sharedDoc,setRevision:v=>{revision=v},getRevision:()=>revision};
  `);
}
function harness(init, env = {}) {
  const fdb = makeDb(init);
  const acts = [];
  const window = { hcOwnsDevice: () => true, hcRaw: x => x, hcMyName: () => '나', hcPending: () => {}, reviewPending: false };
  const ME = { uid: 'u1' }, auth = { currentUser: { uid: 'u1' } };
  const envObj = { fdb, CID: 'c1', ME, auth, window, FV: () => ({ serverTimestamp: () => 12345 }), act: (...x) => acts.push(x), changed: () => [1], $i: () => null, ...env };
  const api = loadShared()(envObj);
  // onSnapshot이 하는 일과 같게 revision을 지금 서버 값으로 둔다
  api.setRevision(env.rev != null ? env.rev : (fdb.store.get('couples/c1/profile/couple')?._rev || 0));
  return { fdb, window, api, acts, set: api.sharedDoc.set, doc: p => fdb.store.get(p) };
}
const P0 = () => ({ _rev: 3, who: ['나', '짝꿍'], inc: { '나': 5000, '짝꿍': 4000 }, net: {}, money: { save: 20000, assets: { '나': { 합계: 12000 }, '짝꿍': { 합계: 8000 } }, joint: 0, extra: 0, loanTop: 42000, way: 'amt', pay: 0, plan: '미정', first: true, firstSt: 'y' } });
const draftOf = (prof, over) => Object.assign({ author: 'u2', base: prof._rev, created: 1, next: Object.assign(JSON.parse(JSON.stringify(prof)), { _rev: prof._rev + 1 }) }, over);

test('저장 구멍 ①: 상대 요청 대기 중 본인 칸(연봉)+공동 칸(대출 금액) 함께 저장 → 연봉은 바로 저장, 대출 변경은 상대 요청에 함께 보존', async () => {
  const prof = P0();
  const other = draftOf(prof);
  other.next.inc['짝꿍'] = 4500;           // 상대가 스스로 연봉을 바꿔 보낸 요청(기준 rev 3 → 서버 rev 3과 맞음)
  const h = harness({ 'couples/c1': { members: ['u1', 'u2'] }, 'couples/c1/profile/couple': prof, 'couples/c1/changes/current': other });
  const next = JSON.parse(JSON.stringify(prof));
  next.inc['나'] = 5200;                    // 내 칸
  next.money.loanTop = 30000;               // 공동 칸(이미 42000으로 정해 둔 값)
  const res = await h.set(Object.assign(next, { at: 111 }), { editor: true, mine: '나' });

  A.equal(res.saved, true, '내 연봉은 즉시 저장');
  A.equal(res.proposed, false, '상대 요청에 합쳐졌으니 내가 기다리는 요청은 아니다');
  A.equal(res.queued, 1, '공동 칸 변경 1개가 상대 요청에 담겨 보존된다');
  A.equal(res.conflict, 0);
  A.equal(res.held, false);

  const p1 = h.doc('couples/c1/profile/couple');
  A.equal(p1.inc['나'], 5200, '본인 칸은 바로 저장됐다');
  A.equal(p1._rev, 4);
  A.equal(p1.money.loanTop, 42000, '공동 칸은 상대가 반영하기 전까지 기존 값 그대로');

  const c1 = h.doc('couples/c1/changes/current');
  A.ok(c1, '상대 요청은 사라지지 않는다');
  A.equal(c1.author, 'u2');
  A.equal(c1.base, 4, '상대 요청이 새 서버 번호 위로 옮겨진다');
  A.equal(c1.next._rev, 5);
  A.equal(c1.next.money.loanTop, 30000, '내 공동 칸 변경이 요청에 담겨 사라지지 않는다');
  A.equal(c1.next.inc['짝꿍'], 4500, '상대의 원래 요청도 그대로');
  A.equal(c1.next.inc['나'], 5200, '방금 저장한 내 연봉도 요청 위에 있다');

  // 안내 문구가 사실과 맞는가(허위 "상대가 확인하면 바뀌어요"가 아니다)
  const say = h.window.hcSaveSay(res, { saved: '내 정보는 저장했어요.' });
  A.ok(say.includes('내 정보는 저장했어요'));
  A.ok(say.includes('함께 정한 값 1개는 상대가 보낸 요청에 함께 담아 두었어요'));
  A.ok(say.includes('확인하고 반영해 주세요'));
  A.ok(!say.includes('상대가 확인하면 바뀌어요'));
});

test('저장 구멍 ①-b: 상대 요청과 같은 공동 칸을 다르게 바꾸면 덮지 않고 충돌로 알린다', async () => {
  const prof = P0();
  const other = draftOf(prof);
  other.next.money.loanTop = 35000;         // 상대가 같은 칸을 35000으로 바꿔 요청
  const h = harness({ 'couples/c1': { members: ['u1', 'u2'] }, 'couples/c1/profile/couple': prof, 'couples/c1/changes/current': other });
  const next = JSON.parse(JSON.stringify(prof));
  next.inc['나'] = 5200; next.money.loanTop = 30000;
  const res = await h.set(Object.assign(next, { at: 111 }), { editor: true, mine: '나' });
  A.equal(res.saved, true);
  A.equal(res.conflict, 1);
  A.equal(res.held, true);
  A.equal(res.queued, 0);
  const c1 = h.doc('couples/c1/changes/current');
  A.equal(c1.next.money.loanTop, 35000, '상대 요청값을 말없이 덮지 않는다');
  const say = h.window.hcSaveSay(res, { saved: '내 정보는 저장했어요.' });
  A.ok(say.includes('겹쳐 저장되지 않았어요'));
  A.ok(say.includes('다시 저장해 주세요'));
  // 화면(#pf 저장)은 conflict를 받으면 저장 성공이 아니라 입력을 그대로 둔 채 안내한다
  A.ok(html.includes("if(result?.held||result?.conflict){keepDraft(form);reportError(window.hcSaveSay(result));return}"));
});

test('저장 구멍 ②: 내 요청 기준 번호(_rev)가 서버와 어긋나면 저장되지 않았어요 + 최신 값 확인·재시도 안내', async () => {
  const prof = P0(); prof._rev = 5;
  // 내가 보낸 요청이 오래된 번호(base 3)에 걸려 있다 — 서버 프로필은 rev 5
  const mine = draftOf(prof, { author: 'u1', base: 3, next: Object.assign(JSON.parse(JSON.stringify(prof)), { _rev: 4 }) });
  mine.next.money.loanTop = 50000;
  const h = harness({ 'couples/c1': { members: ['u1', 'u2'] }, 'couples/c1/profile/couple': prof, 'couples/c1/changes/current': mine });
  const next = JSON.parse(JSON.stringify(prof));
  next.money.loanTop = 30000;               // 공동 칸만 바꿈(own 없음)
  const res = await h.set(Object.assign(next, { at: 222 }), { editor: true, mine: '나' });
  A.equal(res.blocked, 'stale');
  A.equal(res.saved, false);
  A.equal(res.proposed, false);
  A.equal(res.held, false);
  A.equal(h.doc('couples/c1/profile/couple').money.loanTop, 42000, '저장되지 않았다');
  A.equal(h.doc('couples/c1/profile/couple')._rev, 5, '서버 번호도 그대로');
  A.equal(h.doc('couples/c1/changes/current').next.money.loanTop, 50000, '매달려 있던 요청도 건드리지 않는다');
  const say = h.window.hcSaveSay(res);
  A.ok(say.includes('저장되지 않았어요'));
  A.ok(say.includes('최신 정보를 확인한 뒤 다시 저장해 주세요'));
  A.ok(say.includes('기준 번호가 맞지 않아요'));
  // 예전처럼 "저장했어요"가 뜨는 길이 없어야 한다: 모든 소비처가 blocked를 먼저 본다
  A.ok(html.includes("if(result?.blocked)toast(window.hcSaveSay(result));"));
  A.ok(html.includes("if(result?.blocked||result?.proposed||result?.held||result?.queued||result?.conflict||result?.nothing||!result?.saved){"));
});

test('저장 구멍 ③-a: 파일로 되돌리기(restore)가 막혀도 "저장하고 있어요"에서 멈추지 않는다', () => {
  // 공동 칸이 자기 짝(58칸)만 바뀌지 않아도 own이 없어도 own이 있어도 result?.blocked가 먼저다
  const i = html.indexOf("state.textContent='변경 요청을 저장하고 있어요.';");
  A.ok(i > 0, '파일로 되돌리기 저장 문구가 있다');
  const block = html.slice(i, i + 2400);
  A.ok(!block.includes('if(!active()||!result.proposed)return;'), '막히면 말없이 멈추던 길을 없앴다');
  A.ok(block.includes("if(result?.blocked==='pending')") && block.includes("if(result?.blocked)") && block.includes('if(!result?.proposed)'));
  A.ok(block.includes("button('파일 다시 선택',choose)") && block.includes("button('다시 시도',send)"));
  A.ok(block.includes('finally{close.disabled=false;if(action.isConnected)action.disabled=false}'), 'finally에서 단추를 다시 풀어 준다');
  A.ok(html.includes("저장되지 않았어요. 잠시 후 다시 시도해 주세요.") || block.includes('저장되지 않았어요. 잠시 뒤 다시 시도해 주세요.'));
});

test('저장 구멍 ③-b: 취소를 누르면 임시값이 지워지고, 두 기기 편집 때 오래된 임시값이 서버 최신값을 덮지 않는다', async () => {
  // 취소(.pfCancel)는 hc-pfd를 지우고, 닫기는 keepDraft로 남긴다
  const i = html.indexOf("else if(b.dataset.pfx){");
  const block = html.slice(i, i + 1200);
  A.ok(block.includes("if(b.classList.contains('pfCancel'))"));
  A.ok(block.includes("store.set('hc-pfd',null)"));
  A.ok(block.includes("const pf=$('pf');if(pf&&pf.isConnected)keepDraft(pf);"), '닫기는 적던 내용을 남긴다');
  // 임시 저장에 기준 번호·시각이 함께 담기고, fillDraft가 대조한다
  A.ok(html.includes('rev:profileRevision>0?profileRevision:null,baseAt:PROM?.at||0'));
  A.ok(html.includes('if(draftStale(saved,profileRevision>0?profileRevision:null,PROM?.at||0)){'));
  A.ok(html.includes('다른 기기에서 정보가 바뀌어 적던 내용을 불러오지 않았어요. 최신 내용을 확인해 주세요.'));
  // draftStale 함수 자체를 꺼내 검증한다
  const m = html.match(/const draftStale=(\([^\n]+\)=>[^\n]+);/);
  A.ok(m, 'draftStale 함수를 찾는다');
  const draftStale = new Function('return ' + m[1])();
  A.equal(draftStale({ rev: 4, baseAt: 100 }, 4, 500), false, '같은 기준 번호 = 최신');
  A.equal(draftStale({ rev: 4, baseAt: 100 }, 5, 500), true, '다른 기기에서 저장해 번호가 바뀌면 오래된 임시값');
  A.equal(draftStale({ rev: null, baseAt: 100 }, 5, 500), true, '번호를 모르면 시각으로 대조: 서버가 더 최신');
  A.equal(draftStale({ rev: null, baseAt: 500 }, null, 500), false);
});

test('저장 구멍 곁들임: 상대 요청 없이 공동 칸만 바꾸면 내 요청을 새로 만들고, 내 요청이 남아 있으면 거기에 합친다 · 바뀐 게 없으면 저장했어요라고 하지 않는다', async () => {
  const prof = P0();
  const h1 = harness({ 'couples/c1': { members: ['u1', 'u2'] }, 'couples/c1/profile/couple': prof });
  const next = JSON.parse(JSON.stringify(prof)); next.money.loanTop = 30000;
  const r1 = await h1.set(Object.assign(next, { at: 333 }), { editor: true, mine: '나' });
  A.equal(r1.proposed, true); A.equal(r1.saved, false); A.equal(r1.queued, 0);
  const c1 = h1.doc('couples/c1/changes/current');
  A.equal(c1.author, 'u1'); A.equal(c1.base, 3); A.equal(c1.next._rev, 4); A.equal(c1.next.money.loanTop, 30000);

  // 내 요청이 남아 있을 때 또 공동 칸을 바꾸면 그 요청에 합친다 (rev 기준이 맞으므로 live)
  const next2 = JSON.parse(JSON.stringify(prof)); next2.money.loanTop = 31000; next2.money.way = 'easy';
  const r2 = await h1.set(Object.assign(next2, { at: 334 }), { editor: true, mine: '나' });
  A.equal(r2.proposed, true); A.equal(r2.saved, false);
  const c2 = h1.doc('couples/c1/changes/current');
  A.equal(c2.next.money.loanTop, 31000); A.equal(c2.next.money.way, 'easy'); A.equal(c2.base, 3);

  // 바뀐 내용이 없으면 nothing — "저장했어요" 대신 바뀐 내용이 없어요
  const r3 = await h1.set(Object.assign(JSON.parse(JSON.stringify(prof)), { at: 335 }), { editor: true, mine: '나' });
  A.equal(r3.nothing, true); A.equal(r3.saved, false); A.equal(r3.proposed, false);
  A.equal(h1.window.hcSaveSay(r3), '바뀐 내용이 없어요.');
  A.equal(h1.window.hcSaveSay(null), '저장되지 않았어요. 최신 정보를 확인한 뒤 다시 저장해 주세요.');
});

test('저장 구멍 곁들임 2: 본인 칸만 바꾸고 상대 요청이 대기 중이면 저장은 되지만 proposed는 false, 요청은 새 번호 위로 옮겨진다', async () => {
  const prof = P0(); const other = draftOf(prof); other.next.inc['짝꿍'] = 4600;
  const h = harness({ 'couples/c1': { members: ['u1', 'u2'] }, 'couples/c1/profile/couple': prof, 'couples/c1/changes/current': other });
  const next = JSON.parse(JSON.stringify(prof)); next.inc['나'] = 5300;
  const res = await h.set(Object.assign(next, { at: 444 }), { editor: true, mine: '나' });
  A.equal(res.saved, true); A.equal(res.proposed, false); A.equal(res.queued, 0); A.equal(res.held, false);
  const c1 = h.doc('couples/c1/changes/current');
  A.equal(c1.base, 4); A.equal(c1.next._rev, 5); A.equal(c1.next.inc['짝꿍'], 4600); A.equal(c1.next.inc['나'], 5300);
  const say = h.window.hcSaveSay(res, { saved: '저장했어요.' });
  A.equal(say, '저장했어요.');
});

// ── 4. 이직·입사 초기 1줄 안내 ──
test('이직·입사 초기 안내 카드: 소득 입력 화면과 예산 보기에 접힘 1줄로 붙는다', () => {
  A.ok(html.includes('이직·입사 초기라면?'));
  A.ok(html.includes('현 직장에 <b>1개월 이상</b>') || html.includes('1개월 이상'));
  A.ok(html.includes('일할 연환산'));
  A.ok(html.includes('정규직(상시소득)은 10% 차감 예외'));
  A.ok(html.includes('전 직장 소득은 인정되지 않아요'));
  A.ok(html.includes('연환산 한도를 넘으면'));
  A.ok(html.includes('건강보험자격득실확인서') && html.includes('재직증명서') && html.includes('급여명세서'));
  A.ok(html.includes('출처: HUG·한국주택금융공사 공식 기준 · 실제 승인은 취급 은행 심사로 확인하세요.'));
  A.ok((html.match(/jobStartHTML\(\)/g) || []).length >= 2, '소득 입력 + 예산 보기');
  A.ok(html.includes('const jobStartHTML=') || html.includes('function jobStartHTML'));
});

// ── 5. 판 번호 ──
test('판 번호 v105.486: sw.js·installed·BUILD가 같고 reverse.js가 셸에 들어 있다', () => {
  const v = sw.match(/^const V='([^']+)'/m)[1];
  A.ok(v.startsWith('v105.486.'));
  A.ok(html.includes("const installed='" + v + "'"));
  const b = html.match(/const BUILD='([^']+)'/)[1];
  A.equal(b, 'v105.486');
});
