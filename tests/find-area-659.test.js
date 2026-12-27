// 105.659 조건 검색: 부동산에서 보던 시도를 이어 쓰고, 고른 결과는 다른 화면에도 이어진다.
const {test}=require('node:test'),A=require('node:assert'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/index.html'),'utf8');
const begin=/function beginFilter\(\)\{[\s\S]*?\n\}/.exec(html)[0],seen=/const seenSd=.*;/.exec(html)[0];
const run=({rg=[],areas=[],pick='',kept='',has=['경기','광주']})=>new Function('estPick','store','NAT','currentFilter','let afDraft;'+seen+begin+';return beginFilter()')(pick,{get:()=>kept},{d:Object.fromEntries(has.map(k=>[k,{}]))},()=>({af:{rg:[...rg]},areas:[...areas]}));
test('지역을 고른 적이 없으면 보던 시도로 시작한다',()=>{A.deepEqual(run({pick:'경기'}).af.rg,['경기']);A.deepEqual(run({kept:'광주'}).af.rg,['광주광역시'])});
test('이미 고른 지역은 바꾸지 않는다',()=>{A.deepEqual(run({rg:['서울'],pick:'경기'}).af.rg,['서울']);A.deepEqual(run({areas:['11680'],pick:'경기'}).af.rg,[])});
test('보던 곳이 없거나 자료에 없으면 전국',()=>{A.deepEqual(run({}).af.rg,[]);A.deepEqual(run({pick:'없는곳'}).af.rg,[])});
test('저장된 조건과의 비교는 채우기 전 값으로 한다',()=>A.equal(JSON.parse(run({pick:'경기'}).origin).af.rg.length,0));
