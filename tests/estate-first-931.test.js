// 부동산을 처음 누를 때 집 자료가 이미 준비돼 있고, 받는 중에 '집이 없어요'라고 하지 않는다.
const test=require('node:test'),A=require('node:assert/strict'),core=require('fs').readFileSync(__dirname+'/../app/priv/core.js','utf8');
test('데이트를 보는 동안 볼 지역을 정하고 자료를 미리 받는다',()=>{A.ok(core.includes('run=()=>{NATLATE=-1;areaFirst();natAuto();'))});
test('시군구 자료를 먼저 받는 동안도 받는 중으로 센다',()=>{A.ok(core.includes('(natRequests.has(v.f)||natPeeking.has(v.f))'))});
