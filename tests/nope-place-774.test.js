// 105.774 가고 싶지 않은 곳: 추천에서 빼고, 지도에는 하트와 다른 표시로
const {test}=require('node:test'),A=require('node:assert/strict'),S=require('./_full.js')(),RH=require('../app/record-hub.js');
const at=(a,b)=>{const i=S.indexOf(a);A.ok(i>=0,a);return S.slice(i,S.indexOf(b,i))};
const env=(marks,seen=[])=>new Function('marks','RH','PLSEEN',"const me='a',peerOf=()=>'b',DCK={food:1};"+at('let PLNOC=null;','// 자리를 적어 두지 않은')+';return {plNos,plNope,plNoOf}')(marks,RH,new Map(seen));
const M={a:{'pl-1':{i:'no',q:'가 게',c:'food',ll:[37.5,127],at:1},'pl-2':{i:'yes',q:'좋은 집',c:'food',at:1},'pl-3':{i:'no',q:'자리 모름',c:'food',at:2},'apt-9':{i:'no',at:1}},b:{'pl-1':{i:'no',q:'가 게',c:'food',at:3}}};
test('찜과 집은 섞이지 않고, 두 사람 것을 하나로 모은다',()=>{const N=env(M).plNos();A.deepEqual(N.L.map(o=>o.id),['1','3']);A.deepEqual(N.L[0].who,['a','b']);A.equal(N.items.length,1);A.equal(N.wait.length,1);A.ok(N.items[0].nope)});
test('번호가 달라도 같은 이름에 가까운 자리면 같은 곳으로 본다. 멀면 다른 곳이다',()=>{const e=env(M);A.equal(e.plNope({id:'1',name:'x'}),true);A.equal(e.plNope({id:'t9',name:'가게',lat:37.5004,lng:127}),true);A.equal(e.plNope({id:'t9',name:'가게',lat:37.52,lng:127}),false);A.equal(e.plNope({id:'2',name:'좋은 집',lat:37.5,lng:127}),false)});
test('자리를 나중에 찾으면 지도에 오른다',()=>{A.equal(env(M,[['3',{id:'3',name:'자리 모름',lat:37.6,lng:127.1}]]).plNos().items.length,2)});
test('추천, 순위, 코스, 둘레 목록에서 뺀다',()=>{for(const t of ["(by[k]||[]).filter(x=>!plNope(x))","&&!plNope(p))","parts.map(L=>L.filter(x=>!plNope(x)))","dcNope=x=>plNope(x)||("])A.ok(S.includes(t),t)});
test('지도에서 하트와 따로 묶고 다르게 읽는다',()=>{A.ok(S.includes('[...recShow(all,lv),...recAt(wish,lv),...recAt(nos,lv)]'));A.ok(at('const recSay=','\n').includes('가고 싶지 않은 곳'));A.ok(at('const recPinIn=','\n').includes('g.nope?NOPIN:HEARTPIN'))});
