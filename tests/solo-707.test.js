// 707: 혼자 쓰는 사람에게 둘이 쓰는 길을 보이고, 추천 집 보기가 맛집 지도로 가지 않는다
const test=require('node:test'),A=require('node:assert'),fs=require('node:fs');
const html=require('./_full.js')();
test('연결 전에만 둘이 함께 쓰기를 보인다',()=>A.ok(html.includes(`linked||pairOn()?'<button type="button" data-dates>우리 기념일</button>':'<button type="button" data-mnu="cplm"`)));
test('집을 찾는 단추로 연 지도는 집 지도다',()=>{const m=/closest\?\.\('([^\n]*)'\)\)MAPNEAR=0;/.exec(html)[1];for(const s of ['[data-path="next"]','[data-takesg]','[data-mbud]'])A.ok(m.includes(s),s)});
test('예산을 모르면 부동산 첫 화면을 연다',()=>A.match(html,/if\(!knowsCash\(\)\|\|guessOn\(\)\)\{toApt\(\);AVW='list'/));
