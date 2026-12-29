// 둘러보기와 팔로우: 꺼져 있을 때는 흔적이 없고, 켰을 때는 둘 다 좋다고 한 사진과 글만 나간다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../app/open-feed.js'),read=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),html=require('./_full.js')();
const P=['picaaa1'];
test('둘이 쓰면 둘 다 좋다고 해야 공개된다',()=>{
  const c={id:'n1',uid:'a',pics:P},M=['a','b'];
  A.equal(O.state(c,'a',M),'none');
  A.equal(O.state({...c,ok:{a:true}},'a',M),'wait');A.equal(O.state({...c,ok:{a:true}},'b',M),'ask');
  A.equal(O.state({...c,ok:{b:true}},'a',M),'none');A.equal(O.state({...c,ok:{a:true,b:true}},'a',M),'open');
  A.equal(O.state({...c,ok:{a:true}},'a',['a']),'open');
});
test('사진이 없거나 연결이 끊긴 사람의 기록은 공개되지 않는다',()=>{
  A.equal(O.state({uid:'a',ok:{a:true}},'a',['a']),'none');A.equal(O.state({uid:'z',pics:P,ok:{z:true}},'a',['a','b']),'none');A.equal(O.state({uid:'a',pics:P,ok:{a:true}},'a',[]),'none');
});
test('집 이름, 자리, 이름은 나가지 않는다',()=>{
  const p=O.postOf({id:'n',item:'apt:1',hn:'어느 단지',pn:'옛 이름',pa:'주소',lat:1,lng:2,rt:5,alias:'우리 집',text:'글',pics:P},'a',10);
  A.deepEqual(Object.keys(p).sort(),['cat','on','pics','pid','pk','place','rt','text','uid','uo']);A.equal(p.place,'');
  A.equal(O.postOf({item:'us',pn:'카카오 이름',pics:P},'a',10).place,'');A.equal(O.postOf({item:'us',alias:'우리 카페',pics:P},'a',10).place,'우리 카페');
});
test('막은 사람과 가린 글은 목록에 없고, 팔로우는 그 사람만 남긴다',()=>{
  const L=[{id:'1',uid:'a',on:3,pics:P},{id:'2',uid:'b',on:2,pics:P},{id:'3',uid:'a',on:0,pics:P}];
  A.deepEqual(O.shown(L,new Set(['b']),new Set(),false).map(p=>p.id),['1']);A.deepEqual(O.shown(L,new Set(),new Set(['b']),true).map(p=>p.id),['2']);
  A.deepEqual(O.merge([L[1]],[L[0],L[1]]).map(p=>p.id),['1','2']);
});
test('가게는 카카오 번호로만 묶고 집과 네이버 장소는 묶지 않는다',()=>{
  A.equal(O.postOf({item:'us',ps:'kakao',place:'12345',rt:4.5},'a',10).pk,'12345_10');
  for(const c of [{item:'apt:1',ps:'kakao',place:'12345'},{item:'us',ps:'naver',place:'12345'},{item:'us',ps:'kakao',place:'x'}])A.equal(O.pidOf(c),'');
  A.ok(O.openable({rt:3}));A.ok(!O.openable({lk:'https://a.b',text:'글'}),'가 보지 않고 담기만 한 곳은 공개하지 않는다');
});
test('우리터 평점은 한 사람에 하나, 최근 것만 세고 막은 사람과 가린 글은 뺀다',()=>{
  const T=O.tally([{uid:'a',on:1,rt:1},{uid:'a',on:5,rt:5},{uid:'b',on:3,rt:4},{uid:'c',on:0,rt:1},{uid:'d',on:4,rt:1},{uid:'e',on:4,rt:0}],new Set(['d']));
  A.deepEqual([T.n,T.avg],[2,4.5]);A.equal(O.tally([],new Set()).n,0);
});
test('별명은 두 글자에서 열두 글자',()=>{A.equal(O.nickOK(' 바다 '),'바다');A.equal(O.nickOK('가'),'');A.equal(O.nickOK('가'.repeat(13)),'')});
test('켤 때는 켠 날을 함께 적고, 로그인하지 않은 사람에게는 아무것도 부르지 않는다',()=>{
  A.ok(html.includes('const OPENON=true;')&&/const OPENDAY=\d{13};/.test(html));A.match(read('firestore.rules'),/^\/\/ 가보니 서버 규칙 · 2026-12-27 판 → 2026-12-29 보강/);for(const t of [html,read('privacy.html')])A.ok(t.includes('<b>모두에게 보이는 글</b>'),'개인정보 안내에 적혀 있다');
  A.ok(html.includes("if(!OPENON||!me||window.hcGuest?.()||!window.hcOpen)return null"));
  A.ok(html.includes('<script src="open-feed.js"></script>')&&read('sw.js').includes("'open-feed.js'"));
});

test('상대가 떠난 뒤에는 상대가 동의하지 않은 기록을 혼자 공개할 수 없다', async () => {
  const O = require('../app/open-feed.js'), eq = require('node:assert/strict');
  const c = { id: 'x1', uid: 'a', item: 'us', rt: 4, pics: [], ok: { a: true } };
  eq.equal(O.state(c, 'a', ['a', 'b']), 'wait');
  const log = [], doc = p => ({ p, delete: async () => log.push(['지움', p]) });
  const none = { get: async () => ({ docs: [] }), where: () => none };
  const fdb = { doc, collection: () => none, batch: () => ({ update: (r, v) => log.push([r.p, v]), delete: r => log.push(['지움', r.p]), commit: async () => {} }) };
  await O.server(fdb, () => ({ uid: 'b', cid: 'c' }), () => 0).close([c], false);
  eq.deepEqual(log, [['couples/c/comments/x1', { 'ok.b': false }]]);
  eq.equal(O.state({ ...c, ok: { a: true, b: false } }, 'a', ['a']), 'shut');
  eq.equal(O.state({ ...c, ok: { a: true } }, 'a', ['a']), 'open', '처음부터 혼자 쓴 기록은 공개할 수 있다');
  eq.equal(O.state({ ...c, ok: { a: true, b: false } }, 'b', ['a', 'b']), 'ask', '함께 쓰는 동안에는 다시 답할 수 있다');
});
test('집 폴더의 기록은 가게 이름과 번호를 싣지 않는다', () => {
  const O = require('../app/open-feed.js'), eq = require('node:assert/strict').equal, c = { item: 'us', ps: 'kakao', place: '12345', alias: '우리 집' };
  for (const fd of ['apt', 'estate', 'cabc123']) { eq(O.pidOf({ ...c, fd }), ''); eq(O.placeOf({ ...c, fd }), ''); }
  eq(O.pidOf({ ...c, fd: 'food' }), '12345');
});
test('혼자일 때는 켠 뒤에 쓴 기록만, 둘일 때는 둘 다 답한 기록이면 공개된다',()=>{
  const c={uid:'a',at:5,rt:4,ok:{a:true}};
  A.equal(O.state(c,'a',['a'],10),'shut');A.equal(O.state({...c,at:12},'a',['a'],10),'open');
  A.equal(O.state({...c,ok:{a:true,b:true}},'a',['a','b'],10),'open');A.equal(O.state(c,'a',['a'],Infinity),'shut');
});

test('신고는 까닭에 따라 나뉜다: 개인 정보와 몸이 드러난 사진만 모두에게 바로 가린다',async()=>{
  const log=[],doc=p=>({p}),fdb={doc,collection:()=>({}),batch:()=>({set:(r,v)=>log.push([r.p,v.k]),update:(r,v)=>log.push([r.p,v.on]),commit:async()=>{}})};
  const S=O.server(fdb,()=>({uid:'u',cid:'c'}),()=>0);await S.flag('p1','etc','광고');A.deepEqual(log,[['flags/p1_u','etc']]);
  log.length=0;await S.flag('p1','now','개인 정보');A.deepEqual(log,[['flags/p1_u','now'],['posts/p1',0]]);
  const L=[{id:'1',uid:'a',on:3,pics:P}];A.equal(O.shown(L,new Set(),new Set(),false,new Set(['1'])).length,0,'내가 신고한 글은 나에게 안 보인다');
});
test('코스가 있는 기록은 장소와 글을 기록 그대로 싣고, 없으면 칸도 만들지 않는다',()=>{
  const st=[{k:'food',n:'우리 밥집'}];A.equal(O.postOf({item:'us',pics:P,stops:st},'a',1).stops,st);A.ok(!('stops' in O.postOf({item:'us',pics:P},'a',1)));
});
