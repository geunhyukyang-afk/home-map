// 큰 사진 모습(부동산): 맨 위 줄과 탭 줄의 단추가 원래 단추를 그대로 누르는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),css=R('big.css');
const cut=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return s.slice(i,j)};
const code=cut('function bigEst(v){','// 오늘 데이트와 종류를 한 줄에');
const mk=(o={})=>{let click;const later=[],log=[],T=[],at={'data-dfind':''},S={hasAttribute:k=>k in at,removeAttribute:k=>{delete at[k]},setAttribute:(k,v)=>{at[k]=v}};
  const el=(n,x={})=>({closest:()=>null,click:()=>log.push(n),...x}),fold=el('접기',{scrollIntoView:()=>log.push('조건으로 내려감')}),
  Q={'.estSeg':o.noSeg?[]:[el('탭')],'#p-apt .mapHd .uhWhere':[el('동네 고르기')],'#p-apt [data-avw="find"]':[el('찾기 열기')],'#ownPrompt [data-setup-basic]':o.guest?[el('조건 적기')]:[],'#p-apt .hCalcFold':o.noFold?[]:[fold]};
  const x={window:{},$:i=>i==='bigS'?S:i==='p-apt'?{querySelector:q=>q==='[data-renthot-at]'?(o.hot?{value:o.hot}:null):o.noWhere?null:{querySelector:()=>({textContent:'성수동'})}}:null,tab:o.tab||'apt',AVW:o.avw||'list',ASEG:o.seg||'',ourW:()=>'우리',openFilter:()=>log.push('거르기'),setTimeout:f=>later.push(f),bigTitle:(...a)=>T.push(a),document:{body:{dataset:{},classList:{contains:()=>!!o.map}},querySelectorAll:q=>Q[q]||[],addEventListener:(_,f)=>{click=f}}};
  vm.runInNewContext(code,x);return {x,T,at,log,fold,go:v=>vm.runInNewContext(`bigEst('${v}')`,x),tap:k=>{const n=log.length;click({target:{closest:()=>({dataset:{bigto:k}})}});A.equal(log.length,n,'누름이 끝나기 전에는 화면을 바꾸지 않는다');later.splice(0).forEach(f=>f())}}};
test('부동산에서만 켜지고, 나가면 찾기 단추가 데이트 것으로 돌아온다',()=>{
  const m=mk();m.go('home');A.equal(m.x.document.body.dataset.big,'home');A.deepEqual(m.T[0].slice(0,2),['성수동','data-bigto=where']);A.equal(m.at['data-bigto'],'find');
  m.go('apt');A.equal(m.x.document.body.dataset.big,'');A.ok('data-dfind' in m.at&&!('data-bigto' in m.at));
  for(const o of [{map:1},{noSeg:1},{avw:'rank'}]){const n=mk(o);n.go('home');A.equal(n.x.document.body.dataset.big,'')}
});
test('청약과 찜은 제목만 보이고 동네 창을 열지 않는다',()=>{const a=mk({tab:'week'});a.go('home');A.deepEqual(a.T[0].slice(0,2),['청약','data-bigno']);const b=mk({seg:'fav',noWhere:1});b.go('home');A.deepEqual(b.T[0].slice(0,2),['우리 찜','data-bigno'])});
test('전세와 월세는 맨 위 이름을 아래 목록의 지역과 맞춘다',()=>{const m=mk({hot:'서울'});m.go('home');A.deepEqual(m.T[0].slice(0,2),['서울','data-bigto=where']);m.x.window.X_bigRe();A.equal(m.T.length,2)});
test('누르면 원래 단추를 누른다. 예산은 조건을 적지 않은 사람에게 적는 창을 먼저 연다',()=>{
  const m=mk();m.tap('where');m.tap('find');m.tap('budget');A.deepEqual(m.log,['동네 고르기','찾기 열기','조건으로 내려감']);A.equal(m.fold.open,true);
  const g=mk({guest:1});g.tap('budget');A.deepEqual(g.log,['조건 적기']);const n=mk({noFold:1});n.tap('budget');A.deepEqual(n.log,['거르기']);
});
test('예산 단추는 매매, 전세, 월세 줄에만 있다',()=>{const f=on=>vm.runInNewContext(cut('const estSeg=on=>','// ── 코스 짜기')+`;estSeg(${JSON.stringify(on)})`,{window:{},HKIND:{},homeKind:()=>'buy'});A.ok(f(0).includes('data-bigto="budget"'));A.ok(!f(1).includes('budget')&&!f('fav').includes('budget'));A.ok(css.includes('.estSeg .bigBud{display:none!important}'))});
