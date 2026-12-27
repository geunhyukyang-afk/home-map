// 데이트 첫 화면: 관광지 사진 여덟 장 대신, 동네 이름을 누르면 그 동네 맛집, 카페, 가 볼 곳이 바로 바뀐다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8'),cut=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);A.ok(i>=0&&j>i,a);return html.slice(i,j)};
const start=cut('function dStartHTML(){','document.addEventListener(\'click\',e=>{const b=e.target.closest?.(\'[data-dtab]\')'),mw=cut('function mwOpen(home=false){','// 고른 뒤 코스와');
test('동네 이름 줄과 사진 줄 셋, 하루 코스 단추가 있다',()=>{
  for(const t of ['data-dtab','맛집','카페','가 볼 곳','하루 코스 보기','data-dtown','사진 한국관광공사'])A.ok(start.includes(t),t);
  A.ok(!start.includes('towns.json'));
});
test('자를 수 없는 사진은 넉 장 넘게 남을 때 뺀다: 크기가 고르다',()=>{
  const near=new Function(cut('const dsNear=','const dsRail=')+'return dsNear')(),w=(n,whole)=>Array.from({length:n},(_,i)=>({id:i,whole}));
  A.ok(near([...w(5,false),...w(3,true)]).every(p=>!p.whole));A.equal(near([...w(2,false),...w(3,true)]).length,5);A.equal(near(w(30,false)).length,10);A.deepEqual(near(null),[]);
});
test('둘러본 동네는 저장하지 않고, 켜지는 화면의 동네와 순서가 같다',()=>{
  A.match(cut('let DTAB=-1;','function dCenter(){'),/DTAB>=0\?DTAB:/);A.ok(!/store\.set\([^)]*DTAB/.test(html));
  const names=[...cut('const DTOWNS=[','const dTown=').matchAll(/\['([^']+)','[^']+','[^']+',\[/g)].map(x=>x[1]),boot=html.match(/\[('서울숲'[^\]]+)\]\.forEach\(\(n,i\)/)[1].split(',').map(x=>x.replace(/'/g,''));
  A.deepEqual(boot,names);
});
test('중간 동네 창: 못 누르는 단추 대신 두 줄과 결과가 나온다',()=>{
  for(const t of ['중간 동네 찾기','출발 동네 선택','두 사람의 가운데','에서 만나기'])A.ok(mw.includes(t),t);
  A.doesNotMatch(mw,/data-mwby="mid"[^>]*disabled/);A.ok(!mw.includes('아직 선택 전'));
});
test('설명 글은 접는다',()=>{A.match(cut('function dbFrom(t){','\n}\n'),/<details class="dBudF"><summary>값 계산 기준/)});
