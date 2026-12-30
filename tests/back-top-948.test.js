const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8'),{FLOAT}=require('../app/sheet.js');
test('알림을 연 채 뒤로 가면 알림만 닫힌다',()=>{A.deepEqual(FLOAT[0],['#npn:not([hidden])','','b','X_nbClose']);A.ok(s.includes('window.X_nbClose=()=>nbClose();'))});
test('마이의 하루 코스와 중간 지점에서 뒤로 가면 마이로 돌아온다',()=>{A.ok(s.includes("k==='day'||k==='mid'){browseTrail.hop();$('tb-apt')?.click()"));A.match(s,/if\(top\.hop\)\{if\(!homeView\(\)&&!plans\(\)\)dismiss\(\);return\}/)});
test('피드에서 연 기록 쓰기는 뒤로 가면 피드로, 데이트에서 연 것은 데이트로 돌아온다',()=>{A.match(s,/if\(!inBack\(\)\)\{if\(document\.querySelector\('#p-apt \.fpHead'\)\)l\.flat=true\}else if\(l\.flat/)});
test('자료를 못 받으면 없다고 하지 않고 다시 불러오기를 둔다',async()=>{
 const run=ok=>{const w={fetch:u=>ok&&/index/.test(u)?Promise.resolve({ok:true,json:async()=>({cells:[]})}):Promise.reject(Error('net'))};new Function('window','globalThis','module',fs.readFileSync(path.join(__dirname,'../app/date-media.js'),'utf8'))(w,w,undefined);return w.DateMedia.places([37.5,127])};
 const lost=await run(false),none=await run(true);A.equal(lost.lost,true);A.equal(none.lost,undefined);A.deepEqual(Object.keys(lost),['food','cafe','date']);
 A.equal(s.split("'+DLOST()+'").length-1,2);A.ok(s.includes("addEventListener('online',()=>{if(DPK.status==='error'||DPK.lost"))});
test('가게 찾기가 실패해도 맛집 첫 화면에 지도가 끼어들지 않는다',()=>A.ok(s.includes("RKK?'list':Array.isArray(dHere().ll)?'main':''")));
