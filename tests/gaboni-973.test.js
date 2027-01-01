// 목록 시트를 접거나 펼치면 그 움직임이 끝난 뒤 지도를 다시 그려 보이는 자리에 핀을 놓는다.
const test=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),path=require('path');
const S=fs.readFileSync(path.join(__dirname,'../app/priv/core.js'),'utf8');
test('목록 시트 여닫은 뒤 지도를 다시 그린다',()=>{
 const f=S.slice(S.indexOf('let sheetDrawT=0;'),S.indexOf('function setListBig('));
 A.match(f,/const sheetDrawSoon=/);A.match(f,/setTimeout\(/);A.match(f,/mapNow\?\.draw\?\.\(\)/);A.match(f,/360/);
 const g=S.slice(S.indexOf('function setListBig('),S.indexOf('let sheetSwiped='));
 A.match(g,/sheetDrawSoon\(\)/);
});
