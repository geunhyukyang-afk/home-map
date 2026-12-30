require('./_page');
// 큰 사진 모습(마이): 맨 위 이름, 톱니, 숫자와 사진이 그대로 있는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('big.css'),h=R('index.html');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const run=(o={})=>{const T=[],g={hidden:true},x={$:()=>g,tab:o.tab||'us',myNm:()=>o.me||'',bigTitle:(...a)=>T.push(a),document:{body:{dataset:{big:''}}},window:{hcLinked:()=>!!o.peer,hcPeer:()=>({name:o.peer}),hcGuest:()=>!!o.guest,acctMask:()=>o.mask||''}};
  vm.runInNewContext(cut('const bigWith=','document.addEventListener')+'bigMy()',x);return {t:T[0],g,big:x.document.body.dataset.big}};
test('두 사람 이름은 받침에 맞춰 과와 와를 고른다',()=>{
  A.equal(run({me:'근혁',peer:'하늘'}).t[0],'근혁과 하늘');A.equal(run({me:'지우',peer:'하늘'}).t[0],'지우와 하늘');A.equal(run({peer:'하늘'}).t[0],'나와 하늘');A.equal(run({me:'Kim',peer:'하늘'}).t[0],'Kim와 하늘');
});
test('혼자이거나 로그인 전이면 내 이름이나 내 기록이 나온다',()=>{
  A.equal(run({me:'근혁'}).t[0],'근혁');A.equal(run({guest:1}).t[0],'내 기록');A.equal(run({mask:'ge**'}).t[0],'ge**');A.equal(run().t[0],'내 계정');A.equal(run().t[1],'data-bigno');
});
test('마이, 계획, 계산기에서만 켜진다',()=>{
  for(const tab of ['us','plan','calc'])A.equal(run({tab}).big,'us');const a=run({tab:'apt'});A.equal(a.big,'');A.equal(a.t,undefined);
});
test('있던 단추는 모두 그대로 있다: 내 정보, 함께 쓰기, 기념일, 찜, 저장 폴더, 바로 가기, 계획, 계산기',()=>{
  const hub=cut('function hub(){','// 접속·돈 보이기와 기념일은');for(const k of ['myStat()','myFaces(pn)','myMine()','ourDates.mine()','myQuick','data-mnu="cplm"','data-ancard','data-dates','myLoves()','mySv()','data-svs'])A.ok(hub.includes(k),k);
  // 첫 화면은 동그라미 넷. 뺀 것은 메뉴와 설정 탭에 그대로 있다.
  A.deepEqual(new Function(cut('const MYQ=','function hub(){')+';return MYQ')(),['day','mid','calendar','ben']);
  const menu=cut('window.openTax?[\'tax\',\'부동산 세금 계산\'',"part('도움'")+s.slice(s.indexOf("part('데이트',[["),s.indexOf("part('집',[")),set=cut('const setHTML=','</section>');
  for(const k of ["'calc'],['won'","'plan']","'route']","'guide']","'ben']","'day']","'calendar']"])A.ok(menu.includes(k),k);A.ok(set.includes('data-hub="setting"'));A.ok(s.includes("accountSettings:'내 정보 관리'"));
  A.ok(css.includes('body[data-big="us"] #mnlogin:not([hidden]){display:block!important}'));
});
test('사진은 열여덟 장씩 이어 붙이고, 끝나면 더 보기가 사라진다',()=>{
  const C=Array.from({length:40},(_,i)=>({id:'r'+i,p:i%2?['a','b']:['a']})),mk=(L,n)=>new Function('rhOf','RH','esc','rhTitle','dShot','FPI','MYN',cut('const myPicRows=','// 위에는 늘 세 자리를')+'return {h:myMine(),rest:myTiles(myPicRows().slice(18,36)),end:myEnd(myPicRows())}')(()=>L,{picsOf:c=>c.p},x=>x,c=>c.id,()=>'',{plus:''},n);
  const a=mk(C,18);A.equal((a.h.match(/data-rhopen/g)||[]).length,18);A.ok(a.h.includes('data-mymore'));A.ok(a.rest.startsWith('<button type="button" data-rhopen="r18"'));A.equal(mk(C,54).end,'');
  A.ok(mk([...C,{id:'x',p:[]}],54).end.includes('기록 모두 보기'));A.ok(mk([],18).h.includes('아직 사진이 없어요')&&!mk([],18).h.includes('<button'));A.ok(mk([{id:'x',p:[]}],18).h.includes('사진과 함께 기록'));
});
test('다른 화면에서 내 정보로 뛰어오면 그 탭이 열린다',()=>{for(const k of ["MYT='info';for(const k of ['mi-all'","MYT='info';OPEN.add('my-rb')","if(it.kind==='ben'){MYT='info';","MYT='info';OPEN.add('own')"])A.ok(s.includes(k),k)});
