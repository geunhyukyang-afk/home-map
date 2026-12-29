// 여는 동안 겹쳐 하던 일을 줄인 뒤에도 답은 전과 같은지 본다.
const test = require('node:test'), A = require('node:assert/strict'), fs = require('fs'), path = require('path');
const at = f => path.join(__dirname, '../app', f), core = fs.readFileSync(at('priv/core.js'), 'utf8');
const RH = (() => { const w = {}; new Function('window', 'globalThis', 'module', fs.readFileSync(at('record-hub.js'), 'utf8'))(w, w, undefined); return w.RecordHub || w.RH || Object.values(w)[0]; })();
let sd = 5; const R = n => (sd = sd * 16807 % 2147483647) % n;
const recs = Array.from({ length: 500 }, (_, i) => ({ id: 'r' + i, uid: 'a', at: R(9) ? Date.UTC(2022 + R(5), R(12), 1 + R(28), 3) : 0, alias: '가게 ' + R(120), ...(R(3) ? { ps: 'kakao', place: String(1000 + R(120)) } : {}), ...(R(12) ? {} : { stops: [{ n: '가게' + R(120), ...(R(2) ? { p: String(1000 + R(120)) } : {}) }] }), ...(R(7) ? {} : { pics: ['abcdef' + i] }) }));

test('다녀온 곳을 번호와 이름으로 나눠 찾아도 처음부터 훑은 것과 같다', () => {
  const f = RH.visitSeek(recs);let hit = 0;
  for (let i = 0; i < 130; i++) for (const p of [{ id: String(1000 + i), name: '가게 ' + i }, { id: 'c1', name: '가게' + i }, { id: String(1000 + i), name: '' }, { name: '' }]) {
    const old = RH.visitedPlace(recs, p); if (old) hit++;
    A.equal(RH.visitedPlace(f(p), p)?.id, old?.id);
  }
  A.ok(hit > 50);
});
test('오늘 꺼내 볼 추억은 날 번호로 견줘도 같다', () => {
  const day = r => new Date(r.at + 9 * 36e5).toISOString().slice(0, 10), ago = (a, b) => (Date.parse(a) - Date.parse(b)) / 864e5;
  let hit = 0;
  for (let i = 0; i < 400; i++) {
    const today = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), L = recs.filter(r => r.at > 0 && day(r) < today);
    const want = L.some(r => day(r).slice(5) === today.slice(5)) ? 'y' : L.some(r => ago(today, day(r)) === 100) ? 100 : L.some(r => ago(today, day(r)) === 30) ? 30 : '';
    const M = RH.onThisDay(recs, today); if (M) hit++;
    A.equal(M ? (/년/.test(M.label) ? 'y' : parseInt(M.label)) : '', want, today);
    if (want === 'y') A.equal(day(M.rec).slice(5), today.slice(5));
  }
  A.ok(hit > 50);
});
test('데이트 화면에서는 집 자료가 와도 다시 그리지 않고, 코스 핀은 그 차례를 찾아간다', () => {
  A.ok(core.includes("if(tab!=='apt'||onDate()){TOPIDS=[]") && core.includes("const A=dCourse(),C=A.filter(k=>k.x.lat!=null)") && core.includes('cs:A.indexOf(k)'));
  A.ok(core.includes("document.body?.dataset.fk==='main')return;"), '지도가 가려진 화면에서는 지도를 그리지 않는다');
});
test('앱은 받아 둔 한 판으로 바로 열리고, 새 판은 다 받은 다음에 바꾼다', async () => {
  const sw = fs.readFileSync(at('sw.js'), 'utf8'), V = sw.match(/const V='([^']+)'/)[1], on = {}, store = new Map(), asked = [];
  const cache = { match: async r => store.get(r.url || String(r))?.clone(), put: async (r, a) => { store.set(r.url || String(r), a); }, addAll: async L => { for (const r of L) store.set(r.url, await get(r)); } };
  let old = false; const get = async r => { const u = r.url || String(r); asked.push(u); return new Response(old && u.endsWith('/core.js') ? '앞 판' : V + ' ' + u); };
  const self = { registration: { scope: 'https://t.test/app/' }, skipWaiting: async () => {}, addEventListener: (k, f) => { on[k] = f; } };
  let gone = 0;
  new Function('self', 'caches', 'fetch', 'Request', sw)(self, { open: async () => cache, delete: async () => { gone++; store.clear(); } }, get, class { constructor(u) { this.url = String(u); } });
  const put = () => { let p; on.install({ waitUntil: v => { p = v; } }); return p; };
  old = true; await A.rejects(put(), /mixed/); A.equal(gone, 1, '앞 판 파일이 섞이면 쓰지 않는다');
  old = false; await put(); asked.length = 0;
  const ask = async (url, o = {}) => { let a = null; on.fetch({ request: { url, method: 'GET', mode: 'cors', cache: 'default', headers: new Headers(), ...o }, respondWith: p => { a = p; } }); return a && (await a).text(); };
  A.ok((await ask('https://t.test/app/', { mode: 'navigate' })).startsWith(V)); await ask('https://t.test/app/priv/core.js'); await ask('https://t.test/app/?share_text=abc', { mode: 'navigate' });
  A.equal(asked.length, 0, '받아 둔 앱 파일은 통신을 기다리지 않는다');
  await ask('https://t.test/app/nat/index.json'); A.equal(asked.length, 1, '자료는 늘 새로 묻는다');
  A.equal(await ask('https://t.test/app/sw.js'), null);
  // 하나라도 없으면 새 판을 받지 못하므로 목록의 파일은 모두 있어야 한다.
  for (const p of sw.match(/const shell=\[([\s\S]*?)\];/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1))) if (p !== './') A.ok(fs.existsSync(at(p)), p);
});
test('늦게 온 자료의 셈은 다 된 뒤 한 번에 바뀌고, 그사이 조건이 바뀌면 버린다', () => {
  const vm = require('node:vm'), cut = (a, b) => core.slice(core.indexOf(a), core.indexOf(b, core.indexOf(a)));
  const Q = [], c = vm.createContext({ window: {}, document: { addEventListener() {} }, PRO: {}, me: 'a', tab: 'us', AVW: 'list', v: 1, t: 0, n: 0, onDate: () => false, rq: () => c.n++, planToday: () => 'd', batch: f => f(), inRg: () => true, APT: Array.from({ length: 300 }, (_, i) => ({ id: 'n' + i, nat: 1 })), aClass: () => { c.t++; return c.v; }, performance: { now: () => c.t }, setTimeout: f => Q.push(f), hcStill: async () => {} });
  vm.runInContext(cut('let ACM=new Map(),', "for(const n of ['input','change','submit'])") + ';this.go=acmFresh;this.get=()=>{acmDay();return classOf(APT[5])};this.drop=akDrop', c);
  A.equal(c.get(), 1); c.v = 2; c.go(); Q.shift()(); A.ok(Q.length === 1); A.equal(c.get(), 1, '다 되기 전에는 하던 셈');
  while (Q.length) Q.shift()(); A.equal(c.get(), 2); A.equal(c.n, 0, '집이 없는 화면은 그리지 않는다');
  c.v = 3; c.go(); Q.shift()(); c.drop(); c.v = 4; while (Q.length) Q.shift()(); A.equal(c.get(), 4);
});
test('찜 단추는 저장을 기다리지 않고 바로 바뀌고, 저장하지 못하면 되돌아온다',()=>{
  const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../app/priv/core.js'),'utf8'),i=s.indexOf('function heartFlip('),c=require('node:vm').createContext({});
  require('node:vm').runInContext(s.slice(i,s.indexOf('function saveMine(',i))+';this.go=heartFlip',c);
  const mk=(v,t)=>{const a={'aria-pressed':v},n={nodeType:3,data:t,childNodes:[]};return {n,a,dataset:{},childNodes:[n],hasAttribute:k=>k in a,getAttribute:k=>a[k],setAttribute:(k,x)=>{a[k]=x}}};
  let b=mk('false','♡ 찜하기'),f=c.go(b,{i:'yes'});A.equal(b.a['aria-pressed'],'true');A.equal(b.n.data,'♥ 찜하기');f(false);A.equal(b.a['aria-pressed'],'false');A.equal(b.n.data,'♡ 찜하기');
  b=mk('true','♥');f=c.go(b,{i:''});f(true);A.equal(b.n.data,'♡');A.equal(c.go(mk('false','빼기'),{i:'no'}),null);A.equal(c.go(null,{i:'yes'}),null);
});
test('부동산의 새 거래 기록이 알림창에 적은 것(관심, 군 복무)을 지우지 않는다',()=>{
  A.ok(!core.includes("store.set('hc-news',{v:2"));A.ok(core.includes("store.set('hc-area-news',{v:2"));
  const i=core.indexOf('let NWSRAW=null'),M={},c=require('node:vm').createContext({localStorage:{getItem:k=>M[k]??null}});
  require('node:vm').runInContext(core.slice(i,core.indexOf('const nwPut=',i))+';this.go=nwSt',c);
  const J=v=>JSON.stringify(v);A.equal(J(c.go()),'{}');M['hc-news']=J({v:2,L:[{k:'x'}],i:{'a-1':{w:'y'}},mil:{no:1}});A.equal(J(c.go()),J({i:{'a-1':{w:'y'}},mil:{no:1}}));A.equal(c.go(),c.go());
  M['hc-news']='[1]';A.equal(J(c.go()),'{}');M['hc-news']='{깨짐';A.equal(J(c.go()),'{}');
});
