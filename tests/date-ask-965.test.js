// 코스 물어보기: 상대가 적은 값은 모양이 맞는 것만 받고, 답을 넣은 코스가 맞게 나온다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),D=require('../app/date-ask.js'),R=f=>fs.readFileSync(__dirname+'/../app/'+f,'utf8');
const base={at:5,iso:'2027-01-09',t:'12:00',sd:'서울',sg:'11440',n:'연남동',s:[{c:'food',id:'10001000',q:'가파스타',tm:'12:00'},{c:'cafe',id:'10002001',q:'나카페',tm:'23:20'},{c:'date',w:'물빛길',ll:[37.5,127.1]}]};
const o={esc:s=>String(s).replace(/</g,'&lt;').replace(/"/g,'&quot;'),name:'하늘',when:(d,t)=>d+' '+t,pic:()=>'',sub:()=>''};
test('모양이 다른 값은 버리고, 주소나 자리 같은 다른 칸은 옮기지 않는다',()=>{
  A.equal(D.ask(null),null);A.equal(D.ask({...base,iso:'x'}),null);A.equal(D.ask({...base,t:'25:00'}),null);A.equal(D.ask({...base,s:[{c:'constructor',w:'가'}]}),null);
  const v=D.ask({...base,s:[{c:'food',id:'10001000',q:'가',addr:'서울',lat:37.5,lng:127},{c:'food',id:'1"onx'},{c:'pin',w:'나',ll:[1,2]}]});
  A.deepEqual(v.s,[{c:'food',id:'10001000',q:'가'},{c:'pin',w:'나'}]);
  const a=D.ask(base);A.equal(D.reply({at:4,v:'ok'},a),null);A.equal(D.reply({at:5,v:'swap',i:9},a),null);A.equal(D.reply({at:5,v:'when',iso:'2027-01-10',t:'9'},a),null);A.equal(D.reply({at:5,v:'ok',say:'가'.repeat(300)},a).say.length,100);
});
test('받은 것, 답이 온 것, 기다리는 것, 답한 것을 가르고 지난 날은 없앤다',()=>{
  const S=(asks,res,today='2027-01-01')=>D.state({me:'a',p:'b',asks,res,today}).map(x=>x.k);
  A.deepEqual(S({b:base},{}),['got']);A.deepEqual(S({b:base},{a:{at:5,v:'ok'}}),['told']);A.deepEqual(S({a:base},{}),['wait']);A.deepEqual(S({a:base},{b:{at:5,v:'ok'}}),['back']);
  A.deepEqual(S({a:base},{b:{at:4,v:'ok'}}),['wait']);A.deepEqual(S({a:base,b:base},{},'2027-01-10'),[]);A.deepEqual(D.state({me:'a',p:'',asks:{b:base},today:'2027-01-01'}),[]);
});
test('한 곳만 바꾸면 시각은 그대로이고, 때를 바꾸면 모두 같은 만큼 옮긴다',()=>{
  const a=D.ask(base),x=D.settle(a,D.reply({at:5,v:'swap',i:1,to:{c:'cafe',id:'10002009',q:'다카페',tm:'01:00'}},a));
  A.deepEqual(x.s[1],{c:'cafe',id:'10002009',q:'다카페',tm:'23:20'});A.equal(x.s[0].q,'가파스타');
  const w=D.settle(a,D.reply({at:5,v:'when',iso:'2027-01-10',t:'13:00'},a));A.deepEqual([w.iso,w.t,w.s.map(s=>s.tm)],['2027-01-10','13:00',['13:00','00:20',undefined]]);A.equal(a.s[0].tm,'12:00');
});
test('상대가 적은 말은 글자로만 보이고, 조사가 맞는다',()=>{
  const a=D.ask({...base,s:[{c:'own',w:'<img src=x>'},...base.s]}),h=D.first(a,o,'"><b>')+D.card({k:'back',a,r:D.reply({at:5,v:'ok',say:'<script>'},a)},o);A.ok(!/<img|<script|value=""><b>/.test(h));
  A.equal(D.josa('카페','을','를'),'카페를');A.equal(D.josa('맛집','을','를'),'맛집을');A.equal(D.ro('서울'),'서울로');A.equal(D.ro('빵집'),'빵집으로');A.equal(D.ro('나카페'),'나카페로');
  A.equal(D.call(a,2),'카페');A.equal(D.call(a,3),'물빛길');
});
test('앱에 이어져 있다: 파일, 저장 자리, 연결 끊기와 탈퇴, 안내',()=>{
  const core=R('core.js'),m=R('priv/core.js');A.ok(R('index.html').includes('src="date-ask.js"')&&R('sw.js').includes("'date-ask.js'"));
  A.ok(core.includes("for(const k of ['ask','askre'])tx.delete(fdb.doc(b+'/'+k+'/'+u))")&&R('carry.js').includes("'datefrom','ask','askre']"));
  A.ok(m.includes('data-dcal>바로 약속 잡기')&&m.includes('data-dcal>이 코스로 약속 잡기')&&m.includes('data-dsend>코스 공유'),'있던 단추는 그대로 있다');
  for(const f of ['core.js','privacy.html'])A.ok(R(f).includes('상대에게 보낸 데이트 코스'),f);
});
