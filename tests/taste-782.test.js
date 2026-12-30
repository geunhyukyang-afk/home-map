require('./_page');
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs');
const T=require('../app/taste.js'),R=f=>fs.readFileSync(__dirname+'/../app/'+f,'utf8');
test('질문은 네 판 스무 개이고 무거운 것은 묻지 않는다',()=>{
  A.equal(T.SETS.length,4);
  const all=T.SETS.flatMap(s=>{A.equal(s.q.length,5);return s.q.flat()});
  A.equal(new Set(T.SETS.flatMap(s=>s.q.map(q=>q[0]+q[1]))).size,20);
  A.ok(all.every(x=>x&&!/결혼|아이|부모|대출|빚|연봉|소득|궁합/.test(x)));
});
test('퍼센트는 다섯 개 가운데 같은 답의 비율이다',()=>{
  const m=T.match('home',[0,0,1,1,0],[1,0,1,1,1]);
  A.equal(m.n,3);A.equal(m.pct,60);A.equal(m.line,'다섯 개 중 세 개가 같아요');
  A.deepEqual(m.apart.map(x=>[x.me,x.peer]),[['역 앞 작은 집','조용한 동네 넓은 집'],['배달 많은 동네','산책길 좋은 동네']]);
  A.deepEqual(m.same,['높은 층 전망','큰 부엌','오래돼도 넓은 집']);
  A.equal(T.match('home',[0,0,0,0],[0,0,0,0,0]),null);A.equal(T.match('없음',[0,0,0,0,0],[0,0,0,0,0]),null);
});
test('모두 다르게 골라도 0퍼센트라고 적지 않는다',()=>{
  const h=T.result('rest',{mine:{rest:[0,0,0,0,0]},peerOn:{rest:1},pair:true},[1,1,1,1,1],'하늘');
  A.ok(!h.includes('0%')&&h.includes('다섯 개를 모두 다르게 골랐어요')&&!h.includes('둘 다 골랐어요'));
});
test('둘 다 끝낸 판만 열리고, 기다리는 화면과 보낼 글에는 고른 답이 없다',()=>{
  const p=[0,1,0,1,0],o={mine:{home:p},peerOn:{},pair:true};
  A.equal(T.stateOf('home',o),'wait');A.equal(T.stateOf('home',{...o,peerOn:{home:1}}),'open');
  A.equal(T.stateOf('date',{...o,peerOn:{date:1}}),'turn');A.equal(T.stateOf('home',{mine:{home:p}}),'half');A.equal(T.stateOf('home',{mine:{home:[0,1]}}),'new');
  const hid=T.wait('home',o,'하늘')+T.askText('home','https://x/')+T.row({...o,peerOn:{date:1}},'하늘');
  for(const q of T.setOf('home').q)for(const x of [q[0],q[1]])A.ok(!hid.includes(x),x);
});
test('먼저 볼 것: 막 열린 것, 내 차례, 처음이면 첫 판',()=>{
  const p=[0,0,0,0,0];
  A.deepEqual(T.next({mine:{}}),{v:'first',k:'home'});
  A.deepEqual(T.next({mine:{home:p},peerOn:{home:1,date:1},pair:true}),{v:'open',k:'home'});
  A.deepEqual(T.next({mine:{home:p},peerOn:{home:1,date:1},pair:true,seen:{home:1}}),{v:'turn',k:'date'});
  A.equal(T.next({mine:{home:p}}).v,'list');A.equal(T.after('home',{mine:{home:p}}).k,'date');
  A.equal(T.after('home',{mine:Object.fromEntries(T.SETS.map(s=>[s.k,p]))}),null);
});
test('앱에 이어져 있다: 파일, 저장 자리, 서버 규칙, 개인정보 안내, 연결 끊기',()=>{
  const core=R('core.js'),main=R('priv/core.js'),rules=R('firestore.rules');
  A.ok(R('index.html').includes('src="taste.js"')&&R('sw.js').includes("'taste.js'"));
  A.ok(main.includes("db.doc('data/users/'+me+'/taste')")&&main.includes("if(!p||Taste.stateOf(k,o)!=='open')return null"));
  A.match(rules,/match \/taste\/\{set\}\/a\/\{uid\}/);A.equal(rules.split("'replies', 'taste']").length,3);
  A.ok(core.includes("b+'/tasteon/'+u")&&core.includes('취향 게임에서 고른 답(둘 다 고르면 연결한 상대에게도 보여요)')&&R('privacy.html').includes('취향 게임에서 고른 답'));
});
