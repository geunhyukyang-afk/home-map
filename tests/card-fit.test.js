// 나에게 맞는 카드 찾기: 계산은 원 단위로 맞고, 특정 카드를 권하지 않으며, 적은 값을 남기지 않는다.
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../app/card-fit.js'),at=f=>fs.readFileSync(path.join(__dirname,'../app',f),'utf8'),src=at('card-fit.js'),html=require('./_full.js')();
test('1년 할인액은 한도, 실적, 연회비까지 원 단위로 맞다',()=>{
  const c={fee:20000,need:40,rate:10,cap:1,spend:15};
  A.deepEqual(C.year(c,40),{met:true,month:10000,capped:true,net:100000});
  A.deepEqual(C.year(c,39),{met:false,month:0,capped:false,net:-20000});
  A.deepEqual(C.year({fee:15000,need:0,rate:.7,cap:null,spend:100},100),{met:true,month:7000,capped:false,net:69000});
  A.equal(C.year({fee:0,need:0,rate:1.1,cap:null,spend:3},3).month,330);
  A.equal(C.year({...c,cap:0},40).month,0,'한도 0은 한도 없음이 아니다');
  A.deepEqual(C.versus({net:5},{net:9}),{best:1,diff:4});A.equal(C.versus({net:5},{net:5}).best,null);
});
test('실적으로 칠 돈은 관리비 같은 돈을 빼고 사람마다 따로 센다',()=>{
  const r=C.plan([{who:'나',total:120,fixed:30},{who:'상대방',total:60,fixed:0}],['외식'],true,4000);
  A.deepEqual(r.each.map(p=>p.n),[90,60]);A.equal(r.sum,150);A.equal(r.title,'외식 할인\u00a0카드');
  A.equal(C.plan([{who:'나',total:120,fixed:30}],['외식'],false,null).title,'전월 실적 없는 카드');
  A.equal(C.plan([{who:'나',total:20,fixed:20}],['외식'],true,null).area,false);
});
test('연말정산은 연봉의 25%를 넘은 때부터만 말한다',()=>{
  A.deepEqual(C.tax(100,4800),{year:1200,floor:1200,over:false});A.equal(C.tax(101,4800).over,true);
  A.equal(C.tax(100,null),null);A.equal(C.tax(100,0),null);
});
test('칸은 빈칸과 0을 구별하고 이상한 글자를 계산하지 않는다',()=>{
  A.equal(C.read(''),null);A.equal(C.read('0'),0);A.equal(C.read('1,200'),1200);A.equal(C.read('1.5',true),1.5);
  for(const x of ['-5','abc','1e5'])A.ok(Number.isNaN(C.read(x)));A.ok(Number.isNaN(C.read('1.55',true)));
  const W=n=>C.won(n).replace(/\u00a0/g,' ');A.equal(W(123400),'12만 3,400원');A.equal(W(100000),'10만 원');A.equal(W(-20000),'-2만 원');A.equal(W(0),'0원');
});
test('카드 이름을 권하지 않고, 적은 값을 저장하거나 보내지 않는다',()=>{
  for(const w of ['신한','국민','현대','삼성','롯데','우리카드','하나카드'])A.equal(src.includes(w),false,w);
  for(const w of ['localStorage','sessionStorage','fetch(','firestore'])A.equal(src.includes(w),false,w);
});
test('저장해 둔 카드 내역은 다시 묻지 않고, 사람이 바뀌면 앞사람 값을 버린다',()=>{
  const a={key:'a',who:['나','상대방'],inc:4000,past:[{ym:'2026-11',total:120,fixed:30},null]},S=C.start(a);
  A.deepEqual(S.v,{t0:'120',f0:'30'});A.match(S.from,/2026년 11월 카드 내역/);
  S.v.t1='60';A.equal(C.start(a).v.t1,'60','다시 열면 남아 있다');
  A.deepEqual(C.start({key:'b',who:['나'],inc:null,past:[]}).v,{});A.equal(C.start({key:'b',who:['나'],past:[]}).from,'');
});
test('혜택 화면과 카드 내역에서 이어지고, 상대가 공개한 내역만 쓴다',()=>{
  A.ok(!html.includes('src="card-fit.js"')&&html.includes("s.src='card-fit.js'")&&at('sw.js').includes("'card-fit.js'"));
  const cut=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
  A.ok(cut('function renderBen(){','// ── 임장 코스').split('cardFitRow()').length===3);
  A.ok(!cut('function setupHTML(','let miWas').includes('cardFit'),'마이에 따로 떨어진 줄은 없다');
  const info=(share,spend)=>new Function('PRO','share',"const WHO=['ㄱ','ㄴ'],me='1',db=null,iAm=()=>'ㄱ',noJob=()=>false,soloOn=()=>false,crew=()=>WHO,mySp=()=>PRO.spend['ㄱ'],shOf=()=>share,spWon=v=>Math.round(Number(v||0)*10000),spSum=c=>Object.values(c||{}).reduce((t,v)=>t+spWon(v),0);"+cut('function cardFitInfo(){','// 혜택 화면의 한 줄')+'return cardFitInfo()')({inc:{'ㄱ':4000,'ㄴ':9999},spend},share);
  const spend={'ㄱ':{'2026-10':{cat:{'식비':50}},'2026-11':{cat:{'식비':80,'공과금·관리비':20,'보험·의료':10}}},'ㄴ':{'2026-11':{cat:{'식비':70}}}};
  A.deepEqual(info(true,spend).past,[{ym:'2026-11',total:110,fixed:30},{ym:'2026-11',total:70,fixed:0}]);
  const h=info(false,spend);A.equal(h.past[1],null);A.ok(!JSON.stringify(h).includes('9999'),'상대 연봉은 넘기지 않는다');
});
