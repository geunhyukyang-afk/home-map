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
test('마이에는 최근 사진 두 줄만 두고, 나머지는 단추로 모두 연다',()=>{
  const C=Array.from({length:40},(_,i)=>({id:'r'+i,p:i%2?['a','b']:['a']})),mk=L=>new Function('rhOf','RH','esc','rhTitle','dShot','FPI',cut('const myPicRows=','// 위에는 늘 세 자리를')+'return myMine()')(()=>L,{picsOf:c=>c.p},x=>x,c=>c.id,()=>'',{plus:''});
  const n=h=>(h.match(/data-rhopen/g)||[]).length,a=mk(C);A.equal(n(a),6);A.ok(a.includes('data-mypics')&&a.includes('사진 60장 모두 보기'));
  const few=mk(C.slice(0,9));A.equal(n(few),9);A.ok(!few.includes('data-mypics'));A.ok(mk([...C.slice(0,9),{id:'x',p:[]}]).includes('기록 모두 보기'));
  A.equal((mk([]).match(/data-uhrec aria-label="사진 올리기"/g)||[]).length,6,'처음 온 사람에게는 사진이 들어갈 자리를 보인다');A.ok(mk([{id:'x',p:[]}]).includes('사진과 함께 기록'));
  A.ok(!s.includes('data-mymore'),'내려갈수록 끝없이 이어 붙이지 않는다');
});
test('사진 모두 보기는 달마다 묶고, 연월과 맨 위로 바로 간다',()=>{
  const f=cut('function myPhotos(){','// 첫 화면의 동그라미는');for(const k of ['날짜 모름','data-mpym','맨 위로','ySheet(at.slice(0,4)'])A.ok(f.includes(k),k);
  A.ok(!f.includes('usCache.get(id)')&&f.includes('RHLOCK'),'그림은 보일 때 받는다');A.ok(!/slice\(0,n\)/.test(f),'빠지는 사진이 없다');
  const y=cut('function ySheet(y,o){','function rhStoryData(){');A.ok(y.includes('e.stopPropagation();o.go('),'피드의 거르기를 건드리지 않는다');
});
test('다른 화면에서 내 정보로 뛰어오면 그 탭이 열린다',()=>{for(const k of ["MYT='info';for(const k of ['mi-all'","MYT='info';OPEN.add('my-rb')","if(it.kind==='ben'){MYT='info';","MYT='info';OPEN.add('own')"])A.ok(s.includes(k),k)});
