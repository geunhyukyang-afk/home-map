const test=require('node:test'),A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const s=fs.readFileSync(path.join(__dirname,'..','app','priv/core.js'),'utf8');
test('보험을 목록에서 빼면 바로 되돌릴 수 있고, 목록 비우기는 먼저 묻는다',()=>{
  const i=s.indexOf("closest?.('#insList [data-insdel]')"),b=s.slice(i,s.indexOf("closest?.('[data-inssave]')",i));
  A.ok(b.includes("['되돌리기','data-insback']"));A.ok(b.includes('INSD.draft===g.L'),'그사이 목록이 새로 생겼으면 옛것을 끼워 넣지 않는다');
  A.ok(b.indexOf("X_ask('정리한 목록을 비울까요?")<b.indexOf('store.set(INS_DRAFT_KEY,null)'));
});
