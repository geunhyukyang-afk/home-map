require('./_page');
// 큰 사진 모습(데이트): 있던 단추가 자리를 옮겨도 하나도 빠지지 않는지 본다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const R=p=>fs.readFileSync(path.join(__dirname,'..','app',p),'utf8'),s=R('priv/core.js'),h=R('index.html'),css=R('big.css'),sw=R('sw.js');
const cut=(t,a,b)=>{const i=t.indexOf(a),j=t.indexOf(b,i+1);A.ok(i>=0&&j>i,a);return t.slice(i,j)};
test('모양 파일이 이어져 있고 오프라인에도 담긴다',()=>{A.ok(h.includes('<link rel="stylesheet" href="big.css">')&&sw.includes("'big.css'"));A.equal((css.match(/\{/g)||[]).length,(css.match(/\}/g)||[]).length)});
test('숨긴 찾기, 동네, 기록 단추와 같은 일을 하는 단추가 맨 위 줄에 있다',()=>{
  for(const t of ['id="bigT" class="bigT" data-darea hidden','id="bigS" class="bigI" data-dfind hidden','class="bigI bigP0" data-uhrec hidden'])A.ok(h.includes(t),t);
  A.ok(/#uhome>:is\(\.dFind,\.dVw,\.uhHead\)\{display:none!important\}/.test(css));A.ok(s.includes("data-dview=\"near\" data-dloc=\"'+(h.src==='start'?'card':'')"),'내 주변은 지도 위 단추로');
});
test('탭 한 줄에 오늘 데이트, 종류 셋, 영업 중이 모두 있다',()=>{
  const f=(view,cat,op)=>vm.runInNewContext(cut(s,'const bigKHTML=','const bigLoc=')+';bigKHTML()',{dView:()=>view,RKC:cat,RKN:{food:'맛집',cafe:'카페',date:'가 볼 곳'},RKOP:op});
  const a=f('near','food',null);for(const t of ['data-dview="date"','data-bigk="food" aria-pressed="true"','data-bigk="cafe"','data-bigk="date"','data-rkop'])A.ok(a.includes(t),t);
  A.equal((f('date','food',null).match(/aria-pressed="true"/g)||[]).length,1);A.ok(f('date','food',null).includes('data-dview="near" data-bigk="cafe"'),'오늘 데이트에서 누르면 있던 길로 내 주변이 열린다');A.ok(!f('near','date',null).includes('data-rkop'));A.ok(f('near','cafe',{}).includes('data-rkop aria-pressed="true"'));
});
test('작은 지도의 다녀온 곳은 큰 지도와 같은 묶음과 사진을 쓴다',()=>{const f=cut(s,'function bigPins(){',"const rkDraw=");A.ok(f.includes('recShow(recItems(),lv)')&&f.includes('pinShot(g.pic)')&&f.includes('rhDetailOpen('))});
