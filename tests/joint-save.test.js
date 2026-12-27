// 함께 정한 값이 사라지지 않는지, 앱의 실제 저장 함수를 지어낸 저장소에서 그대로 돌려 본다.
// 실행: node --test tests/joint-save.test.js
const test = require('node:test'), A = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '../app/index.html'), 'utf8');
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); A.ok(i >= 0 && j > i, a); return html.slice(i, j); };
const code = cut("  const changeRef=()=>", '  // A file alone is never an account identifier.') + cut('  function stable(v){', '  // 홈 화면에 추가: 설치 파일 없이');
const copy = v => v == null ? v : JSON.parse(JSON.stringify(v));

// 서버 하나와 휴대전화 여럿. 휴대전화의 저장 공간은 로그아웃해도 이어서 쓴다.
const server = (members = ['u1', 'u2']) => ({
  'couples/c1': { members }, 'couples/c1/profile/couple': { _rev: 1, who: ['가', '나'], inc: { 가: 4000, 나: 5000 }, money: { assets: { 가: { 합계: 400 }, 나: { 합계: 500 } }, joint: 0, extra: 0, save: 900, monthly: 100, plan: '미정', loanTop: 20000, way: 'amt' } }
});
const P = 'couples/c1/profile/couple', Q = 'couples/c1/changes/current';
function phone(db, uid, name, box = new Map(), cid = 'c1') {
  const st = { fail: '', writes: 0, said: [], el: {}, gate: '', answer: true, full: false };
  const localStorage = { getItem: k => box.has(k) ? box.get(k) : null, setItem: (k, v) => { if (st.full) throw Error('quota'); box.set(k, String(v)); }, removeItem: k => box.delete(k) };
  const snap = k => ({ exists: db[k] != null, data: () => copy(db[k]) });
  const doc = k => ({ k, get: async () => { if (st.fail === 'offline') throw Object.assign(Error('x'), { code: 'unavailable' }); return snap(k); }, onSnapshot: (o, f) => { (typeof o === 'function' ? o : f)(snap(k)); } });
  const fdb = { doc, runTransaction: async fn => {
    if (st.fail === 'offline') throw Object.assign(Error('x'), { code: 'unavailable' });
    if (st.fail === 'denied') throw Object.assign(Error('x'), { code: 'permission-denied' });
    const W = [], r = await fn({ get: async d => snap(d.k), set: (d, v) => W.push([d.k, copy(v)]), delete: d => W.push([d.k, null]) });
    for (const [k, v] of W) { if (v == null) delete db[k]; else db[k] = v; if (k === Q && v?.author === uid) st.writes++; }
    if (st.after) { st.after(); st.after = null; }
    if (st.fail === 'lost') throw Object.assign(Error('x'), { code: 'deadline-exceeded' });
    return r;
  } };
  const window = { hcRaw: v => v, hcSafe: v => v, hcMyName: () => name, hcOwnsDevice: () => true, hcLinked: () => true, X_ask: async () => st.answer, X_tell: t => st.said.push(t), X_toast: t => st.said.push(t) };
  const document = { querySelector: () => null, createElement: () => ({ setAttribute() {}, remove() {} }) };
  const api = new Function('window', 'document', 'localStorage', 'fdb', '$i', 'st', 'uid', 'space', `let ME={uid},CID=space,acts=[];const CPL={members:['u1','u2']},auth={currentUser:{uid}},cfg={apiKey:'demo-local'},timed=p=>p,FV=()=>({serverTimestamp:()=>'now'}),act=(...a)=>acts.push(a),changed=()=>[],
    WAYS={},gate=h=>{st.gate=h},head=t=>t,setTimeout=()=>{},samePair=(a,b)=>a?.length===2&&b?.length===2&&a.every(x=>b.includes(x));${code}
    ;return {acts,quit:()=>{ME=null;CID=null},swap:c=>{CID=c},sharedDoc,sendUnsent,openUnsent,reviewChanges,unsentRead,look:()=>sharedDoc.onSnapshot(()=>{},()=>{})}`)
    (window, document, localStorage, fdb, id => (st.el[id] = st.el[id] || { id, isConnected: true, remove() {} }), st, uid, cid);
  api.look();
  const edit = async f => { api.look(); const n = copy(db[P]); f(n); return api.sharedDoc.set(n, { editor: true }); };
  const left = () => [...api.unsentRead()].map(([k, c]) => [k, c.v]);
  return { ...api, st, box, edit, left, db };
}
const LOAN = '["money","loanTop"]', mine = n => { n.inc.가 = 4500; n.money.loanTop = 30000; };
// 상대가 먼저 다른 값을 물어 둔 상태에서 내가 내 연봉과 대출 금액을 함께 고친다
async function held() {
  const db = server(), him = phone(db, 'u2', '나'), me = phone(db, 'u1', '가');
  await him.edit(n => { n.money.monthly = 200; });
  const asked = copy(db[Q]), r = await me.edit(mine);
  return { db, him, me, r, asked };
}

test('상대 요청이 먼저 있으면 내 정보만 저장하고 함께 정한 값은 따로 남긴다. 상대 요청에는 섞지 않는다', async () => {
  const { db, me, r } = await held();
  A.deepEqual([r.saved, r.held, r.proposed], [true, true, false]);
  A.equal(db[P].inc.가, 4500); A.equal(db[P].money.loanTop, 20000);
  A.equal(db[Q].author, 'u2'); A.equal(db[Q].next.money.loanTop, 20000); A.equal(db[Q].next.money.monthly, 200);
  A.deepEqual(me.left(), [[LOAN, 30000]]);
  // 함께 정한 값만 고친 때도 남는다
  const r2 = await me.edit(n => { n.money.way = 'easy'; });
  A.deepEqual([r2.saved, r2.held], [false, true]); A.equal(me.left().length, 2);
});

test('상대가 취소, 내가 거절, 내가 반영한 뒤에도 못 보낸 값이 그대로이고 한 번에 이어 보낸다', async () => {
  for (const how of ['취소', '거절', '반영']) {
    const { db, him, me } = await held();
    await (how === '취소' ? him : me).reviewChanges();
    await (how === '반영' ? me.st.el.acceptChange : (how === '취소' ? him : me).st.el.removeChange).onclick();
    A.equal(db[Q], undefined, how); A.equal(db[P].money.monthly, how === '반영' ? 200 : 100); A.equal(db[P].money.loanTop, 20000);
    me.look(); A.deepEqual(me.left(), [[LOAN, 30000]], how);
    A.equal((await me.sendUnsent()).sent, 1, how);
    A.equal(db[Q].author, 'u1'); A.equal(db[Q].next.money.loanTop, 30000); A.equal(db[Q].next.money.monthly, how === '반영' ? 200 : 100); A.equal(db[P].money.loanTop, 20000);
    A.deepEqual(me.left(), []);
    // 두 번 눌러도 한 번만 간다
    A.equal((await me.sendUnsent()).sent, 0); A.equal(me.st.writes, 1, how);
    // 내가 보낸 요청은 내가 승인하지 못하고, 상대가 승인하면 반영된다
    await me.reviewChanges(); A.ok(!me.st.gate.includes('acceptChange'));
    await him.reviewChanges(); await him.st.el.acceptChange.onclick(); A.equal(db[P].money.loanTop, 30000);
  }
});

test('보내는 도중 로그아웃하거나 커플이 바뀌면 보내던 자리만 그대로 두고 다른 자리는 건드리지 않는다', async () => {
  for (const how of ['quit', 'swap']) {
    const { db, him, me } = await held(); await him.reviewChanges(); await him.st.el.removeChange.onclick();
    me.box.set('izip-unsent:u1:c2', 'keep'); const n = me.acts.length;
    // 서버에 들어간 뒤, 답을 받기 전에 바뀐 때
    const real = me.st; let done; const go = me.sendUnsent();
    real.after = () => { how === 'quit' ? me.quit() : me.swap('c2'); }; done = await go;
    A.equal(done.left, true, how); A.equal(done.sent, 1); A.equal(db[Q].author, 'u1');
    A.equal(me.box.has('izip-unsent:u1:c1'), false, how); A.equal(me.box.get('izip-unsent:u1:c2'), 'keep'); A.equal(me.acts.length, n);
  }
});

test('상대 요청을 거절하거나 반영하면 못 보낸 값 확인으로 바로 이어진다', async () => {
  for (const id of ['acceptChange', 'removeChange']) {
    const { me } = await held(); await me.reviewChanges(); await me.st.el[id].onclick();
    A.ok(me.st.gate.includes('unsentGo'), id); A.ok(me.st.gate.includes('이어 보내기'));
  }
});

test('상대 요청이 남아 있는 동안에는 이어 보내지 않고 값도 그대로 둔다', async () => {
  const { db, me } = await held(), was = copy(db);
  A.equal((await me.sendUnsent()).wait, true); A.deepEqual(db, was); A.equal(me.left().length, 1);
});

test('48시간이 지나거나 다시 로그인해도 남고, 다른 계정과 새 커플에는 보이지 않는다', async () => {
  const { db, me } = await held(), real = Date.now;
  try {
    Date.now = () => real() + 48 * 3600e3;
    // 로그아웃할 때 앱이 지우는 것: hc-로 시작하는 것 모두
    for (const k of [...me.box.keys()]) if (k.startsWith('hc-')) me.box.delete(k);
    A.deepEqual(phone(db, 'u1', '가', me.box).left(), [[LOAN, 30000]]);
    A.deepEqual(phone(db, 'u2', '나', me.box).left(), []);
    A.deepEqual(phone({ ...server(), 'couples/c2': { members: ['u1', 'u3'] } }, 'u1', '가', me.box, 'c2').left(), []);
  } finally { Date.now = real; }
  A.ok(html.includes("filter(k=>k.startsWith('hc-')).forEach(k=>localStorage.removeItem(k))"));
});

test('인터넷이 끊기면 함께 정한 값이 남고, 저장됐다고 하지 않는다', async () => {
  const db = server(), me = phone(db, 'u1', '가'); me.st.fail = 'offline';
  await A.rejects(me.edit(mine), e => e.kept === true);
  A.deepEqual(me.left(), [[LOAN, 30000]]); A.equal(db[Q], undefined);
  await A.rejects(me.sendUnsent()); A.equal(me.left().length, 1);
  me.st.fail = ''; A.equal((await me.sendUnsent()).sent, 1); A.equal(db[Q].next.money.loanTop, 30000); A.equal(me.left().length, 0);
});

test('응답만 잃은 때는 서버에 간 요청을 먼저 보고 다시 보내지 않는다', async () => {
  const db = server(), me = phone(db, 'u1', '가'); me.st.fail = 'lost';
  await A.rejects(me.edit(mine), e => e.kept === true);
  A.equal(db[Q].author, 'u1'); A.deepEqual(me.left(), [[LOAN, 30000]]);
  me.st.fail = ''; A.equal((await me.sendUnsent()).sent, 0); A.equal(me.st.writes, 1); A.deepEqual(me.left(), []);
  // 상대 요청이 있던 때의 응답 유실
  const h = await held(); h.me.st.fail = 'lost';
  await A.rejects(h.me.edit(n => { n.money.way = 'easy'; }), e => e.kept === true); A.equal(h.me.left().length, 2);
});

test('그사이 바뀐 칸은 보내지 않고 먼저 보여 준다. 확인한 값이 또 바뀌면 다시 보여 준다', async () => {
  const { db, him, me } = await held();
  await him.reviewChanges(); await him.st.el.removeChange.onclick();
  db[P].money.loanTop = 25000; db[P]._rev++;
  const r = await me.sendUnsent(); A.deepEqual(r.moved, [LOAN]); A.equal(db[Q], undefined); A.equal(me.left().length, 1);
  await me.openUnsent(); A.match(me.st.gate, /그사이 바뀐 값/); A.match(me.st.gate, /2억 5,000만[\s\S]*3억/);
  db[P].money.loanTop = 26000; db[P]._rev++;
  await me.st.el.unsentGo.onclick(); A.equal(db[Q], undefined, '확인한 뒤 또 바뀌면 보내지 않는다'); A.match(me.st.gate, /2억 6,000만/);
  await me.st.el.unsentGo.onclick(); A.equal(db[Q].next.money.loanTop, 30000); A.deepEqual(me.left(), []);
});

test('권한이 없거나 저장 공간이 없으면 아무것도 저장됐다고 하지 않고 먼저 있던 값도 지킨다', async () => {
  const { db, me } = await held(), rev = db[P]._rev;
  me.st.fail = 'denied'; await A.rejects(me.edit(n => { n.money.loanTop = 1; }), e => !e.kept); A.deepEqual(me.left(), [[LOAN, 30000]]);
  me.st.fail = ''; me.st.full = true; await A.rejects(me.edit(n => { n.inc.가 = 1; n.money.loanTop = 2; }));
  A.equal(db[P]._rev, rev); A.equal(db[P].inc.가, 4500); me.st.full = false; A.deepEqual(me.left(), [[LOAN, 30000]]);
});

test('새로 고쳐 보낸 칸은 못 보낸 값에서 빠지고, 보내지 않기는 물어본 뒤에만 지운다', async () => {
  const { him, me, db } = await held();
  await me.openUnsent(); me.st.answer = false; await me.st.el.unsentDrop.onclick(); A.equal(me.left().length, 1); me.st.answer = true;
  await him.reviewChanges(); await him.st.el.removeChange.onclick();
  A.equal((await me.edit(n => { n.money.loanTop = 35000; })).proposed, true);
  A.equal(db[Q].next.money.loanTop, 35000); A.deepEqual(me.left(), []);
});

test('계정을 지우면 그 계정이 못 보낸 값만 모두 지우고, 연결 끊기에서는 지우지 않는다', () => {
  const ls = { 'izip-unsent:u1:c1': '1', 'izip-unsent:u1:c2': '1', 'izip-unsent:u2:c1': '1', other: '1' };
  Object.defineProperty(ls, 'removeItem', { value: k => delete ls[k] });
  new Function('localStorage', cut('const unsentForget=', 'window.hcUnsent=') + ';return unsentForget')(ls)('u1');
  A.deepEqual(Object.keys(ls), ['izip-unsent:u2:c1', 'other']);
  A.ok(html.includes('if(quitAccount){unsentForget(u);await window.DraftKeep?.wipe(u)}'));
});

test('저장 결과의 말: 보내지 않았으면 보내지 않았다고 한다', () => {
  const say = new Function(cut('const saveSay=', 'const KEPTSAY') + ';return saveSay')();
  A.equal(say({ saved: true, held: true }), '내 정보는 저장했어요. 함께 정한 값은 아직 보내지 않았어요.');
  A.equal(say({ held: true }), '함께 정한 값은 아직 보내지 않았어요.');
  A.match(say({ blocked: 'changed' }), /저장하지 않았어요/); A.equal(say({ saved: true }), '저장했어요.');
  A.match(say({ proposed: true, saved: true }), /상대가 확인하면/);
  A.ok(!/held&&result\.saved\?'내 정보는/.test(html));
});

test('필요한 내 돈: 고른 대출과 한도 가운데 작은 쪽만 뺀다. 안 골랐거나 한도를 모르면 금액이 없다', () => {
  const need = new Function(cut('function needCash(', 'function recNeedHTML(') + ';return needCash')();
  const settle = new Function(cut('function noCredit(', 'function quote0(') + ';return settleLoans')();
  // 고른 금액으로 줄인 대출을 앱의 고르기 함수에 넣어 한도를 얻는다
  const top = (law, pick, cash = 0, x = {}) => settle([{ amt: Math.min(law, pick), law, r: 4, need: 5e4 - Math.min(law, pick), ...x }], 5e4, 0, cash, () => 0, () => 0).top;
  A.equal(need(5e4, 'amt', top(2e4, 35e3)).n, 3e4);
  A.equal(need(5e4, 'amt', top(2e4, 1e4)).n, 4e4);
  A.equal(need(5e4, 'none', null).n, 5e4);
  A.equal(need(5e4, null, top(2e4, Infinity)).ask, 'way');
  A.equal(need(5e4, '', null).ask, 'lim');
  A.equal(need(5e4, '', top(2e4, Infinity)).n, 3e4);
  // 현금이 넉넉해도 한도는 그대로, 연봉을 모르거나 자격을 확인해야 하면 모르는 것
  A.equal(need(5e4, '', top(2e4, Infinity, 9e4)).n, 3e4);
  A.equal(top(2e4, Infinity, 9e4, { guess: true }), null); A.equal(top(2e4, Infinity, 0, { check: '확인' }), null);
  A.equal(settle([{ why: '연봉을 넣어야 해요' }], 5e4, 0, 0).top, null);
  A.equal(settle([{ why: '소득 기준에 못 미쳐요' }], 5e4, 0, 0).top.amt, 0);
});

test('대출을 골랐는지: 안 고름과 한도까지를 구별하고, 다른 커플에서 고른 것은 쓰지 않는다', () => {
  const src = cut("const wayOf=(m=MO())", 'const MO=()=>') + 'return {wayPick,wayConfirm,setMyWay,keepMax,myWay,rec:()=>LOANWAY}';
  const run = (money, { rec = null, pair = 'p', key = 'c1' } = {}) => { const box = { 'hc-loanway': rec };
    return new Function('store', 'money', 'pair', 'window', `let WAYIF=null;const me='u1',CASHONLY=false,noIncome=()=>false,PRO={},pairOn=()=>pair,noBorrowing=m=>m.payZero===true&&m.pay===0,
      MO=()=>{const lw=myWay();return lw?{...money,way:lw.way==='none'?'':lw.way,loanTop:lw.top,pay:0,payZero:lw.way==='none'}:money};` + src)({ get: (k, d) => box[k] ?? d, set: (k, v) => { box[k] = v; } }, money, pair, { hcPairKey: () => key }); };
  const M = { way: '', pay: 0, payZero: false, loanTop: 0 };
  A.equal(run(M).wayPick(), null); A.equal(run({ ...M, way: 'amt', loanTop: 100 }).wayPick(), 'amt'); A.equal(run({ ...M, way: 'easy' }).wayPick(), 'easy');
  A.equal(run({ ...M, way: 'pay', pay: 50 }).wayPick(), 'pay'); A.equal(run({ ...M, payZero: true }).wayPick(), 'none');
  A.equal(run(M, { rec: { me: 'u1', way: '', top: 0, c: 'c1' } }).wayPick(), '');
  A.equal(run(M, { rec: { me: 'u1', way: 'amt', top: 9, c: 'c0' } }).myWay(), null);
  // 커플 번호가 없는 옛 기록: 계산에는 그대로, 고른 것으로는 한 번 확인한 뒤
  const old = run(M, { rec: { me: 'u1', way: 'amt', top: 900 } }); A.ok(old.myWay()); A.equal(old.wayPick(), null); A.equal(old.wayConfirm(), true); A.equal(old.wayPick(), 'amt'); A.equal(old.rec().top, 900);
  const solo = run(M, { pair: null, key: '' }); A.equal(solo.wayPick(), null); solo.wayConfirm(); A.equal(solo.wayPick(), '');
});

test('사람별 자산이 없는 옛 파일: 지금 사람별 자산이 있으면 합계를 다시 더하고, 없으면 파일의 합계를 둔다', () => {
  const merge = new Function('stable', cut('const plainObj=', '  const splitCells=') + cut('const samePair=', '  async function pairRestore') + ';return mergePair')(JSON.stringify);
  const who = ['가', '나'], now = { who, money: { assets: { 가: { 합계: 400 }, 나: { 합계: 500 } }, joint: 0, extra: 0, save: 900 } };
  const got = merge(now, { who, money: { joint: 100, save: 77 } }); A.equal(got.money.save, 1000); A.deepEqual(got.money.assets, now.money.assets);
  A.equal(merge({ who, money: { save: 1 } }, { who, money: { save: 77 } }).money.save, 77);
});

test('호가 확인: 고른 대출과 한도 가운데 작은 쪽만 빼고, 살 수 있는 가장 낮은 KB시세와 가장 높은 호가를 거꾸로 찾는다', () => {
  // 지어낸 기준: 대출은 호가와 KB시세 가운데 낮은 쪽의 70%와 상한 가운데 작은 쪽, 드는 돈은 호가에 500을 더한 것
  const run = (cash, cap) => new Function('areaSites', 'aq', 'aCash', 'batch', cut('function askOf(q){', 'function bidOut(') + ';return {askLow,askTop}')(
    () => [0], (P, K, c) => { const amt = Math.max(0, Math.min(P + 500 - c, Math.min(P, K) * .7, cap)), gap = c - (P + 500 - amt); const best = { amt, gap, ok: gap >= 0 }; return { best, every: [best], no: [], top: {} }; }, () => cash, f => f());
  const a = run(18000, 99999);
  A.equal(a.askLow(45000), 39300);              // 27,500 ÷ 0.7 = 39,286 → 100만 단위로 올림
  A.equal(a.askTop(40000).p, 45500);              // 18,000 + 28,000 − 500
  A.equal(a.askLow(90000), null); A.equal(a.askLow(17000), 0);
  // 고른 대출이 1억이면 KB시세가 아무리 높아도 그만큼만 더한다
  const b = run(18000, 10000); A.equal(b.askTop(60000).p, 27500); A.equal(b.askLow(30000), null);
});

test('호가 확인: 자격을 모르는 대출로는 산다고 하지 않고 금액도 내지 않는다', () => {
  // 실제 settleLoans와 askOf에 지어낸 대출을 넣는다. 세금은 0, 가진 돈은 10,000
  const make = new Function('repay', cut('function noCredit(', '// 살 수 있는지는 한도까지') + cut('function settleLoans(', 'function quote0(') + cut('function askOf(q){', 'const askMore=') + ';return {settleLoans,askOf}')();
  const loan = (n, amt, more = {}) => ({ n, amt, r: 3, pay: amt / 100, why: '', ...more });
  const ask = (P, L, cash = 10000) => {
    const all = L.map(o => ({ ...o, need: P - o.amt })), { best, others, top } = make.settleLoans(all, P, 0, cash, v => v / 100, () => 0);
    return make.askOf({ best, top, every: [best, ...others], no: all.filter(o => o.why) });
  };
  const open = { check: '생년월일 확인 필요', r: 2 };
  // 확인 안 된 대출뿐이면 살 수 있다는 답도 금액도 없다
  A.deepEqual(ask(30000, [loan('가', 25000, open)]), { st: 'check', o: null, gap: null, need: '생년월일' });
  A.equal(ask(30000, [loan('가', 25000, { guess: true })]).need, '연봉');
  A.equal(ask(30000, [loan('가', 0, { why: '연봉을 넣어야 해요' })]).st, 'check');
  // 확인된 대출이나 현금으로 되면 그것으로 답한다. 어림한 대출이 더 싸도 고르지 않는다
  A.equal(ask(30000, [loan('가', 25000, open), loan('나', 22000)]).o.n, '나');
  A.equal(ask(30000, [loan('가', 25000, { guess: true, r: 1 }), loan('나', 22000)]).o.n, '나');
  A.equal(ask(9000, [loan('가', 5000, open)]).o.free, true);
  // 확인된 대출로 모자라고 확인 안 된 대출로는 될 때는 묻고, 모두 모자라면 부족하다고 한다
  A.equal(ask(30000, [loan('가', 25000, open), loan('나', 5000)]).st, 'check');
  const no = ask(90000, [loan('가', 25000, open), loan('나', 5000)]); A.equal(no.st, 'no'); A.equal(no.gap, null);
  A.equal(ask(90000, [loan('나', 5000)]).gap, -75000);
});

test('호가 확인: 여러 지역이면 모자란 곳, 더 알아야 하는 곳, 되는 곳 순서로 앞세운다', () => {
  const Q = { 됨: { best: { amt: 1, gap: 5, ok: true } }, 모름: { best: { amt: 1, gap: 9, ok: true, check: '확인' } }, 안됨: { best: { amt: 1, gap: -3, ok: false } } };
  const at = L => new Function('areaSites', 'aq', 'aCash', 'batch', cut('function askOf(q){', 'const askMore=') + ';return askOne(1,1)')(() => L, (P, K, c, z) => ({ ...Q[z], every: [Q[z].best], no: [], top: {} }), () => 0, f => f());
  A.equal(at(['됨', '모름']).st, 'check'); A.equal(at(['모름', '안됨', '됨']).st, 'no'); A.equal(at(['됨', '됨']).st, 'ok');
});

test('호가 확인: KB시세만 넣으면 그 시세로 살 수 있는 가장 높은 호가 하나를 낸다', () => {
  const out = (kb, top) => new Function('ASK', 'readEok', 'kr', 'askTop', 'askMore', cut('function bidOut(){', 'function bidHTML(){') + ';return bidOut()')({ p: '', kb }, v => +v || 0, v => v + '만', () => top, n => '묻기 ' + n);
  A.match(out('40000', { p: 45500, need: '' }), /45500만/); A.equal(out('40000', { p: 45500, need: '생년월일' }), '묻기 생년월일'); A.match(out('40000', { p: 0, need: '' }), /살 수 있는 값이 없어요/);
});
test('파일로 불러오기: 보내지 않은 때는 까닭과 다음 단추를 말하고, 보냈는지 모를 때만 모른다고 한다', () => {
  const f = new Function(cut('  const restoreFail=', '  async function pairRestore') + ';return restoreFail')();
  for (const k of ['pending', 'existing', 'changed', 'permission-denied']) A.ok(/보내지 않았어요/.test(f(k)[0]), k);
  A.equal(f('changed')[2], 'again'); A.equal(f('pending')[2], 'ask');
  for (const k of ['deadline-exceeded', '', undefined]) A.ok(/확인하지 못했어요/.test(f(k)[0]));
});
test('파일로 불러오기: 막힌 까닭이 저장 함수에서 그대로 온다', async () => {
  const db = server(), him = phone(db, 'u2', '나'), me = phone(db, 'u1', '가'), at = copy(db[P]);
  await him.edit(n => { n.money.monthly = 200; });
  const opt = o => ({ editor: true, restore: { members: ['u1', 'u2'], original: o, active: () => true } });
  me.look(); A.equal((await me.sharedDoc.set({ ...at, x: 1 }, opt(at))).blocked, 'pending');
  A.equal((await me.sharedDoc.set({ ...at, x: 1 }, opt({ ...at, y: 1 }))).blocked, 'changed');
  A.equal(db[Q].author, 'u2');
});
test('적던 임시값: 모든 칸의 처음 값을 함께 적어 두고, 그사이 바뀐 칸은 고르게 한다', () => {
  const keep = cut('function keepDraft(f){', 'function fillDraft(f){'), fill = cut('function fillDraft(f){', 'function goalHTML(){');
  A.ok(keep.includes("if(f.id==='pf')funds[key]=el.draftOrigin??initial;"));
  A.ok(fill.includes('Object.hasOwn(saved.funds||{},k)'));
});
